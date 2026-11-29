import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIDGE_USDC_ADDRESS } from '@grape/core';
import { estimateUsdcBridgeFees } from './bridgeFees';
const owner = '0x1111111111111111111111111111111111111111';
const spender = '0x2222222222222222222222222222222222222222';
const quote = () => ({
  action: { fromChainId: 1, toChainId: 1151111081099710, fromAddress: owner, fromAmount: '100000000', fromToken: { address: BRIDGE_USDC_ADDRESS.ethereum!, decimals: 6 }, toToken: { address: BRIDGE_USDC_ADDRESS.solana!, decimals: 6 } },
  estimate: { approvalAddress: spender }, transactionRequest: { gasLimit: '100000' }
});
const client = { readContract: vi.fn(async () => 0n), getGasPrice: vi.fn(async () => 2n), getBalance: vi.fn(async () => 10000000n), estimateContractGas: vi.fn(async () => 50000n), estimateGas: vi.fn(async () => 80000n) };
const rpc = client as unknown as Parameters<typeof estimateUsdcBridgeFees>[0];
const input = () => ({ chain: 'ethereum' as const, toChain: 'solana' as const, owner, to: spender, value: '10', quote: quote() });
beforeEach(() => { vi.clearAllMocks(); client.readContract.mockResolvedValue(0n); client.getBalance.mockResolvedValue(10000000n); });
describe('mobile USDC bridge fee review', () => {
  it('reserves native fees for approval and bridging without treating USDC as ETH', async () => {
    expect(await estimateUsdcBridgeFees(rpc, input())).toEqual({ gas: 120000n, gasPrice: 2n, feeWei: 360000n, reserveRaw: 360010n });
    expect(client.estimateGas).not.toHaveBeenCalled();
    expect(client.estimateContractGas).toHaveBeenCalledWith(expect.objectContaining({ functionName: 'approve', args: [spender, 100000000n] }));
  });
  it('simulates the bridge directly when allowance is sufficient', async () => {
    client.readContract.mockResolvedValue(100000000n);
    expect((await estimateUsdcBridgeFees(rpc, input())).feeWei).toBe(192000n);
    expect(client.estimateContractGas).not.toHaveBeenCalled();
    expect(client.estimateGas).toHaveBeenCalledOnce();
  });
  it('accounts for resetting an insufficient nonzero allowance', async () => {
    client.readContract.mockResolvedValue(1n);
    expect((await estimateUsdcBridgeFees(rpc, input())).feeWei).toBe(480000n);
    expect(client.estimateContractGas).toHaveBeenCalledTimes(2);
  });
  it('fails closed when native gas funds or a provider gas limit are unavailable', async () => {
    client.getBalance.mockResolvedValue(0n);
    await expect(estimateUsdcBridgeFees(rpc, input())).rejects.toThrow('Insufficient ETH');
    const invalid = input(); invalid.quote.transactionRequest.gasLimit = '';
    await expect(estimateUsdcBridgeFees(rpc, invalid)).rejects.toThrow('gas estimate is unavailable');
  });
});
