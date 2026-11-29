import type { GrapeChain } from './state';
export type BridgeAssetQuote = {
  action?: { fromToken?: { address: string; decimals: number }; toToken?: { address: string; decimals: number }; fromAddress?: string; fromAmount?: string; fromChainId?: string | number; toChainId?: string | number };
  estimate?: { approvalAddress?: string };
  transactionRequest?: { chainId?: number };
};
type BridgeAssetSummary = { fromChain: GrapeChain; toChain: GrapeChain; routes: { quoteResponse: Record<string, unknown>; fromSymbol: string; toSymbol: string }[] };
const FALLBACK_CHAIN_IDS: Partial<Record<GrapeChain, string>> = { solana: '1151111081099710', ethereum: '1', monad: '143', sui: '9270000000000000' };
const LIFI_NATIVE_TOKEN_ADDRESS: Record<GrapeChain, string> = { solana: '11111111111111111111111111111111', ethereum: '0x0000000000000000000000000000000000000000', monad: '0x0000000000000000000000000000000000000000', sui: '0x2::sui::SUI', zcash: '' };
const LIFI_NATIVE_DECIMALS: Record<GrapeChain, number> = { solana: 9, ethereum: 18, monad: 18, sui: 9, zcash: 8 };
const LIFI_NATIVE_SYMBOL: Record<GrapeChain, string> = { solana: 'SOL', ethereum: 'ETH', monad: 'MON', sui: 'SUI', zcash: 'ZEC' };
export type BridgeAsset = 'native' | 'USDC';
// Circle-issued native USDC: https://developers.circle.com/stablecoins/usdc-contract-addresses
export const BRIDGE_USDC_ADDRESS: Partial<Record<GrapeChain, string>> = {
  solana: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  ethereum: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  monad: '0x754704Bc059F8C67012fEd69BC8A327a5aafb603',
  sui: '0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC'
};
export function bridgeToken(chain: GrapeChain, asset: BridgeAsset = 'native') {
  const address = asset === 'USDC' ? BRIDGE_USDC_ADDRESS[chain] : LIFI_NATIVE_TOKEN_ADDRESS[chain];
  if (!address) throw new Error(`${asset} bridging is not supported on ${chain}.`);
  return { address, decimals: asset === 'USDC' ? 6 : LIFI_NATIVE_DECIMALS[chain], symbol: asset === 'USDC' ? 'USDC' : LIFI_NATIVE_SYMBOL[chain] };
}
export function defaultBridgeDestination<T extends { id: GrapeChain }>(options: T[]) {
  return options.find(option => option.id === 'ethereum') ?? options.find(option => option.id === 'solana') ?? options[0];
}
/** Bind the route to the selected asset and wallet before signing or approving. */
export function validateBridgeAssetQuote(quote: BridgeAssetQuote, fromChain: GrapeChain, toChain: GrapeChain, asset: BridgeAsset, owner: string) {
  const from = bridgeToken(fromChain, asset), to = bridgeToken(toChain, asset);
  const normalize = (chain: GrapeChain, address?: string) => chain === 'ethereum' || chain === 'monad' || chain === 'sui' ? address?.toLowerCase() : address;
  if (normalize(fromChain, quote.action?.fromToken?.address) !== normalize(fromChain, from.address) || normalize(toChain, quote.action?.toToken?.address) !== normalize(toChain, to.address) || normalize(fromChain, quote.action?.fromAddress) !== normalize(fromChain, owner) || String(quote.action?.fromChainId) !== FALLBACK_CHAIN_IDS[fromChain] || String(quote.action?.toChainId) !== FALLBACK_CHAIN_IDS[toChain]) throw new Error('Bridge asset, network or source wallet changed. Request a new quote.');
  if (quote.action?.fromToken?.decimals !== from.decimals || quote.action?.toToken?.decimals !== to.decimals || (quote.transactionRequest?.chainId != null && String(quote.transactionRequest.chainId) !== FALLBACK_CHAIN_IDS[fromChain])) throw new Error('Bridge token decimals or transaction network changed. Request a new quote.');
  if (!/^\d+$/.test(quote.action?.fromAmount ?? '') || BigInt(quote.action!.fromAmount!) <= 0n) throw new Error('Invalid bridge input amount. Request a new quote.');
  if (asset === 'USDC' && (fromChain === 'ethereum' || fromChain === 'monad')) {
    const spender = quote.estimate?.approvalAddress;
    if (!spender || !/^0x[0-9a-fA-F]{40}$/.test(spender) || /^0x0{40}$/.test(spender)) throw new Error('USDC approval target is missing. Request a new quote.');
    return { tokenAddress: from.address, spender, amount: quote.action!.fromAmount! };
  }
  return undefined;
}

export function validateBridgeQuoteSelection(summary: BridgeAssetSummary, fromChain: GrapeChain, toChain: GrapeChain, asset: BridgeAsset, owner: string) {
  const from = bridgeToken(fromChain, asset), to = bridgeToken(toChain, asset);
  if (summary.fromChain !== fromChain || summary.toChain !== toChain || !summary.routes.length) throw new Error('Bridge selection changed. Request a new quote.');
  for (const route of summary.routes) {
    validateBridgeAssetQuote(route.quoteResponse as BridgeAssetQuote, fromChain, toChain, asset, owner);
    if (route.fromSymbol !== from.symbol || route.toSymbol !== to.symbol) throw new Error('Bridge quote does not match the selected asset. Request a new quote.');
  }
}

