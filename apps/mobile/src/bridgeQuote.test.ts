import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));
import { fetchMobileNativeBridgeQuote } from './config';
import { bridgeToken, validateBridgeQuoteSelection, BRIDGE_USDC_ADDRESS } from '@grape/core';
const owner = 'sol-owner';
const destination = '0x1111111111111111111111111111111111111111';
function quote(native = false) {
  return { action: { fromChainId: 1151111081099710, toChainId: 1, fromAddress: owner, toAddress: destination, fromAmount: '100000000', fromToken: bridgeToken('solana', native ? 'native' : 'USDC'), toToken: bridgeToken('ethereum', native ? 'native' : 'USDC') }, estimate: { toAmount: '99000000', toAmountMin: '98000000' }, transactionRequest: { data: 'serialized' } };
}
afterEach(() => vi.unstubAllGlobals());
describe('mobile stablecoin bridge quotes', () => {
  it('requests canonical USDC on both chains and uses six-decimal amounts', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const url = new URL(input);
      if (url.pathname.endsWith('/chains')) return new Response(JSON.stringify({ chains: [] }));
      expect(url.searchParams.get('fromToken')).toBe(BRIDGE_USDC_ADDRESS.solana);
      expect(url.searchParams.get('toToken')).toBe(BRIDGE_USDC_ADDRESS.ethereum);
      expect(url.searchParams.get('fromAmount')).toBe('100000000');
      return new Response(JSON.stringify(quote()));
    }));
    const result = await fetchMobileNativeBridgeQuote({ asset: 'USDC', fromChain: 'solana', toChain: 'ethereum', fromAddress: owner, toAddress: destination, amountRaw: '100000000' });
    expect(result.routes[0]).toMatchObject({ fromSymbol: 'USDC', toSymbol: 'USDC', fromAmountUi: '100', toAmountUi: '99', minimumReceivedUi: '98' });
    expect(() => validateBridgeQuoteSelection(result, 'solana', 'ethereum', 'USDC', owner)).not.toThrow();
  });
  it('rejects the SOL-to-ETH mismatch from the reported extension bug', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string) => new Response(JSON.stringify(input.includes('/chains') ? { chains: [] } : quote(true)))));
    await expect(fetchMobileNativeBridgeQuote({ asset: 'USDC', fromChain: 'solana', toChain: 'ethereum', fromAddress: owner, toAddress: destination, amountRaw: '100000000' })).rejects.toThrow('changed');
  });
});
