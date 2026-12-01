import { afterEach, describe, expect, it, vi } from 'vitest';
import { Keypair, PublicKey, type Connection, type AccountInfo } from '@solana/web3.js';
import { getMetadataAccountDataSerializer } from '@metaplex-foundation/mpl-token-metadata';
import { FOX_COLLECTIONS } from '@grape/core';
import { foxDiscriminator } from './fox-missions';
import { buildFoxStake, decodeFoxStakeAccount, FOX_STAKING_PROGRAM, foxStakingRewards, inspectFoxStake } from './fox-staking';
import idl from './fox-staking-interface.json';
const owner = Keypair.generate().publicKey, mint = Keypair.generate().publicKey, token = Keypair.generate().publicKey;
const TOKEN = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), META = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');
async function account(name: string, values: Record<string, any>): Promise<AccountInfo<Buffer>> {
  const fields = idl.accounts.find(item => item.name === name)!.type.fields;
  const data = fields.map(field => {
    const value = values[field.name] ?? 0;
    if (field.type === 'publicKey') return (values[field.name] ?? PublicKey.default).toBuffer();
    if (field.type === 'bool' || field.type === 'u8') return Buffer.from([Number(value)]);
    const result = Buffer.alloc(8); if (field.type === 'i64') result.writeBigInt64LE(BigInt(value)); else result.writeBigUInt64LE(BigInt(value)); return result;
  });
  return { owner: FOX_STAKING_PROGRAM, lamports: 1, executable: false, rentEpoch: 0, data: Buffer.concat([await foxDiscriminator('account', name), ...data]) };
}
async function fixture({ staked = false, now = 3000, verified = true, wrongOwner = false, delegated = false, simulationError = false } = {}) {
  const configKey = new PublicKey('7N7M1H2CK51ip7sNtPgKhhv2eScx6BokLgHi1Ke3ZLiq');
  const config = await account('StakingConfig', { reward: new PublicKey('FoXyMu5xwXre7zEoSvzViRk3nGawHUp9kUh97y2NDhcq'), amount: 100, interval: 86400, timelock: 3600 });
  const stake = await account('StakingAccount', { fox: mint, owner: wrongOwner ? mint : owner, lock: 1000, lastClaim: 1000, v2: true });
  const authority = PublicKey.findProgramAddressSync([configKey.toBuffer(), Buffer.from('auth'), owner.toBuffer()], FOX_STAKING_PROGRAM)[0];
  const mintData = Buffer.alloc(82); mintData.writeBigUInt64LE(1n, 36);
  const metadata = getMetadataAccountDataSerializer().serialize({ updateAuthority: owner.toBase58(), mint: mint.toBase58(), name: 'Fox', symbol: 'FFF', uri: '', sellerFeeBasisPoints: 0, creators: null, primarySaleHappened: false, isMutable: true, editionNonce: null, tokenStandard: 0, collection: { verified, key: FOX_COLLECTIONS[0] }, uses: null, collectionDetails: null, programmableConfig: null } as any);
  const clock = Buffer.alloc(40); clock.writeBigInt64LE(BigInt(now), 32);
  const mocks = {
    getMultipleAccountsInfo: vi.fn(async () => [{ executable: true }, { owner: TOKEN, data: mintData }, { owner: META, data: Buffer.from(metadata) }, config, staked ? stake : null, { data: clock }]),
    getParsedTokenAccountsByOwner: vi.fn(async () => ({ value: [{ pubkey: token, account: { owner: TOKEN, data: { parsed: { info: { owner: owner.toBase58(), mint: mint.toBase58(), state: staked ? 'frozen' : 'initialized', delegate: staked ? authority.toBase58() : delegated ? mint.toBase58() : undefined, tokenAmount: { amount: '1' } } } } } }] })),
    getLatestBlockhash: vi.fn(async () => ({ blockhash: Keypair.generate().publicKey.toBase58(), lastValidBlockHeight: 123 })),
    getFeeForMessage: vi.fn(async () => ({ value: 5000 })), getBalance: vi.fn(async () => 10000000),
    simulateTransaction: vi.fn(async () => ({ value: { err: simulationError ? 'failed' : null, accounts: [{ lamports: 9000000 }] } }))
  };
  return { connection: mocks as unknown as Connection, config, mocks };
}
afterEach(() => vi.restoreAllMocks());
describe('Fox native staking adapter', () => {
  it('calculates whole FOXY using chain time and the TFF quarter rate', () => {
    expect(foxStakingRewards(87400, 1000n, 100n, 86400n, false)).toBe(100n);
    expect(foxStakingRewards(87400, 1000n, 100n, 86400n, true)).toBe(25n);
    expect(foxStakingRewards(0, 1000n, 100n, 86400n, false)).toBe(0n);
  });
  it('rejects forged staking accounts', async () => {
    const f = await fixture();
    await expect(decodeFoxStakeAccount('StakingConfig', { ...f.config, owner })).rejects.toThrow('Invalid');
  });
  it('builds a validated single-Fox stake with only the owner as signer', async () => {
    const built = await buildFoxStake((await fixture()).connection, owner.toBase58(), mint.toBase58(), 'stake');
    expect(built.transaction.instructions[0].data.subarray(0, 8)).toEqual(await foxDiscriminator('global', 'stake_fox_v2'));
    expect(built.transaction.instructions[0].keys.filter(key => key.isSigner).map(key => key.pubkey.toBase58())).toEqual([owner.toBase58()]);
  });
  it('holds unstaking until the on-chain lock ends while permitting claims', async () => {
    const f = await fixture({ staked: true });
    const x = await inspectFoxStake(f.connection, owner.toBase58(), mint.toBase58());
    expect(x.status.canUnstake).toBe(false); expect(x.status.canClaim).toBe(true);
    await expect(buildFoxStake(f.connection, owner.toBase58(), mint.toBase58(), 'unstake')).rejects.toThrow('lock');
  });
  it('claims accrued rewards before unstaking atomically after the lock', async () => {
    const built = await buildFoxStake((await fixture({ staked: true, now: 100000 })).connection, owner.toBase58(), mint.toBase58(), 'unstake');
    expect(built.transaction.instructions.map(ix => ix.data.subarray(0, 8))).toEqual([await foxDiscriminator('global', 'claim'), await foxDiscriminator('global', 'unstake_fox_v2')]);
  });
  it('rejects wrong owners, delegated NFTs, unverified collections and simulation failures', async () => {
    await expect(inspectFoxStake((await fixture({ staked: true, wrongOwner: true })).connection, owner.toBase58(), mint.toBase58())).rejects.toThrow('mismatch');
    expect((await inspectFoxStake((await fixture({ verified: false })).connection, owner.toBase58(), mint.toBase58())).status.eligible).toBe(false);
    await expect(buildFoxStake((await fixture({ delegated: true })).connection, owner.toBase58(), mint.toBase58(), 'stake')).rejects.toThrow('delegated');
    await expect(buildFoxStake((await fixture({ simulationError: true })).connection, owner.toBase58(), mint.toBase58(), 'stake')).rejects.toThrow('simulation');
  });
});
