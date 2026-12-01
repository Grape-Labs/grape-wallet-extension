import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Keypair, Transaction, SystemProgram, type Connection } from '@solana/web3.js';
const mocks = vi.hoisted(() => ({ mission: vi.fn(), stake: vi.fn(), get: vi.fn(async () => null as string | null), remove: vi.fn(async () => {}) }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: mocks.get, removeItem: mocks.remove } }));
vi.mock('@grape/solana/fox-missions', () => ({ buildFoxMission: mocks.mission, inspectFoxMission: vi.fn() }));
vi.mock('@grape/solana/fox-staking', () => ({ buildFoxStake: mocks.stake, inspectFoxStake: vi.fn() }));
import { createMobileFoxService } from './foxActions';
const owner = Keypair.generate().publicKey, mint = Keypair.generate().publicKey.toBase58();
const wallet = { id: 'wallet', address: owner.toBase58() };
function fixture() {
  const transaction = new Transaction({ feePayer: owner, recentBlockhash: Keypair.generate().publicKey.toBase58() }).add(SystemProgram.transfer({ fromPubkey: owner, toPubkey: owner, lamports: 1 }));
  const built = { transaction, lifetime: { blockhash: transaction.recentBlockhash, lastValidBlockHeight: 123 }, status: {}, networkFeeLamports: 5000, estimatedDebitLamports: 1000000 };
  mocks.stake.mockResolvedValue(built); mocks.mission.mockResolvedValue({ ...built, powerup: { name: 'Fishing Rod' } });
  const rpc = { getBalance: vi.fn(async () => 10000000), getBlockHeight: vi.fn(async () => 100), getFeeForMessage: vi.fn(async () => ({ value: 5000 })), simulateTransaction: vi.fn(async () => ({ value: { err: null as unknown, accounts: [{ lamports: 9000000 }] } })), getSignatureStatuses: vi.fn(async () => ({ value: [null as any] })) };
  let time = 1000;
  return { rpc, service: createMobileFoxService('https://rpc.example', rpc as unknown as Connection, () => time), setTime: (value: number) => { time = value; } };
}
beforeEach(() => { vi.clearAllMocks(); mocks.get.mockResolvedValue(null); });
describe('mobile Fox transaction review', () => {
  it('carries the selected powerup and burn warning into mission review', async () => {
    const { service } = fixture();
    const review = await service.prepare(wallet, { mint, action: 'start-mission', powerupMint: 'powerup' });
    expect(mocks.mission).toHaveBeenCalledWith(expect.anything(), wallet.address, mint, 'start', 'powerup');
    expect(review.warning).toContain('permanently burned');
  });
  it('simulates again and allows signing once only', async () => {
    const { service } = fixture(), sign = vi.fn(async () => 'signature'), authorize = vi.fn();
    const review = await service.prepare(wallet, { mint, action: 'stake' });
    expect(await service.submit(wallet, review, authorize, sign)).toBe('signature');
    await expect(service.submit(wallet, review, authorize, sign)).rejects.toThrow('already used');
    expect(sign).toHaveBeenCalledTimes(1);
  });
  it('rejects expired, mutated and different-wallet reviews without signing', async () => {
    const f = fixture(), sign = vi.fn();
    const review = await f.service.prepare(wallet, { mint, action: 'stake' });
    await expect(f.service.submit({ ...wallet, id: 'other' }, review, () => {}, sign)).rejects.toThrow('changed');
    review.request.action = 'unstake';
    await expect(f.service.submit(wallet, review, () => {}, sign)).rejects.toThrow('changed');
    review.request.action = 'stake'; f.setTime(review.expiresAt);
    await expect(f.service.submit(wallet, review, () => {}, sign)).rejects.toThrow('expired');
    expect(sign).not.toHaveBeenCalled();
  });
  it('blocks duplicate deployment while the previous transaction is pending', async () => {
    const f = fixture(); mocks.get.mockResolvedValue(JSON.stringify({ signature: 'pending', lastValidBlockHeight: 120 }));
    await expect(f.service.prepare(wallet, { mint, action: 'stake' })).rejects.toThrow('pending');
    expect(mocks.stake).not.toHaveBeenCalled();
  });
  it('rejects higher debits and failed simulations', async () => {
    const f = fixture(), sign = vi.fn(); const review = await f.service.prepare(wallet, { mint, action: 'stake' });
    f.rpc.simulateTransaction.mockResolvedValue({ value: { err: null, accounts: [{ lamports: 1 }] } });
    await expect(f.service.submit(wallet, review, () => {}, sign)).rejects.toThrow('debit increased');
    f.rpc.simulateTransaction.mockResolvedValue({ value: { err: 'failed', accounts: [{ lamports: 9000000 }] } });
    await expect(f.service.submit(wallet, review, () => {}, sign)).rejects.toThrow('changed');
    expect(sign).not.toHaveBeenCalled();
  });
});
