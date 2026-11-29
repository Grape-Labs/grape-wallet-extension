import { describe, expect, it } from 'vitest';
import { summarizeLifiSwapQuote, type LifiQuoteResponse } from './lifi';

const quote = {
  action: { toToken: { address: '0x1', chainId: 1, name: 'USD Coin', symbol: 'USDC', decimals: 6 } },
  estimate: { toAmount: '103507123', toAmountMin: '102989587' }
} satisfies LifiQuoteResponse;

describe('LI.FI swap output', () => {
  it('uses action token decimals for ETH to USDC, without rounding to zero', () => {
    expect(summarizeLifiSwapQuote(quote)).toEqual({
      outputAmountUi: '103.507123', minimumReceivedUi: '102.989587', outputSymbol: 'USDC'
    });
  });
  it('preserves tiny outputs and zero decimal tokens', () => {
    expect(summarizeLifiSwapQuote({ ...quote, estimate: { toAmount: '1' } }).outputAmountUi).toBe('0.000001');
    expect(summarizeLifiSwapQuote({ ...quote, action: { toToken: { ...quote.action.toToken, decimals: 0 } } }).outputAmountUi).toBe('103507123');
  });
  it.each([undefined, '0', '-1', 'bad'])('rejects missing or invalid output %s', (toAmount) => {
    expect(() => summarizeLifiSwapQuote({ ...quote, estimate: { toAmount } })).toThrow('invalid output');
  });
  it('rejects missing decimals rather than silently assuming 18', () => {
    expect(() => summarizeLifiSwapQuote({ estimate: quote.estimate })).toThrow('invalid output');
  });
});

import { afterEach, vi } from 'vitest';
import { bridgeToken, BRIDGE_USDC_ADDRESS, defaultBridgeDestination, fetchNativeBridgeQuote, validateBridgeAssetQuote } from './lifi';
const usdcQuote = (): LifiQuoteResponse => ({
  action: {
    fromChainId: 1151111081099710, toChainId: 1, fromAddress: 'sol-owner', toAddress: 'eth-owner', fromAmount: '10000000',
    fromToken: { address: BRIDGE_USDC_ADDRESS.solana!, chainId: 1151111081099710, name: 'USD Coin', symbol: 'USDC', decimals: 6 },
    toToken: { address: BRIDGE_USDC_ADDRESS.ethereum!, chainId: 1, name: 'USD Coin', symbol: 'USDC', decimals: 6 }
  },
  estimate: { toAmount: '9900000', toAmountMin: '9800000' }, transactionRequest: { data: 'base64' }
});
afterEach(() => vi.unstubAllGlobals());
describe('stablecoin bridging', () => {
  it('prefers Ethereum even if Sui is listed first, and Solana when Ethereum is the source', () => {
    expect(defaultBridgeDestination([{ id: 'sui' }, { id: 'ethereum' }, { id: 'solana' }])?.id).toBe('ethereum');
    expect(defaultBridgeDestination([{ id: 'sui' }, { id: 'solana' }])?.id).toBe('solana');
  });
  it('uses canonical USDC with six decimals instead of native coin decimals', () => {
    expect(bridgeToken('solana', 'USDC')).toEqual({ address: BRIDGE_USDC_ADDRESS.solana, symbol: 'USDC', decimals: 6 });
    expect(bridgeToken('ethereum').decimals).toBe(18);
    expect(() => bridgeToken('zcash', 'USDC')).toThrow('not supported');
  });
  it('requests USDC on both chains and formats action token decimals', async () => {
    const fetcher = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/chains')) return new Response(JSON.stringify({ chains: [] }));
      expect(url.searchParams.get('fromToken')).toBe(BRIDGE_USDC_ADDRESS.solana);
      expect(url.searchParams.get('toToken')).toBe(BRIDGE_USDC_ADDRESS.ethereum);
      expect(url.searchParams.get('fromAmount')).toBe('10000000');
      return new Response(JSON.stringify(usdcQuote()));
    });
    vi.stubGlobal('fetch', fetcher);
    const summary = await fetchNativeBridgeQuote({ fromChain: 'solana', toChain: 'ethereum', asset: 'USDC', amountRaw: '10000000', fromAddress: 'sol-owner', toAddress: 'eth-owner' });
    expect(summary.routes[0]).toMatchObject({ fromAmountUi: '10', toAmountUi: '9.9', minimumReceivedUi: '9.8', fromSymbol: 'USDC', toSymbol: 'USDC' });
  });
  it('rejects token, decimals, source account and network mismatches before signing', () => {
    const quote = usdcQuote();
    expect(validateBridgeAssetQuote(quote, 'solana', 'ethereum', 'USDC', 'sol-owner')).toBeUndefined();
    expect(() => validateBridgeAssetQuote(quote, 'solana', 'ethereum', 'native', 'sol-owner')).toThrow('changed');
    expect(() => validateBridgeAssetQuote(quote, 'solana', 'ethereum', 'USDC', 'another-owner')).toThrow('changed');
    expect(() => validateBridgeAssetQuote({ ...quote, action: { ...quote.action, toChainId: 143 } }, 'solana', 'ethereum', 'USDC', 'sol-owner')).toThrow('changed');
    expect(() => validateBridgeAssetQuote({ ...quote, action: { ...quote.action, toToken: { ...quote.action!.toToken!, decimals: 18 } } }, 'solana', 'ethereum', 'USDC', 'sol-owner')).toThrow('decimals');
  });
  it('uses the exact quoted USDC amount for EVM approval and requires a valid spender', () => {
    const quote = usdcQuote();
    quote.action = { ...quote.action, fromChainId: 1, toChainId: 1151111081099710, fromAddress: 'eth-owner', fromToken: quote.action!.toToken, toToken: quote.action!.fromToken };
    quote.estimate!.approvalAddress = '0x1111111111111111111111111111111111111111';
    expect(validateBridgeAssetQuote(quote, 'ethereum', 'solana', 'USDC', 'eth-owner')).toEqual({ tokenAddress: BRIDGE_USDC_ADDRESS.ethereum, spender: quote.estimate!.approvalAddress, amount: '10000000' });
    delete quote.estimate!.approvalAddress;
    expect(() => validateBridgeAssetQuote(quote, 'ethereum', 'solana', 'USDC', 'eth-owner')).toThrow('approval target');
  });
});

import { validateBridgeQuoteSelection, type BridgeQuoteSummary } from './lifi';
describe('bridge review selection guard', () => {
  const summary = (): BridgeQuoteSummary => ({ fromChain: 'solana', toChain: 'ethereum', selectedRouteId: 'best', routes: [{ id: 'best', label: 'Best', quoteResponse: usdcQuote(), fromAmountUi: '100', toAmountUi: '99', fromSymbol: 'USDC', toSymbol: 'USDC', routeLabels: [] }] });
  it('accepts a matching USDC route', () => {
    expect(() => validateBridgeQuoteSelection(summary(), 'solana', 'ethereum', 'USDC', 'sol-owner')).not.toThrow();
  });
  it('rejects a native SOL-to-ETH response when the popup selected USDC', () => {
    const response = summary();
    const quote = usdcQuote();
    quote.action!.fromToken = { ...quote.action!.fromToken!, ...bridgeToken('solana', 'native') };
    quote.action!.toToken = { ...quote.action!.toToken!, ...bridgeToken('ethereum', 'native') };
    response.routes[0] = { ...response.routes[0], quoteResponse: quote, fromSymbol: 'SOL', toSymbol: 'ETH' };
    expect(() => validateBridgeQuoteSelection(response, 'solana', 'ethereum', 'USDC', 'sol-owner')).toThrow('changed');
  });
  it('rejects mismatched displayed asset labels even with correct underlying tokens', () => {
    const response = summary();
    response.routes[0].toSymbol = 'ETH';
    expect(() => validateBridgeQuoteSelection(response, 'solana', 'ethereum', 'USDC', 'sol-owner')).toThrow('selected asset');
  });
});
