import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  sendTransaction: vi.fn(async () => '0xbridge'), writeContract: vi.fn(async () => '0xapproval'),
  readContract: vi.fn(async () => 0n), waitForTransactionReceipt: vi.fn(async () => ({ status: 'success' })),
  getBalance: vi.fn(async () => 10n ** 20n), getGasPrice: vi.fn(async () => 1n), estimateGas: vi.fn(async () => 100000n)
}));
vi.mock('viem', async original => ({ ...await original<typeof import('viem')>(), createPublicClient: () => mocks, createWalletClient: () => mocks }));
import { sendMonadTransactionRequest } from './index';
const spender = '0x2222222222222222222222222222222222222222';
const secret = { kind: 'private-key' as const, secretKey: `0x${'1'.repeat(64)}` };
const input = { to: spender, data: '0x1234', value: '0x0', approval: { tokenAddress: '0x754704Bc059F8C67012fEd69BC8A327a5aafb603', spender, amount: '10000000' } };
beforeEach(() => { vi.clearAllMocks(); mocks.readContract.mockResolvedValue(0n); mocks.waitForTransactionReceipt.mockResolvedValue({ status: 'success' }); });
describe('USDC bridge approval on Monad', () => {
  it('approves the exact amount and waits before estimating or sending the bridge', async () => {
    await sendMonadTransactionRequest('mainnet', secret, input);
    expect(mocks.writeContract).toHaveBeenCalledWith(expect.objectContaining({ functionName: 'approve', args: [spender, 10000000n] }));
    expect(mocks.waitForTransactionReceipt.mock.invocationCallOrder[0]).toBeLessThan(mocks.estimateGas.mock.invocationCallOrder[0]);
    expect(mocks.sendTransaction).toHaveBeenCalledOnce();
  });
  it('does not send when approval reverts', async () => {
    mocks.waitForTransactionReceipt.mockResolvedValue({ status: 'reverted' });
    await expect(sendMonadTransactionRequest('mainnet', secret, input)).rejects.toThrow('approval failed');
    expect(mocks.sendTransaction).not.toHaveBeenCalled();
  });
  it('uses an existing allowance without sending another approval', async () => {
    mocks.readContract.mockResolvedValue(10000000n);
    await sendMonadTransactionRequest('mainnet', secret, input);
    expect(mocks.writeContract).not.toHaveBeenCalled();
    expect(mocks.sendTransaction).toHaveBeenCalledOnce();
  });
});
