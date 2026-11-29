import { validateBridgeAssetQuote, type BridgeAssetQuote } from '@grape/core';
type Address = `0x${string}`;
import type { createEthereumPublicClient } from '@grape/ethereum';
const abi = [
  { type: 'function', name: 'allowance', stateMutability: 'view', inputs: [{ name: 'owner', type: 'address' }, { name: 'spender', type: 'address' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'approve', stateMutability: 'nonpayable', inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }], outputs: [{ type: 'bool' }] }
] as const;
/** Review approval costs without sending approvals or signing before confirmation. */
export async function estimateUsdcBridgeFees(client: ReturnType<typeof createEthereumPublicClient>, input: { quote: BridgeAssetQuote & { transactionRequest?: { gasLimit?: string } }; chain: 'ethereum' | 'monad'; toChain: 'solana' | 'ethereum' | 'monad' | 'sui'; owner: string; to: string; data?: string; value?: string }) {
  const approval = validateBridgeAssetQuote(input.quote, input.chain, input.toChain, 'USDC', input.owner)!;
  const allowance = await client.readContract({ address: approval.tokenAddress as Address, abi, functionName: 'allowance', args: [input.owner as Address, approval.spender as Address] });
  const [gasPrice, balance] = await Promise.all([client.getGasPrice(), client.getBalance({ address: input.owner as Address, blockTag: 'pending' })]);
  let gas: bigint;
  let approvalGas = 0n;
  if (allowance < BigInt(approval.amount)) {
    const quoted = input.quote.transactionRequest?.gasLimit;
    if (!quoted || !/^(?:0x[0-9a-fA-F]+|\d+)$/.test(quoted) || BigInt(quoted) <= 0n) throw new Error('USDC bridge gas estimate is unavailable. Request another route.');
    gas = BigInt(quoted);
    approvalGas = await client.estimateContractGas({ account: input.owner as Address, address: approval.tokenAddress as Address, abi, functionName: 'approve', args: [approval.spender as Address, BigInt(approval.amount)] });
    if (allowance > 0n) approvalGas += await client.estimateContractGas({ account: input.owner as Address, address: approval.tokenAddress as Address, abi, functionName: 'approve', args: [approval.spender as Address, 0n] });
  } else {
    gas = await client.estimateGas({ account: input.owner as Address, to: input.to as Address, data: input.data as `0x${string}` | undefined, value: BigInt(input.value ?? '0') });
  }
  if (gas <= 0n || gasPrice <= 0n || approvalGas < 0n) throw new Error('USDC bridge fee estimate is unavailable.');
  // Reserve a 20% margin for both approval and bridge gas.
  gas = (gas * 120n + 99n) / 100n;
  approvalGas = (approvalGas * 120n + 99n) / 100n;
  const feeWei = (gas + approvalGas) * gasPrice;
  const reserveRaw = BigInt(input.value ?? '0') + feeWei;
  if (balance < reserveRaw) throw new Error(`Insufficient ${input.chain === 'ethereum' ? 'ETH' : 'MON'} for USDC approval and bridge fees.`);
  return { gas, gasPrice, feeWei, reserveRaw };
}
