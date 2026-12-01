import type { FoxMissionStatus } from '@grape/core';
import type { FoxStakeStatus } from '@grape/solana/fox-staking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Connection, PublicKey, VersionedTransaction, type Transaction } from '@solana/web3.js';
import { buildFoxMission, inspectFoxMission } from '@grape/solana/fox-missions';
import { buildFoxStake, inspectFoxStake } from '@grape/solana/fox-staking';
export type MobileFoxRequest = { mint: string; action: 'start-mission' | 'claim-mission' | 'stake' | 'unstake' | 'claim-foxy'; powerupMint?: string };
export type PreparedMobileFox = Omit<Awaited<ReturnType<typeof buildFoxStake>>, 'status'> & { status: FoxStakeStatus | FoxMissionStatus; request: MobileFoxRequest; requestKey: string; walletId: string; owner: string; rpcUrl: string; message: string; expiresAt: number; consumed: boolean; warning: string; powerupName?: string };
export function createMobileFoxService(rpcUrl: string, connection = new Connection(rpcUrl, { commitment: 'confirmed', disableRetryOnRateLimit: true, fetch: async (url, init) => { const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 20_000); try { return await fetch(url, { ...init, signal: controller.signal }); } finally { clearTimeout(timer); } } }), now = Date.now) {
  async function pending(owner: string, mint: string) {
    const key = mobileFoxPendingKey(owner, mint), raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const previous = JSON.parse(raw) as { signature: string; lastValidBlockHeight: number };
    if (!previous.signature || !Number.isSafeInteger(previous.lastValidBlockHeight)) throw new Error('Previous Fox submission could not be verified. Check Activity before retrying.');
    const result = (await connection.getSignatureStatuses([previous.signature], { searchTransactionHistory: true })).value[0];
    if (!result?.err && !['confirmed', 'finalized'].includes(result?.confirmationStatus ?? '') && (result || await connection.getBlockHeight('confirmed') <= previous.lastValidBlockHeight)) return previous.signature;
    await AsyncStorage.removeItem(key);
    return null;
  }
  async function inspect(owner: string, mint: string) {
    const pendingSignature = await pending(owner, mint);
    const [staking, mission] = await Promise.allSettled([inspectFoxStake(connection, owner, mint), inspectFoxMission(connection, owner, mint)]);
    return { pendingSignature, staking: staking.status === 'fulfilled' ? staking.value.status : null, mission: mission.status === 'fulfilled' ? mission.value.status : null, stakingError: staking.status === 'rejected' ? 'Fox staking could not be loaded. Refresh to try again.' : null, missionError: mission.status === 'rejected' ? 'Fox missions could not be loaded. Refresh to try again.' : null };
  }
  async function prepare(wallet: { id: string; address: string }, request: MobileFoxRequest): Promise<PreparedMobileFox> {
    if (await pending(wallet.address, request.mint)) throw new Error('A Fox transaction is pending. Check its status before trying again.');
    const mission = request.action === 'start-mission' || request.action === 'claim-mission';
    const built = mission ? await buildFoxMission(connection, wallet.address, request.mint, request.action === 'start-mission' ? 'start' : 'claim', request.powerupMint) : await buildFoxStake(connection, wallet.address, request.mint, request.action as 'stake' | 'unstake' | 'claim-foxy');
    const powerupName = 'powerup' in built ? built.powerup?.name : undefined;
    const warning = request.action === 'start-mission' ? `This Fox stays in your wallet but is locked until the mission is claimed. No early exit.${powerupName ? ` One ${powerupName} is permanently burned on deployment.` : ''}` : request.action === 'stake' ? 'This Fox is frozen in your wallet while staked. The on-chain staking lock must end before unstaking. Staking earns FOXY; missions do not earn staking FOXY.' : request.action === 'unstake' ? 'Claim any available FOXY and unfreeze this Fox in the same transaction.' : request.action === 'claim-mission' ? 'Return this Fox and claim supported mission chest rewards.' : 'Claim available FOXY without unstaking this Fox.';
    return { ...built, status: built.status, request: { ...request }, requestKey: JSON.stringify(request), walletId: wallet.id, owner: wallet.address, rpcUrl, message: built.transaction.serializeMessage().toString('base64'), expiresAt: now() + 45_000, consumed: false, warning, powerupName };
  }
  function assertContext(wallet: { id: string; address: string }, review: PreparedMobileFox) {
    if (JSON.stringify(review.request) !== review.requestKey || review.consumed || now() >= review.expiresAt || review.owner !== wallet.address || review.walletId !== wallet.id || review.rpcUrl !== rpcUrl || review.transaction.serializeMessage().toString('base64') !== review.message) throw new Error('Fox approval expired, changed or was already used. Review again.');
  }
  async function submit(wallet: { id: string; address: string }, review: PreparedMobileFox, authorize: () => void, sign: (transaction: Transaction) => Promise<string>) {
    assertContext(wallet, review); authorize();
    if (await pending(wallet.address, review.request.mint)) throw new Error('A Fox transaction is still pending.');
    const [balance, height, fee, simulation] = await Promise.all([connection.getBalance(new PublicKey(wallet.address), 'confirmed'), connection.getBlockHeight('confirmed'), connection.getFeeForMessage(review.transaction.compileMessage(), 'confirmed'), connection.simulateTransaction(new VersionedTransaction(review.transaction.compileMessage()), { sigVerify: false, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: [wallet.address] } })]);
    if (height > review.lifetime.lastValidBlockHeight || fee.value == null || fee.value > review.networkFeeLamports || simulation.value.err || !simulation.value.accounts?.[0]) throw new Error('Fox transaction state or fees changed. Refresh and review again.');
    if (Math.max(0, balance - simulation.value.accounts[0].lamports) > review.estimatedDebitLamports) throw new Error('Fox transaction debit increased. Review the updated cost again.');
    assertContext(wallet, review); authorize();
    review.consumed = true;
    return sign(review.transaction);
  }
  return { inspect, prepare, submit };
}

export const mobileFoxPendingKey = (owner: string, mint: string) => `grape:fox-pending:${owner}:${mint}`;
