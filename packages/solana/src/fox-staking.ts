import { Buffer } from 'buffer';
import { Connection, PublicKey, Transaction, TransactionInstruction, SystemProgram, SYSVAR_CLOCK_PUBKEY, SYSVAR_RENT_PUBKEY, VersionedTransaction, type AccountInfo } from '@solana/web3.js';
import { getMetadataAccountDataSerializer } from '@metaplex-foundation/mpl-token-metadata';
import { FOX_COLLECTIONS } from '@grape/core';
import { foxDiscriminator } from './fox-missions';
import idl from './fox-staking-interface.json';
export const FOX_STAKING_PROGRAM = new PublicKey('FoXpJL1exLBJgHVvdSHNKyKu2xX2uatctH9qp6dLmfpP');
const CONFIG = new PublicKey('7N7M1H2CK51ip7sNtPgKhhv2eScx6BokLgHi1Ke3ZLiq'), FOXY = new PublicKey('FoXyMu5xwXre7zEoSvzViRk3nGawHUp9kUh97y2NDhcq');
const TOKEN = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), ATA = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'), META = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');
const pda = (...seeds: (PublicKey | string)[]) => PublicKey.findProgramAddressSync(seeds.map(seed => typeof seed === 'string' ? Buffer.from(seed) : seed.toBuffer()), FOX_STAKING_PROGRAM);
const metadata = (mint: PublicKey, edition = false) => PublicKey.findProgramAddressSync([Buffer.from('metadata'), META.toBuffer(), mint.toBuffer(), ...(edition ? [Buffer.from('edition')] : [])], META)[0];
const ata = (owner: PublicKey, mint: PublicKey) => PublicKey.findProgramAddressSync([owner.toBuffer(), TOKEN.toBuffer(), mint.toBuffer()], ATA)[0];
export type FoxStakeAction = 'stake' | 'unstake' | 'claim-foxy';
export type FoxStakeStatus = { eligible: boolean; staked: boolean; canStake: boolean; canUnstake: boolean; canClaim: boolean; mint: string; owner: string; unlocksAt?: number; rewards: string; dailyReward?: string; reason?: string };
export async function decodeFoxStakeAccount(name: string, info: AccountInfo<Buffer> | null): Promise<Record<string, any> | null> {
  if (!info) return null;
  const schema = idl.accounts.find(account => account.name === name);
  if (!schema || !info.owner.equals(FOX_STAKING_PROGRAM) || !info.data.subarray(0, 8).equals(await foxDiscriminator('account', name))) throw new Error('Invalid Fox staking account.');
  let offset = 8;
  const result: Record<string, any> = {};
  for (const field of schema.type.fields) {
    const size = field.type === 'publicKey' ? 32 : field.type === 'u8' || field.type === 'bool' ? 1 : 8;
    if (offset + size > info.data.length) throw new Error('Unsupported Fox staking account layout.');
    const bytes = info.data.subarray(offset, offset + size); offset += size;
    if (field.type === 'bool' && bytes[0] > 1) throw new Error('Invalid Fox staking flag.');
    result[field.name] = field.type === 'publicKey' ? new PublicKey(bytes) : field.type === 'bool' ? !!bytes[0] : field.type === 'u8' ? bytes[0] : field.type === 'i64' ? bytes.readBigInt64LE() : bytes.readBigUInt64LE();
  }
  return result;
}
export function foxStakingRewards(now: number, lastClaim: bigint, amount: bigint, interval: bigint, tff: boolean) {
  if (!Number.isSafeInteger(now) || lastClaim < 0n || amount <= 0n || interval <= 0n) throw new Error('Invalid Fox reward configuration.');
  const elapsed = BigInt(now) > lastClaim ? BigInt(now) - lastClaim : 0n;
  return elapsed * amount / (interval * (tff ? 4n : 1n));
}
export async function inspectFoxStake(connection: Connection, ownerString: string, mintString: string) {
  const owner = new PublicKey(ownerString), mint = new PublicKey(mintString);
  const [authority, authBump] = pda(CONFIG, 'auth', owner), [stakeAccount, stakeBump] = pda(owner, 'stake', mint);
  const status: FoxStakeStatus = { eligible: false, staked: false, canStake: false, canUnstake: false, canClaim: false, mint: mintString, owner: ownerString, rewards: '0' };
  const [program, mintInfo, metaInfo, configInfo, stakeInfo, clock] = await connection.getMultipleAccountsInfo([FOX_STAKING_PROGRAM, mint, metadata(mint), CONFIG, stakeAccount, SYSVAR_CLOCK_PUBKEY], 'confirmed');
  if (!program?.executable || !clock || clock.data.length < 40) throw new Error('Fox staking program or chain clock unavailable.');
  if (!mintInfo?.owner.equals(TOKEN) || mintInfo.data.length !== 82 || mintInfo.data.readBigUInt64LE(36) !== 1n || mintInfo.data[44] !== 0 || !metaInfo?.owner.equals(META)) return { status };
  const meta = getMetadataAccountDataSerializer().deserialize(metaInfo.data)[0];
  const collection = meta.collection.__option === 'Some' ? meta.collection.value : null;
  if (meta.mint !== mintString || meta.key !== 4 || !collection?.verified || !(FOX_COLLECTIONS as readonly string[]).includes(collection.key)) return { status };
  status.eligible = true;
  const standard = meta.tokenStandard.__option === 'Some' ? meta.tokenStandard.value : null;
  if (![null, 0].includes(standard)) return { status: { ...status, reason: 'This Fox token format needs the official Famous Foxes staking flow.' } };
  const config = await decodeFoxStakeAccount('StakingConfig', configInfo), stake = await decodeFoxStakeAccount('StakingAccount', stakeInfo);
  if (!config || !config.reward.equals(FOXY) || config.amount <= 0n || config.interval <= 0n || config.timelock < 0n) throw new Error('Unsupported Fox staking configuration.');
  if (stake && (!stake.fox.equals(mint) || !stake.owner.equals(owner))) throw new Error('Fox staking owner or mint mismatch.');
  const now = Number(clock.data.readBigInt64LE(32));
  if (!Number.isSafeInteger(now)) throw new Error('Invalid chain clock.');
  const accounts = await connection.getParsedTokenAccountsByOwner(owner, { mint }, 'confirmed');
  const held = accounts.value.filter(entry => entry.account.owner.equals(TOKEN) && entry.account.data.parsed.info.owner === ownerString && entry.account.data.parsed.info.mint === mintString && entry.account.data.parsed.info.tokenAmount.amount === '1');
  if (held.length !== 1) return { status: { ...status, reason: 'This wallet does not hold this Fox, or it uses legacy custody staking. Use Famous Foxes to manage it.' } };
  const token = held[0], info = token.account.data.parsed.info;
  const base = { status, connection, owner, mint, tokenAddress: token.pubkey, authority, authBump, stakeAccount, stakeBump, config, stake, now };
  const active = info.state === 'frozen' && info.delegate === authority.toBase58();
  const tff = collection.key === FOX_COLLECTIONS[1];
  status.dailyReward = (86400n * config.amount / (config.interval * (tff ? 4n : 1n))).toString();
  if (active) {
    if (!stake?.v2) return { ...base, status: { ...status, reason: 'Use Famous Foxes for legacy staking.' } };
    status.staked = true;
    status.unlocksAt = Number(stake.lock + config.timelock);
    if (!Number.isSafeInteger(status.unlocksAt)) throw new Error('Invalid Fox staking lock.');
    status.rewards = foxStakingRewards(now, stake.lastClaim, config.amount, config.interval, stake.tff).toString();
    status.canClaim = BigInt(status.rewards) > 0n;
    status.canUnstake = now >= status.unlocksAt;
    if (!status.canUnstake) status.reason = 'Your Fox is still in its staking lock. FOXY rewards can be claimed during the lock.';
  } else if (info.delegate || info.state === 'frozen') status.reason = 'This Fox is on a mission or delegated elsewhere. Claim or release it before staking.';
  else status.canStake = true;
  return base;
}
async function instruction(name: string, accounts: Record<string, PublicKey>, args = Buffer.alloc(0)) {
  const schema = idl.instructions.find(item => item.name === name)!;
  return new TransactionInstruction({ programId: FOX_STAKING_PROGRAM, data: Buffer.concat([await foxDiscriminator('global', name.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`)), args]), keys: schema.accounts.map(account => ({ pubkey: accounts[account.name], isSigner: account.isSigner, isWritable: account.isMut })) });
}
export async function buildFoxStake(connection: Connection, owner: string, mint: string, action: FoxStakeAction) {
  const x = await inspectFoxStake(connection, owner, mint);
  if (!('tokenAddress' in x) || !(action === 'stake' ? x.status.canStake : action === 'unstake' ? x.status.canUnstake : x.status.canClaim)) throw new Error(x.status.reason ?? 'This Fox staking action is unavailable.');
  const common = { config: CONFIG, authority: x.authority, stakeAccount: x.stakeAccount, owner: x.owner, fromAccount: x.tokenAddress, toAccount: x.tokenAddress, mint: x.mint, metadata: metadata(x.mint), metaplexAcc: META, masterEdition: metadata(x.mint, true), tokenProgram: TOKEN, systemProgram: SystemProgram.programId, associatedTokenProgram: ATA, rent: SYSVAR_RENT_PUBKEY, clock: SYSVAR_CLOCK_PUBKEY, reward: FOXY, rewardAccount: pda(CONFIG, 'reward', FOXY)[0], userRewardAccount: ata(x.owner, FOXY) };
  const instructions: TransactionInstruction[] = [];
  if (action === 'claim-foxy' || action === 'unstake' && x.status.canClaim) instructions.push(await instruction('claim', { ...common, authority: pda(CONFIG, 'auth')[0] }));
  if (action === 'stake') instructions.push(await instruction('stakeFoxV2', common, Buffer.from([x.authBump, x.stakeBump])));
  if (action === 'unstake') instructions.push(await instruction('unstakeFoxV2', common));
  const lifetime = await connection.getLatestBlockhash('confirmed');
  const transaction = new Transaction({ feePayer: x.owner, recentBlockhash: lifetime.blockhash }).add(...instructions);
  const [fee, balance, simulation] = await Promise.all([connection.getFeeForMessage(transaction.compileMessage(), 'confirmed'), connection.getBalance(x.owner, 'confirmed'), connection.simulateTransaction(new VersionedTransaction(transaction.compileMessage()), { sigVerify: false, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: [owner] } })]);
  if (simulation.value.err || fee.value == null || !simulation.value.accounts?.[0]) throw new Error('Fox staking simulation or fee estimation failed. No transaction was sent. Refresh and review again.');
  return { transaction, lifetime, status: x.status, networkFeeLamports: fee.value, estimatedDebitLamports: Math.max(0, balance - simulation.value.accounts[0].lamports) };
}
