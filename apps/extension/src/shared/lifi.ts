import { bridgeToken, validateBridgeAssetQuote, type BridgeAsset } from '@grape/core';
export { bridgeToken, BRIDGE_USDC_ADDRESS, defaultBridgeDestination, validateBridgeAssetQuote, validateBridgeQuoteSelection, type BridgeAsset } from '@grape/core';
import type { GrapeChain } from '@grape/core';

const LIFI_BASE_URL = 'https://li.quest/v1';
const LIFI_API_KEY = import.meta.env.VITE_GRAPE_LIFI_API_KEY?.trim();

const CHAIN_ALIASES: Record<GrapeChain, string[]> = {
  solana: ['solana'],
  sui: ['sui'],
  monad: ['monad'],
  ethereum: ['eth', 'ethereum'],
  zcash: ['zcash']
};

const FALLBACK_CHAIN_IDS: Partial<Record<GrapeChain, string>> = {
  solana: '1151111081099710',
  sui: '9270000000000000',
  monad: '143',
  ethereum: '1'
};

const SUPPORTED_BRIDGE_DESTINATIONS: Record<GrapeChain, GrapeChain[]> = {
  solana: ['ethereum', 'monad', 'sui'],
  sui: [],
  monad: ['solana', 'ethereum'],
  ethereum: ['solana', 'monad', 'sui'],
  zcash: []
};

export const LIFI_NATIVE_TOKEN_ADDRESS: Record<GrapeChain, string> = {
  solana: '11111111111111111111111111111111',
  sui: '0x2::sui::SUI',
  monad: '0x0000000000000000000000000000000000000000',
  ethereum: '0x0000000000000000000000000000000000000000',
  zcash: ''
};

export const LIFI_NATIVE_SYMBOL: Record<GrapeChain, string> = {
  solana: 'SOL',
  sui: 'SUI',
  monad: 'MON',
  ethereum: 'ETH',
  zcash: 'ZEC'
};

export const LIFI_NATIVE_DECIMALS: Record<GrapeChain, number> = {
  solana: 9,
  sui: 9,
  monad: 18,
  ethereum: 18,
  zcash: 8
};

export function getSupportedBridgeDestinations(fromChain: GrapeChain): GrapeChain[] {
  return SUPPORTED_BRIDGE_DESTINATIONS[fromChain];
}

export function isBridgeRouteSupported(fromChain: GrapeChain, toChain: GrapeChain): boolean {
  return SUPPORTED_BRIDGE_DESTINATIONS[fromChain].includes(toChain);
}

type LifiChainResponse = {
  chains?: Array<{
    id?: string | number;
    key?: string;
    name?: string;
  }>;
};

type LifiStep = {
  toolDetails?: {
    name?: string;
  };
};

export type LifiQuoteResponse = {
  estimate?: {
    fromAmount?: string;
    toAmount?: string;
    toAmountMin?: string;
    approvalAddress?: string;
    fromToken?: {
      symbol?: string;
      decimals?: number;
    };
    toToken?: {
      symbol?: string;
      decimals?: number;
    };
    feeCosts?: Array<{
      amountUSD?: string;
      amountUsd?: string;
      name?: string;
      token?: {
        symbol?: string;
      };
    }>;
    gasCosts?: Array<{
      amountUSD?: string;
      amountUsd?: string;
      name?: string;
      token?: {
        symbol?: string;
      };
    }>;
  };
  action?: {
    fromToken?: LifiToken;
    toToken?: LifiToken;
    fromAmount?: string;
    fromAddress?: string;
    toAddress?: string;
    fromChainId?: string | number;
    toChainId?: string | number;
  };
  includedSteps?: LifiStep[];
  steps?: LifiStep[];
  toolDetails?: {
    name?: string;
  };
  transactionRequest?: {
    to?: string;
    data?: string;
    value?: string;
    gasLimit?: string;
    gasPrice?: string;
    chainId?: number;
  };
  [key: string]: unknown;
};

export type LifiToken = {
  address: string;
  chainId: number;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  priceUSD?: string;
};

let tokenCatalogCache = new Map<GrapeChain, Promise<LifiToken[]>>();

export async function fetchLifiTokenCatalog(chain: 'ethereum' | 'monad'): Promise<LifiToken[]> {
  const cached = tokenCatalogCache.get(chain);
  if (cached) return cached;
  const request = resolveLifiChainId(chain).then(async (chainId) => {
    const response = await fetchLifiJson<{ tokens?: Record<string, LifiToken[]> }>('/tokens', new URLSearchParams({ chains: chainId }));
    return (response.tokens?.[chainId] ?? []).filter((token) => token.address && token.symbol && Number.isFinite(token.decimals));
  }).catch((error) => {
    tokenCatalogCache.delete(chain);
    throw error;
  });
  tokenCatalogCache.set(chain, request);
  return request;
}

export async function searchLifiTokens(chain: 'ethereum' | 'monad', query: string): Promise<LifiToken[]> {
  const normalized = query.trim().toLowerCase();
  const tokens = await fetchLifiTokenCatalog(chain);
  const matches = normalized
    ? tokens.filter((token) => `${token.name} ${token.symbol} ${token.address}`.toLowerCase().includes(normalized))
    : tokens;
  return matches.sort((a, b) => Number(b.priceUSD ?? 0) - Number(a.priceUSD ?? 0)).slice(0, 50);
}

export async function fetchLifiSwapQuote(input: {
  chain: 'ethereum' | 'monad'; fromToken: string; toToken: string; amountRaw: string; walletAddress: string; slippageBps: number;
}) {
  const chainId = await resolveLifiChainId(input.chain);
  const quote = await fetchLifiJson<LifiQuoteResponse>('/quote', new URLSearchParams({
    fromChain: chainId, toChain: chainId, fromToken: input.fromToken, toToken: input.toToken,
    fromAmount: input.amountRaw, fromAddress: input.walletAddress, toAddress: input.walletAddress,
    slippage: String(Math.max(0, input.slippageBps) / 10_000), integrator: 'grape'
  }));
  return quote;
}

export type BridgeQuoteSummary = {
  fromChain: GrapeChain;
  toChain: GrapeChain;
  selectedRouteId: string;
  routes: Array<{
    id: string;
    label: string;
    quoteResponse: Record<string, unknown>;
    fromAmountUi: string;
    toAmountUi: string;
    fromSymbol: string;
    toSymbol: string;
    minimumReceivedUi?: string | null;
    feeUsd?: string | null;
    routeLabels: string[];
  }>;
};

function createHeaders(): Record<string, string> {
  return LIFI_API_KEY ? { 'x-lifi-api-key': LIFI_API_KEY } : {};
}

async function fetchLifiJson<T>(path: string, params?: URLSearchParams): Promise<T> {
  const url = `${LIFI_BASE_URL}${path}${params && params.toString() ? `?${params.toString()}` : ''}`;
  const response = await fetch(url, {
    headers: createHeaders()
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    if (message.includes('"code":1011') || message.includes('/toChain must be equal to one of the allowed values')) {
      throw new Error('This bridge route is not supported yet.');
    }
    throw new Error(message || `LI.FI request failed with ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function fetchLifiChains(): Promise<NonNullable<LifiChainResponse['chains']>> {
  const params = new URLSearchParams();
  for (const type of ['EVM', 'SVM', 'MVM']) params.append('chainTypes', type);
  const response = await fetchLifiJson<LifiChainResponse>('/chains', params);
  return response.chains ?? [];
}

export async function resolveLifiChainId(chain: GrapeChain): Promise<string> {
  const chains = await fetchLifiChains().catch(() => []);
  const aliases = CHAIN_ALIASES[chain];
  const match = chains.find((candidate) => {
    const key = candidate.key?.trim().toLowerCase();
    const name = candidate.name?.trim().toLowerCase();
    return aliases.some((alias) => alias === key || alias === name);
  });

  if (match?.id !== undefined && match.id !== null) {
    return String(match.id);
  }

  const fallback = FALLBACK_CHAIN_IDS[chain];
  if (!fallback) {
    throw new Error(`LI.FI does not support ${chain} in this build.`);
  }

  return fallback;
}

export async function fetchNativeBridgeQuote(input: {
  fromChain: GrapeChain;
  toChain: GrapeChain;
  asset?: BridgeAsset;
  amountRaw: string;
  fromAddress: string;
  toAddress: string;
}): Promise<BridgeQuoteSummary> {
  if (!isBridgeRouteSupported(input.fromChain, input.toChain)) {
    throw new Error(`Bridging from ${input.fromChain} to ${input.toChain} is not supported yet.`);
  }

  const [fromChainId, toChainId] = await Promise.all([
    resolveLifiChainId(input.fromChain),
    resolveLifiChainId(input.toChain)
  ]);

  const fromToken = bridgeToken(input.fromChain, input.asset), toToken = bridgeToken(input.toChain, input.asset);
  const params = new URLSearchParams({
    fromChain: fromChainId,
    toChain: toChainId,
    fromToken: fromToken.address,
    toToken: toToken.address,
    fromAmount: input.amountRaw,
    fromAddress: input.fromAddress,
    toAddress: input.toAddress,
    integrator: 'grape'
  });

  const orderVariants = [
    { id: 'cheapest', label: 'Cheapest route', order: 'CHEAPEST' },
    { id: 'fastest', label: 'Fastest route', order: 'FASTEST' }
  ] as const;
  const quoteErrors: Error[] = [];

  const quotes = await Promise.all(
    orderVariants.map(async (variant) => {
      const nextParams = new URLSearchParams(params);
      nextParams.set('order', variant.order);
      const quote = await fetchLifiJson<LifiQuoteResponse>('/quote', nextParams).catch((error) => {
        if (error instanceof Error) {
          quoteErrors.push(error);
        }
        return null;
      });
      if (!quote) {
        return null;
      }

      try {
        validateBridgeAssetQuote(quote, input.fromChain, input.toChain, input.asset ?? 'native', input.fromAddress);
        if (quote.action?.fromAmount !== input.amountRaw || (input.toChain === 'solana' ? quote.action?.toAddress !== input.toAddress : quote.action?.toAddress?.toLowerCase() !== input.toAddress.toLowerCase())) throw new Error('Bridge amount or destination changed. Request a new quote.');
      }
      catch (error) { quoteErrors.push(error instanceof Error ? error : new Error('Invalid bridge quote.')); return null; }

      const fromSymbol = quote.action?.fromToken?.symbol ?? quote.estimate?.fromToken?.symbol ?? fromToken.symbol;
      const toSymbol = quote.action?.toToken?.symbol ?? quote.estimate?.toToken?.symbol ?? toToken.symbol;
      const fromDecimals = quote.action?.fromToken?.decimals ?? quote.estimate?.fromToken?.decimals ?? fromToken.decimals;
      const toDecimals = quote.action?.toToken?.decimals ?? quote.estimate?.toToken?.decimals ?? toToken.decimals;
      const routeSteps = (quote.includedSteps ?? quote.steps ?? [])
        .map((step) => step.toolDetails?.name?.trim())
        .filter((label): label is string => Boolean(label));
      const feeUsd =
        quote.estimate?.feeCosts?.[0]?.amountUSD ??
        quote.estimate?.feeCosts?.[0]?.amountUsd ??
        quote.estimate?.gasCosts?.[0]?.amountUSD ??
        quote.estimate?.gasCosts?.[0]?.amountUsd ??
        null;

      return {
        id: variant.id,
        label: variant.label,
        quoteResponse: quote as Record<string, unknown>,
        fromAmountUi: formatBaseUnits(quote.estimate?.fromAmount ?? input.amountRaw, fromDecimals),
        toAmountUi: formatBaseUnits(quote.estimate?.toAmount ?? '0', toDecimals),
        minimumReceivedUi: quote.estimate?.toAmountMin
          ? formatBaseUnits(quote.estimate.toAmountMin, toDecimals)
          : null,
        fromSymbol,
        toSymbol,
        feeUsd,
        routeLabels: Array.from(new Set(routeSteps.length > 0 ? routeSteps : quote.toolDetails?.name ? [quote.toolDetails.name] : []))
      };
    })
  );

  const routes = quotes
    .filter((route): route is NonNullable<(typeof quotes)[number]> => !!route)
    .filter((route, index, allRoutes) => {
      return (
        allRoutes.findIndex((candidate) => {
          return (
            candidate.toAmountUi === route.toAmountUi &&
            candidate.minimumReceivedUi === route.minimumReceivedUi &&
            candidate.routeLabels.join('|') === route.routeLabels.join('|')
          );
        }) === index
      );
    });

  if (routes.length === 0) {
    throw quoteErrors[0] ?? new Error('Unable to fetch a bridge quote right now.');
  }

  return {
    fromChain: input.fromChain,
    toChain: input.toChain,
    selectedRouteId: routes[0].id,
    routes
  };
}

function formatBaseUnits(rawAmount: string, decimals: number): string {
  const normalized = rawAmount.trim();
  if (!normalized) {
    return '0';
  }

  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const padded = unsigned.padStart(decimals + 1, '0');
  const whole = padded.slice(0, padded.length - decimals) || '0';
  const fraction = decimals > 0 ? padded.slice(-decimals).replace(/0+$/, '') : '';
  const result = fraction ? `${whole}.${fraction}` : whole;
  return negative ? `-${result}` : result;
}

export function summarizeLifiSwapQuote(quote: LifiQuoteResponse) {
  const { action, estimate } = quote;
  const decimals = action?.toToken?.decimals;
  if (!Number.isInteger(decimals) || decimals! < 0 || decimals! > 255 ||
      !estimate?.toAmount || !/^\d+$/.test(estimate.toAmount) || BigInt(estimate.toAmount) <= 0n) {
    throw new Error('The swap provider returned an invalid output amount. Request a new quote.');
  }
  return {
    outputAmountUi: formatBaseUnits(estimate.toAmount, decimals!),
    minimumReceivedUi: estimate.toAmountMin ? formatBaseUnits(estimate.toAmountMin, decimals!) : null,
    outputSymbol: action?.toToken?.symbol
  };
}
