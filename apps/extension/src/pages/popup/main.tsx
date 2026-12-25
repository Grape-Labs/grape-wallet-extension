import './portfolio-themes.css';
import './wallet-motion.css';
import { scrollPageToTop, usePageScroll } from '../usePageScroll';
import { validateBridgeQuoteSelection, BRIDGE_USDC_ADDRESS, defaultBridgeDestination, type BridgeAsset } from '../../shared/lifi';
import { FoxMissionBadge } from './FoxMissionBadge';
import { FOX_COLLECTIONS } from '../../shared/fox-missions';
import { NftDetailView, nftResourceUrl, type NftJsonMetadata } from './NftDetailView';
import { DiscoverAppIcon } from './DiscoverAppIcon';
import { openDapp as launchDapp, getEmbeddedDappUrl, preferEmbeddedDapps, setPreferEmbeddedDapps } from '../../shared/dapp-launch';
import { PrivateBalanceExplainer } from './PrivateBalanceExplainer';
import { SettingsNavigation, SettingsPanel, SETTINGS_CATEGORIES, type SettingsCategory } from './SettingsLayout';
import { StakingWorkspace } from './StakingWorkspace';
import { redactRpcDetails } from '@grape/core';
import { ZCASH_DISCOVER_APPS, ZCASH_DISCOVER_NOTE } from '@grape/core';
import { isValidBridgeRecipient } from '@grape/core';
import { useSwapQuoteRefresh } from './useSwapQuoteRefresh';
import { SendPrivacyPicker } from './SendPrivacyPicker';
import { HoudiniSwapPanel } from './HoudiniSwapPanel';
import { PrivateBalanceHome } from './PrivateBalanceHome';
import { getPrivacyRpcEndpoint } from '../../shared/rpc';
import { HoudiniZcashBridgePanel } from './HoudiniZcashBridgePanel';
import { depositAmount, depositProblem, recordHoudiniDeposit, type HoudiniOrder } from '../../../../../packages/houdini/src/client';
import { hasPositiveGovernancePower, compareGovernancePower } from '../../../../../packages/solana/src/governancePower';
import { CommunityPanel } from './CommunityPanel';
import { CommunityDashboard } from './CommunityDashboard';
import { CommunityWorkspace } from './CommunityWorkspace';
import { IdentityTools } from './IdentityTools';
import { NftGallery } from './NftGallery';
import { TensorMarketplace, TensorListings } from './TensorMarketplace';
import { communitySpaceIds } from './communityAssociations';
import type { FormEvent, ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Fingerprint,
  Flame,
  Globe2,
  Home,
  Landmark,
  LoaderCircle,
  Menu,
  Maximize2,
  PanelRightOpen,
  Pencil,
  Plus,
  QrCode,
  RefreshCcw,
  Search,
  SendHorizontal,
  Settings,
  ShieldAlert,
  Trash2,
  X
} from 'lucide-react';
import QRCode from 'qrcode';
import extensionPackage from '../../../package.json';

import { Button, Card, Input, KeyValueRow, PageShell, StatusPill } from '@grape/ui';
import { DEFAULT_CUSTOM_THEME, hasExecutableBridgeTransaction, STORAGE_KEYS } from '@grape/core';

import type {
  ApprovalRecord,
  ChainTokenPreviewResponse,
  WalletActivityItem,
  WalletActivityResponse,
  CollectibleItem,
  CollectionHolding,
  ConfidentialTokenActionResponse,
  IncidentResponseResponse,
  MakeTokenConfidentialResponse,
  ReclaimableTokenAccount,
  ReclaimableTokenAccountsResponse,
  ReclaimTokenAccountsResponse,
  RecipientResolutionResponse,
  StakeAccountRow,
  TokenActionResponse,
  TokenDetailsResponse,
  TokenPriceHistoryPoint,
  SendTransferResponse,
  TokenHolding,
  WalletSecurityReportResponse,
  WalletAssetsResponse,
  WalletBridgeExecuteResponse,
  WalletBridgeQuoteResponse,
  GovernanceDaoSummary,
  GovernanceEligibleDao,
  WalletGovernanceResponse,
  WalletGovernanceVoteResponse,
  WalletReputationResponse,
  WalletVerificationResponse,
  WalletStakeAccountsResponse,
  WalletStakeValidatorsResponse,
  WalletStakeActionResponse,
  WalletStateResponse,
  StakeValidatorRow,
  WalletSwapExecuteResponse,
  WalletSwapQuoteResponse
} from '../../shared/models';

import { sendRuntimeMessage } from '../../shared/chrome';
import { createBiometricUnlock, isBiometricUnlockSupported, resolveBiometricUnlockConfig, unlockWithBiometric } from '../../shared/biometric';
import { ChainLogoBadge } from '../../shared/chains';
import { CustomThemeEditor } from '../../shared/CustomThemeEditor';
import { fetchJupiterPrices, fetchJupiterStockTokens, JUPITER_SOL_MINT, searchJupiterTokens } from '../../shared/jupiter';
import { LIFI_NATIVE_TOKEN_ADDRESS, searchLifiTokens } from '../../shared/lifi';
import { getSupportedBridgeDestinations, LIFI_NATIVE_SYMBOL } from '../../shared/lifi';
import { formatSavedRecipient, isSupportedSolanaRecipientDomain, suggestRecipientLabel } from '../../shared/recipient-resolution';
import { applyDocumentTheme, THEMES, THEME_BACKGROUND_STYLES, THEME_MOTION_INTENSITIES } from '../../shared/theme';
import { openExtensionPage, openExtensionSidePanel } from '../../shared/window';
import { ApprovalView } from '../approval/ApprovalView';
import { mountPage } from '../lib';

const APP_VERSION = extensionPackage.version?.trim() || 'unknown';
const OG_REPUTATION_DISCOVERY_URL = 'https://vine.governance.so';
import { OnboardingView } from '../onboarding/OnboardingView';

type PopupView = 'home' | 'discover' | 'send' | 'receive' | 'swap' | 'bridge' | 'settings' | 'asset' | 'security' | 'reclaim-rent' | 'approval';
type HomeTab = 'tokens' | 'rebalance' | 'community' | 'governance' | 'collectibles' | 'activity' | 'staking';

const WALLET_FAQ = [
  ['Which networks does Grape support?', 'Grape can manage Solana, Monad, Ethereum, and transparent Zcash wallets. Shielded Zcash addresses are not supported yet.'],
  ['How do swaps and bridges work?', 'Solana swaps use Jupiter routing. Cross-chain routes use LI.FI where supported. Review the input, output, minimum received, price impact, fees, and destination chain before signing.'],
  ['What is the portfolio rebalancer?', 'The optional Solana rebalancer plans multiple Jupiter swaps around target allocations. Transactions are independent, so execution can stop after a partial rebalance.'],
  ['What can I do in Discover?', 'Discover provides a chain-specific dApp directory, search, and recently connected sites. Connecting or signing still requires wallet support for that chain and action.'],
  ['What should I check on an approval?', 'Confirm the requesting site, network, assets sent and received, USD estimates, fees, and warnings. Simulation and pricing are estimates; treat unknown programs with extra care.'],
  ['Why is market information missing?', 'Unit prices and 24-hour changes appear only when Grape can match an asset to reliable pricing data. Unpriced assets keep their balance and identifier without a misleading estimate.'],
  ['What are Burn and Reclaim rent?', 'Burn permanently destroys tokens. Reclaim rent closes eligible empty Solana token accounts and returns their rent deposit. Valuable tokens receive stronger warnings, and eligibility is checked again before submission.'],
  ['How do governance, verification, and reputation work?', 'For Solana wallets, Grape can detect governance participation, track proposals and voting power, and surface configured Verification and OG Reputation spaces. Some custom voter-weight plugins need protocol-specific support.'],
  ['What security and recovery options are available?', 'Secrets are encrypted locally. Grape supports password protection, biometric session unlock where available, device linking, software-wallet recovery, and supported Ledger flows. Never share recovery material or pairing codes.'],
  ['Can I use a custom RPC?', 'Yes. You can replace the default endpoint per network. RPC providers can observe wallet addresses and requests, so use one you trust and never enter wallet secrets in an RPC field.']
] as const;
type AssetOption =
  | {
      id: string;
      label: string;
      name: string;
      symbol: string;
      balance: string;
      logoUri?: string;
      asset:
        | { kind: 'sol' }
        | { kind: 'sui' }
        | { kind: 'mon' }
        | { kind: 'eth' }
        | { kind: 'zec' }
        | { kind: 'sui-coin'; coinType: string; decimals: number }
        | { kind: 'evm-token'; tokenAddress: string; decimals: number; symbol?: string };
    }
  | {
      id: string;
      label: string;
      name: string;
      symbol: string;
      balance: string;
      logoUri?: string;
      asset: { kind: 'spl-token'; mint: string; decimals: number; programId: string; accountAddress?: string };
    };

type AssetPickerDisplayOption = {
  id: string;
  name: string;
  symbol: string;
  balance: string;
  logoUri?: string;
  sol?: boolean;
};

const COMMON_SWAP_TOKENS = [
  { mint: JUPITER_SOL_MINT, symbol: 'SOL' },
  { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC' },
  { mint: 'Es9vMFrzaCERmJfrF4H2FYD1NVr7Di5urN6byN1Nsx3', symbol: 'USDT' },
  { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP' },
  { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK' }
] as const;
const REBALANCE_STABLE_MINT = COMMON_SWAP_TOKENS[1].mint;
const REBALANCE_MIN_TRADE_USD = 1;
type RebalanceAsset = {
  mint: string;
  symbol: string;
  assetClass: 'stablecoin' | 'stock' | 'crypto';
  valueUsd: number;
  priceUsd: number;
  amountUi: number;
  asset: AssetOption['asset'];
};
const TOKEN_2022_PROGRAM_ID = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

function classifyRebalanceAsset(input: { mint: string; symbol?: string; name?: string; programId?: string; assetClass?: 'stock' | 'crypto' }): RebalanceAsset['assetClass'] {
  if (input.mint === REBALANCE_STABLE_MINT) return 'stablecoin';
  if (input.assetClass) return input.assetClass;
  const symbol = input.symbol?.trim() ?? '';
  const name = input.name?.trim().toLowerCase() ?? '';
  const looksLikeXStock = /^[a-z0-9.]{1,10}x$/i.test(symbol) || name.includes('xstock') || name.includes('tokenized stock');
  return input.programId === TOKEN_2022_PROGRAM_ID && looksLikeXStock ? 'stock' : 'crypto';
}
type RebalanceLeg = {
  id: string;
  side: 'sell' | 'buy';
  input: RebalanceAsset;
  outputMint: string;
  amountUi: string;
  valueUsd: number;
  label: string;
  reason: string;
  currentValueUsd: number;
  targetValueUsd: number;
  targetWeightPct: number;
};
const SOLANA_SEND_FEE_RESERVE_SOL = 0.00001;
const SOLANA_TOKEN_SEND_RESERVE_SOL = 0.0021;

type SwapOutputOption = {
  mint: string;
  symbol: string;
  name?: string;
  logoUri?: string;
  assetClass?: 'stock' | 'crypto';
  priceUsd?: number;
};
const SOLANA_LOGO_URL =
  'https://media.solana-cdn.com/image/width=100/https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/solana/info/logo.png';
const GRAPE_LOGO_URL = chrome.runtime.getURL('icons/grape_logo_white.png');
const ASSET_CACHE_STORAGE_KEY = 'grape:asset-cache';
type AssetValueCache = Record<string, { cachedAt: number; data: WalletAssetsResponse }>;
const REBALANCE_ADDON_STORAGE_KEY = 'grape:experimental-rebalancer-enabled:v1';
const PRIVATE_BALANCE_ADDON_STORAGE_KEY = 'grape:private-balance-addon-enabled:v1';
const CHAIN_OPTIONS = [
  { id: 'solana', label: 'Solana', shortLabel: 'SOL', enabled: true },
  { id: 'sui', label: 'Sui', shortLabel: 'SUI', enabled: true },
  { id: 'monad', label: 'Monad', shortLabel: 'MON', enabled: true },
  { id: 'ethereum', label: 'Ethereum', shortLabel: 'ETH', enabled: true },
  { id: 'zcash', label: 'Zcash', shortLabel: 'ZEC', enabled: true }
] as const;
const DEFAULT_CHAIN_OPTIONS = CHAIN_OPTIONS.filter((chain) => chain.enabled && chain.id !== 'sui');
const SUI_NOTICE_KEY = 'grape:sui-sunset-dismissed:v1';
type DiscoverCategory = 'Spend & cash out' | 'All' | 'DeFi' | 'Staking' | 'Collectibles' | 'Governance' | 'Community' | 'Analytics' | 'Explorer' | 'Tools';
type DiscoverDapp = {
  name: string;
  description: string;
  category: Exclude<DiscoverCategory, 'All' | 'Spend & cash out'>;
  url: string;
  featured?: boolean;
};
type DiscoverFeedItem = {
  id: string;
  source: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: number;
};
type DiscoverFeedSource = {
  label: string;
  siteUrl: string;
  feedUrl: string;
};
const DISCOVER_FEED_SOURCES: Partial<Record<WalletStateResponse['wallet']['selectedChain'], DiscoverFeedSource[]>> = {
  solana: [
    { label: 'Solana News', siteUrl: 'https://solana.com/news', feedUrl: 'https://solana.com/news/rss.xml' },
    { label: 'Solana Developer Updates', siteUrl: 'https://solana.com/changelog', feedUrl: 'https://solana.com/changelog/rss.xml' }
  ],
  ethereum: [{ label: 'Ethereum Foundation', siteUrl: 'https://blog.ethereum.org', feedUrl: 'https://blog.ethereum.org/feed.xml' }],
  sui: [{ label: 'Sui', siteUrl: 'https://www.sui.io/blog', feedUrl: 'https://blog.sui.io/rss/' }],
  zcash: [{ label: 'Zcash Foundation', siteUrl: 'https://zfnd.org/blog/', feedUrl: 'https://zfnd.org/feed/' }]
};
const DISCOVER_FEED_CACHE_TTL_MS = 15 * 60 * 1_000;
const DISCOVER_FEED_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1_000;
const SOLANA_DISCOVER_DAPPS: DiscoverDapp[] = [
  { name: 'Grape Governance', description: 'Open the Grape DAO directly', category: 'Governance', url: 'https://www.governance.so/dao/By2sVGZXwfQq6rAiAM3rNPJ9iQfb5e2QhnF4YjJ4Bip', featured: true },
  { name: 'Roundtrip AI', description: 'Community-built travel app', category: 'Community', url: 'https://round-trip.ai.studio/', featured: true },
  { name: 'Jupiter', description: 'Swap, trade, and earn', category: 'DeFi', url: 'https://jup.ag', featured: true },
  { name: 'Kamino', description: 'Borrow, lend, and provide liquidity', category: 'DeFi', url: 'https://app.kamino.finance', featured: true },
  { name: 'Sanctum', description: 'Explore Solana liquid staking', category: 'Staking', url: 'https://app.sanctum.so', featured: true },
  { name: 'Tensor', description: 'Trade Solana collectibles', category: 'Collectibles', url: 'https://www.tensor.trade', featured: true },
  { name: 'Raydium', description: 'Swap and provide on-chain liquidity', category: 'DeFi', url: 'https://raydium.io/swap' },
  { name: 'Orca', description: 'Trade tokens and explore liquidity pools', category: 'DeFi', url: 'https://www.orca.so' },
  { name: 'Drift', description: 'Trade spot and perpetual markets', category: 'DeFi', url: 'https://app.drift.trade' },
  { name: 'Meteora', description: 'Dynamic liquidity pools and vaults', category: 'DeFi', url: 'https://app.meteora.ag' },
  { name: 'marginfi', description: 'Lend and borrow Solana assets', category: 'DeFi', url: 'https://app.marginfi.com' },
  { name: 'Marinade', description: 'Native and liquid SOL staking', category: 'Staking', url: 'https://marinade.finance/app' },
  { name: 'Jito', description: 'Stake SOL and explore JitoSOL', category: 'Staking', url: 'https://www.jito.network/staking' },
  { name: 'Magic Eden', description: 'Discover and trade collectibles', category: 'Collectibles', url: 'https://magiceden.us' },
  { name: 'Metaplex', description: 'Create and manage digital assets', category: 'Collectibles', url: 'https://www.metaplex.com' },
  { name: 'Birdeye', description: 'Token charts and market analytics', category: 'Analytics', url: 'https://birdeye.so' },
  { name: 'Solscan', description: 'Explore accounts and transactions', category: 'Explorer', url: 'https://solscan.io' },
  { name: 'SolanaFM', description: 'Human-readable Solana explorer', category: 'Explorer', url: 'https://solana.fm' },
  { name: 'Squads', description: 'Manage assets with a multisig', category: 'Tools', url: 'https://v4.squads.so' },
  { name: 'Verification', description: 'Manage verified identities', category: 'Community', url: 'https://verification.governance.so' },
  { name: 'Access', description: 'Open token-gated communities', category: 'Community', url: 'https://access.governance.so' },
  { name: 'Reputation', description: 'Explore community reputation', category: 'Community', url: OG_REPUTATION_DISCOVERY_URL }
];

const SOLANA_SWAP_FEE_ESTIMATE_SOL = 0.00001;
const SUI_DISCOVER_DAPPS: DiscoverDapp[] = [
  { name: 'Cetus', description: 'Swap and provide concentrated liquidity', category: 'DeFi', url: 'https://app.cetus.zone', featured: true },
  { name: 'NAVI Protocol', description: 'Lend, borrow, and manage Sui assets', category: 'DeFi', url: 'https://app.naviprotocol.io', featured: true },
  { name: 'Suilend', description: 'Lending and liquid staking on Sui', category: 'DeFi', url: 'https://app.suilend.fi', featured: true },
  { name: 'Bluefin', description: 'Trade spot and perpetual markets', category: 'DeFi', url: 'https://trade.bluefin.io', featured: true },
  { name: 'Scallop', description: 'Lend, borrow, swap, and bridge', category: 'DeFi', url: 'https://app.scallop.io' },
  { name: 'Aftermath', description: 'Trade, stake, and bridge Sui assets', category: 'DeFi', url: 'https://aftermath.finance' },
  { name: 'Turbos', description: 'Swap and explore Sui liquidity pools', category: 'DeFi', url: 'https://app.turbos.finance' },
  { name: 'SuiNS', description: 'Names and identity for the Sui ecosystem', category: 'Community', url: 'https://suins.io' },
  { name: 'SuiVision', description: 'Explore Sui accounts and transactions', category: 'Explorer', url: 'https://suivision.xyz' },
  { name: 'Sui Explorer', description: 'Official Sui network explorer', category: 'Explorer', url: 'https://suiscan.xyz' },
  { name: 'Sui Ecosystem', description: 'Discover more apps built on Sui', category: 'Tools', url: 'https://www.sui.io/ecosystem' }
];
const MONAD_DISCOVER_DAPPS: DiscoverDapp[] = [
  { name: 'Monad App Hub', description: 'Official directory of apps on Monad', category: 'Tools', url: 'https://app.monad.xyz', featured: true },
  { name: 'Kuru', description: 'Trade on Monad’s on-chain order book', category: 'DeFi', url: 'https://app.kuru.io', featured: true },
  { name: 'Uniswap', description: 'Swap tokens and provide liquidity', category: 'DeFi', url: 'https://app.uniswap.org', featured: true },
  { name: 'PancakeSwap', description: 'Trade and provide liquidity on Monad', category: 'DeFi', url: 'https://pancakeswap.finance', featured: true },
  { name: 'LFJ', description: 'Trade and explore Monad liquidity pools', category: 'DeFi', url: 'https://lfj.gg/monad' },
  { name: 'aPriori', description: 'Liquid staking and MEV infrastructure', category: 'Staking', url: 'https://stake.apr.io' },
  { name: 'Magma', description: 'Liquid staking for the Monad ecosystem', category: 'Staking', url: 'https://www.magmastaking.xyz' },
  { name: 'Curvance', description: 'Lending and capital-efficient DeFi', category: 'DeFi', url: 'https://app.curvance.com' },
  { name: 'Nad.fun', description: 'Discover and launch Monad community tokens', category: 'Community', url: 'https://nad.fun' },
  { name: 'Monadscan', description: 'Explore Monad accounts and transactions', category: 'Explorer', url: 'https://monadscan.com' },
  { name: 'MonadVision', description: 'Analytics and block explorer for Monad', category: 'Explorer', url: 'https://monadvision.com' }
];
const ETHEREUM_DISCOVER_DAPPS: DiscoverDapp[] = [
  { name: 'Uniswap', description: 'Swap tokens and provide liquidity', category: 'DeFi', url: 'https://app.uniswap.org', featured: true },
  { name: 'Aave', description: 'Lend and borrow Ethereum assets', category: 'DeFi', url: 'https://app.aave.com', featured: true },
  { name: 'Lido', description: 'Liquid staking for Ethereum', category: 'Staking', url: 'https://stake.lido.fi', featured: true },
  { name: 'Safe', description: 'Manage assets with a smart multisig', category: 'Tools', url: 'https://app.safe.global', featured: true },
  { name: 'Curve', description: 'Trade stablecoins and provide liquidity', category: 'DeFi', url: 'https://curve.finance' },
  { name: 'CoW Swap', description: 'Trade with intent-based execution', category: 'DeFi', url: 'https://swap.cow.fi' },
  { name: '1inch', description: 'Aggregate liquidity across exchanges', category: 'DeFi', url: 'https://app.1inch.io' },
  { name: 'OpenSea', description: 'Discover and trade collectibles', category: 'Collectibles', url: 'https://opensea.io' },
  { name: 'ENS', description: 'Manage Ethereum names and identity', category: 'Community', url: 'https://app.ens.domains' },
  { name: 'Snapshot', description: 'Create and participate in governance', category: 'Governance', url: 'https://snapshot.box' },
  { name: 'Across', description: 'Bridge assets across Ethereum networks', category: 'Tools', url: 'https://app.across.to' },
  { name: 'Etherscan', description: 'Explore Ethereum accounts and transactions', category: 'Explorer', url: 'https://etherscan.io' }
];
const DISCOVER_DAPPS_BY_CHAIN: Record<WalletStateResponse['wallet']['selectedChain'], DiscoverDapp[]> = {
  solana: SOLANA_DISCOVER_DAPPS,
  sui: SUI_DISCOVER_DAPPS,
  monad: MONAD_DISCOVER_DAPPS,
  ethereum: ETHEREUM_DISCOVER_DAPPS,
  zcash: [...ZCASH_DISCOVER_APPS]
};
const DISCOVER_CATEGORIES: DiscoverCategory[] = ['All', 'DeFi', 'Staking', 'Collectibles', 'Governance', 'Community', 'Analytics', 'Explorer', 'Tools', 'Spend & cash out'];

function parseDiscoverFeed(xml: string, source: DiscoverFeedSource): DiscoverFeedItem[] {
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  if (document.querySelector('parsererror')) throw new Error('Invalid discovery feed');
  const nodes = [...document.querySelectorAll('item, entry')];

  return nodes.slice(0, 10).flatMap((node, index) => {
    const title = node.querySelector('title')?.textContent?.trim() ?? '';
    const linkNode = node.querySelector('link');
    const link = linkNode?.getAttribute('href')?.trim() || linkNode?.textContent?.trim() || '';
    if (!title || !link) return [];
    let url: URL;
    try { url = new URL(link, source.siteUrl); } catch { return []; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return [];
    const rawSummary = node.querySelector('description, summary, content')?.textContent ?? '';
    const summaryDocument = new DOMParser().parseFromString(`<body>${rawSummary}</body>`, 'text/html');
    const summary = (summaryDocument.body.textContent ?? '').replace(/\s+/g, ' ').trim();
    const publishedText = node.querySelector('pubDate, published, updated')?.textContent?.trim() ?? '';
    const publishedAt = Date.parse(publishedText);

    return [{
      id: `${source.label}-${link}-${index}`,
      source: source.label,
      title,
      summary: summary.slice(0, 240),
      url: url.toString(),
      publishedAt: Number.isFinite(publishedAt) ? publishedAt : 0
    }];
  });
}

function formatFeedAge(publishedAt: number): string {
  if (!publishedAt) return 'Date unavailable';
  const elapsedMinutes = Math.max(1, Math.floor((Date.now() - publishedAt) / 60_000));
  if (elapsedMinutes < 60) return `${elapsedMinutes}m`;
  const hours = Math.floor(elapsedMinutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Date(publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getSelectedWalletIdForChain(
  wallet: WalletStateResponse['wallet'],
  chain: WalletStateResponse['wallet']['selectedChain']
): string | undefined {
  return wallet.selectedWalletIds[chain] ?? (chain === 'solana' ? wallet.selectedWalletId : undefined);
}

function parseInitialView(): PopupView {
  const nextView = new URLSearchParams(window.location.search).get('view');
  if (nextView === 'discover' || nextView === 'send' || nextView === 'receive' || nextView === 'settings' || nextView === 'security') {
    return nextView;
  }
  if (nextView === 'swap' || nextView === 'bridge') {
    return nextView;
  }
  return 'home';
}

function parseInitialAssetId(): string {
  const asset = new URLSearchParams(window.location.search).get('asset');
  return asset?.trim() ? asset : 'sol';
}

function WalletSplash(props: { title: string; status: string; error?: boolean; onRetry?: () => void }) {
  return (
    <div className="wallet-splash-shell">
      <div className="wallet-splash-card">
        <div className="wallet-splash-halo wallet-splash-halo-primary" aria-hidden="true" />
        <div className="wallet-splash-halo wallet-splash-halo-secondary" aria-hidden="true" />
        <div className="wallet-splash-logo-orb">
          <img className="wallet-splash-logo" src={GRAPE_LOGO_URL} alt="Grape" />
        </div>
        <div className="wallet-splash-copy">
          <span className="wallet-splash-eyebrow">Grape Wallet</span>
          <h1 className="wallet-splash-title">{props.title}</h1>
          <p className="wallet-splash-status">{props.status}</p>
        </div>
        {props.error ? (
          <Button className="button-block" onClick={props.onRetry}>Try again</Button>
        ) : (
          <div className="wallet-splash-progress" aria-hidden="true">
            <div className="wallet-splash-progress-bar" />
          </div>
        )}
      </div>
    </div>
  );
}

function buildWalletPagePath(view: PopupView, selectedAssetId: string): string {
  const params = new URLSearchParams();
  if (view !== 'home') {
    params.set('view', view);
  }
  if (view === 'send' && selectedAssetId && selectedAssetId !== 'sol') {
    params.set('asset', selectedAssetId);
  }
  const query = params.toString();
  return `wallet.html${query ? `?${query}` : ''}`;
}

function buildAssetCacheKey(state: WalletStateResponse | null): string | null {
  if (!state?.activeWallet?.id || !state.activeAccount?.publicKey) {
    return null;
  }

  return `${state.activeWallet.id}:${state.wallet.selectedNetwork}:${state.activeAccount.publicKey}`;
}

function formatLamports(lamports: number | null): string {
  if (lamports === null) {
    return 'Unavailable';
  }
  return `${(lamports / 1_000_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  })} SOL`;
}

function formatUsd(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value >= 100 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(value);
}

function maskSensitiveValue(value: string | null | undefined, privacyMode: boolean, masked = '***'): string {
  if (privacyMode) {
    return masked;
  }

  return value ?? masked;
}

function formatUnitPrice(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  const maximumFractionDigits = value >= 1 ? 2 : value >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value >= 1 ? 2 : 0,
    maximumFractionDigits
  }).format(value);
}

function formatCompactUsd(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Unavailable';
  const absoluteValue = Math.abs(value);
  const units = [
    { threshold: 1_000_000_000_000, suffix: 'T' },
    { threshold: 1_000_000_000, suffix: 'B' },
    { threshold: 1_000_000, suffix: 'M' },
    { threshold: 1_000, suffix: 'K' }
  ];
  const unit = units.find((candidate) => absoluteValue >= candidate.threshold);
  if (!unit) {
    return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
  const compactValue = value / unit.threshold;
  return `$${compactValue.toFixed(1).replace(/\.0$/, '')}${unit.suffix}`;
}

function formatAddress(address: string | undefined): string {
  if (!address) {
    return 'Unknown';
  }
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function formatRecipientSummary(recipient: string): string {
  return recipient.includes('.') ? recipient : formatAddress(recipient);
}

function normalizeScannedRecipientInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) {
    return '';
  }

  const compact = trimmed.replace(/\s+/g, '');
  const schemeMatch = compact.match(/^([a-z0-9+.-]+):(.*)$/i);
  if (!schemeMatch) {
    return compact;
  }

  const [, scheme, remainder] = schemeMatch;
  const normalizedScheme = scheme.toLowerCase();
  if (!['solana', 'ethereum', 'evm', 'monad', 'sui'].includes(normalizedScheme)) {
    return compact;
  }

  const withoutSlashes = remainder.replace(/^\/\//, '').replace(/^\/+/, '');
  const address = withoutSlashes.split(/[/?#]/)[0]?.trim();
  return address || compact;
}

function sanitizeDecimalInput(value: string, maxDecimals: number): string {
  const safeDecimals = Number.isFinite(maxDecimals) ? Math.max(0, Math.floor(maxDecimals)) : 0;
  const digitsAndDots = value.replace(/[^\d.]/g, '');
  if (!digitsAndDots) {
    return '';
  }

  const firstDotIndex = digitsAndDots.indexOf('.');
  const hasDot = firstDotIndex !== -1;
  const normalized = hasDot
    ? `${digitsAndDots.slice(0, firstDotIndex)}.${digitsAndDots.slice(firstDotIndex + 1).replace(/\./g, '')}`
    : digitsAndDots.replace(/\./g, '');
  let [wholePart = '', fractionPart = ''] = normalized.split('.');
  wholePart = wholePart.replace(/^0+(?=\d)/, '');

  if (!hasDot) {
    return wholePart;
  }

  if (safeDecimals === 0) {
    return wholePart || '0';
  }

  fractionPart = fractionPart.slice(0, safeDecimals);
  return `${wholePart || '0'}.${fractionPart}`;
}

function normalizeDecimalInputForSubmit(value: string, maxDecimals: number): string {
  return sanitizeDecimalInput(value, maxDecimals).replace(/\.$/, '');
}

function formatSwapAmountInput(amount: number, maxDecimals: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }

  const safeDecimals = Number.isFinite(maxDecimals) ? Math.max(0, Math.floor(maxDecimals)) : 0;
  const precision = Math.min(safeDecimals, amount >= 1_000 ? 2 : amount >= 1 ? 6 : 9);
  return amount.toFixed(precision).replace(/\.?0+$/, '');
}

function getSwapAssetDecimals(asset: AssetOption | null | undefined): number {
  if (!asset) {
    return 9;
  }

  return asset.asset.kind === 'spl-token' ? asset.asset.decimals : 9;
}

function formatWholeNumberString(value: string | null | undefined): string {
  if (!value) {
    return '0';
  }
  try {
    return BigInt(value).toLocaleString();
  } catch {
    return value;
  }
}

function formatDecimalAmountString(value: string | null | undefined): string {
  if (!value) return '0';
  const match = value.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) return value;
  const [, sign, whole, fraction] = match;
  const groupedWhole = BigInt(whole).toLocaleString();
  return `${sign}${groupedWhole}${fraction ? `.${fraction}` : ''}`;
}

function formatGovernanceVotingPowerType(
  type: WalletGovernanceResponse['proposals'][number]['votingPowerType']
): string {
  switch (type) {
    case 'community':
      return 'Community';
    case 'council':
      return 'Council';
    case 'delegated-community':
      return 'Delegated Community';
    case 'delegated-council':
      return 'Delegated Council';
    default:
      return 'Unknown';
  }
}

function buildGovernanceProposalUrl(daoId: string, proposalId: string): string {
  return `https://governance.so/proposal/${daoId}/${proposalId}`;
}

function buildGovernanceDaoUrl(daoId: string): string {
  return `https://www.governance.so/dao/${daoId}`;
}

function formatGovernanceVoteSourceLabel(
  source: WalletGovernanceResponse['proposals'][number]['voteSources'][number]
): string {
  return source.isDelegate
    ? `delegated power from ${formatAddress(source.governingTokenOwner)}`
    : 'your voting power';
}

type GovernanceVoteSourceSummary = {
  directAvailable: number;
  directVoted: number;
  delegatedAvailable: number;
  delegatedVoted: number;
  availableCount: number;
  votedCount: number;
};

function summarizeGovernanceVoteSources(
  voteSources: WalletGovernanceResponse['proposals'][number]['voteSources']
): GovernanceVoteSourceSummary {
  return voteSources.reduce<GovernanceVoteSourceSummary>(
    (summary, source) => {
      const votedKey = source.isDelegate ? 'delegatedVoted' : 'directVoted';
      const availableKey = source.isDelegate ? 'delegatedAvailable' : 'directAvailable';
      if (source.hasVoted) {
        summary[votedKey] += 1;
        summary.votedCount += 1;
      } else {
        summary[availableKey] += 1;
        summary.availableCount += 1;
      }
      return summary;
    },
    {
      directAvailable: 0,
      directVoted: 0,
      delegatedAvailable: 0,
      delegatedVoted: 0,
      availableCount: 0,
      votedCount: 0
    }
  );
}

function formatVoteSourceCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function getGovernanceVoteActionNote(summary: GovernanceVoteSourceSummary): string | null {
  if (summary.votedCount === 0 || summary.availableCount === 0) {
    return null;
  }
  if (summary.directVoted > 0 && summary.delegatedAvailable > 0 && summary.directAvailable === 0) {
    return `Vote with ${formatVoteSourceCount(summary.delegatedAvailable, 'remaining delegated vote')}.`;
  }
  if (summary.delegatedVoted > 0 && summary.directAvailable > 0 && summary.delegatedAvailable === 0) {
    return 'Vote with your wallet. Delegated votes are already recorded.';
  }
  return `Vote with ${formatVoteSourceCount(summary.availableCount, 'remaining vote source')}.`;
}

function formatRelativeTimeFromNow(targetUnixSeconds: number, nowUnixSeconds = Math.floor(Date.now() / 1000)): string {
  const deltaSeconds = Math.trunc(targetUnixSeconds - nowUnixSeconds);
  const absSeconds = Math.abs(deltaSeconds);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

  if (absSeconds < 60) {
    return rtf.format(deltaSeconds, 'second');
  }
  if (absSeconds < 3600) {
    return rtf.format(Math.trunc(deltaSeconds / 60), 'minute');
  }
  if (absSeconds < 86400) {
    return rtf.format(Math.trunc(deltaSeconds / 3600), 'hour');
  }
  if (absSeconds < 604800) {
    return rtf.format(Math.trunc(deltaSeconds / 86400), 'day');
  }
  return rtf.format(Math.trunc(deltaSeconds / 604800), 'week');
}

function getGovernanceProposalTimeMeta(
  proposal: WalletGovernanceResponse['proposals'][number],
  nowUnixSeconds = Math.floor(Date.now() / 1000)
): {
  badgeLabel: string;
  badgeTone: 'neutral' | 'warning' | 'success';
  metaText: string | null;
  noteText: string | null;
  votingWindowOpen: boolean;
} {
  const voteSourceSummary = summarizeGovernanceVoteSources(proposal.voteSources ?? []);
  const hasRemainingVotes = voteSourceSummary.availableCount > 0;
  const hasAnyVotes = voteSourceSummary.votedCount > 0;

  if (!proposal.votingEndsAt) {
    return {
      badgeLabel: hasRemainingVotes ? (hasAnyVotes ? 'Partially voted' : 'Vote now') : hasAnyVotes ? 'Voted' : proposal.state,
      badgeTone: hasRemainingVotes ? (hasAnyVotes ? 'warning' : 'success') : hasAnyVotes ? 'success' : 'neutral',
      metaText: null,
      noteText: null,
      votingWindowOpen: true
    };
  }

  const votingWindowOpen = proposal.votingEndsAt > nowUnixSeconds;
  const relativeTime = formatRelativeTimeFromNow(proposal.votingEndsAt, nowUnixSeconds);

  if (votingWindowOpen) {
    return {
      badgeLabel: hasRemainingVotes ? (hasAnyVotes ? 'Partially voted' : 'Vote now') : hasAnyVotes ? 'Voted' : proposal.state,
      badgeTone: hasRemainingVotes ? (hasAnyVotes ? 'warning' : 'success') : hasAnyVotes ? 'success' : 'neutral',
      metaText: `Ending ${relativeTime}`,
      noteText: null,
      votingWindowOpen
    };
  }

  if (proposal.stateCode === 2) {
    return {
      badgeLabel: 'Finalizing',
      badgeTone: 'warning',
      metaText: `Ended ${relativeTime}`,
      noteText: 'Voting has ended. This proposal is awaiting on-chain finalization.',
      votingWindowOpen
    };
  }

  return {
    badgeLabel: proposal.state === 'Completed' || proposal.state === 'Executing' ? proposal.state : 'Ended',
    badgeTone: 'neutral',
    metaText: `Ended ${relativeTime}`,
    noteText: null,
    votingWindowOpen
  };
}

function formatVotingPower(rawAmount: bigint, decimals: number): string {
  const amount = Number(rawAmount) / 10 ** decimals;
  for (const [scale, suffix] of [[1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']] as const) {
    if (Math.abs(amount) >= scale * 0.99995) return `${Number((amount / scale).toFixed(1))}${suffix}`;
  }
  if (amount > 0 && amount < 0.01) return '<0.01';
  return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function buildOgReputationSpaceUrl(daoId: string): string {
  return `https://reputation.governance.so/dao/${daoId}`;
}

function buildVerificationSpaceUrl(daoId: string): string {
  return `https://verification.governance.so/?daoId=${encodeURIComponent(daoId)}`;
}

function formatVerificationPlatform(platform: WalletVerificationResponse['identities'][number]['platform']): string {
  switch (platform) {
    case 'discord':
      return 'Discord';
    case 'telegram':
      return 'Telegram';
    case 'twitter':
      return 'Twitter';
    case 'email':
      return 'Email';
    default:
      return 'Unknown';
  }
}

function formatWalletSourceLabel(
  source: WalletStateResponse['activeWallet'] extends { source?: infer T } ? T : string,
  signerKind?: 'software' | 'watch-only' | 'ledger'
): string {
  if (signerKind === 'watch-only' || source === 'watch-only') {
    return 'Watch-only wallet';
  }
  if (signerKind === 'ledger' || source === 'ledger') {
    return 'Ledger hardware wallet';
  }

  switch (source) {
    case 'imported-mnemonic':
      return 'Imported recovery phrase';
    case 'imported-private-key':
      return 'Imported private key';
    case 'created':
    default:
      return 'Created in Grape';
  }
}

function getWalletSourceBadge(
  source: WalletStateResponse['activeWallet'] extends { source?: infer T } ? T : string,
  signerKind?: 'software' | 'watch-only' | 'ledger'
): { label: string; tone: 'created' | 'imported' | 'watch' | 'hardware'; icon: ReactNode } {
  if (signerKind === 'watch-only' || source === 'watch-only') {
    return {
      label: 'Watch-only wallet',
      tone: 'watch',
      icon: <Eye size={11} />
    };
  }
  if (signerKind === 'ledger' || source === 'ledger') {
    return {
      label: 'Ledger hardware wallet',
      tone: 'hardware',
      icon: <Fingerprint size={11} />
    };
  }

  if (source === 'imported-mnemonic' || source === 'imported-private-key') {
    return {
      label: formatWalletSourceLabel(source, signerKind),
      tone: 'imported',
      icon: <ArrowLeft size={11} />
    };
  }

  return {
    label: 'Created in Grape',
    tone: 'created',
    icon: <Check size={11} />
  };
}

function getWalletGroupKey(
  source: WalletStateResponse['activeWallet'] extends { source?: infer T } ? T : string,
  signerKind?: 'software' | 'watch-only' | 'ledger'
): 'hardware' | 'imported' | 'created' | 'watch' {
  if (signerKind === 'ledger' || source === 'ledger') {
    return 'hardware';
  }

  if (signerKind === 'watch-only' || source === 'watch-only') {
    return 'watch';
  }

  if (source === 'imported-mnemonic' || source === 'imported-private-key') {
    return 'imported';
  }

  return 'created';
}

function buildExplorerUrl(address: string, network: 'mainnet-beta' | 'devnet'): string {
  const cluster = network === 'devnet' ? '?cluster=devnet' : '';
  return `https://explorer.solana.com/address/${address}${cluster}`;
}

function buildTransactionExplorerUrl(signature: string, network: 'mainnet-beta' | 'devnet'): string {
  const cluster = network === 'devnet' ? '?cluster=devnet' : '';
  return `https://explorer.solana.com/tx/${signature}${cluster}`;
}

function formatBoolean(value: boolean | null | undefined): string {
  if (value == null) {
    return 'Unavailable';
  }
  return value ? 'Yes' : 'No';
}

function formatTokenAmount(token: TokenHolding): string {
  const numeric = Number(token.amount);
  if (Number.isFinite(numeric)) {
    const absolute = Math.abs(numeric);
    if (absolute >= 1_000_000_000) {
      return `${(numeric / 1_000_000_000).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      })}B`;
    }
    if (absolute >= 1_000_000) {
      return `${(numeric / 1_000_000).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      })}M`;
    }

    const maximumFractionDigits =
      absolute >= 1
        ? 2
        : absolute >= 0.01
          ? 4
          : absolute >= 0.0001
            ? 6
            : Math.min(Math.max(token.decimals, 8), 12);
    return numeric.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits
    });
  }
  return token.amount;
}

function formatPercent(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function formatSolAmountFromLamports(lamports: number): string {
  return (lamports / 1_000_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6
  });
}

function formatBaseUnitAmount(amount: number | null, decimals = 9, symbol?: string): string {
  if (amount === null || !Number.isFinite(amount)) {
    return 'Unavailable';
  }

  const divisor = 10 ** decimals;
  const normalized = amount / divisor;
  const formatted = normalized.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  });
  return symbol ? `${formatted} ${symbol}` : formatted;
}

function formatNetworkLabel(chain: WalletStateResponse['wallet']['selectedChain'], network: 'mainnet-beta' | 'devnet'): string {
  if (chain === 'sui') {
    return network === 'devnet' ? 'devnet' : 'mainnet';
  }
  if (chain === 'monad') {
    return network === 'devnet' ? 'testnet' : 'mainnet';
  }
  if (chain === 'ethereum') {
    return network === 'devnet' ? 'sepolia' : 'mainnet';
  }
  if (chain === 'zcash') {
    return network === 'devnet' ? 'testnet' : 'mainnet';
  }

  return network;
}

function formatActivityType(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatActivityFee(value: number | null): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  if (value < 0.001) {
    return `${value.toFixed(6)} SOL`;
  }

  return `${value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  })} SOL`;
}

function formatActivityTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  }).format(timestamp);
}

function formatActivityDayLabel(timestamp: number): string {
  const now = new Date();
  const date = new Date(timestamp);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayDiff = Math.round((today - target) / 86_400_000);

  if (dayDiff === 0) {
    return 'Today';
  }

  if (dayDiff === 1) {
    return 'Yesterday';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric'
  }).format(timestamp);
}

function groupActivityByDay(items: WalletActivityItem[]) {
  const groups: Array<{ label: string; items: WalletActivityItem[] }> = [];
  const grouped = new Map<string, WalletActivityItem[]>();

  items.forEach((item) => {
    const label = formatActivityDayLabel(item.timestamp);
    const existing = grouped.get(label);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(label, [item]);
    }
  });

  for (const [label, groupItems] of grouped.entries()) {
    groups.push({ label, items: groupItems });
  }

  return groups;
}

function SolanaMark() {
  return (
    <span className="solana-mark" aria-hidden="true">
      <span className="solana-mark-bar solana-mark-bar-top" />
      <span className="solana-mark-bar solana-mark-bar-middle" />
      <span className="solana-mark-bar solana-mark-bar-bottom" />
    </span>
  );
}

function XBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="brand-icon">
      <path
        fill="currentColor"
        d="M17.9 3H21l-6.77 7.74L22 21h-6.1l-4.77-6.23L5.67 21H2.56l7.23-8.27L2.37 3h6.25l4.31 5.69zM16.8 19.1h1.72L7.7 4.8H5.86z"
      />
    </svg>
  );
}

function DiscordBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="brand-icon">
      <path
        fill="currentColor"
        d="M18.6 5.4A14.5 14.5 0 0 0 15 4.3l-.4.8a13 13 0 0 0-5.2 0l-.4-.8A14.5 14.5 0 0 0 5.4 5.4C3.2 8.5 2.6 11.5 2.9 14.5a14.1 14.1 0 0 0 4.4 2.2l1.1-1.4c-.6-.2-1.1-.5-1.6-.8l.4-.3a10.4 10.4 0 0 0 9.6 0l.4.3c-.5.3-1 .6-1.6.8l1.1 1.4a14.1 14.1 0 0 0 4.4-2.2c.4-3.5-.5-6.5-2.5-9.1M9.5 12.9c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6m5 0c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6"
      />
    </svg>
  );
}

function TokenAvatar(props: { token: Pick<TokenHolding, 'symbol' | 'logoUri'>; fallbackLabel?: string; sol?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (props.sol && !imageFailed) {
    return (
      <div className="token-avatar token-avatar-sol">
        <img
          className="token-avatar-image"
          src={SOLANA_LOGO_URL}
          alt="Solana"
          onError={() => setImageFailed(true)}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  if (props.sol) {
    return (
      <div className="token-avatar token-avatar-sol">
        <SolanaMark />
      </div>
    );
  }

  if (props.token.logoUri && !imageFailed) {
    return (
      <div className={`token-avatar ${props.sol ? 'token-avatar-sol' : ''}`.trim()}>
        <img
          className="token-avatar-image"
          src={props.token.logoUri}
          alt={props.token.symbol ?? props.fallbackLabel ?? 'Token'}
          onError={() => setImageFailed(true)}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return <div className="token-avatar">{props.fallbackLabel ?? props.token.symbol?.slice(0, 1) ?? 'T'}</div>;
}

function TokenPriceChart(props: {
  history: TokenPriceHistoryPoint[];
  symbol?: string;
  currentPrice?: number | null;
  marketData?: TokenDetailsResponse['marketData'];
}) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const points = props.history.slice(-range);

  if (points.length < 2) {
    return (
      <Card title="Price activity" className="price-chart-card">
        <div className="price-chart-empty">
          <span className="muted">Historical pricing isn’t available for this token yet.</span>
        </div>
      </Card>
    );
  }

  const width = 320;
  const height = 132;
  const padding = 6;
  const prices = points.map((point) => point.priceUsd);
  const minimum = Math.min(...prices);
  const maximum = Math.max(...prices);
  const spread = maximum - minimum || Math.max(maximum * 0.02, 0.000001);
  const chartPoints = points
    .map((point, index) => {
      const x = padding + (index / (points.length - 1)) * (width - padding * 2);
      const y = padding + ((maximum - point.priceUsd) / spread) * (height - padding * 2);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
  const firstPrice = points[0].priceUsd;
  const lastPrice = points[points.length - 1].priceUsd;
  const change = firstPrice > 0 ? ((lastPrice - firstPrice) / firstPrice) * 100 : null;
  const positive = change === null || change >= 0;
  const currentPrice = props.currentPrice ?? lastPrice;

  return (
    <Card className={`price-chart-card ${positive ? 'positive' : 'negative'}`.trim()}>
      <div className="price-chart-header">
        <div>
          <div className="muted price-chart-eyebrow">Price activity</div>
          <div className="price-chart-value">{formatUnitPrice(currentPrice) ?? 'Unavailable'}</div>
          <div className={`token-change ${positive ? 'positive' : 'negative'}`}>
            {change === null ? '—' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`} · {range}D
          </div>
        </div>
        <div className="price-chart-ranges" aria-label="Price chart range">
          {([7, 30, 90] as const).map((option) => (
            <button
              type="button"
              key={option}
              className={range === option ? 'active' : ''}
              onClick={() => setRange(option)}
              aria-pressed={range === option}
            >
              {option}D
            </button>
          ))}
        </div>
      </div>
      <svg
        className="price-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${props.symbol ?? 'Token'} price over the last ${range} days`}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="token-price-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${padding},${height} ${chartPoints} ${width - padding},${height}`} fill="url(#token-price-fill)" />
        <polyline points={chartPoints} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="price-chart-dates muted">
        <span>{new Date(points[0].timestamp * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
        <span>{new Date(points[points.length - 1].timestamp * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      </div>
      {props.marketData ? (
        <div className="asset-market-data">
          <div><span>Market cap</span><strong>{formatCompactUsd(props.marketData.marketCapUsd)}</strong></div>
          <div><span>24h volume</span><strong>{formatCompactUsd(props.marketData.volume24hUsd)}</strong></div>
          <div><span>Liquidity</span><strong>{formatCompactUsd(props.marketData.liquidityUsd)}</strong></div>
        </div>
      ) : null}
    </Card>
  );
}

function TokenRow(props: { token: TokenHolding; onSelect?: () => void; privacyMode?: boolean }) {
  const changeLabel = formatPercent(props.token.priceChange24h);
  const valueLabel = formatUsd(props.token.valueUsd);
  const quantityLabel = `${formatTokenAmount(props.token)}${props.token.symbol ? ` ${props.token.symbol}` : ''}`;
  const primaryLabel = props.token.name ?? props.token.symbol ?? formatAddress(props.token.mint);
  const tokenQuantity = Number(props.token.amount);
  const derivedUnitPrice =
    props.token.priceUsd ??
    (typeof props.token.valueUsd === 'number' && Number.isFinite(tokenQuantity) && tokenQuantity > 0
      ? props.token.valueUsd / tokenQuantity
      : null);
  const unitPriceLabel = formatUnitPrice(derivedUnitPrice);
  const subtitleParts = [
    unitPriceLabel ? unitPriceLabel : props.token.symbol && props.token.symbol !== primaryLabel ? props.token.symbol : null
  ].filter((value, index, values): value is string => !!value && values.indexOf(value) === index);
  const secondaryLabel = subtitleParts.join(' • ');

  const content = (
    <div className="token-item token-item-interactive">
      <div className="token-leading">
        <TokenAvatar token={props.token} fallbackLabel={props.token.symbol?.slice(0, 1) ?? 'T'} />
        <div className="token-copy">
          <strong className="token-name" title={props.token.name ?? props.token.symbol ?? props.token.mint}>
            {primaryLabel}
          </strong>
          <span className="desktop-token-symbol">{props.token.symbol}</span>
          <div className="token-subline">
            {secondaryLabel ? <span className={`token-subtitle ${unitPriceLabel ? '' : 'mono'}`.trim()}>{secondaryLabel}</span> : null}
            {changeLabel ? (
              <span className={`token-change ${props.token.priceChange24h && props.token.priceChange24h < 0 ? 'negative' : 'positive'}`.trim()}>
                {changeLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <div className="desktop-token-market">
        <span>{unitPriceLabel ?? '—'}</span>
        {changeLabel ? <span className={`token-change ${(props.token.priceChange24h ?? 0) < 0 ? 'negative' : 'positive'}`}>{changeLabel}</span> : null}
      </div>
      <div className="token-amount-group">
        <div className="token-amount">{maskSensitiveValue(valueLabel ?? '-', !!props.privacyMode)}</div>
        <div className="token-subtitle token-amount-subtitle">{maskSensitiveValue(quantityLabel, !!props.privacyMode)}</div>
      </div>
    </div>
  );

  if (!props.onSelect) {
    return <div className="token-row-static">{content}</div>;
  }

  return (
    <button type="button" className="token-row-button" onClick={props.onSelect}>
      {content}
    </button>
  );
}

function AssetSkeletonRow() {
  return (
    <div className="token-item token-item-skeleton">
      <div className="token-leading">
        <div className="token-avatar skeleton-block skeleton-avatar" />
        <div className="token-copy">
          <div className="skeleton-block skeleton-line skeleton-line-title" />
          <div className="token-subline">
            <div className="skeleton-block skeleton-line skeleton-line-subtitle" />
          </div>
        </div>
      </div>
      <div className="token-amount-group">
        <div className="skeleton-block skeleton-line skeleton-line-value" />
        <div className="skeleton-block skeleton-line skeleton-line-subvalue" />
      </div>
    </div>
  );
}

function AssetPickerOptionRow(props: { option: AssetPickerDisplayOption; active?: boolean; onSelect?: () => void; privacyMode?: boolean }) {
  const content = (
    <>
      <div className="token-leading">
        <TokenAvatar
          token={{ symbol: props.option.symbol, logoUri: props.option.logoUri }}
          fallbackLabel={props.option.symbol.slice(0, 1)}
          sol={props.option.sol}
        />
        <div className="token-copy">
          <strong className="token-name">{props.option.name}</strong>
          <div className="token-subline">
            <span className="token-subtitle">{props.option.symbol}</span>
          </div>
        </div>
      </div>
      <div className="token-amount-group">
        <div className="token-amount">{maskSensitiveValue(props.option.balance, !!props.privacyMode)}</div>
      </div>
    </>
  );

  if (!props.onSelect) {
    return <div className="token-item send-asset-option-summary">{content}</div>;
  }

  return (
    <button
      type="button"
      className={`send-asset-option-button ${props.active ? 'active' : ''}`.trim()}
      onClick={props.onSelect}
    >
      <div className="token-item send-asset-option-row">{content}</div>
    </button>
  );
}

function SwapAssetSelectorSummary(props: { option: AssetPickerDisplayOption }) {
  return (
    <span className="swap-selector-summary">
      <TokenAvatar
        token={{ symbol: props.option.symbol, logoUri: props.option.logoUri }}
        fallbackLabel={props.option.symbol.slice(0, 1)}
        sol={props.option.sol}
      />
      <strong>{props.option.symbol}</strong>
    </span>
  );
}

function CollectibleCard(props: { item: CollectibleItem; onSelect: () => void; missionOwner?: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [props.item.imageUri]);
  const title = props.item.name ?? props.item.collectionName ?? 'Collectible';

  return (
    <button type="button" className="collectible-card collectible-card-button" onClick={props.onSelect}>
      <div className="collectible-cover">
        {props.item.imageUri && !imageFailed ? (
          <img
            onError={() => setImageFailed(true)}
            className="collectible-cover-image"
            src={props.item.imageUri}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="collectible-cover-fallback"><span>{title.slice(0, 1).toUpperCase()}</span><small>Artwork unavailable</small></div>
        )}
      </div>
      {props.missionOwner && (FOX_COLLECTIONS as readonly string[]).includes(props.item.collectionId ?? '') ? <FoxMissionBadge owner={props.missionOwner} mint={props.item.mint} revision={props.item} /> : null}
      <div className="collectible-copy">
        <strong className="collectible-name" title={title}>
          {title}
        </strong>
        <div className="collectible-meta">
          {props.item.collectionName ? <span>{props.item.collectionName}</span> : null}
          {props.item.collectionSymbol ?? props.item.symbol ? <span className="mono">{props.item.collectionSymbol ?? props.item.symbol}</span> : null}
        </div>
      </div>
    </button>
  );
}

function ActivityTypeIcon(props: { item: WalletActivityItem }) {
  const type = props.item.type.toLowerCase();

  if (type.includes('swap')) {
    return <ArrowLeftRight size={15} />;
  }

  if (type.includes('transfer') || type.includes('send')) {
    return props.item.actions.some((action) => action.type.toLowerCase().includes('receive')) ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />;
  }

  if (type.includes('stake') || type.includes('vote') || type.includes('governance')) {
    return <Landmark size={15} />;
  }

  if (type.includes('burn')) {
    return <Flame size={15} />;
  }

  return <Clock3 size={15} />;
}

function ActivityRow(props: {
  item: WalletActivityItem;
  owner: string;
  tokens: TokenHolding[];
  privacy: boolean;
  expanded: boolean;
  network: 'mainnet-beta' | 'devnet';
  onToggle: () => void;
}) {
  const statusLabel =
    props.item.status === 'success'
      ? 'Success'
      : props.item.status === 'failed'
        ? 'Failed'
        : 'Unknown';
  const feeLabel = formatActivityFee(props.item.feeSol);
  const transfers = props.item.actions.filter(action => /transfer|send|receive/i.test(action.type));
  const related = transfers.filter(action => action.sender === props.owner || action.recipient === props.owner);
  const rows = (related.length ? related : transfers).slice(0, 2).map(action => {
    const token = props.tokens.find(token => token.mint === action.mint);
    const native = /sol_transfer/i.test(action.type);
    const symbol = token?.symbol || action.asset || (native ? 'SOL' : null);
    const incoming = action.recipient === props.owner && action.sender !== props.owner;
    const outgoing = action.sender === props.owner && action.recipient !== props.owner;
    const value = Number(action.amount);
    const amount = action.amount == null ? null : Number.isFinite(value)
      ? (value > 0 && value < 0.01 ? '<0.01' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(value))
      : action.amount;
    return { action, token, native, symbol, incoming, outgoing, amount };
  });
  const primary = rows[0];
  const swapped = /swap/i.test(props.item.type);
  const title = swapped ? 'Swapped' : primary?.incoming ? 'Received' : primary?.outgoing ? 'Sent' : formatActivityType(props.item.type);
  const counterpart = primary?.incoming ? primary.action.sender : primary?.outgoing ? primary.action.recipient : null;
  const description = counterpart ? (primary?.incoming ? 'From: ' : 'To: ') + formatAddress(counterpart)
    : primary?.symbol || props.item.protocolName || props.item.description;

  return (
    <div
      className={`activity-row ${props.expanded ? 'expanded' : ''}`.trim()}
      onClick={props.onToggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          props.onToggle();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="activity-row-summary">
        <div className="activity-leading">
          <span className={`activity-icon activity-status-${props.item.status}`.trim()} aria-hidden="true">
            {primary?.symbol ? <TokenAvatar token={{ symbol: primary.symbol, logoUri: primary.token?.logoUri }} sol={primary.native} /> : <ActivityTypeIcon item={props.item} />}
          </span>
          <div className="activity-copy">
            <strong className="activity-title">{title}</strong>
            <span className="activity-description">{description}</span>
          </div>
        </div>
        <div className="activity-meta">
          {rows.filter(row => row.amount).map((row, index) => (
            <span key={index} className={'activity-amount ' + (row.incoming && props.item.status === 'success' ? 'activity-status-success' : '')}>
              {props.privacy ? '••••' : (row.incoming ? '+' : row.outgoing ? '−' : '') + row.amount + (row.symbol ? ' ' + row.symbol : '')}
            </span>
          ))}
          {props.item.status !== 'success' ? <span className={'activity-status-pill activity-status-' + props.item.status}>{statusLabel}</span> : null}
          <span className="activity-time">{formatActivityTime(props.item.timestamp)}</span>
        </div>
      </div>

      {props.expanded ? (
        <div className="activity-details">
          <div className="activity-detail-grid">
            <div className="activity-detail-item">
              <span className="muted">Status</span>
              <span>{statusLabel}</span>
            </div>
            <div className="activity-detail-item">
              <span className="muted">Signature</span>
              <span className="mono">{formatAddress(props.item.signature)}</span>
            </div>
            <div className="activity-detail-item">
              <span className="muted">Fee</span>
              <span>{feeLabel ?? 'Unavailable'}</span>
            </div>
            <div className="activity-detail-item">
              <span className="muted">Protocol</span>
              <span>{props.item.protocolName ?? 'Direct'}</span>
            </div>
            <div className="activity-detail-item">
              <span className="muted">Signers</span>
              <span>{props.item.signers.length || 0}</span>
            </div>
          </div>

          {props.item.actions.length > 0 ? (
            <div className="activity-action-list">
              {props.item.actions.map((action, index) => (
                <div key={`${props.item.signature}:${index}:${action.type}`} className="activity-action-item">
                  <span className="activity-action-label">{action.label}</span>
                  <span className="activity-action-copy">
                    {[action.amount, action.asset, action.address ? formatAddress(action.address) : null].filter(Boolean).join(' • ') || 'No parsed fields'}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="activity-actions">
            <Button
              tone="secondary"
              onClick={(event) => {
                event.stopPropagation();
                window.open(buildTransactionExplorerUrl(props.item.signature, props.network), '_blank', 'noopener,noreferrer');
              }}
            >
              <ExternalLink size={14} />
              View on Explorer
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ActionStatusCard(props: {
  tone: 'warning' | 'success';
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <Card className={`action-status-card ${props.tone === 'success' ? 'action-status-card-success' : ''}`.trim()}>
      <div className="action-status-body">
        {props.tone === 'success' ? (
          <div className="action-status-check" aria-hidden="true">
            <span />
          </div>
        ) : (
          <div className="action-status-spinner" aria-hidden="true" />
        )}
        <StatusPill tone={props.tone}>{props.tone === 'success' ? 'Success' : 'Working'}</StatusPill>
        <div className="action-status-copy">
          <h2>{props.title}</h2>
          <p className="muted">{props.message}</p>
        </div>
        {props.children}
      </div>
    </Card>
  );
}

function PopupPage() {
  const [state, setState] = useState<WalletStateResponse | null>(null);
  const [assets, setAssets] = useState<WalletAssetsResponse>({
    lamports: null,
    tokens: []
  });
  const [privateVisibilityBusy, setPrivateVisibilityBusy] = useState(false);
  const [privateVisibilityError, setPrivateVisibilityError] = useState('');
  const [homePrivateValue, setHomePrivateValue] = useState<{ identity: string; usd: number | null } | null>(null);
  const onHomePrivateValue = useCallback((identity: string, usd: number | null) => {
    setHomePrivateValue(previous => previous?.identity === identity && previous.usd === usd ? previous : { identity, usd });
  }, []);
  const [view, setView] = useState<PopupView>(() => parseInitialView());
  const [homeTab, setHomeTab] = useState<HomeTab>(new URLSearchParams(location.search).has('foxMission') ? 'collectibles' : 'tokens');
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [embedGrapeApps, setEmbedGrapeApps] = useState(preferEmbeddedDapps);
  const [discoverCategory, setDiscoverCategory] = useState<DiscoverCategory>('All');
  const [discoverFeed, setDiscoverFeed] = useState<DiscoverFeedItem[]>([]);
  const [discoverFeedLoading, setDiscoverFeedLoading] = useState(false);
  const [copyReceipt, setCopyReceipt] = useState<{ address: string } | null>(null);
  useEffect(() => {
    if (!copyReceipt) return;
    const timer = setTimeout(() => setCopyReceipt(null), 1200);
    return () => clearTimeout(timer);
  }, [copyReceipt]);
  const [receiveQr, setReceiveQr] = useState<{ address: string; url: string } | null>(null);
  const [assetId, setAssetId] = useState(() => parseInitialAssetId());
  const [inlineSwap, setInlineSwap] = useState(false);
  const [wideWallet, setWideWallet] = useState(() => document.body.dataset.page === 'wallet' && window.matchMedia('(min-width: 760px)').matches);
  const [activeSettingsCategory, setActiveSettingsCategory] = useState<SettingsCategory>('wallet');
  useEffect(() => {
    const query = window.matchMedia('(min-width: 760px)');
    const update = () => setWideWallet(document.body.dataset.page === 'wallet' && query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const [wideTrading, setWideTrading] = useState(() => document.body.dataset.page === 'wallet' && window.matchMedia('(min-width: 1100px)').matches);
  const swapSurfaceActive = view === 'swap' || (view === 'asset' && inlineSwap && wideTrading);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1100px)');
    const update = () => setWideTrading(document.body.dataset.page === 'wallet' && query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => { setInlineSwap(false); }, [state?.activeAccount?.publicKey, state?.wallet.selectedNetwork, state?.wallet.selectedChain]);
  const [sendPrivate, setSendPrivate] = useState(false);
  const [privateSendReview, setPrivateSendReview] = useState(false);
  const [houdiniDeposit, setHoudiniDeposit] = useState<{ entry: HoudiniOrder; assetId: string; owner: string } | null>(null);
  const [sendAssetPickerOpen, setSendAssetPickerOpen] = useState(false);
  const [customEvmTokenAddress, setCustomEvmTokenAddress] = useState('');
  const [customEvmTokenPreview, setCustomEvmTokenPreview] = useState<ChainTokenPreviewResponse | null>(null);
  const [customEvmTokenLoading, setCustomEvmTokenLoading] = useState(false);
  const [customEvmTokenError, setCustomEvmTokenError] = useState<string | null>(null);
  const [recipient, setRecipient] = useState('');
  const [recipientResolution, setRecipientResolution] = useState<RecipientResolutionResponse | null>(null);
  const [recipientResolutionLoading, setRecipientResolutionLoading] = useState(false);
  const [recipientResolutionError, setRecipientResolutionError] = useState<string | null>(null);
  const [contactEditorVisible, setContactEditorVisible] = useState(false);
  const [contactLabel, setContactLabel] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendResult, setSendResult] = useState<SendTransferResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recipientScannerVisible, setRecipientScannerVisible] = useState(false);
  const [recipientScannerLoading, setRecipientScannerLoading] = useState(false);
  const [recipientScannerError, setRecipientScannerError] = useState<string | null>(null);
  const [surfaceError, setSurfaceError] = useState<string | null>(null);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricUnlocking, setBiometricUnlocking] = useState(false);
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [biometricSettingsPassword, setBiometricSettingsPassword] = useState('');
  const [biometricSettingsError, setBiometricSettingsError] = useState<string | null>(null);
  const [biometricSettingsBusy, setBiometricSettingsBusy] = useState(false);
  const [customRpcEnabled, setCustomRpcEnabled] = useState(false);
  const [customRpcInput, setCustomRpcInput] = useState('');
  const [customRpcBusy, setCustomRpcBusy] = useState(false);
  const [customRpcError, setCustomRpcError] = useState<string | null>(null);
  const [reputationSpaceInput, setReputationSpaceInput] = useState('');
  const [reputationSpaceSaving, setReputationSpaceSaving] = useState(false);
  const [reputationSpaceError, setReputationSpaceError] = useState<string | null>(null);
  const [swapInputAssetId, setSwapInputAssetId] = useState('sol');
  const [swapOutputMint, setSwapOutputMint] = useState<string>(COMMON_SWAP_TOKENS[1].mint);
  const [swapInputPickerOpen, setSwapInputPickerOpen] = useState(false);
  const [swapOutputPickerOpen, setSwapOutputPickerOpen] = useState(false);
  const [swapUseCustomOutputMint, setSwapUseCustomOutputMint] = useState(false);
  const [swapCustomOutputMint, setSwapCustomOutputMint] = useState('');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapSlippageBps, setSwapSlippageBps] = useState('50');
  const [swapPassword, setSwapPassword] = useState('');
  const [swapQuote, setSwapQuote] = useState<WalletSwapQuoteResponse | null>(null);
  const [swapSelectedRouteId, setSwapSelectedRouteId] = useState<string | null>(null);
  const [swapResult, setSwapResult] = useState<WalletSwapExecuteResponse | null>(null);
  const [swapError, setSwapError] = useState<string | null>(null);
  const [swapAdvisory, setSwapAdvisory] = useState<string | null>(null);
  const [swapInputSearch, setSwapInputSearch] = useState('');
  const [swapStockSearch, setSwapStockSearch] = useState('');
  const [swapTokenSearchResults, setSwapTokenSearchResults] = useState<RebalanceAsset[]>([]);
  const [swapDiscoverySearching, setSwapDiscoverySearching] = useState(false);
  const [quotingSwap, setQuotingSwap] = useState(false);
  const [submittingSwap, setSubmittingSwap] = useState(false);
  const [rebalanceSelectedMints, setRebalanceSelectedMints] = useState<Set<string>>(new Set());
  const [rebalanceTargetWeights, setRebalanceTargetWeights] = useState<Record<string, string>>({});
  const [privateBalanceAddonEnabled, setPrivateBalanceAddonEnabled] = useState(false);
  const [rebalanceAddonEnabled, setRebalanceAddonEnabled] = useState(false);
  const [rebalanceAddonLoaded, setRebalanceAddonLoaded] = useState(false);
  const [rebalanceEnablePrompt, setRebalanceEnablePrompt] = useState(false);
  const [rebalanceRiskAccepted, setRebalanceRiskAccepted] = useState(false);
  const [rebalanceGroupName, setRebalanceGroupName] = useState('My basket');
  const [rebalanceAddedAssets, setRebalanceAddedAssets] = useState<RebalanceAsset[]>([]);
  const [rebalanceAssetQuery, setRebalanceAssetQuery] = useState('');
  const [rebalanceAssetResults, setRebalanceAssetResults] = useState<RebalanceAsset[]>([]);
  const [rebalanceAssetSearching, setRebalanceAssetSearching] = useState(false);
  const [rebalanceStockCatalog, setRebalanceStockCatalog] = useState<RebalanceAsset[]>([]);
  const [rebalanceStockCatalogLoading, setRebalanceStockCatalogLoading] = useState(false);
  const [rebalancePlan, setRebalancePlan] = useState<RebalanceLeg[]>([]);
  const [rebalanceSlippageBps, setRebalanceSlippageBps] = useState('50');
  const [rebalancePassword, setRebalancePassword] = useState('');
  const [rebalanceExecuting, setRebalanceExecuting] = useState(false);
  const [rebalanceProgress, setRebalanceProgress] = useState<string | null>(null);
  const [rebalanceError, setRebalanceError] = useState<string | null>(null);
  const [rebalanceSignatures, setRebalanceSignatures] = useState<string[]>([]);
  const swapQuoteRequestRef = useRef(0);
  const recipientScannerVideoRef = useRef<HTMLVideoElement | null>(null);
  const [bridgeDestinationChain, setBridgeDestinationChain] = useState<WalletStateResponse['wallet']['selectedChain'] | null>(null);
  const [bridgeDestinationWalletId, setBridgeDestinationWalletId] = useState('');
  const [bridgeExternalAddress, setBridgeExternalAddress] = useState('');
  const [bridgeZcashReview, setBridgeZcashReview] = useState(false);
  const [bridgeAsset, setBridgeAsset] = useState<BridgeAsset>('native');
  const [bridgeAmount, setBridgeAmount] = useState('');
  const [bridgePassword, setBridgePassword] = useState('');
  const [bridgeQuote, setBridgeQuote] = useState<WalletBridgeQuoteResponse | null>(null);
  const [bridgeSelectedRouteId, setBridgeSelectedRouteId] = useState<string | null>(null);
  const [bridgeResult, setBridgeResult] = useState<WalletBridgeExecuteResponse | null>(null);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [quotingBridge, setQuotingBridge] = useState(false);
  const [submittingBridge, setSubmittingBridge] = useState(false);
  const [bridgeChainPickerOpen, setBridgeChainPickerOpen] = useState(false);
  const [bridgeWalletPickerOpen, setBridgeWalletPickerOpen] = useState(false);
  const bridgeQuoteRequestRef = useRef(0);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [manualRefreshStatus, setManualRefreshStatus] = useState<'idle' | 'refreshing' | 'success' | 'error'>('idle');
  useEffect(() => {
    if (manualRefreshStatus !== 'success' && manualRefreshStatus !== 'error') return;
    const timer = setTimeout(() => setManualRefreshStatus('idle'), manualRefreshStatus === 'success' ? 1800 : 4000);
    return () => clearTimeout(timer);
  }, [manualRefreshStatus]);
  const [reputation, setReputation] = useState<WalletReputationResponse>({
    spaces: [],
    totalPoints: '0',
    source: 'none',
    network: 'mainnet-beta',
    refreshedAt: Date.now()
  });
  const [reputationLoading, setReputationLoading] = useState(false);
  const [reputationError, setReputationError] = useState<string | null>(null);
  const [verificationSpaceInput, setVerificationSpaceInput] = useState('');
  const [verificationSpaceSaving, setVerificationSpaceSaving] = useState(false);
  const [verificationSpaceError, setVerificationSpaceError] = useState<string | null>(null);
  const [verification, setVerification] = useState<WalletVerificationResponse>({
    trackedSpaces: [],
    identities: [],
    totalVerified: 0,
    source: 'none',
    network: 'mainnet-beta',
    refreshedAt: Date.now()
  });
  const [verificationRefreshNonce, setVerificationRefreshNonce] = useState(0);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [governanceDaoInput, setGovernanceDaoInput] = useState('');
  const [governanceDaoSaving, setGovernanceDaoSaving] = useState(false);
  const [governanceDaoError, setGovernanceDaoError] = useState<string | null>(null);
  const [governance, setGovernance] = useState<WalletGovernanceResponse>({
    trackedDaos: [],
    discoveredDaos: [],
    delegateDaos: [],
    governedDaos: [],
    memberDaos: 0,
    proposals: [],
    daos: [],
    source: 'none',
    network: 'mainnet-beta',
    refreshedAt: Date.now()
  });
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(null);
  const [governanceWorkspaceView, setGovernanceWorkspaceView] = useState<{ id: string; view: 'overview' | 'full' }>({ id: '', view: 'overview' });
  const [selectedGovernanceDao, setSelectedGovernanceDao] = useState<string | null>(null);
  const [governanceRefreshNonce, setGovernanceRefreshNonce] = useState(0);
  useEffect(() => { setSelectedCommunityId(null); setSelectedGovernanceDao(null); setGovernance((current) => ({ ...current, daos: [], proposals: [] })); }, [state?.activeAccount?.publicKey, state?.wallet.selectedNetwork]);
  const [governanceLoading, setGovernanceLoading] = useState(false);
  const [governanceError, setGovernanceError] = useState<string | null>(null);
  const [governanceEligibility, setGovernanceEligibility] = useState<GovernanceEligibleDao[]>([]);
  const [governanceEligibilityLoading, setGovernanceEligibilityLoading] = useState(false);
  const [governanceEligibilityError, setGovernanceEligibilityError] = useState<string | null>(null);
  const [governanceEligibilityScanned, setGovernanceEligibilityScanned] = useState(false);
  const [expandedDaoIds, setExpandedDaoIds] = useState<Set<string>>(new Set());
  const [governanceVotingProposalId, setGovernanceVotingProposalId] = useState<string | null>(null);
  const [governanceVoteError, setGovernanceVoteError] = useState<string | null>(null);
  const [governanceVoteResult, setGovernanceVoteResult] = useState<WalletGovernanceVoteResponse | null>(null);
  const [governancePassword, setGovernancePassword] = useState('');
  const [governanceShowFinalizing, setGovernanceShowFinalizing] = useState(false);
  const pendingManageSection = useRef<string | null>(null);
  const [expandedSettingsSections, setExpandedSettingsSections] = useState<Set<SettingsCategory>>(
    new Set(['wallet'])
  );
  const [pendingVerificationScroll, setPendingVerificationScroll] = useState(false);
  const [activity, setActivity] = useState<WalletActivityItem[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [expandedActivitySignature, setExpandedActivitySignature] = useState<string | null>(null);
  const [tokenActivity, setTokenActivity] = useState<WalletActivityItem[]>([]);
  const [tokenActivityLoading, setTokenActivityLoading] = useState(false);
  const [tokenActivityError, setTokenActivityError] = useState<string | null>(null);
  const stakingContext = `${state?.activeAccount?.publicKey ?? ''}:${state?.wallet.selectedNetwork ?? ''}`;
  const currentStakingContext = useRef(stakingContext);
  currentStakingContext.current = stakingContext;
  const stakeReadRequest = useRef(0);
  const [stakeAccounts, setStakeAccounts] = useState<StakeAccountRow[]>([]);
  const [stakeValidators, setStakeValidators] = useState<StakeValidatorRow[]>([]);
  const [stakeLoading, setStakeLoading] = useState(false);
  const [stakePassword, setStakePassword] = useState('');
  const [stakeSubmitting, setStakeSubmitting] = useState<'stake' | 'deactivate' | 'withdraw' | null>(null);
  const [stakeWarnings, setStakeWarnings] = useState<string[]>([]);
  const [stakeError, setStakeError] = useState<string | null>(null);
  const [stakeResult, setStakeResult] = useState<WalletStakeActionResponse | null>(null);
  const [assetDetails, setAssetDetails] = useState<TokenDetailsResponse | null>(null);
  const [selectedCollectible, setSelectedCollectible] = useState<CollectibleItem | null>(null);
  const [assetDetailsLoading, setAssetDetailsLoading] = useState(false);
  const [assetDetailsError, setAssetDetailsError] = useState<string | null>(null);
  const [assetJsonMetadata, setAssetJsonMetadata] = useState<NftJsonMetadata | null>(null);
  const [assetJsonLoading, setAssetJsonLoading] = useState(false);
  const [assetActionMode, setAssetActionMode] = useState<'burn' | 'close' | null>(null);
  const [tokenActionError, setTokenActionError] = useState<string | null>(null);
  const [tokenActionResult, setTokenActionResult] = useState<TokenActionResponse | null>(null);
  const [burnAmount, setBurnAmount] = useState('');
  const [burnConfirmation, setBurnConfirmation] = useState('');
  const [burnPassword, setBurnPassword] = useState('');
  const [assessingBurn, setAssessingBurn] = useState(false);
  const [tokenActionSubmitting, setTokenActionSubmitting] = useState<'burn' | 'close' | null>(null);
  const [confidentialAction, setConfidentialAction] = useState<'configure' | 'deposit' | 'apply' | 'withdraw' | 'transfer' | 'unwrap' | null>(null);
  const [confidentialAmount, setConfidentialAmount] = useState('');
  const [confidentialDestination, setConfidentialDestination] = useState('');
  const [confidentialPassword, setConfidentialPassword] = useState('');
  const [confidentialSubmitting, setConfidentialSubmitting] = useState(false);
  const [confidentialError, setConfidentialError] = useState<string | null>(null);
  const [confidentialResult, setConfidentialResult] = useState<ConfidentialTokenActionResponse | null>(null);
  const [makeConfidentialOpen, setMakeConfidentialOpen] = useState(false);
  const [makeConfidentialAmount, setMakeConfidentialAmount] = useState('');
  const [makeConfidentialPassword, setMakeConfidentialPassword] = useState('');
  const [makeConfidentialSubmitting, setMakeConfidentialSubmitting] = useState(false);
  const [makeConfidentialError, setMakeConfidentialError] = useState<string | null>(null);
  const [makeConfidentialResult, setMakeConfidentialResult] = useState<MakeTokenConfidentialResponse | null>(null);
  const [securityReport, setSecurityReport] = useState<WalletSecurityReportResponse | null>(null);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const securityRequestRef = useRef(0);
  useEffect(() => {
    securityRequestRef.current += 1;
    setSecurityReport(null);
    setSecurityError(null);
    setSecurityLoading(false);
  }, [state?.activeAccount?.publicKey, state?.wallet.selectedNetwork]);
  const [reclaimAccounts, setReclaimAccounts] = useState<ReclaimableTokenAccount[]>([]);
  const [selectedReclaimAccounts, setSelectedReclaimAccounts] = useState<Set<string>>(new Set());
  const [reclaimLoading, setReclaimLoading] = useState(false);
  const [reclaimSubmitting, setReclaimSubmitting] = useState(false);
  const [reclaimPassword, setReclaimPassword] = useState('');
  const [reclaimError, setReclaimError] = useState<string | null>(null);
  const [reclaimResult, setReclaimResult] = useState<ReclaimTokenAccountsResponse | null>(null);
  const [incidentSafeWallet, setIncidentSafeWallet] = useState('');
  const [incidentReserveSol, setIncidentReserveSol] = useState('0.02');
  const [incidentPassword, setIncidentPassword] = useState('');
  const [incidentSubmitting, setIncidentSubmitting] = useState(false);
  const [incidentResult, setIncidentResult] = useState<IncidentResponseResponse | null>(null);
  const [incidentError, setIncidentError] = useState<string | null>(null);
  const [unlockWelcomeMenuOpen, setUnlockWelcomeMenuOpen] = useState(false);
  const [suiNoticeDismissed, setSuiNoticeDismissed] = useState(() => localStorage.getItem(SUI_NOTICE_KEY) === '1');
  const [walletSwitcherOpen, setWalletSwitcherOpen] = useState(false);
  const [walletAssetValueCache, setWalletAssetValueCache] = useState<AssetValueCache>({});
  const [walletSwitcherChain, setWalletSwitcherChain] = useState<WalletStateResponse['wallet']['selectedChain']>('solana');
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [copiedWalletId, setCopiedWalletId] = useState<string | null>(null);
  const [incidentOptions, setIncidentOptions] = useState({
    revokeDelegates: true,
    sweepSplTokens: true,
    sweepSol: true,
    rotateCloseAuthorities: true,
    rotateMintAuthorities: true
  });
  const [activeApproval, setActiveApproval] = useState<ApprovalRecord | null>(null);
  const assetActionCardRef = useRef<HTMLDivElement | null>(null);
  const verificationSectionRef = useRef<HTMLDivElement | null>(null);
  const assetRevalidateTimerRef = useRef<number | null>(null);
  const assetRevalidateAttemptsRef = useRef(0);

  const surface = document.body.dataset.surface ?? 'page';
  const surfaceId = document.body.dataset.surfaceId ?? '';
  const isPopupSurface = surface === 'popup';
  const hasLegacySui = state?.wallet.wallets.some((entry) => entry.chain === 'sui');
  const suiOnly = hasLegacySui && state?.wallet.wallets.every((entry) => entry.chain === 'sui');
  const showSui = suiOnly || state?.wallet.showLegacySui;
  const visibleChainOptions = showSui ? CHAIN_OPTIONS : DEFAULT_CHAIN_OPTIONS;
  const selectedChainValue = state?.wallet.selectedChain ?? 'solana';

  const refresh = async (forceAssets = false): Promise<boolean> => {
    if (assetRevalidateTimerRef.current !== null) {
      window.clearTimeout(assetRevalidateTimerRef.current);
      assetRevalidateTimerRef.current = null;
    }
    try {
      if (forceAssets) setAssetsLoading(true);
      setSurfaceError(null);
      const nextState = await Promise.race([
        sendRuntimeMessage<WalletStateResponse>({ type: 'wallet_get_state' }),
        new Promise<never>((_, reject) => window.setTimeout(
          () => reject(new Error('Grape could not reach the wallet service. Reload the extension and try again.')),
          8_000
        ))
      ]);
      setState(nextState);
      if (nextState.wallet.setup === 'ready' && !nextState.session.locked && nextState.access.granted) {
        setAssetsLoading(true);
        try {
          const nextAssets = await sendRuntimeMessage<WalletAssetsResponse>({
            type: 'wallet_get_assets',
            staleWhileRevalidate: !forceAssets,
            forceRefresh: forceAssets
          });
          setAssets(nextAssets);
          if (nextAssets.stale && assetRevalidateAttemptsRef.current < 6) {
            assetRevalidateAttemptsRef.current += 1;
            assetRevalidateTimerRef.current = window.setTimeout(() => {
              assetRevalidateTimerRef.current = null;
              void refresh();
            }, 900);
          } else if (!nextAssets.stale) {
            assetRevalidateAttemptsRef.current = 0;
          }
        } finally {
          setAssetsLoading(false);
        }
      } else {
        setAssets({
          lamports: null,
          tokens: [],
          collections: []
        });
        setAssetsLoading(false);
        assetRevalidateAttemptsRef.current = 0;
      }
      return true;
    } catch (error) {
      setAssetsLoading(false);
      setSurfaceError(error instanceof Error ? error.message : 'Unable to load wallet state.');
      return false;
    }
  };

  const handleManualRefresh = async () => {
    if (manualRefreshStatus === 'refreshing') return;
    setManualRefreshStatus('refreshing');
    const succeeded = await refresh(true);
    setManualRefreshStatus(succeeded ? 'success' : 'error');
  };

  const setPrivacyMode = async (enabled: boolean) => {
    await sendRuntimeMessage({
      type: 'wallet_set_privacy_mode',
      enabled
    });
    await refresh();
  };

  const setPrivateBalanceVisible = async (visible: boolean) => {
    if (!state?.activeAccount || privateVisibilityBusy) return;
    setPrivateVisibilityBusy(true); setPrivateVisibilityError('');
    try {
      setState(await sendRuntimeMessage<WalletStateResponse>({ type: 'wallet_set_private_balance_visibility',
        owner: state.activeAccount.publicKey, network: state.wallet.selectedNetwork, visible }));
    } catch (error) {
      setPrivateVisibilityError(error instanceof Error ? error.message : 'Unable to change private balance visibility.');
      throw error;
    } finally { setPrivateVisibilityBusy(false); }
  };

  const setHideLowValueTokens = async (enabled: boolean) => {
    const nextState = await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_hide_low_value_tokens',
      enabled
    });
    setState(nextState);
  };

  const setAutoConnect = async (enabled: boolean) => {
    await sendRuntimeMessage({
      type: 'wallet_set_auto_connect',
      enabled
    });
    await refresh();
  };

  const applyCustomTheme = async (customTheme: WalletStateResponse['wallet']['customTheme']) => {
    const nextState = await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_custom_theme',
      customTheme
    });
    setState(nextState);
  };

  const applyThemeBackgroundStyle = async (style: WalletStateResponse['wallet']['themeBackgroundStyle']) => {
    const nextState = await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_theme_background_style',
      style
    });
    setState(nextState);
  };

  const applyThemeMotionIntensity = async (intensity: WalletStateResponse['wallet']['themeMotionIntensity']) => {
    const nextState = await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_theme_motion_intensity',
      intensity
    });
    setState(nextState);
  };

  const applyUnlockedState = (nextState: WalletStateResponse) => {
    setSurfaceError(null);
    setState(nextState);
    setAssetsLoading(true);
    void refresh();
  };

  useEffect(() => {
    return () => {
      if (assetRevalidateTimerRef.current !== null) {
        window.clearTimeout(assetRevalidateTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void chrome.storage.local.get([REBALANCE_ADDON_STORAGE_KEY, PRIVATE_BALANCE_ADDON_STORAGE_KEY]).then((stored) => {
      if (cancelled) return;
      setRebalanceAddonEnabled(stored[REBALANCE_ADDON_STORAGE_KEY] === true);
      setPrivateBalanceAddonEnabled(stored[PRIVATE_BALANCE_ADDON_STORAGE_KEY] === true);
      setRebalanceAddonLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (rebalanceAddonLoaded && !rebalanceAddonEnabled && homeTab === 'rebalance') {
      setHomeTab('tokens');
    }
  }, [homeTab, rebalanceAddonEnabled, rebalanceAddonLoaded]);

  async function setPrivateBalanceAddon(enabled: boolean) {
    setPrivateVisibilityBusy(true); setPrivateVisibilityError('');
    try {
      await chrome.storage.local.set({ [PRIVATE_BALANCE_ADDON_STORAGE_KEY]: enabled });
      setPrivateBalanceAddonEnabled(enabled);
      if (!enabled) setHomePrivateValue(null);
    } catch (error) {
      setPrivateVisibilityError(error instanceof Error ? error.message : 'Unable to change private balance settings.');
    } finally { setPrivateVisibilityBusy(false); }
  }

  async function setRebalanceAddon(enabled: boolean) {
    await chrome.storage.local.set({ [REBALANCE_ADDON_STORAGE_KEY]: enabled });
    setRebalanceAddonEnabled(enabled);
    setRebalanceEnablePrompt(false);
    setRebalanceRiskAccepted(false);
    if (!enabled) {
      setHomeTab('tokens');
      setRebalancePlan([]);
      setRebalanceProgress(null);
      setRebalanceError(null);
    }
  }

  const refreshStakeAccounts = async () => {
    const requestId = ++stakeReadRequest.current;
    const context = currentStakingContext.current;
    if (!state || state.wallet.setup !== 'ready') {
      setStakeAccounts([]);
      setStakeValidators([]);
      setStakeLoading(false);
      setStakeWarnings([]);
      return;
    }

    setStakeLoading(true);
    const isCurrent = () => requestId === stakeReadRequest.current && context === currentStakingContext.current;
    // Optional validator metadata must never hold up wallet account discovery.
    void sendRuntimeMessage<WalletStakeValidatorsResponse>({ type: 'wallet_get_stake_validators' }).then(result => {
      if (isCurrent()) setStakeValidators(result.validators);
    }).catch(() => { if (isCurrent()) setStakeValidators([]); });
    try {
      const result = await sendRuntimeMessage<WalletStakeAccountsResponse>({ type: 'wallet_get_stake_accounts' });
      if (!isCurrent()) return;
      setStakeAccounts(result.accounts);
      setStakeWarnings(result.warnings ?? []);
      setStakeError(null);
    } catch (error) {
      if (!isCurrent()) return;
      setStakeAccounts([]);
      setStakeWarnings([]);
      setStakeError(error instanceof Error ? error.message : 'Unable to load stake accounts.');
    } finally {
      if (isCurrent()) setStakeLoading(false);
    }
  };

  const refreshActivity = async () => {
    if (!state || state.wallet.setup !== 'ready') {
      setActivity([]);
      return;
    }

    setActivityLoading(true);
    try {
      const nextActivity = await sendRuntimeMessage<WalletActivityResponse>({ type: 'wallet_get_activity', limit: 30 });
      setActivity(nextActivity.items);
      setActivityError(null);
    } catch (error) {
      setActivityError(error instanceof Error ? error.message : 'Unable to load activity.');
      setActivity([]);
    } finally {
      setActivityLoading(false);
    }
  };

  const refreshActiveApproval = async () => {
    const stored = await chrome.storage.local.get(STORAGE_KEYS.approvals);
    const approvals = (stored[STORAGE_KEYS.approvals] as Record<string, ApprovalRecord> | undefined) ?? {};
    const latestApproval =
      Object.values(approvals)
        .filter((approval) => approval.hostSurfaceId === surfaceId)
        .sort((left, right) => right.createdAt - left.createdAt)[0] ?? null;
    if (latestApproval) {
      setActiveApproval(latestApproval);
      setView('approval');
    } else {
      setActiveApproval(null);
      setView((current) => (current === 'approval' ? 'home' : current));
    }
  };

  useEffect(() => {
    void refresh();
    void refreshActiveApproval();
  }, []);

  useEffect(() => {
    const handleStorageChange: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, areaName) => {
      if (areaName !== 'local' || !changes[STORAGE_KEYS.approvals]) {
        return;
      }

      void refreshActiveApproval();
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  useEffect(() => {
    void isBiometricUnlockSupported().then(setBiometricSupported).catch(() => setBiometricSupported(false));
  }, []);

  useEffect(() => {
    applyDocumentTheme(
      state?.wallet.selectedTheme,
      state?.wallet.customTheme,
      state?.wallet.themeBackgroundStyle,
      state?.wallet.themeMotionIntensity
    );
  }, [state?.wallet.customTheme, state?.wallet.selectedTheme, state?.wallet.themeBackgroundStyle, state?.wallet.themeMotionIntensity]);

  useEffect(() => {
    if (view === 'security' && state?.wallet.setup === 'ready' && !state.session.locked) {
      void refreshSecurityReport();
    }
  }, [view, state?.wallet.setup, state?.session.locked, state?.activeAccount?.publicKey, state?.wallet.selectedNetwork]);

  useEffect(() => {
    if (view === 'reclaim-rent' && state?.wallet.setup === 'ready' && !state.session.locked) {
      void refreshReclaimableAccounts();
    }
  }, [view, state?.wallet.setup, state?.session.locked]);

  useEffect(() => {
    if (!state?.canUseUnlockedSigner) {
      return;
    }

    setPassword('');
    setSwapPassword('');
    setBridgePassword('');
    setStakePassword('');
    setBurnPassword('');
    setIncidentPassword('');
    setGovernancePassword('');
  }, [state?.canUseUnlockedSigner]);

  useEffect(() => {
    if (!state) {
      setCustomRpcEnabled(false);
      setCustomRpcInput('');
      setCustomRpcError(null);
      return;
    }

    const nextCustomRpc =
      state.wallet.selectedChain === 'sui'
        ? state.wallet.chainState.sui.customRpcUrl ?? ''
        : state.wallet.selectedChain === 'monad'
          ? state.wallet.chainState.monad.customRpcUrl ?? ''
        : state.wallet.selectedChain === 'ethereum'
          ? state.wallet.chainState.ethereum.customRpcUrl ?? ''
        : state.wallet.selectedChain === 'zcash'
          ? state.wallet.chainState.zcash.customRpcUrl ?? ''
        : state.wallet.customRpcUrls[state.wallet.selectedNetwork] ?? '';
    setCustomRpcEnabled(!!nextCustomRpc);
    setCustomRpcInput(nextCustomRpc);
    setCustomRpcError(null);
  }, [state?.wallet.chainState.ethereum.customRpcUrl, state?.wallet.chainState.monad.customRpcUrl, state?.wallet.chainState.sui.customRpcUrl, state?.wallet.chainState.zcash.customRpcUrl, state?.wallet.customRpcUrls, state?.wallet.selectedChain, state?.wallet.selectedNetwork]);

  useEffect(() => {
    if (selectedChainValue !== 'solana' && homeTab !== 'activity' && homeTab !== 'tokens') {
      setHomeTab('tokens');
    }
  }, [homeTab, selectedChainValue]);

  useEffect(() => {
    setDiscoverCategory('All');
    setDiscoverQuery('');
  }, [selectedChainValue]);

  useEffect(() => {
    const sources = DISCOVER_FEED_SOURCES[selectedChainValue];
    setDiscoverFeed([]);
    setDiscoverFeedLoading(false);
    if (!sources?.length || view !== 'discover') return;
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    setDiscoverFeedLoading(true);
    void Promise.allSettled(sources.map(async source => {
      const cacheKey = 'grape:discover-feed:v2:' + source.feedUrl;
      let cached: { fetchedAt: number; items: DiscoverFeedItem[] } | null = null;
      try { cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null'); } catch { /* Cache is optional. */ }
      const cachedItems = Array.isArray(cached?.items) && Date.now() - (cached?.fetchedAt ?? 0) < DISCOVER_FEED_CACHE_MAX_AGE_MS ? cached!.items : [];
      if (cachedItems.length && Date.now() - cached!.fetchedAt < DISCOVER_FEED_CACHE_TTL_MS) return cachedItems;
      try {
        const response = await fetch(source.feedUrl, { signal: controller.signal });
        if (!response.ok) throw new Error('Feed unavailable');
        const items = parseDiscoverFeed(await response.text(), source);
        if (!items.length) throw new Error('Feed empty');
        try { localStorage.setItem(cacheKey, JSON.stringify({ fetchedAt: Date.now(), items })); } catch { /* Storage can be full. */ }
        return items;
      } catch { return cachedItems; }
    })).then(results => {
      if (cancelled) return;
      const unique = new Map<string, DiscoverFeedItem>();
      for (const result of results) {
        if (result.status !== 'fulfilled') continue;
        for (const item of result.value) {
          const key = item.url.split('#')[0].replace(/\/$/, '');
          if (!unique.has(key)) unique.set(key, item);
        }
      }
      setDiscoverFeed([...unique.values()].sort((a, b) => b.publishedAt - a.publishedAt).slice(0, 6));
    }).finally(() => {
      window.clearTimeout(timeout);
      if (!cancelled) setDiscoverFeedLoading(false);
    });
    return () => { cancelled = true; controller.abort(); window.clearTimeout(timeout); };
  }, [selectedChainValue, view]);

  useEffect(() => {
    if ((selectedChainValue === 'sui' || selectedChainValue === 'monad' || selectedChainValue === 'ethereum' || selectedChainValue === 'zcash') && (view === 'security' || view === 'asset' || view === 'reclaim-rent')) {
      setView('home');
    }
  }, [selectedChainValue, view]);

  useEffect(() => {
    const walletEntries = state?.wallet.wallets ?? [];
    const availableChains = visibleChainOptions.filter((chain) =>
      walletEntries.some((walletEntry) => walletEntry.chain === chain.id)
    );
    if (availableChains.length === 0) {
      return;
    }

    const defaultChain = availableChains.some((chain) => chain.id === selectedChainValue)
      ? selectedChainValue
      : availableChains[0].id;
    if (!availableChains.some((chain) => chain.id === walletSwitcherChain) || (!walletSwitcherOpen && walletSwitcherChain !== defaultChain)) {
      setWalletSwitcherChain(defaultChain);
    }
  }, [selectedChainValue, state?.wallet.wallets, walletSwitcherChain, walletSwitcherOpen, visibleChainOptions]);

  useEffect(() => {
    if (selectedChainValue !== 'ethereum' && selectedChainValue !== 'monad') {
      setCustomEvmTokenAddress('');
      setCustomEvmTokenPreview(null);
      setCustomEvmTokenLoading(false);
      setCustomEvmTokenError(null);
      return;
    }

    if (assetId !== 'custom-evm-token') {
      setCustomEvmTokenPreview(null);
      setCustomEvmTokenLoading(false);
      setCustomEvmTokenError(null);
    }
  }, [assetId, selectedChainValue]);

  useEffect(() => {
    if ((selectedChainValue !== 'ethereum' && selectedChainValue !== 'monad') || assetId !== 'custom-evm-token') {
      return;
    }

    const trimmedAddress = customEvmTokenAddress.trim();
    if (!trimmedAddress) {
      setCustomEvmTokenPreview(null);
      setCustomEvmTokenLoading(false);
      setCustomEvmTokenError(null);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setCustomEvmTokenLoading(true);
      setCustomEvmTokenError(null);
      void sendRuntimeMessage<ChainTokenPreviewResponse>({
        type: 'wallet_preview_chain_token',
        tokenAddress: trimmedAddress
      })
        .then((preview) => {
          setCustomEvmTokenPreview(preview);
          setCustomEvmTokenError(null);
        })
        .catch((error) => {
          setCustomEvmTokenPreview(null);
          setCustomEvmTokenError(error instanceof Error ? error.message : 'Unable to load token contract.');
        })
        .finally(() => {
          setCustomEvmTokenLoading(false);
        });
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [assetId, customEvmTokenAddress, selectedChainValue]);

  useEffect(() => {
    stakeReadRequest.current += 1;
    setStakeAccounts([]); setStakeValidators([]); setStakeWarnings([]);
    setStakeError(null); setStakeResult(null); setStakePassword(''); setStakeLoading(false);
  }, [stakingContext]);

  useEffect(() => {
    if (homeTab !== 'staking' || state?.wallet.setup !== 'ready' || view !== 'home') {
      return;
    }

    if (state.session.locked && state.activeWallet?.signerKind !== 'watch-only') {
      return;
    }

    void refreshStakeAccounts();
  }, [stakingContext, homeTab, view, state?.wallet.setup, state?.session.locked, state?.activeWallet?.signerKind, state?.wallet.selectedWalletId, state?.wallet.selectedNetwork]);

  useEffect(() => {
    if (homeTab !== 'activity' || view !== 'home' || state?.wallet.setup !== 'ready') {
      return;
    }

    if (state.session.locked && state.activeWallet?.signerKind !== 'watch-only') {
      return;
    }

    void refreshActivity();
  }, [homeTab, view, state?.wallet.setup, state?.session.locked, state?.activeWallet?.signerKind, state?.wallet.selectedWalletId, state?.wallet.selectedNetwork]);

  useEffect(() => {
    const cacheKey = buildAssetCacheKey(state);
    if (!cacheKey) {
      return;
    }

    const handleStorageChange: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, areaName) => {
      if (areaName !== 'session') {
        return;
      }

      const assetCacheChange = changes[ASSET_CACHE_STORAGE_KEY];
      if (!assetCacheChange?.newValue || typeof assetCacheChange.newValue !== 'object') {
        return;
      }

      const nextCache = assetCacheChange.newValue as AssetValueCache;
      setWalletAssetValueCache(nextCache);
      const nextEntry = nextCache[cacheKey];
      if (!nextEntry?.data) {
        return;
      }

      setAssets(nextEntry.data);
      setAssetsLoading(false);
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, [state]);

  useEffect(() => {
    if (!walletSwitcherOpen) return;
    void chrome.storage.session.get(ASSET_CACHE_STORAGE_KEY).then((stored) => {
      const cache = stored[ASSET_CACHE_STORAGE_KEY];
      if (cache && typeof cache === 'object') setWalletAssetValueCache(cache as AssetValueCache);
    });
    void sendRuntimeMessage({ type: 'wallet_refresh_asset_values' }).catch(() => undefined);
  }, [walletSwitcherOpen]);

  const homeDestination = homeTab === 'governance'
    ? `governance/${selectedCommunityId || selectedGovernanceDao || ''}/${governanceWorkspaceView.view}`
    : homeTab;
  const destinations: Partial<Record<PopupView, string>> = {
    home: homeDestination,
    asset: selectedCollectible?.mint ?? assetId,
    settings: wideWallet ? activeSettingsCategory : '',
    approval: activeApproval?.id,
    swap: swapResult ? 'receipt' : 'form',
    bridge: bridgeResult ? 'receipt' : bridgeZcashReview ? 'review' : 'form',
    send: privateSendReview ? 'private-review' : sendResult ? 'receipt' : 'form'
  };
  usePageScroll(`${state?.session.locked ? 'locked' : 'open'}/${view}/${destinations[view] ?? ''}`);

  useEffect(() => {
    if (!pendingVerificationScroll) return;
    if (view === 'home' && homeTab === 'community') {
      verificationSectionRef.current?.scrollIntoView({ block: 'start' });
    }
    setPendingVerificationScroll(false);
  }, [homeTab, pendingVerificationScroll, view]);

  useEffect(() => {
    if (view !== 'asset' || !assetActionMode) {
      return;
    }

    window.requestAnimationFrame(() => {
      assetActionCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    });
  }, [view, assetActionMode]);

  useEffect(() => {
    const metadataUrl = nftResourceUrl(assetDetails?.metadataUri);
    if (view !== 'asset' || !metadataUrl) {
      setAssetJsonMetadata(null);
      setAssetJsonLoading(false);
      return;
    }

    const controller = new AbortController();
    setAssetJsonLoading(true);
    setAssetJsonMetadata(null);

    void fetch(metadataUrl, {
      signal: controller.signal,
      headers: {
        accept: 'application/json'
      }
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Metadata JSON request failed.');
        }
        const payload = (await response.json()) as Record<string, unknown>;
        setAssetJsonMetadata({
          attributes: Array.isArray(payload.attributes) ? payload.attributes.slice(0, 150).flatMap((attribute: unknown) => {
            if (!attribute || typeof attribute !== 'object') return [];
            const trait = attribute as Record<string, unknown>;
            const label = typeof trait.trait_type === 'string' ? trait.trait_type : typeof trait.type === 'string' ? trait.type : 'Trait';
            return ['string', 'number', 'boolean'].includes(typeof trait.value) ? [{ label, value: String(trait.value) }] : [];
          }) : undefined,
          name: typeof payload.name === 'string' ? payload.name : undefined,
          symbol: typeof payload.symbol === 'string' ? payload.symbol : undefined,
          description: typeof payload.description === 'string' ? payload.description : undefined,
          externalUrl:
            typeof payload.external_url === 'string'
              ? payload.external_url
              : typeof payload.externalUrl === 'string'
                ? payload.externalUrl
                : typeof payload.website === 'string'
                  ? payload.website
                  : undefined,
          imageUri:
            typeof payload.image === 'string'
              ? payload.image
              : typeof payload.image_url === 'string'
                ? payload.image_url
                : undefined
        });
      })
      .catch(() => {
        setAssetJsonMetadata(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setAssetJsonLoading(false);
        }
      });

    return () => controller.abort();
  }, [view, assetDetails?.metadataUri]);

  useEffect(() => {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName === 'local' && changes[STORAGE_KEYS.approvals]) {
        void refreshActiveApproval();
      }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
      chrome.storage.onChanged.removeListener(listener);
    };
  }, []);

  const activePublicKey = state?.activeAccount?.publicKey;
  const copiedAddress = Boolean(copyReceipt && copyReceipt.address === activePublicKey);
  const privacyModeEnabled = state?.wallet.privacyMode ?? false;
  const hideLowValueTokensEnabled = state?.wallet.hideLowValueTokens ?? false;
  const visibleHomeTokens = useMemo(
    () =>
      assets.tokens.filter(
        (token) =>
          !hideLowValueTokensEnabled ||
          (typeof token.valueUsd === 'number' && Number.isFinite(token.valueUsd) && token.valueUsd >= 0.1)
      ),
    [assets.tokens, hideLowValueTokensEnabled]
  );

  useEffect(() => {
    if (!activePublicKey) {
      setReceiveQr(null);
      return;
    }

    let cancelled = false;
    void QRCode.toDataURL(activePublicKey, {
      margin: 4,
      width: 440,
      color: { dark: '#11131a', light: '#ffffff' }
    }).then((url) => {
      if (!cancelled) setReceiveQr({ address: activePublicKey, url });
    }).catch(() => {
      if (!cancelled) setReceiveQr({ address: activePublicKey, url: '' });
    });
    return () => { cancelled = true; };
  }, [activePublicKey]);

  useEffect(() => {
    if (!state || state.wallet.setup !== 'ready' || state.session.locked || state.wallet.selectedChain !== 'solana') {
      setReputation({
        spaces: [],
        totalPoints: '0',
        source: 'none',
        network: state?.wallet.selectedNetwork ?? 'mainnet-beta',
        refreshedAt: Date.now()
      });
      setReputationError(null);
      setReputationLoading(false);
      return;
    }

    let cancelled = false;
    setReputationLoading(true);
    void sendRuntimeMessage<WalletReputationResponse>({ type: 'wallet_get_reputation' })
      .then((nextReputation) => {
        if (cancelled) {
          return;
        }
        setReputation(nextReputation);
        setReputationError(null);
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setReputation({
          spaces: [],
          totalPoints: '0',
          source: 'none',
          network: state.wallet.selectedNetwork,
          refreshedAt: Date.now()
        });
        setReputationError(error instanceof Error ? error.message : 'Unable to load OG reputation.');
      })
      .finally(() => {
        if (!cancelled) {
          setReputationLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    state?.activeWallet?.id,
    state?.activeAccount?.publicKey,
    state?.session.locked,
    state?.wallet.selectedChain,
    state?.wallet.selectedNetwork,
    state?.wallet.trackedReputationSpaceIds,
    state?.wallet.setup
  ]);

  useEffect(() => {
    if (!state || state.wallet.setup !== 'ready' || state.session.locked || state.wallet.selectedChain !== 'solana') {
      setGovernance({
        trackedDaos: state?.wallet.trackedGovernanceDaoIds ?? [],
        discoveredDaos: [],
        delegateDaos: [],
        governedDaos: [],
        memberDaos: 0,
        proposals: [],
        daos: [],
        source: 'none',
        network: state?.wallet.selectedNetwork ?? 'mainnet-beta',
        refreshedAt: Date.now()
      });
      setGovernanceError(null);
      setGovernanceLoading(false);
      return;
    }

    let cancelled = false;
    setGovernanceLoading(true);
    void sendRuntimeMessage<WalletGovernanceResponse>({ type: 'wallet_get_governance', proposalDaoId: selectedGovernanceDao ?? undefined, forceRefresh: governanceRefreshNonce > 0 })
      .then((nextGovernance) => {
        if (cancelled) {
          return;
        }
        setGovernance((current) => selectedGovernanceDao ? { ...current, proposals: nextGovernance.proposals, warnings: nextGovernance.warnings } : nextGovernance);
        setGovernanceError(null);
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setGovernance({
          trackedDaos: state.wallet.trackedGovernanceDaoIds,
          discoveredDaos: [],
          delegateDaos: [],
          governedDaos: [],
          memberDaos: 0,
          proposals: [],
          daos: [],
          source: 'none',
          network: state.wallet.selectedNetwork,
          refreshedAt: Date.now()
        });
        setGovernanceError(error instanceof Error ? error.message : 'Unable to load governance proposals.');
      })
      .finally(() => {
        if (!cancelled) {
          setGovernanceLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    state?.activeWallet?.id,
    state?.activeAccount?.publicKey,
    state?.session.locked,
    state?.wallet.selectedChain,
    state?.wallet.selectedNetwork,
    state?.wallet.trackedGovernanceDaoIds,
    governanceRefreshNonce,
    selectedGovernanceDao,
    state?.wallet.setup
  ]);

  useEffect(() => {
    setGovernanceEligibility([]);
    setGovernanceEligibilityError(null);
    setGovernanceEligibilityScanned(false);
    setGovernanceEligibilityLoading(false);
  }, [
    state?.activeWallet?.id,
    state?.activeAccount?.publicKey,
    state?.session.locked,
    state?.wallet.selectedChain,
    state?.wallet.selectedNetwork,
    state?.wallet.setup
  ]);

  useEffect(() => {
    if (!state || !state.access.granted || state.wallet.setup !== 'ready' || state.session.locked || state.wallet.selectedChain !== 'solana') {
      setVerification({
        trackedSpaces: state?.wallet.trackedVerificationSpaceIds ?? [],
        identities: [],
        totalVerified: 0,
        source: 'none',
        network: state?.wallet.selectedNetwork ?? 'mainnet-beta',
        refreshedAt: Date.now()
      });
      setVerificationError(null);
      setVerificationLoading(false);
      return;
    }

    let cancelled = false;
    setVerificationLoading(true);
    void sendRuntimeMessage<WalletVerificationResponse>({ type: 'wallet_get_verification', forceRefresh: verificationRefreshNonce > 0 })
      .then((nextVerification) => {
        if (cancelled) {
          return;
        }
        setVerification(nextVerification);
        setVerificationError(null);
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setVerification({
          trackedSpaces: state.wallet.trackedVerificationSpaceIds,
          identities: [],
          totalVerified: 0,
          source: 'none',
          network: state.wallet.selectedNetwork,
          refreshedAt: Date.now()
        });
        setVerificationError(error instanceof Error ? error.message : 'Unable to load verification status.');
      })
      .finally(() => {
        if (!cancelled) {
          setVerificationLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    state?.activeWallet?.id,
    state?.activeAccount?.publicKey,
    state?.access.granted,
    state?.session.locked,
    state?.wallet.selectedChain,
    state?.wallet.selectedNetwork,
    state?.wallet.trackedVerificationSpaceIds,
    verificationRefreshNonce,
    state?.wallet.setup
  ]);

  const homeBalance = useMemo(
    () => formatBaseUnitAmount(assets.lamports, assets.nativeDecimals ?? 9, assets.nativeSymbol),
    [assets.lamports, assets.nativeDecimals, assets.nativeSymbol]
  );
  const portfolioValue = useMemo(() => formatUsd(assets.totalUsdValue) ?? homeBalance, [assets.totalUsdValue, homeBalance]);
  const nativeAssetValue = useMemo(() => formatUsd(assets.nativeValueUsd), [assets.nativeValueUsd]);
  const nativeAssetChange = useMemo(() => formatPercent(assets.nativePriceChange24h), [assets.nativePriceChange24h]);
  const nativeAssetUnitPrice = useMemo(() => {
    const nativeQuantity =
      typeof assets.lamports === 'number' && Number.isFinite(assets.lamports)
        ? assets.lamports / 10 ** (assets.nativeDecimals ?? 9)
        : null;
    const derivedUnitPrice =
      assets.nativePriceUsd ??
      (typeof assets.nativeValueUsd === 'number' && nativeQuantity !== null && nativeQuantity > 0
        ? assets.nativeValueUsd / nativeQuantity
        : null);
    return formatUnitPrice(derivedUnitPrice);
  }, [assets.lamports, assets.nativeDecimals, assets.nativePriceUsd, assets.nativeValueUsd]);
  const collectibleItems = useMemo(
    () =>
      (assets.collections ?? []).flatMap((collection) =>
        collection.items.map((item) => ({
          ...item,
          collectionId: item.collectionId ?? collection.id,
          collectionName: item.collectionName ?? collection.name,
          collectionSymbol: item.collectionSymbol ?? collection.symbol,
          imageUri: item.imageUri ?? collection.imageUri
        }))
      ),
    [assets.collections]
  );
  const foxReminderLink = useMemo(() => ({ mint: new URLSearchParams(location.search).get('foxMission'), owner: new URLSearchParams(location.search).get('owner') }), []);
  const foxReminderOpened = useRef(false);
  useEffect(() => {
    if (foxReminderOpened.current || !foxReminderLink.mint || activePublicKey !== foxReminderLink.owner || state?.session.locked || state?.wallet.selectedNetwork !== 'mainnet-beta') return;
    const item = collectibleItems.find(item => item.mint === foxReminderLink.mint);
    if (!item) return;
    foxReminderOpened.current = true;
    setHomeTab('collectibles');
    openCollectibleDetails(item);
  }, [collectibleItems, activePublicKey, state?.session.locked, state?.wallet.selectedNetwork, foxReminderLink]);
  const assetOptions = useMemo<AssetOption[]>(() => {
    if (selectedChainValue === 'sui' || selectedChainValue === 'monad' || selectedChainValue === 'ethereum' || selectedChainValue === 'zcash') {
      const isMonad = selectedChainValue === 'monad';
      const isEthereum = selectedChainValue === 'ethereum';
      const isZcash = selectedChainValue === 'zcash';
      const nativeOption: AssetOption = {
        id: selectedChainValue,
        label: assets.nativeSymbol ?? (isZcash ? 'ZEC' : isEthereum ? 'ETH' : isMonad ? 'MON' : 'SUI'),
        name: assets.nativeName ?? (isZcash ? 'Zcash' : isEthereum ? 'Ethereum' : isMonad ? 'Monad' : 'Sui'),
        symbol: assets.nativeSymbol ?? (isZcash ? 'ZEC' : isEthereum ? 'ETH' : isMonad ? 'MON' : 'SUI'),
        balance: privacyModeEnabled ? '***' : homeBalance,
        logoUri: assets.nativeLogoUri,
        asset: {
          kind: isZcash ? ('zec' as const) : isEthereum ? ('eth' as const) : isMonad ? ('mon' as const) : ('sui' as const)
        }
      };

      const chainTokenOptions: AssetOption[] = assets.tokens.map((token) => ({
        id: `${token.mint}:${token.programId}`,
        label: token.symbol ? `${token.symbol} token` : `${formatAddress(token.mint)} token`,
        name: token.name ?? token.symbol ?? formatAddress(token.mint),
        symbol: token.symbol ?? formatAddress(token.mint),
        balance: privacyModeEnabled ? '***' : formatTokenAmount(token),
        logoUri: token.logoUri,
        asset:
          selectedChainValue === 'sui'
            ? {
                kind: 'sui-coin' as const,
                coinType: token.mint,
                decimals: token.decimals
              }
            : {
                kind: 'evm-token' as const,
                tokenAddress: token.mint,
                decimals: token.decimals,
                symbol: token.symbol ?? undefined
              }
      }));

      const customTokenOption: AssetOption[] =
        isEthereum || isMonad
          ? [
              {
                id: 'custom-evm-token',
                label: 'Custom token',
                name: customEvmTokenPreview?.name ?? 'Custom token',
                symbol: customEvmTokenPreview?.symbol ?? 'TOKEN',
                balance: customEvmTokenPreview
                  ? privacyModeEnabled
                    ? '***'
                    : customEvmTokenPreview.amount
                  : customEvmTokenLoading
                    ? 'Loading...'
                    : customEvmTokenAddress.trim()
                      ? 'Preview token'
                      : 'Enter contract',
                asset: {
                  kind: 'evm-token',
                  tokenAddress: customEvmTokenPreview?.tokenAddress ?? customEvmTokenAddress.trim(),
                  decimals: customEvmTokenPreview?.decimals ?? 18,
                  symbol: customEvmTokenPreview?.symbol
                }
              }
            ]
          : [];

      return [nativeOption, ...chainTokenOptions, ...customTokenOption];
    }

    const tokenOptions = assets.tokens.map((token) => ({
      id: `${token.mint}:${token.programId}`,
      label: token.symbol ? `${token.symbol} token` : `${formatAddress(token.mint)} token`,
      name: token.name ?? token.symbol ?? formatAddress(token.mint),
      symbol: token.symbol ?? formatAddress(token.mint),
      balance: privacyModeEnabled ? '***' : formatTokenAmount(token),
      logoUri: token.logoUri,
      asset: {
        kind: 'spl-token' as const,
        mint: token.mint,
        decimals: token.decimals,
        programId: token.programId,
        accountAddress: token.accountAddress
      }
    }));

    return [
      {
        id: 'sol',
        label: 'SOL',
        name: 'Solana',
        symbol: 'SOL',
        balance: privacyModeEnabled ? '***' : homeBalance,
        logoUri: SOLANA_LOGO_URL,
        asset: { kind: 'sol' as const }
      },
      ...tokenOptions
    ];
  }, [
    assets,
    customEvmTokenAddress,
    customEvmTokenLoading,
    customEvmTokenPreview,
    homeBalance,
    privacyModeEnabled,
    selectedChainValue
  ]);
  const sendAssetOptions = useMemo<AssetOption[]>(() => {
    if (selectedChainValue === 'sui' || selectedChainValue === 'monad' || selectedChainValue === 'ethereum' || selectedChainValue === 'zcash') {
      return assetOptions;
    }

    const collectibleOptions = collectibleItems
      .filter((item) => item.accountAddress && item.programId)
      .map((item) => ({
        id: `collectible:${item.mint}:${item.programId}:${item.accountAddress}`,
        label: item.symbol ? `${item.symbol} collectible` : `${formatAddress(item.mint)} collectible`,
        name: item.name ?? item.symbol ?? formatAddress(item.mint),
        symbol: item.symbol ?? 'NFT',
        balance: '1 NFT',
        logoUri: item.imageUri,
        asset: {
          kind: 'spl-token' as const,
          mint: item.mint,
          decimals: 0,
          programId: item.programId!,
          accountAddress: item.accountAddress!
        }
      }));

    return [...assetOptions, ...collectibleOptions];
  }, [assetOptions, collectibleItems, selectedChainValue]);
  const rebalanceAssets = useMemo<RebalanceAsset[]>(() => {
    if (selectedChainValue !== 'solana') return [];
    const solAmount = (assets.lamports ?? 0) / 1_000_000_000;
    const solPrice = assets.nativePriceUsd ?? 0;
    const result: RebalanceAsset[] = solAmount > 0 && solPrice > 0
      ? [{
          mint: JUPITER_SOL_MINT,
          symbol: 'SOL',
          assetClass: 'crypto',
          valueUsd: assets.nativeValueUsd ?? solAmount * solPrice,
          priceUsd: solPrice,
          amountUi: solAmount,
          asset: { kind: 'sol' }
        }]
      : [];
    for (const token of assets.tokens) {
      const priceUsd = token.priceUsd ?? 0;
      const valueUsd = token.valueUsd ?? 0;
      const amountUi = Number(token.amount);
      if (priceUsd <= 0 || valueUsd <= 0 || !Number.isFinite(amountUi)) continue;
      result.push({
        mint: token.mint,
        symbol: token.symbol ?? formatAddress(token.mint),
        assetClass: classifyRebalanceAsset(token),
        valueUsd,
        priceUsd,
        amountUi,
        asset: {
          kind: 'spl-token',
          mint: token.mint,
          decimals: token.decimals,
          programId: token.programId,
          accountAddress: token.accountAddress
        }
      });
    }
    for (const added of rebalanceAddedAssets) {
      if (!result.some((asset) => asset.mint === added.mint)) result.push(added);
    }
    return result.sort((left, right) => right.valueUsd - left.valueUsd);
  }, [assets, rebalanceAddedAssets, selectedChainValue]);
  const rebalanceStableAsset = rebalanceAssets.find((asset) => asset.mint === REBALANCE_STABLE_MINT) ?? null;
  const rebalanceStableValueUsd = rebalanceStableAsset?.valueUsd ?? 0;
  const rebalanceStockCount = rebalanceAssets.filter((asset) => asset.assetClass === 'stock').length;
  const selectedRebalanceStockCount = rebalanceAssets.filter(
    (asset) => asset.assetClass === 'stock' && rebalanceSelectedMints.has(asset.mint)
  ).length;
  const rebalanceLinkedValueUsd = rebalanceAssets
    .filter((asset) => asset.mint === REBALANCE_STABLE_MINT || rebalanceSelectedMints.has(asset.mint))
    .reduce((sum, asset) => sum + asset.valueUsd, 0);
  const rebalanceUnlinkedValueUsd = Math.max(0, (assets.totalUsdValue ?? 0) - rebalanceLinkedValueUsd);
  const rebalanceTargetTotal = [REBALANCE_STABLE_MINT, ...rebalanceSelectedMints]
    .reduce((sum, mint) => sum + (Number(rebalanceTargetWeights[mint]) || 0), 0);

  function equalRebalanceWeights(mints: Iterable<string>) {
    const keys = [REBALANCE_STABLE_MINT, ...Array.from(mints).filter((mint) => mint !== REBALANCE_STABLE_MINT)];
    const base = Math.floor((100 / keys.length) * 100) / 100;
    return Object.fromEntries(keys.map((mint, index) => [
      mint,
      (index === keys.length - 1 ? 100 - base * (keys.length - 1) : base).toFixed(2)
    ]));
  }

  function applyRebalanceSelection(mints: Iterable<string>) {
    const next = new Set(Array.from(mints).filter((mint) => mint !== REBALANCE_STABLE_MINT));
    setRebalanceSelectedMints(next);
    setRebalanceTargetWeights(equalRebalanceWeights(next));
    setRebalancePlan([]);
    setRebalanceError(null);
  }

  useEffect(() => {
    if (rebalanceSelectedMints.size > 0 || rebalanceAssets.length === 0) return;
    const initial = rebalanceAssets
      .filter((asset) => asset.mint !== REBALANCE_STABLE_MINT)
      .slice(0, 3)
      .map((asset) => asset.mint);
    applyRebalanceSelection(initial);
  }, [rebalanceAssets, rebalanceSelectedMints.size]);

  useEffect(() => {
    if (!swapSurfaceActive || selectedChainValue !== 'solana' || rebalanceStockCatalog.length > 0) return;
    let cancelled = false;
    setRebalanceStockCatalogLoading(true);
    void fetchJupiterStockTokens()
      .then(async (tokens) => {
        const prices: Awaited<ReturnType<typeof fetchJupiterPrices>> = await fetchJupiterPrices(
          tokens.map((token) => token.id)
        ).catch(() => ({}));
        if (cancelled) return;
        setRebalanceStockCatalog(tokens.map((token) => ({
          mint: token.id,
          symbol: token.symbol,
          assetClass: 'stock' as const,
          valueUsd: 0,
          priceUsd: prices[token.id]?.usdPrice ?? token.usdPrice ?? 0,
          amountUi: 0,
          asset: {
            kind: 'spl-token' as const,
            mint: token.id,
            decimals: token.decimals,
            programId: token.tokenProgram ?? TOKEN_2022_PROGRAM_ID
          }
        })).filter((asset) => asset.priceUsd > 0).sort((left, right) => left.symbol.localeCompare(right.symbol)));
      })
      .catch((error) => {
        if (!cancelled) setRebalanceError(error instanceof Error ? error.message : 'Unable to load tokenized stocks.');
      })
      .finally(() => {
        if (!cancelled) setRebalanceStockCatalogLoading(false);
      });
    return () => { cancelled = true; };
  }, [rebalanceStockCatalog.length, selectedChainValue, view, swapSurfaceActive]);

  useEffect(() => {
    const query = swapStockSearch.trim();
    if (!swapSurfaceActive) return;
    if (query.length < 2) {
      setSwapTokenSearchResults([]);
      setSwapDiscoverySearching(false);
      return;
    }
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      setSwapDiscoverySearching(true);
      void (selectedChainValue === 'ethereum' || selectedChainValue === 'monad'
        ? searchLifiTokens(selectedChainValue, query).then((tokens) => tokens.map((token) => ({ id: token.address, symbol: token.symbol, decimals: token.decimals, usdPrice: Number(token.priceUSD ?? 0), isVerified: true, tags: ['verified'], tokenProgram: 'erc20' })))
        : selectedChainValue === 'sui'
          ? Promise.resolve(assets.tokens.filter((token) => `${token.name ?? ''} ${token.symbol ?? ''} ${token.mint}`.toLowerCase().includes(query.toLowerCase())).map((token) => ({ id: token.mint, symbol: token.symbol ?? formatAddress(token.mint), decimals: token.decimals, usdPrice: token.priceUsd ?? 0, isVerified: true, tags: ['verified'], tokenProgram: token.programId })))
          : searchJupiterTokens(query))
        .then(async (tokens) => {
          const isMintQuery = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query);
          const eligible = tokens.filter((token) =>
            isMintQuery ||
            token.isVerified === true ||
            token.tags?.includes('verified') ||
            token.tags?.includes('moonshot-verified') ||
            token.tags?.includes('stocks') ||
            token.tags?.includes('xstocks')
          );
          const prices: Awaited<ReturnType<typeof fetchJupiterPrices>> = await fetchJupiterPrices(
            eligible.map((token) => token.id)
          ).catch(() => ({}));
          if (cancelled) return;
          const discovered = eligible.map((token) => {
            const isStock = token.tags?.includes('stocks') || token.tags?.includes('xstocks');
            return ({
            mint: token.id,
            symbol: token.symbol,
            assetClass: isStock ? 'stock' as const : 'crypto' as const,
            valueUsd: 0,
            priceUsd: prices[token.id]?.usdPrice ?? token.usdPrice ?? 0,
            amountUi: 0,
            asset: {
              ...(selectedChainValue === 'ethereum' || selectedChainValue === 'monad'
                ? { kind: 'evm-token' as const, tokenAddress: token.id, decimals: token.decimals, symbol: token.symbol }
                : selectedChainValue === 'sui'
                  ? { kind: 'sui-coin' as const, coinType: token.id, decimals: token.decimals }
                  : { kind: 'spl-token' as const, mint: token.id, decimals: token.decimals, programId: token.tokenProgram ?? (isStock ? TOKEN_2022_PROGRAM_ID : 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') })
            }
          } satisfies RebalanceAsset);
          }).filter((asset) => isMintQuery || asset.priceUsd > 0);
          const stocks = discovered.filter((asset) => asset.assetClass === 'stock');
          setRebalanceStockCatalog((current) => [
            ...current,
            ...stocks.filter((asset) => !current.some((entry) => entry.mint === asset.mint))
          ]);
          setSwapTokenSearchResults(discovered);
        })
        .catch(() => setSwapTokenSearchResults([]))
        .finally(() => {
          if (!cancelled) setSwapDiscoverySearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [assets.tokens, selectedChainValue, swapStockSearch, view, swapSurfaceActive]);

  const selectedAsset = sendAssetOptions.find((option) => option.id === assetId) ?? sendAssetOptions[0];
  const selectedTokenHolding =
    selectedAsset?.asset.kind === 'spl-token' ||
    selectedAsset?.asset.kind === 'sui-coin' ||
    selectedAsset?.asset.kind === 'evm-token'
      ? assets.tokens.find((token) => `${token.mint}:${token.programId}` === assetId) ?? null
      : null;
  const selectedSendCollectible =
    assetId === 'sol'
      ? null
      : collectibleItems.find(
          (item) => `collectible:${item.mint}:${item.programId}:${item.accountAddress}` === assetId
        ) ?? null;
  const selectedSwapInputAsset = assetOptions.find((option) => option.id === swapInputAssetId) ?? assetOptions[0];
  const selectedSwapInputHolding =
    swapInputAssetId === 'sol'
      ? null
      : assets.tokens.find((token) => `${token.mint}:${token.programId}` === swapInputAssetId) ?? null;
  const selectedSwapInputDecimals = getSwapAssetDecimals(selectedSwapInputAsset);
  const nativeSwapMint = selectedChainValue === 'solana' ? JUPITER_SOL_MINT : selectedChainValue === 'sui' ? '0x2::sui::SUI' : LIFI_NATIVE_TOKEN_ADDRESS[selectedChainValue];
  useEffect(() => {
    if (!swapSurfaceActive) return;
    const currentIsSolanaMint = COMMON_SWAP_TOKENS.some((token) => token.mint === swapOutputMint);
    if (selectedChainValue !== 'solana' && (currentIsSolanaMint || !swapOutputMint)) {
      const firstToken = assets.tokens[0]?.mint;
      setSwapOutputMint(firstToken && firstToken !== nativeSwapMint ? firstToken : nativeSwapMint);
    }
  }, [assets.tokens, nativeSwapMint, selectedChainValue, swapOutputMint, view, swapSurfaceActive]);
  const swapOutputOptions = useMemo<SwapOutputOption[]>(() => {
    const ownedTokens: SwapOutputOption[] = assets.tokens.map((token) => ({
      mint: token.mint,
      symbol: token.symbol ?? formatAddress(token.mint)
    }));
    const stockTokens: SwapOutputOption[] = rebalanceStockCatalog.map((stock) => ({
      mint: stock.mint,
      symbol: stock.symbol,
      name: `${stock.symbol} tokenized stock`,
      assetClass: 'stock',
      priceUsd: stock.priceUsd
    }));
    const discoveredTokens: SwapOutputOption[] = swapTokenSearchResults.map((token) => ({
      mint: token.mint,
      symbol: token.symbol,
      name: token.symbol,
      assetClass: 'crypto',
      priceUsd: token.priceUsd
    }));
    const native = selectedChainValue === 'solana'
      ? COMMON_SWAP_TOKENS
      : [{ mint: selectedChainValue === 'sui' ? '0x2::sui::SUI' : LIFI_NATIVE_TOKEN_ADDRESS[selectedChainValue], symbol: assets.nativeSymbol ?? selectedChainValue.toUpperCase(), name: assets.nativeName }];
    return [...native, ...ownedTokens, ...(selectedChainValue === 'solana' ? stockTokens : []), ...discoveredTokens].filter(
      (token, index, allTokens) => allTokens.findIndex((candidate) => candidate.mint === token.mint) === index
    );
  }, [assets.tokens, rebalanceStockCatalog, selectedChainValue, swapTokenSearchResults]);
  const effectiveSwapOutputMint = swapUseCustomOutputMint ? swapCustomOutputMint.trim() : swapOutputMint;
  const selectedSwapOutputToken = assets.tokens.find((token) => token.mint === effectiveSwapOutputMint) ?? null;
  const selectedSwapOutputOption = swapOutputOptions.find((option) => option.mint === effectiveSwapOutputMint) ?? null;
  const swapOutputPickerOptions = useMemo<AssetPickerDisplayOption[]>(
    () =>
      swapOutputOptions.map((option) => {
        const ownedToken = assets.tokens.find((token) => token.mint === option.mint);
        return {
          id: option.mint,
          name:
            option.mint === nativeSwapMint
              ? assets.nativeName ?? selectedChainValue
              : ownedToken?.name ?? option.name ?? option.symbol ?? formatAddress(option.mint),
          symbol: option.symbol ?? ownedToken?.symbol ?? formatAddress(option.mint),
          balance:
            option.mint === nativeSwapMint
              ? privacyModeEnabled
                ? '***'
                : homeBalance
              : ownedToken
                ? privacyModeEnabled
                  ? '***'
                  : formatTokenAmount(ownedToken)
                : 'Not owned yet',
          logoUri: option.mint === nativeSwapMint ? assets.nativeLogoUri ?? (selectedChainValue === 'solana' ? SOLANA_LOGO_URL : undefined) : ownedToken?.logoUri ?? option.logoUri,
          sol: selectedChainValue === 'solana' && option.mint === nativeSwapMint
        };
      }),
    [assets.nativeLogoUri, assets.nativeName, assets.tokens, homeBalance, nativeSwapMint, privacyModeEnabled, selectedChainValue, swapOutputOptions]
  );

  async function handleOpenInTab() {
    openExtensionPage(buildWalletPagePath(view, assetId));
    if (isPopupSurface) {
      window.close();
    }
  }

  async function handleGetSwapQuote(requestId = Date.now()) {
    if (!selectedSwapInputAsset || !effectiveSwapOutputMint) {
      return;
    }
    const normalizedSwapAmount = normalizeDecimalInputForSubmit(swapAmount, selectedSwapInputDecimals);
    if (!normalizedSwapAmount) {
      return;
    }

    try {
      swapQuoteRequestRef.current = requestId;
      setQuotingSwap(true);
      setSwapError(null);
      setSwapResult(null);
      const quote = await sendRuntimeMessage<WalletSwapQuoteResponse>({
        type: 'wallet_get_swap_quote',
        amount: normalizedSwapAmount,
        slippageBps: Number(swapSlippageBps),
        inputAsset: selectedSwapInputAsset.asset,
        outputMint: effectiveSwapOutputMint
      });
      if (swapQuoteRequestRef.current === requestId) {
        setSwapQuote(quote);
        setSwapSelectedRouteId(quote.selectedRouteId);
      }
    } catch (error) {
      if (swapQuoteRequestRef.current === requestId) {
        setSwapQuote(null);
        setSwapSelectedRouteId(null);
        setSwapError(error instanceof Error ? error.message : 'Unable to fetch swap quote.');
      }
    } finally {
      if (swapQuoteRequestRef.current === requestId) {
        setQuotingSwap(false);
      }
    }
  }

  async function handleExecuteSwap() {
    if (!swapQuote || quotingSwap || submittingSwap) {
      return;
    }

    const activeRoute =
      swapQuote.routes.find((route) => route.id === swapSelectedRouteId) ??
      swapQuote.routes[0] ??
      null;
    if (!activeRoute) {
      setSwapError('No swap route is available.');
      return;
    }

    try {
      setSubmittingSwap(true);
      setSwapError(null);
      const result = await sendRuntimeMessage<WalletSwapExecuteResponse>({
        type: 'wallet_execute_swap',
        quoteResponse: activeRoute.quoteResponse,
        password: state?.activeWallet?.signerKind === 'ledger' || canUseUnlockedSigner ? undefined : swapPassword || undefined
      });
      setSwapResult(result);
      setSwapPassword('');
      void refresh().catch(() => {
        // Ignore refresh failures after a successful swap.
      });
    } catch (error) {
      setSwapQuote(null);
      setSwapSelectedRouteId(null);
      setSwapError(error instanceof Error ? error.message : 'Unable to execute swap.');
    } finally {
      setSubmittingSwap(false);
    }
  }

  async function handleSearchRebalanceAssets() {
    const query = rebalanceAssetQuery.trim();
    if (!query) return;
    try {
      setRebalanceAssetSearching(true);
      setRebalanceError(null);
      const tokens = await searchJupiterTokens(query);
      const limited = tokens.slice(0, 8);
      const prices: Awaited<ReturnType<typeof fetchJupiterPrices>> = await fetchJupiterPrices(
        limited.map((token) => token.id)
      ).catch(() => ({}));
      setRebalanceAssetResults(limited.map((token) => ({
        mint: token.id,
        symbol: token.symbol,
        assetClass: token.tags?.includes('stocks') || token.tags?.includes('stock') ? 'stock' : classifyRebalanceAsset({
          mint: token.id,
          symbol: token.symbol,
          name: token.name,
          programId: token.tokenProgram
        }),
        valueUsd: 0,
        priceUsd: prices[token.id]?.usdPrice ?? token.usdPrice ?? 0,
        amountUi: 0,
        asset: {
          kind: 'spl-token' as const,
          mint: token.id,
          decimals: token.decimals,
          programId: token.tokenProgram ?? 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
        }
      } satisfies RebalanceAsset)).filter((asset) => asset.priceUsd > 0));
    } catch (error) {
      setRebalanceAssetResults([]);
      setRebalanceError(error instanceof Error ? error.message : 'Unable to search Jupiter assets.');
    } finally {
      setRebalanceAssetSearching(false);
    }
  }

  function addRebalanceAsset(asset: RebalanceAsset) {
    setRebalanceAddedAssets((current) => current.some((entry) => entry.mint === asset.mint) ? current : [...current, asset]);
    applyRebalanceSelection([...rebalanceSelectedMints, asset.mint]);
    setRebalanceAssetQuery('');
    setRebalanceAssetResults([]);
    setRebalancePlan([]);
  }

  function buildRebalancePlan() {
    setRebalanceError(null);
    setRebalanceSignatures([]);
    const stableAsset = rebalanceStableAsset ?? {
      mint: REBALANCE_STABLE_MINT,
      symbol: 'USDC',
      assetClass: 'stablecoin',
      valueUsd: 0,
      priceUsd: 1,
      amountUi: 0,
      asset: {
        kind: 'spl-token' as const,
        mint: REBALANCE_STABLE_MINT,
        decimals: 6,
        programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
      }
    };
    const selected = [
      stableAsset,
      ...rebalanceAssets.filter(
        (asset) => asset.mint !== REBALANCE_STABLE_MINT && rebalanceSelectedMints.has(asset.mint)
      )
    ];
    if (selected.length < 2 || !selected.some((asset) => asset.mint !== REBALANCE_STABLE_MINT)) {
      setRebalancePlan([]);
      setRebalanceError('Select at least one priced asset to rebalance alongside USDC.');
      return;
    }
    const totalValueUsd = selected.reduce((sum, asset) => sum + asset.valueUsd, 0);
    if (totalValueUsd <= 0) {
      setRebalancePlan([]);
      setRebalanceError('No priced portfolio value is available to rebalance.');
      return;
    }
    if (Math.abs(rebalanceTargetTotal - 100) > 0.01) {
      setRebalancePlan([]);
      setRebalanceError(`Target allocations must total 100%. They currently total ${rebalanceTargetTotal.toFixed(2)}%.`);
      return;
    }
    const sells: RebalanceLeg[] = [];
    const buys: RebalanceLeg[] = [];
    for (const asset of selected) {
      if (asset.mint === REBALANCE_STABLE_MINT) continue;
      const targetWeightPct = Number(rebalanceTargetWeights[asset.mint]) || 0;
      const targetValueUsd = totalValueUsd * targetWeightPct / 100;
      const deltaUsd = asset.valueUsd - targetValueUsd;
      if (Math.abs(deltaUsd) < REBALANCE_MIN_TRADE_USD) continue;
      if (deltaUsd > 0) {
        const maxSellAmount = asset.mint === JUPITER_SOL_MINT
          ? Math.max(0, asset.amountUi - 0.01)
          : asset.amountUi;
        const amountUi = Math.min(deltaUsd / asset.priceUsd, maxSellAmount);
        if (amountUi <= 0) continue;
        sells.push({
          id: `sell:${asset.mint}`,
          side: 'sell',
          input: asset,
          outputMint: REBALANCE_STABLE_MINT,
          amountUi: amountUi.toFixed(asset.asset.kind === 'spl-token' ? Math.min(asset.asset.decimals, 9) : 9).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1'),
          valueUsd: amountUi * asset.priceUsd,
          label: `Sell ${asset.symbol} to USDC`,
          currentValueUsd: asset.valueUsd,
          targetValueUsd,
          targetWeightPct,
          reason: `${asset.symbol} is ${formatUsd(deltaUsd) ?? '$0.00'} above its ${targetWeightPct.toFixed(2)}% target. Selling the excess moves that value into USDC to fund underweight assets.`
        });
      } else {
        // Leave a small USDC buffer for quote movement, slippage and rounding between sequential legs.
        const valueUsd = -deltaUsd * 0.99;
        buys.push({
          id: `buy:${asset.mint}`,
          side: 'buy',
          input: stableAsset,
          outputMint: asset.mint,
          amountUi: valueUsd.toFixed(6).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1'),
          valueUsd,
          label: `Buy ${asset.symbol} with USDC`,
          currentValueUsd: asset.valueUsd,
          targetValueUsd,
          targetWeightPct,
          reason: `${asset.symbol} is ${formatUsd(-deltaUsd) ?? '$0.00'} below its ${targetWeightPct.toFixed(2)}% target. USDC closes most of the gap while leaving a small execution buffer.`
        });
      }
    }
    const sellProceeds = sells.reduce((sum, leg) => sum + leg.valueUsd, 0);
    const buyCost = buys.reduce((sum, leg) => sum + leg.valueUsd, 0);
    if (buyCost > rebalanceStableValueUsd + sellProceeds + 0.01) {
      setRebalancePlan([]);
      setRebalanceError('This plan needs more USDC than the wallet and planned sales can provide. Add USDC or select fewer underweight assets.');
      return;
    }
    if (sells.length === 0 && buys.length === 0) {
      setRebalancePlan([]);
      setRebalanceProgress('The selected portfolio is already within the $1 rebalance threshold.');
      return;
    }
    setRebalanceProgress(null);
    setRebalancePlan([...sells, ...buys]);
  }

  async function executeRebalancePlan() {
    if (rebalancePlan.length === 0) return;
    try {
      const slippageBps = Number(rebalanceSlippageBps);
      if (!Number.isInteger(slippageBps) || slippageBps < 1 || slippageBps > 5000) {
        throw new Error('Slippage must be between 1 and 5000 basis points.');
      }
      setRebalanceExecuting(true);
      setRebalanceError(null);
      setRebalanceSignatures([]);
      const signatures: string[] = [];
      for (let index = 0; index < rebalancePlan.length; index += 1) {
        const leg = rebalancePlan[index];
        setRebalanceProgress(`${index + 1} of ${rebalancePlan.length}: quoting ${leg.label}`);
        const quote = await sendRuntimeMessage<WalletSwapQuoteResponse>({
          type: 'wallet_get_swap_quote',
          amount: leg.amountUi,
          slippageBps,
          inputAsset: leg.input.asset,
          outputMint: leg.outputMint
        });
        const route = quote.routes[0];
        if (!route) throw new Error(`No Jupiter route is available for ${leg.label}.`);
        setRebalanceProgress(`${index + 1} of ${rebalancePlan.length}: confirming ${leg.label}`);
        const result = await sendRuntimeMessage<WalletSwapExecuteResponse>({
          type: 'wallet_execute_swap',
          quoteResponse: route.quoteResponse,
          password: canUseUnlockedSigner ? undefined : rebalancePassword || undefined
        });
        signatures.push(result.signature);
        setRebalanceSignatures([...signatures]);
      }
      setRebalanceProgress(`Rebalance complete — ${signatures.length} swap${signatures.length === 1 ? '' : 's'} confirmed.`);
      setRebalancePassword('');
      setRebalancePlan([]);
      await refresh();
    } catch (error) {
      setRebalanceError(error instanceof Error ? error.message : 'Unable to complete the rebalance.');
    } finally {
      setRebalanceExecuting(false);
    }
  }

  async function handleGetBridgeQuote(requestId = Date.now()) {
    if (!bridgeDestinationChain || !bridgeRecipientValid || !bridgeAmount.trim()) {
      return;
    }

    try {
      bridgeQuoteRequestRef.current = requestId;
      setQuotingBridge(true);
      setBridgeError(null);
      setBridgeResult(null);
      const quote = await sendRuntimeMessage<WalletBridgeQuoteResponse>({
        type: 'wallet_get_bridge_quote',
        asset: bridgeAsset,
        amount: bridgeAmount,
        toChain: bridgeDestinationChain,
        destinationAddress: bridgeDestinationAddress
      });
      validateBridgeQuoteSelection(quote, selectedChainValue, bridgeDestinationChain, bridgeAsset, state?.activeAccount?.publicKey ?? '');
      if (bridgeQuoteRequestRef.current === requestId) {
        setBridgeQuote(quote);
        setBridgeSelectedRouteId(quote.selectedRouteId);
      }
    } catch (error) {
      if (bridgeQuoteRequestRef.current === requestId) {
        setBridgeQuote(null);
        setBridgeSelectedRouteId(null);
        setBridgeError(error instanceof Error ? error.message : 'Unable to fetch a bridge quote.');
      }
    } finally {
      if (bridgeQuoteRequestRef.current === requestId) {
        setQuotingBridge(false);
      }
    }
  }

  async function handleExecuteBridge() {
    if (!bridgeQuote || !bridgeDestinationChain || !bridgeRecipientValid) {
      return;
    }

    const activeRoute =
      bridgeQuote.routes.find((route) => route.id === bridgeSelectedRouteId) ??
      bridgeQuote.routes[0] ??
      null;
    if (!activeRoute) {
      setBridgeError('No bridge route is available.');
      return;
    }

    try {
      setSubmittingBridge(true);
      setBridgeError(null);
      validateBridgeQuoteSelection(bridgeQuote, selectedChainValue, bridgeDestinationChain, bridgeAsset, state?.activeAccount?.publicKey ?? '');
      const result = await sendRuntimeMessage<WalletBridgeExecuteResponse>({
        type: 'wallet_execute_bridge',
        asset: bridgeAsset,
        quoteResponse: activeRoute.quoteResponse,
        toChain: bridgeDestinationChain,
        destinationAddress: bridgeDestinationAddress,
        password: canUseUnlockedSigner ? undefined : bridgePassword || undefined
      });
      setBridgeResult(result);
      setBridgePassword('');
      void refresh().catch(() => undefined);
    } catch (error) {
      setBridgeError(error instanceof Error ? error.message : 'Unable to execute bridge.');
    } finally {
      setSubmittingBridge(false);
    }
  }

  const normalizedQuoteAmount = normalizeDecimalInputForSubmit(swapAmount, selectedSwapInputDecimals);
  const swapQuoteInputKey = swapSurfaceActive &&
    state?.wallet.selectedNetwork === 'mainnet-beta' && selectedSwapInputAsset &&
    normalizedQuoteAmount && effectiveSwapOutputMint.length >= 32 && Number.isFinite(Number(swapSlippageBps))
    ? JSON.stringify({
        network: state.wallet.selectedNetwork, chain: selectedChainValue,
        owner: state.activeAccount?.publicKey, asset: selectedSwapInputAsset.asset,
        amount: normalizedQuoteAmount, output: effectiveSwapOutputMint, slippage: Number(swapSlippageBps)
      })
    : null;

  useSwapQuoteRefresh({
    inputKey: swapQuoteInputKey,
    paused: submittingSwap || Boolean(swapResult),
    invalidate: () => {
      swapQuoteRequestRef.current = 0;
      setQuotingSwap(false);
      setSwapQuote(null);
      setSwapSelectedRouteId(null);
      setSwapError(null);
    },
    request: () => { void handleGetSwapQuote(); }
  });

  async function handleCreateStake(amount: string, voteAccount: string) {
    const context = currentStakingContext.current;
    try {
      setStakeSubmitting('stake');
      setStakeError(null);
      const result = await sendRuntimeMessage<WalletStakeActionResponse>({
        type: 'wallet_stake_create',
        amount,
        voteAccount,
        password: canUseUnlockedSigner ? undefined : stakePassword || undefined
      });
      if (context !== currentStakingContext.current) return false;
      setStakeResult(result);
      setStakePassword('');
      await refreshStakeAccounts();
      void refresh().catch(() => undefined);
      return true;
    } catch (error) {
      if (context !== currentStakingContext.current) return false;
      setStakeError(error instanceof Error ? error.message : 'Unable to create stake account.');
      return false;
    } finally {
      setStakeSubmitting(null);
    }
  }

  async function handleDeactivateStake(stakeAccount: string) {
    const context = currentStakingContext.current;
    try {
      setStakeSubmitting('deactivate');
      setStakeError(null);
      const result = await sendRuntimeMessage<WalletStakeActionResponse>({
        type: 'wallet_stake_deactivate',
        stakeAccount,
        password: canUseUnlockedSigner ? undefined : stakePassword || undefined
      });
      if (context !== currentStakingContext.current) return false;
      setStakeResult(result);
      setStakePassword('');
      await refreshStakeAccounts();
      return true;
    } catch (error) {
      if (context !== currentStakingContext.current) return false;
      setStakeError(error instanceof Error ? error.message : 'Unable to deactivate stake account.');
      return false;
    } finally {
      setStakeSubmitting(null);
    }
  }

  async function handleWithdrawStake(stakeAccount: string, amount: string) {
    const context = currentStakingContext.current;
    try {
      setStakeSubmitting('withdraw');
      setStakeError(null);
      const result = await sendRuntimeMessage<WalletStakeActionResponse>({
        type: 'wallet_stake_withdraw',
        stakeAccount,
        amount,
        password: canUseUnlockedSigner ? undefined : stakePassword || undefined
      });
      if (context !== currentStakingContext.current) return false;
      setStakeResult(result);
      setStakePassword('');
      await refreshStakeAccounts();
      void refresh().catch(() => undefined);
      return true;
    } catch (error) {
      if (context !== currentStakingContext.current) return false;
      setStakeError(error instanceof Error ? error.message : 'Unable to withdraw stake.');
      return false;
    } finally {
      setStakeSubmitting(null);
    }
  }

  async function handleOpenInSidePanel() {
    try {
      setSurfaceError(null);
      await openExtensionSidePanel();
      if (isPopupSurface) {
        window.close();
      }
    } catch (nextError) {
      setSurfaceError(nextError instanceof Error ? nextError.message : 'Unable to open the side panel.');
    }
  }

  async function handleCopyAddress() {
    if (!activePublicKey) {
      return;
    }
    try {
      await navigator.clipboard.writeText(activePublicKey);
      setCopyReceipt({ address: activePublicKey });
    } catch {
      setSurfaceError('Unable to copy the wallet address.');
    }
  }

  async function handleCopyWalletAddress(walletId: string, address: string | undefined) {
    if (!address) {
      return;
    }
    await navigator.clipboard.writeText(address);
    setCopiedWalletId(walletId);
    window.setTimeout(() => {
      setCopiedWalletId((current) => (current === walletId ? null : current));
    }, 1200);
  }

  useEffect(() => {
    const normalizedRecipient = recipient.trim();
    const selectedChain = state?.wallet.selectedChain ?? 'solana';
    if (selectedChain !== 'solana' || !isSupportedSolanaRecipientDomain(normalizedRecipient)) {
      setRecipientResolution(null);
      setRecipientResolutionError(null);
      setRecipientResolutionLoading(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setRecipientResolutionLoading(true);
      setRecipientResolution(null);
      setRecipientResolutionError(null);
      void sendRuntimeMessage<RecipientResolutionResponse>({
        type: 'wallet_resolve_recipient',
        recipient: normalizedRecipient
      })
        .then((nextResolution) => {
          if (!active) {
            return;
          }

          setRecipientResolution(nextResolution);
          setRecipientResolutionError(null);
        })
        .catch((nextError) => {
          if (!active) {
            return;
          }

          setRecipientResolution(null);
          setRecipientResolutionError(nextError instanceof Error ? nextError.message : 'Unable to resolve recipient.');
        })
        .finally(() => {
          if (active) {
            setRecipientResolutionLoading(false);
          }
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [recipient, state?.wallet.selectedChain]);

  useEffect(() => {
    if (!recipientScannerVisible) {
      return;
    }

    let active = true;
    let frameId = 0;
    let stream: MediaStream | null = null;

    const startScanner = async () => {
      const video = recipientScannerVideoRef.current;
      if (!video) {
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera scanning is not available in this browser.');
      }

      const detectorCtor = (
        window as Window & {
          BarcodeDetector?: new (options?: { formats?: string[] }) => {
            detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;
      if (!detectorCtor) {
        throw new Error('QR scanning is not available in this browser.');
      }

      setRecipientScannerError(null);
      setRecipientScannerLoading(true);
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment'
        },
        audio: false
      });

      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      await video.play();
      const detector = new detectorCtor({ formats: ['qr_code'] });

      const scanFrame = async () => {
        if (!active) {
          return;
        }

        if (video.readyState >= 2) {
          const codes = await detector.detect(video).catch(() => []);
          const match = codes.find((entry) => typeof entry.rawValue === 'string' && entry.rawValue.trim().length > 0);
          if (match?.rawValue) {
            const normalized = normalizeScannedRecipientInput(match.rawValue);
            if (normalized) {
              setRecipient(normalized);
              setRecipientScannerVisible(false);
              setRecipientScannerError(null);
              return;
            }
          }
        }

        frameId = window.requestAnimationFrame(() => {
          void scanFrame();
        });
      };

      setRecipientScannerLoading(false);
      void scanFrame();
    };

    void startScanner().catch((nextError) => {
      if (active) {
        setRecipientScannerLoading(false);
        setRecipientScannerVisible(false);
        const message = nextError instanceof Error ? nextError.message : 'Unable to start QR scanning.';
        setRecipientScannerError(message);
        setSendError(message);
      }
    });

    return () => {
      active = false;
      setRecipientScannerLoading(false);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      const video = recipientScannerVideoRef.current;
      if (video) {
        video.pause();
        video.srcObject = null;
      }
    };
  }, [recipientScannerVisible]);

  async function refreshAssetDetails(nextToken: Pick<TokenHolding, 'mint' | 'accountAddress' | 'programId'>) {
    try {
      setAssetDetailsLoading(true);
      setAssetDetailsError(null);
      const nextDetails = await sendRuntimeMessage<TokenDetailsResponse>({
        type: 'wallet_get_token_details',
        mint: nextToken.mint,
        accountAddress: nextToken.accountAddress,
        programId: nextToken.programId
      });
      setAssetDetails(nextDetails);
    } catch (error) {
      setAssetDetailsError(error instanceof Error ? error.message : 'Unable to load token details.');
      setAssetDetails(null);
    } finally {
      setAssetDetailsLoading(false);
    }
  }

  async function refreshTokenActivity(accountAddress: string) {
    setTokenActivityLoading(true);
    setTokenActivityError(null);
    try {
      const response = await sendRuntimeMessage<WalletActivityResponse>({
        type: 'wallet_get_token_activity',
        accountAddress,
        limit: 20
      });
      setTokenActivity(response.items);
    } catch (error) {
      setTokenActivity([]);
      setTokenActivityError(error instanceof Error ? error.message : 'Unable to load token activity.');
    } finally {
      setTokenActivityLoading(false);
    }
  }

  function openAssetDetails(nextToken: TokenHolding) {
    setAssetId(`${nextToken.mint}:${nextToken.programId}`);
    setSelectedCollectible(null);
    setAssetDetails(null);
    setAssetDetailsError(null);
    setTokenActivity([]);
    setTokenActivityError(null);
    setAssetJsonMetadata(null);
    setAssetActionMode(null);
    setTokenActionError(null);
    setTokenActionResult(null);
    setBurnAmount('');
    setBurnPassword('');
    setView('asset');

    if (wideTrading) openSwapForAsset(`${nextToken.mint}:${nextToken.programId}`, '', null, undefined, true);
    void refreshAssetDetails(nextToken);
    void refreshTokenActivity(nextToken.accountAddress);
  }

  function openCollectibleDetails(item: CollectibleItem) {
    setSelectedCollectible(item);
    setAssetJsonMetadata(null);
    setAssetActionMode(null);
    setTokenActionError(null);
    setTokenActionResult(null);
    setBurnAmount('');
    setBurnPassword('');
    setView('asset');

    if (!isSolanaChain) {
      setAssetId(`${item.mint}:${item.programId ?? ''}`);
      setAssetDetails(null);
      setAssetDetailsError(null);
      return;
    }

    if (!item.accountAddress || !item.programId) {
      setAssetDetails(null);
      setAssetDetailsError('This collectible is missing token account metadata, so Grape cannot inspect it yet.');
      return;
    }

    setAssetId(`${item.mint}:${item.programId}`);
    setAssetDetails(null);
    setAssetDetailsError(null);
    void refreshAssetDetails({
      mint: item.mint,
      accountAddress: item.accountAddress,
      programId: item.programId
    });
  }

  function openSend(nextAssetId = 'sol') {
    setSendPrivate(false); setPrivateSendReview(false);
    setHoudiniDeposit(null);
    setAssetId(nextAssetId);
    setSendAssetPickerOpen(false);
    setRecipientScannerVisible(false);
    setRecipientScannerError(null);
    setSendError(null);
    setSendResult(null);
    setView('send');
  }

  async function handleOpenRecipientScanner() {
    setSendError(null);
    if (isPopupSurface) {
      await openExtensionPage(`send.html?${new URLSearchParams({
        ...(assetId && assetId !== 'sol' ? { asset: assetId } : {}),
        scan: '1'
      }).toString()}`);
      window.close();
      return;
    }

    setRecipientScannerError(null);
    setRecipientScannerVisible((current) => !current);
  }

  function openSendForCollectible(item: CollectibleItem) {
    setSendPrivate(false); setPrivateSendReview(false);
    if (!item.accountAddress || !item.programId) {
      setSurfaceError('This collectible is missing token account metadata, so it cannot be sent yet.');
      return;
    }

    setAssetId(`collectible:${item.mint}:${item.programId}:${item.accountAddress}`);
    setAmount('1');
    setRecipient('');
    setPassword('');
    setSendAssetPickerOpen(false);
    setRecipientScannerVisible(false);
    setRecipientScannerError(null);
    setSendError(null);
    setSendResult(null);
    setView('send');
  }

  function openSwapForAsset(
    nextAssetId: string,
    initialAmount = '',
    advisory: string | null = null,
    preferredOutputMint?: string,
    embed = view === 'asset' && wideTrading
  ) {
    const nextAsset =
      assetOptions.find((option) => option.id === nextAssetId) ??
      assetOptions.find((option) => option.id === 'sol') ??
      assetOptions[0];
    if (!nextAsset) {
      return;
    }

    const chainNativeMint = selectedChainValue === 'solana' ? JUPITER_SOL_MINT : selectedChainValue === 'sui' ? '0x2::sui::SUI' : LIFI_NATIVE_TOKEN_ADDRESS[selectedChainValue];
    const inputMint = nextAsset.asset.kind === 'spl-token' ? nextAsset.asset.mint
      : nextAsset.asset.kind === 'sui-coin' ? nextAsset.asset.coinType
        : nextAsset.asset.kind === 'evm-token' ? nextAsset.asset.tokenAddress : chainNativeMint;
    const fallbackToken = assets.tokens.find((token) => token.mint !== inputMint)?.mint;
    const defaultOutputMint = preferredOutputMint ?? (selectedChainValue === 'solana'
      ? inputMint === COMMON_SWAP_TOKENS[1].mint ? JUPITER_SOL_MINT : COMMON_SWAP_TOKENS[1].mint
      : inputMint === chainNativeMint ? fallbackToken ?? '' : chainNativeMint);

    setSwapInputAssetId(nextAsset.id);
    setSwapOutputMint(defaultOutputMint);
    setSwapUseCustomOutputMint(false);
    setSwapCustomOutputMint('');
    setSwapInputPickerOpen(false);
    setSwapOutputPickerOpen(false);
    setSwapAmount(initialAmount);
    setSwapQuote(null);
    setSwapResult(null);
    setSwapError(null);
    setSwapAdvisory(advisory);
    setInlineSwap(embed);
    if (!embed) setView('swap');
  }

  async function handleOpenBurn() {
    if (!assetDetails) return;

    const inputAsset = assetOptions.find((option) => option.id === assetId)?.asset;
    if (!inputAsset || inputAsset.kind !== 'spl-token' || wallet.selectedNetwork !== 'mainnet-beta') {
      setAssetActionMode('burn');
      setBurnAmount('');
      setBurnConfirmation('');
      return;
    }

    try {
      setAssessingBurn(true);
      setTokenActionError(null);
      const quote = await sendRuntimeMessage<WalletSwapQuoteResponse>({
        type: 'wallet_get_swap_quote',
        amount: assetDetails.amount,
        slippageBps: 50,
        inputAsset,
        outputMint: JUPITER_SOL_MINT
      });
      const bestRoute = quote.routes[0];
      const outputSol = Number(bestRoute?.outputAmountUi ?? '0');
      if (bestRoute && Number.isFinite(outputSol) && outputSol > SOLANA_SWAP_FEE_ESTIMATE_SOL) {
        const advisory =
          `Jupiter can return approximately ${outputSol.toLocaleString(undefined, { maximumFractionDigits: 9 })} SOL. ` +
          `That is greater than the estimated ${SOLANA_SWAP_FEE_ESTIMATE_SOL} SOL transaction cost, so Grape prepared a swap to preserve the value first.`;
        openSwapForAsset(assetId, assetDetails.amount, advisory, JUPITER_SOL_MINT);
        return;
      }
    } catch {
      // No executable Jupiter route means the token can continue to the burn flow.
    } finally {
      setAssessingBurn(false);
    }

    setSwapAdvisory(null);
    setAssetActionMode('burn');
    setBurnAmount('');
    setBurnConfirmation('');
  }

  async function refreshSecurityReport() {
    const request = ++securityRequestRef.current;
    try {
      setSecurityLoading(true);
      setSecurityError(null);
      const nextReport = await sendRuntimeMessage<WalletSecurityReportResponse>({
        type: 'wallet_get_security_report'
      });
      if (request === securityRequestRef.current) setSecurityReport(nextReport);
    } catch (error) {
      if (request === securityRequestRef.current) setSecurityError(error instanceof Error ? error.message : 'Unable to load the security report.');
    } finally {
      if (request === securityRequestRef.current) setSecurityLoading(false);
    }
  }

  async function refreshReclaimableAccounts() {
    try {
      setReclaimLoading(true);
      setReclaimError(null);
      const response = await sendRuntimeMessage<ReclaimableTokenAccountsResponse>({
        type: 'wallet_get_reclaimable_token_accounts'
      });
      setReclaimAccounts(response.accounts);
      setSelectedReclaimAccounts((selected) => new Set([...selected].filter((address) => response.accounts.some((account) => account.accountAddress === address))));
    } catch (error) {
      setReclaimError(error instanceof Error ? error.message : 'Unable to scan for reclaimable token accounts.');
    } finally {
      setReclaimLoading(false);
    }
  }

  async function handleReclaimRent() {
    const accounts = reclaimAccounts.filter((account) => selectedReclaimAccounts.has(account.accountAddress));
    if (accounts.length === 0) return;
    const grossSol = accounts.reduce((total, account) => total + account.lamports, 0) / 1_000_000_000;
    if (!window.confirm(`Close ${accounts.length} empty token account${accounts.length === 1 ? '' : 's'} and reclaim approximately ${grossSol.toFixed(6)} SOL before network fees? This cannot be undone.`)) return;
    try {
      setReclaimSubmitting(true);
      setReclaimError(null);
      setReclaimResult(null);
      const result = await sendRuntimeMessage<ReclaimTokenAccountsResponse>({
        type: 'wallet_reclaim_token_accounts',
        accounts: accounts.map(({ mint, accountAddress, programId }) => ({ mint, accountAddress, programId })),
        password: state?.activeWallet?.signerKind === 'ledger' || canUseUnlockedSigner ? undefined : reclaimPassword || undefined
      });
      setReclaimResult(result);
      setReclaimPassword('');
      setSelectedReclaimAccounts(new Set());
      await refresh();
      await refreshReclaimableAccounts();
    } catch (error) {
      setReclaimError(error instanceof Error ? error.message : 'Unable to reclaim token-account rent.');
    } finally {
      setReclaimSubmitting(false);
    }
  }

  async function handleBurnToken() {
    if (!assetDetails) {
      return;
    }

    const requestedAmount = Number(burnAmount);
    const availableAmount = Number(assetDetails.amount);
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0 || requestedAmount > availableAmount) {
      setTokenActionError(`Enter an amount greater than zero and no more than ${assetDetails.amount}.`);
      return;
    }

    const symbol = assetDetails.symbol?.trim() || 'TOKEN';
    const holdingAmount = Number(selectedTokenHolding?.amount);
    const unitPriceUsd =
      selectedTokenHolding?.priceUsd ??
      (typeof selectedTokenHolding?.valueUsd === 'number' && Number.isFinite(holdingAmount) && holdingAmount > 0
        ? selectedTokenHolding.valueUsd / holdingAmount
        : null);
    const estimatedValue =
      typeof unitPriceUsd === 'number' && Number.isFinite(unitPriceUsd)
        ? requestedAmount * unitPriceUsd
        : null;
    const valueWarning = estimatedValue !== null && estimatedValue > 0
      ? ` This will destroy approximately ${formatUsd(estimatedValue)} of value.`
      : '';
    if (!window.confirm(`Permanently burn ${burnAmount} ${symbol}?${valueWarning} Burned tokens cannot be recovered.`)) {
      return;
    }

    try {
      setTokenActionSubmitting('burn');
      setTokenActionError(null);
      const result = await sendRuntimeMessage<TokenActionResponse>({
        type: 'wallet_burn_token',
        mint: assetDetails.mint,
        accountAddress: assetDetails.accountAddress,
        amount: burnAmount,
        decimals: assetDetails.decimals,
        programId: assetDetails.programId,
        password: burnPassword || undefined
      });
      setTokenActionResult(result);
      setBurnAmount('');
      setBurnConfirmation('');
      setBurnPassword('');
      await refresh();
      await refreshAssetDetails(assetDetails);
      setAssetActionMode(null);
      if (view === 'security') {
        await refreshSecurityReport();
      }
    } catch (error) {
      setTokenActionError(error instanceof Error ? error.message : 'Unable to burn the token.');
    } finally {
      setTokenActionSubmitting(null);
    }
  }

  async function handleConfidentialTokenAction(
    action: 'balance' | 'configure' | 'deposit' | 'apply' | 'withdraw' | 'transfer'
  ) {
    if (!assetDetails) return;
    if ((action === 'deposit' || action === 'withdraw' || action === 'transfer') && !confidentialAmount.trim()) {
      setConfidentialError('Enter an amount.');
      return;
    }
    if (action === 'transfer' && !confidentialDestination.trim()) {
      setConfidentialError('Enter the recipient Token-2022 account address.');
      return;
    }
    if (action === 'apply' && !window.confirm('Apply all pending confidential funds to the private available balance?')) return;
    try {
      setConfidentialSubmitting(true);
      setConfidentialError(null);
      setConfidentialResult(null);
      const result = await sendRuntimeMessage<ConfidentialTokenActionResponse>({
        type: 'wallet_confidential_token_action',
        action,
        mint: assetDetails.mint,
        accountAddress: assetDetails.accountAddress,
        decimals: assetDetails.decimals,
        amount: action === 'deposit' || action === 'withdraw' || action === 'transfer' ? confidentialAmount.trim() : undefined,
        destinationTokenAccount: action === 'transfer' ? confidentialDestination.trim() : undefined,
        password: state?.activeWallet?.signerKind === 'ledger' || canUseUnlockedSigner ? undefined : confidentialPassword || undefined
      });
      setConfidentialResult(result);
      setConfidentialAmount('');
      setConfidentialDestination('');
      setConfidentialPassword('');
      setConfidentialAction(null);
      await refresh();
      await refreshAssetDetails(assetDetails);
    } catch (error) {
      setConfidentialError(error instanceof Error ? error.message : 'Unable to complete the confidential action.');
    } finally {
      setConfidentialSubmitting(false);
    }
  }

  async function handleMakeTokenConfidential() {
    if (!assetDetails || !makeConfidentialAmount.trim()) {
      setMakeConfidentialError('Enter an amount to make confidential.');
      return;
    }
    if (!window.confirm(`Convert ${makeConfidentialAmount} ${assetDetails.symbol ?? 'tokens'} into its canonical confidential Token-2022 representation? The wrapped asset remains redeemable 1:1.`)) return;
    try {
      setMakeConfidentialSubmitting(true);
      setMakeConfidentialError(null);
      const result = await sendRuntimeMessage<MakeTokenConfidentialResponse>({
        type: 'wallet_make_token_confidential',
        mint: assetDetails.mint,
        accountAddress: assetDetails.accountAddress,
        programId: assetDetails.programId,
        decimals: assetDetails.decimals,
        amount: makeConfidentialAmount.trim(),
        password: canUseUnlockedSigner ? undefined : makeConfidentialPassword || undefined
      });
      setMakeConfidentialResult(result);
      setMakeConfidentialAmount('');
      setMakeConfidentialPassword('');
      setMakeConfidentialOpen(false);
      await refresh();
    } catch (error) {
      setMakeConfidentialError(error instanceof Error ? error.message : 'Unable to make this token confidential.');
    } finally {
      setMakeConfidentialSubmitting(false);
    }
  }

  async function handleUnwrapConfidentialToken() {
    if (!assetDetails?.tokenWrap || !confidentialAmount.trim()) return;
    if (!window.confirm(`Convert ${confidentialAmount} ${assetDetails.symbol ?? 'wrapped tokens'} back to the original token? Only the public wrapped balance can be converted.`)) return;
    try {
      setConfidentialSubmitting(true);
      setConfidentialError(null);
      await sendRuntimeMessage({
        type: 'wallet_unwrap_confidential_token',
        wrappedMint: assetDetails.mint,
        wrappedTokenAccount: assetDetails.accountAddress,
        decimals: assetDetails.decimals,
        amount: confidentialAmount.trim(),
        password: canUseUnlockedSigner ? undefined : confidentialPassword || undefined
      });
      setConfidentialAmount('');
      setConfidentialPassword('');
      setConfidentialAction(null);
      await refresh();
      setView('home');
    } catch (error) {
      setConfidentialError(error instanceof Error ? error.message : 'Unable to convert back to the original token.');
    } finally {
      setConfidentialSubmitting(false);
    }
  }

  async function handleCloseTokenAccount() {
    if (!assetDetails) {
      return;
    }

    try {
      setTokenActionSubmitting('close');
      setTokenActionError(null);
      const result = await sendRuntimeMessage<TokenActionResponse>({
        type: 'wallet_close_token_account',
        mint: assetDetails.mint,
        accountAddress: assetDetails.accountAddress,
        programId: assetDetails.programId,
        password: burnPassword || undefined
      });
      setTokenActionResult(result);
      setBurnPassword('');
      await refresh();
      setAssetActionMode(null);
      setView('home');
    } catch (error) {
      setTokenActionError(error instanceof Error ? error.message : 'Unable to close the token account.');
    } finally {
      setTokenActionSubmitting(null);
    }
  }

  async function handleRunIncidentResponse() {
    try {
      setIncidentSubmitting(true);
      setIncidentError(null);
      const result = await sendRuntimeMessage<IncidentResponseResponse>({
        type: 'wallet_run_incident_response',
        safeWallet: incidentSafeWallet,
        reserveSol: incidentReserveSol,
        password: incidentPassword || undefined,
        ...incidentOptions
      });
      setIncidentResult(result);
      setIncidentPassword('');
      await refresh();
      await refreshSecurityReport();
    } catch (error) {
      setIncidentError(error instanceof Error ? error.message : 'Unable to run incident response.');
    } finally {
      setIncidentSubmitting(false);
    }
  }

  async function handleSend() {
    if (sendPrivate && !houdiniDeposit) {
      if (!import.meta.env.VITE_HOUDINI_API_URL || state?.wallet.chainState[selectedChain].selectedNetwork !== 'mainnet-beta' || selectedSendCollectible || !selectedAsset || assetId === 'custom-evm-token') { setSendError('Private send is not available for this asset or network.'); return; }
      setPrivateSendReview(true); return;
    }
    if (!selectedAsset) {
      return;
    }

    try {
      if (houdiniDeposit && (depositProblem(houdiniDeposit.entry) || recipient !== houdiniDeposit.entry.order.depositAddress || amount !== depositAmount(houdiniDeposit.entry) || assetId !== houdiniDeposit.assetId || state?.activeAccount?.publicKey !== houdiniDeposit.owner)) throw new Error('Houdini deposit details changed or expired. Return to Houdini and refresh the order.');
      setSubmitting(true);
      setSendError(null);
      const sendAsset =
        selectedAsset.asset.kind === 'evm-token' && assetId === 'custom-evm-token'
          ? customEvmTokenPreview
            ? {
                kind: 'evm-token' as const,
                tokenAddress: customEvmTokenPreview.tokenAddress,
                decimals: customEvmTokenPreview.decimals,
                symbol: customEvmTokenPreview.symbol
              }
            : null
          : selectedAsset.asset;

      if (!sendAsset) {
        throw new Error('Enter a valid token contract before sending.');
      }

      const nextResult = await sendRuntimeMessage<SendTransferResponse>({
        type: 'wallet_send_transfer',
        recipient,
        amount,
        password: canUseUnlockedSigner ? undefined : password || undefined,
        asset: sendAsset
      });
      if (houdiniDeposit) {
        await recordHoudiniDeposit({ getItem: async key => (await chrome.storage.local.get(key))[key] ?? null, setItem: async (key, value) => { await chrome.storage.local.set({ [key]: value }); } }, import.meta.env.VITE_HOUDINI_API_URL, houdiniDeposit.owner, houdiniDeposit.entry.order.houdiniId, nextResult.signature).catch(() => {});
        setHoudiniDeposit(null);
      }
      setSendResult(nextResult);
      setSendError(null);
      setRecipient('');
      setAmount('');
      setPassword('');
      setContactEditorVisible(false);
      setContactLabel('');
      setContactError(null);
      setRecipientScannerVisible(false);
      setRecipientScannerError(null);
    } catch (nextError) {
      setSendError(nextError instanceof Error ? nextError.message : 'Unable to send transfer.');
    } finally {
      setSubmitting(false);
    }

    void refresh().catch(() => {
      // Do not convert a successful send into a failed one because a follow-up refresh was flaky.
    });
  }

  const wallet =
    state?.wallet ??
    ({
      setup: 'empty',
      wallets: [],
      selectedTheme: 'grape',
      customTheme: DEFAULT_CUSTOM_THEME,
      themeBackgroundStyle: 'gradient',
      themeMotionIntensity: 'expressive',
      autoConnectEnabled: true,
      dappApprovalMode: 'strict',
      privacyMode: false,
      trackedReputationSpaceIds: [],
      trackedVerificationSpaceIds: [],
      trackedGovernanceDaoIds: [],
      selectedChain: 'solana',
      selectedNetwork: 'mainnet-beta',
      customRpcUrls: {},
      selectedWalletIds: {},
      chainState: {
        solana: { selectedNetwork: 'mainnet-beta', customRpcUrls: {} },
        sui: { selectedNetwork: 'mainnet-beta' },
        monad: { selectedNetwork: 'mainnet-beta' },
        ethereum: { selectedNetwork: 'mainnet-beta' },
        zcash: { selectedNetwork: 'mainnet-beta' }
      },
      idleTimeoutMs: 5 * 60_000
    } as WalletStateResponse['wallet']);
  const session = state?.session ?? ({ locked: true } as WalletStateResponse['session']);
  const permissions = state?.permissions ?? [];
  const canUseUnlockedSigner = state?.canUseUnlockedSigner ?? false;
  const activeWallet = state?.activeWallet;
  const isWatchOnlyWallet = activeWallet?.signerKind === 'watch-only';
  const governanceVotingReady = !session.locked && !isWatchOnlyWallet;
  const governanceVotingFallbackReady = !isWatchOnlyWallet && (governanceVotingReady || !!governancePassword.trim());
  const governanceVoteErrorRequiresFallback = !!governanceVoteError && (
    governanceVoteError.includes('Enter your password') ||
    governanceVoteError.includes('device unlock') ||
    governanceVoteError.includes('Vote signing session is out of sync') ||
    governanceVoteError.includes('Password is required to sign')
  );
  const governanceNeedsSigningFallback = !isWatchOnlyWallet && (
    !governanceVotingReady ||
    !!governancePassword.trim() ||
    governanceVoteErrorRequiresFallback
  );
  const recentRecipients = state?.recentRecipients ?? [];
  const contacts = state?.contacts ?? [];
  const normalizedRecipient = formatSavedRecipient(recipient);
  const existingContact = contacts.find((entry) => entry.recipient === normalizedRecipient);
  const privacyMode = wallet.privacyMode;
  const selectedChain = wallet.selectedChain;
  const selectedWalletIdForChain = getSelectedWalletIdForChain(wallet, selectedChain);
  const selectedWalletProfile =
    wallet.wallets.find((entry) => entry.id === selectedWalletIdForChain) ??
    wallet.wallets.find((entry) => entry.chain === selectedChain) ??
    wallet.wallets[0];
  const biometricUnlockConfig = resolveBiometricUnlockConfig(wallet, selectedWalletProfile);
  const isSolanaChain = selectedChain === 'solana';
  const isSuiChain = selectedChain === 'sui';
  const isMonadChain = selectedChain === 'monad';
  const isEthereumChain = selectedChain === 'ethereum';
  const isZcashChain = selectedChain === 'zcash';
  const selectedNetworkLabel = formatNetworkLabel(selectedChain, wallet.selectedNetwork);
  const totalEffectiveReputationPoints = reputation.spaces.reduce((sum, space) => sum + BigInt(space.effectivePoints), BigInt(0)).toString();
  const totalLatestSeasonReputationPoints = reputation.spaces.reduce((sum, space) => sum + BigInt(space.latestSeasonPoints), BigInt(0)).toString();
  const verificationDaoNameMap = new Map<string, string>([
    ...reputation.spaces
      .filter((space) => !!space.name)
      .map((space) => [space.daoId, space.name ?? formatAddress(space.daoId)] as const),
    ...governance.daos.map((dao) => [dao.daoId, dao.realmName] as const)
  ]);
  const trackedVerificationDaoCount = new Set([
    ...wallet.trackedVerificationSpaceIds,
    ...verification.trackedSpaces
  ]).size;
  const verificationLinkedIdentityCount = verification.identities.length;
  const governancePowerForSort = (dao: WalletGovernanceResponse['daos'][number]) => [
    { amount: dao.communityVotingPower, decimals: dao.communityTokenDecimals },
    { amount: dao.delegateCommunityVotingPower, decimals: dao.communityTokenDecimals },
    { amount: dao.councilVotingPower },
    { amount: dao.delegateCouncilVotingPower }
  ];
  const visibleGovernanceDaos = governance.daos.filter((dao) => [dao.communityVotingPower, dao.councilVotingPower, dao.delegateCommunityVotingPower, dao.delegateCouncilVotingPower].some(hasPositiveGovernancePower)).sort((a, b) => compareGovernancePower(governancePowerForSort(b), governancePowerForSort(a)) || a.realmName.localeCompare(b.realmName) || a.daoId.localeCompare(b.daoId));
  const visibleGovernanceDaoIds = new Set(visibleGovernanceDaos.map((dao) => dao.daoId));
  const workspaceId = selectedCommunityId || selectedGovernanceDao || '';
  const fullGovernanceWorkspace = governanceWorkspaceView.id === workspaceId && governanceWorkspaceView.view === 'full' && visibleGovernanceDaoIds.has(workspaceId);
  const workspaceSpaces = communitySpaceIds(workspaceId, governance.daos.some(dao => dao.daoId === workspaceId));
  const workspaceReputationId = workspaceSpaces.reputation && (workspaceSpaces.reputation === 'By2sVGZXwfQq6rAiAM3rNPJ9iQfb5e2QhnF4YjJ4Bip' || reputation.spaces.some(space => space.daoId === workspaceSpaces.reputation)) ? workspaceSpaces.reputation : null;
  const workspaceVerificationId = workspaceSpaces.verification && (workspaceSpaces.verification === 'By2sVGZXwfQq6rAiAM3rNPJ9iQfb5e2QhnF4YjJ4Bip' || verification.trackedSpaces.includes(workspaceSpaces.verification) || verification.identities.some(identity => identity.daoId === workspaceSpaces.verification)) ? workspaceSpaces.verification : null;

  const visibleGovernanceProposals = governance.proposals.filter((proposal) => proposal.daoId === selectedGovernanceDao && visibleGovernanceDaoIds.has(proposal.daoId));
  const liveGovernanceProposalCount = visibleGovernanceProposals.filter((proposal) => {
    const timeMeta = getGovernanceProposalTimeMeta(proposal);
    return proposal.stateCode === 2 && timeMeta.votingWindowOpen;
  }).length;
  const detectedGovernanceDaoIds = new Set([
    ...governance.discoveredDaos,
    ...governance.delegateDaos,
    ...governance.governedDaos
  ]);
  const totalGovernanceDaoCount = visibleGovernanceDaoIds.size;
  const selectedNetworkCustomRpc =
    selectedChain === 'sui'
      ? wallet.chainState.sui.customRpcUrl ?? ''
      : selectedChain === 'monad'
        ? wallet.chainState.monad.customRpcUrl ?? ''
      : selectedChain === 'ethereum'
        ? wallet.chainState.ethereum.customRpcUrl ?? ''
      : selectedChain === 'zcash'
        ? wallet.chainState.zcash.customRpcUrl ?? ''
      : wallet.customRpcUrls[wallet.selectedNetwork] ?? '';

  async function handleWalletSelect(walletId: string) {
    await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_select',
      walletId
    });
    setView('home');
    await refresh();
  }

  async function handleChainSelect(chain: WalletStateResponse['wallet']['selectedChain']) {
    if (chain === selectedChain || !wallet.wallets.some((walletEntry) => walletEntry.chain === chain)) {
      return;
    }
    await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_chain',
      chain
    });
    setView('home');
    await refresh();
  }

  const bridgeDestinationChainOptions = useMemo(
    () =>
      DEFAULT_CHAIN_OPTIONS.filter(
        (chain) =>
          chain.id !== selectedChain &&
          (bridgeAsset === 'native' || Boolean(BRIDGE_USDC_ADDRESS[chain.id])) &&
          (
            getSupportedBridgeDestinations(selectedChain).includes(chain.id) ||
            (
              chain.id === 'zcash' &&
              (selectedChain === 'solana' || selectedChain === 'ethereum') &&
              Boolean(import.meta.env.VITE_HOUDINI_API_URL?.trim())
            )
          )
      ),
    [selectedChain, wallet.wallets, bridgeAsset]
  );

  useEffect(() => {
    bridgeQuoteRequestRef.current = 0;
    setBridgeAsset('native');
    setBridgeAmount('');
    setBridgeQuote(null);
    setBridgeResult(null);
  }, [selectedChain]);

  const bridgeDestinationWallets = useMemo(
    () =>
      bridgeDestinationChain
        ? wallet.wallets.filter((walletEntry) => walletEntry.chain === bridgeDestinationChain)
        : [],
    [bridgeDestinationChain, wallet.wallets]
  );

  const selectedBridgeDestinationWallet =
    bridgeDestinationWalletId === 'external' ? undefined : bridgeDestinationWallets.find((walletEntry) => walletEntry.id === bridgeDestinationWalletId) ?? bridgeDestinationWallets[0];
  const selectedBridgeDestinationAccount =
    selectedBridgeDestinationWallet?.accounts.find((account) => account.id === selectedBridgeDestinationWallet.selectedAccountId) ??
    selectedBridgeDestinationWallet?.accounts[0] ??
    null;

  const bridgeUsesExternalAddress = bridgeDestinationWalletId === 'external' || bridgeDestinationWallets.length === 0;
  const bridgeDestinationAddress = bridgeUsesExternalAddress ? bridgeExternalAddress.trim() : selectedBridgeDestinationAccount?.publicKey ?? '';
  const bridgeRecipientValid = Boolean(bridgeDestinationChain && isValidBridgeRecipient(bridgeDestinationChain, bridgeDestinationAddress));

  useEffect(() => {
    bridgeQuoteRequestRef.current = 0;
    setBridgeQuote(null);
    setBridgeSelectedRouteId(null);
    setBridgeZcashReview(false);
    setBridgeError(null);
  }, [bridgeDestinationAddress, bridgeDestinationChain, bridgeAmount, bridgeAsset]);

  useEffect(() => {
    if (bridgeDestinationChainOptions.length === 0) {
      setBridgeDestinationChain(null);
      setBridgeDestinationWalletId('');
      return;
    }

    if (
      !bridgeDestinationChain ||
      !bridgeDestinationChainOptions.some((option) => option.id === bridgeDestinationChain)
    ) {
      setBridgeDestinationChain(defaultBridgeDestination(bridgeDestinationChainOptions)!.id);
    }
  }, [bridgeDestinationChain, bridgeDestinationChainOptions]);

  useEffect(() => {
    if (!bridgeDestinationChain) {
      setBridgeDestinationWalletId('');
      return;
    }

    const nextWallets = wallet.wallets.filter((walletEntry) => walletEntry.chain === bridgeDestinationChain);
    if (nextWallets.length === 0) {
      setBridgeDestinationWalletId('');
      return;
    }

    if (bridgeDestinationWalletId !== 'external' && !nextWallets.some((walletEntry) => walletEntry.id === bridgeDestinationWalletId)) {
      setBridgeDestinationWalletId(nextWallets[0].id);
    }
  }, [bridgeDestinationChain, bridgeDestinationWalletId, wallet.wallets]);

  useEffect(() => {
    if (view !== 'bridge' || submittingBridge || Boolean(bridgeResult)) {
      return;
    }

    if (!bridgeDestinationChain || bridgeDestinationChain === 'zcash' || !bridgeRecipientValid || !bridgeAmount.trim() || selectedChainValue === 'sui') {
      bridgeQuoteRequestRef.current = 0;
      setQuotingBridge(false);
      return;
    }

    const requestId = Date.now();
    bridgeQuoteRequestRef.current = requestId;
    const timeoutId = window.setTimeout(() => {
      void handleGetBridgeQuote(requestId);
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    bridgeAmount,
    bridgeAsset,
    bridgeDestinationChain,
    bridgeDestinationWalletId,
    bridgeDestinationAddress,
    bridgeRecipientValid,
    bridgeResult,
    selectedBridgeDestinationWallet,
    selectedChainValue,
    submittingBridge,
    view
  ]);

  if (!state) {
    return (
      <WalletSplash
        title="Opening Grape"
        status={surfaceError ?? 'Reading your wallet state and preparing the popup.'}
        error={!!surfaceError}
        onRetry={() => void refresh()}
      />
    );
  }

  if (state.wallet.setup !== 'ready') {
    return (
      <PageShell title="Set up wallet" subtitle="Create or import your wallet for Grape-supported chains directly in the popup.">
        <Card title="First run">
          <p className="muted">The setup flow is available here. Open the full page only if you want more room.</p>
          <Button tone="secondary" className="button-block" onClick={() => openExtensionPage('onboarding.html')}>
            Open full-page setup
          </Button>
        </Card>
        <OnboardingView compact onComplete={async () => { await refresh(); }} />
      </PageShell>
    );
  }

  if (session.locked && !isWatchOnlyWallet && view === 'approval' && activeApproval) {
    return (
      <PageShell
        eyebrow={null}
        title="Review request"
        subtitle="Unlock and approve or reject this request from the popup."
      >
        {renderApproval()}
      </PageShell>
    );
  }

  if (session.locked && !isWatchOnlyWallet) {
    return (
      <PageShell eyebrow={null} title="" subtitle="">
        {renderLockedWelcome()}
      </PageShell>
    );
  }

  function renderChainSwitcher(compact = false) {
    const availableChains = visibleChainOptions.filter((chain) =>
      wallet.wallets.some((walletEntry) => walletEntry.chain === chain.id)
    );
    const selectedChainOption = visibleChainOptions.find((chain) => chain.id === selectedChain) ?? availableChains[0];

    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={`chain-selector-trigger ${compact ? 'compact' : ''}`.trim()}
            aria-label="Switch chain"
            title={selectedChainOption?.label ?? 'Switch chain'}
          >
            {selectedChainOption ? <ChainLogoBadge chain={selectedChainOption.id} /> : null}
            <span className="chain-switcher-label">
              {compact ? selectedChainOption?.shortLabel : selectedChainOption?.label}
            </span>
            <ChevronDown size={14} />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content sideOffset={8} align="start" className="popup-menu-content chain-selector-menu">
            <div className="popup-menu-section">Chains</div>
            {availableChains.map((chain) => (
              <DropdownMenu.Item
                key={chain.id}
                className={`wallet-menu-action ${selectedChain === chain.id ? 'active' : ''}`.trim()}
                onSelect={() => {
                  void handleChainSelect(chain.id);
                }}
              >
                <span className="wallet-menu-action-copy">
                  <ChainLogoBadge chain={chain.id} />
                  <span>{chain.label}</span>
                </span>
                <span className="chain-selector-check" aria-hidden="true">
                  {selectedChain === chain.id ? <Check size={16} /> : null}
                </span>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  async function handleWalletRename(walletId: string, currentName: string) {
    const nextName = window.prompt('Set a wallet label.', currentName)?.trim();
    if (!nextName || nextName === currentName.trim()) {
      return;
    }

    await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_set_label',
      walletId,
      name: nextName
    });
    await refresh();
  }

  async function handleWalletRemove(walletId: string, walletName: string) {
    const warning =
      wallet.wallets.length === 1
        ? `Remove ${walletName}? This will remove your final wallet from Grape and return you to setup. Make sure you have backed up the recovery phrase or private key and moved any assets first.`
        : `Remove ${walletName}? Make sure you have backed up the recovery phrase or private key and moved any assets first.`;

    const confirmed = window.confirm(warning);
    if (!confirmed) {
      return;
    }

    await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_remove',
      walletId
    });

    setUnlockError(null);
    setReceiveQr(null);
    setAssetDetails(null);
    setSelectedCollectible(null);
    setAssetJsonMetadata(null);
    setAssetActionMode(null);
    setSendResult(null);
    setSwapQuote(null);
    setSwapResult(null);
    setIncidentResult(null);
    setView('home');
    setWalletMenuOpen(false);
    await refresh();
  }

  async function handleRecentRecipientRemove(address: string) {
    const nextState = await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_remove_recent_recipient',
      address
    });

    if (recipient === address) {
      setRecipient('');
    }
    if (incidentSafeWallet === address) {
      setIncidentSafeWallet('');
    }

    setState(nextState);
  }

  async function handleSaveContact() {
    if (!recipient.trim()) {
      setContactError('Enter a recipient before saving a contact.');
      return;
    }

    try {
      setContactSubmitting(true);
      setContactError(null);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_add_contact',
        label: contactLabel.trim(),
        recipient
      });
      setState(nextState);
      setContactLabel('');
      setContactEditorVisible(false);
    } catch (nextError) {
      setContactError(nextError instanceof Error ? nextError.message : 'Unable to save contact.');
    } finally {
      setContactSubmitting(false);
    }
  }

  async function handleContactRemove(contactId: string) {
    try {
      setContactError(null);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_remove_contact',
        contactId
      });
      setState(nextState);
    } catch (nextError) {
      setContactError(nextError instanceof Error ? nextError.message : 'Unable to remove contact.');
    }
  }

  async function handleSaveCustomRpc() {
    try {
      setCustomRpcBusy(true);
      setCustomRpcError(null);
      await sendRuntimeMessage<WalletStateResponse>(
        selectedChain === 'sui'
          ? {
              type: 'wallet_set_sui_custom_rpc',
              rpcUrl: customRpcEnabled ? customRpcInput.trim() || null : null
            }
          : selectedChain === 'monad'
            ? {
                type: 'wallet_set_monad_custom_rpc',
                rpcUrl: customRpcEnabled ? customRpcInput.trim() || null : null
              }
            : selectedChain === 'ethereum'
              ? {
                  type: 'wallet_set_ethereum_custom_rpc',
                  rpcUrl: customRpcEnabled ? customRpcInput.trim() || null : null
                }
            : selectedChain === 'zcash'
              ? {
                  type: 'wallet_set_zcash_custom_rpc',
                  rpcUrl: customRpcEnabled ? customRpcInput.trim() || null : null
                }
          : {
              type: 'wallet_set_custom_rpc',
              network: wallet.selectedNetwork,
              rpcUrl: customRpcEnabled ? customRpcInput.trim() || null : null
            }
      );
      await refresh();
    } catch (error) {
      setCustomRpcError(error instanceof Error ? error.message : 'Unable to update custom RPC.');
    } finally {
      setCustomRpcBusy(false);
    }
  }

  async function handleSaveReputationSpaces(daoIds: string[]) {
    try {
      setReputationSpaceSaving(true);
      setReputationSpaceError(null);
      await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_set_reputation_spaces',
        daoIds
      });
      await refresh();
    } catch (error) {
      setReputationSpaceError(error instanceof Error ? error.message : 'Unable to update tracked reputation spaces.');
    } finally {
      setReputationSpaceSaving(false);
    }
  }

  async function handleAddReputationSpace() {
    const nextDaoId = reputationSpaceInput.trim();
    if (!nextDaoId) {
      return;
    }
    if (wallet.trackedReputationSpaceIds.includes(nextDaoId)) {
      setReputationSpaceError('That reputation space is already tracked.');
      return;
    }

    await handleSaveReputationSpaces([...wallet.trackedReputationSpaceIds, nextDaoId]);
    setReputationSpaceInput('');
  }

  async function handleRemoveReputationSpace(daoId: string) {
    await handleSaveReputationSpaces(wallet.trackedReputationSpaceIds.filter((entry) => entry !== daoId));
  }

  async function handleSaveVerificationSpaces(daoIds: string[]) {
    try {
      setVerificationSpaceSaving(true);
      setVerificationSpaceError(null);
      await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_set_verification_spaces',
        daoIds
      });
      await refresh();
    } catch (error) {
      setVerificationSpaceError(error instanceof Error ? error.message : 'Unable to update tracked verification spaces.');
    } finally {
      setVerificationSpaceSaving(false);
    }
  }

  async function handleAddVerificationSpace() {
    const nextDaoId = verificationSpaceInput.trim();
    if (!nextDaoId) {
      return;
    }
    if (wallet.trackedVerificationSpaceIds.includes(nextDaoId)) {
      setVerificationSpaceError('That verification space is already tracked.');
      return;
    }

    await handleSaveVerificationSpaces([...wallet.trackedVerificationSpaceIds, nextDaoId]);
    setVerificationSpaceInput('');
  }

  async function handleRemoveVerificationSpace(daoId: string) {
    await handleSaveVerificationSpaces(wallet.trackedVerificationSpaceIds.filter((entry) => entry !== daoId));
  }

  async function handleSaveGovernanceDaos(daoIds: string[]) {
    try {
      setGovernanceDaoSaving(true);
      setGovernanceDaoError(null);
      await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_set_governance_daos',
        daoIds
      });
      await refresh();
    } catch (error) {
      setGovernanceDaoError(error instanceof Error ? error.message : 'Unable to update tracked governance DAOs.');
    } finally {
      setGovernanceDaoSaving(false);
    }
  }

  async function handleAddGovernanceDao() {
    const nextDaoId = governanceDaoInput.trim();
    if (!nextDaoId) {
      return;
    }
    if (wallet.trackedGovernanceDaoIds.includes(nextDaoId)) {
      setGovernanceDaoError('That governance DAO is already tracked.');
      return;
    }
    if (governance.discoveredDaos.includes(nextDaoId)) {
      setGovernanceDaoError('That governance DAO is already auto-detected for this wallet.');
      return;
    }

    await handleSaveGovernanceDaos([...wallet.trackedGovernanceDaoIds, nextDaoId]);
    setGovernanceDaoInput('');
  }

  async function handleRemoveGovernanceDao(daoId: string) {
    await handleSaveGovernanceDaos(wallet.trackedGovernanceDaoIds.filter((entry) => entry !== daoId));
  }

  async function handleScanGovernanceEligibility() {
    try {
      setGovernanceEligibilityLoading(true);
      setGovernanceEligibilityError(null);
      const nextEligibility = await sendRuntimeMessage<GovernanceEligibleDao[]>({
        type: 'wallet_scan_governance_eligibility'
      });
      setGovernanceEligibility(nextEligibility);
      setGovernanceEligibilityScanned(true);
    } catch (error) {
      setGovernanceEligibility([]);
      setGovernanceEligibilityScanned(true);
      setGovernanceEligibilityError(error instanceof Error ? error.message : 'Unable to scan wallet holdings for governance eligibility.');
    } finally {
      setGovernanceEligibilityLoading(false);
    }
  }

  async function handleGovernanceVote(input: {
    daoId: string;
    governanceProgramId: string;
    governanceId: string;
    proposalId: string;
    proposalOwnerRecordId: string;
    tokenOwnerRecordId: string | null;
    governingTokenMint: string;
    voteKind: 'approve' | 'deny' | 'abstain';
    choiceRank?: number;
    voteSources?: WalletGovernanceResponse['proposals'][number]['voteSources'];
  }) {
    const latestState = await sendRuntimeMessage<WalletStateResponse>({ type: 'wallet_get_state' }).catch(() => null);
    if (latestState) {
      setState(latestState);
    }

    const latestGovernanceVotingReady = !((latestState?.session ?? state?.session)?.locked ?? true) && !(
      (latestState?.activeWallet ?? state?.activeWallet)?.signerKind === 'watch-only'
    );

    if (!latestGovernanceVotingReady && !governancePassword.trim()) {
      setGovernanceVoteError('Enter your password or use device unlock before voting on proposals.');
      return;
    }

    const voteSources = (input.voteSources ?? []).filter((source) => !source.hasVoted);
    const fallbackSource = input.tokenOwnerRecordId
      ? [{
          tokenOwnerRecordId: input.tokenOwnerRecordId,
          governingTokenOwner: '',
          isDelegate: false,
          hasVoted: false
        }]
      : [];
    const effectiveVoteSources = voteSources.length > 0 ? voteSources : fallbackSource;

    if (effectiveVoteSources.length === 0) {
      setGovernanceVoteError('This wallet does not have a voting record for that proposal mint.');
      return;
    }

    try {
      setGovernanceVotingProposalId(input.proposalId);
      setGovernanceVoteError(null);
      setGovernanceVoteResult(null);
      const ownVoteSource = effectiveVoteSources.find((source) => !source.isDelegate) ?? effectiveVoteSources[0];
      const delegatedVoteSources = effectiveVoteSources.filter(
        (source) => source.isDelegate && source.tokenOwnerRecordId !== ownVoteSource.tokenOwnerRecordId
      );
      const selectedSources = [ownVoteSource];

      if (delegatedVoteSources.length > 0) {
        const delegatePrompt = delegatedVoteSources.length === 1
          ? `This proposal also has ${formatGovernanceVoteSourceLabel(delegatedVoteSources[0])}. Vote ${input.voteKind === 'approve' ? 'Approve' : 'Deny'} with that delegated voting power too?`
          : `This proposal also has ${delegatedVoteSources.length} delegated voting power sources. Vote ${input.voteKind === 'approve' ? 'Approve' : 'Deny'} with those delegated votes too?`;
        if (window.confirm(delegatePrompt)) {
          selectedSources.push(...delegatedVoteSources);
        }
      }

      let lastResult: WalletGovernanceVoteResponse | null = null;
      const skippedAlreadyVotedLabels: string[] = [];
      for (const source of selectedSources) {
        try {
          lastResult = await sendRuntimeMessage<WalletGovernanceVoteResponse>({
            type: 'wallet_cast_governance_vote',
            daoId: input.daoId,
            governanceProgramId: input.governanceProgramId,
            governanceId: input.governanceId,
            proposalId: input.proposalId,
            proposalOwnerRecordId: input.proposalOwnerRecordId,
            tokenOwnerRecordId: source.tokenOwnerRecordId,
            governingTokenMint: input.governingTokenMint,
            voteKind: input.voteKind,
            choiceRank: input.choiceRank,
            password: governancePassword.trim() || undefined
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to submit governance vote.';
          if (message.toLowerCase().includes('already voted')) {
            skippedAlreadyVotedLabels.push(formatGovernanceVoteSourceLabel(source));
            continue;
          }
          throw error;
        }
      }
      if (lastResult) {
        setGovernanceVoteResult(lastResult);
        setGovernancePassword('');
        if (skippedAlreadyVotedLabels.length > 0) {
          setGovernanceVoteError(`Skipped ${skippedAlreadyVotedLabels.join(', ')} because those records already voted. Refreshed governance state.`);
        }
      } else if (skippedAlreadyVotedLabels.length > 0) {
        setGovernanceVoteError(`The selected record already voted: ${skippedAlreadyVotedLabels.join(', ')}. Refreshed governance state.`);
      }
      await refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to submit governance vote.';
      if (message === 'Password is required to sign.') {
        const nextState = await sendRuntimeMessage<WalletStateResponse>({ type: 'wallet_get_state' }).catch(() => null);
        if (nextState) {
          setState(nextState);
        }
        setGovernanceVoteError(
          nextState?.session.locked
            ? 'Enter your password or use device unlock before voting on proposals.'
            : 'Vote signing session is out of sync. Enter your password below or use device unlock, then try again.'
        );
      } else {
        setGovernanceVoteError(message);
      }
    } finally {
      setGovernanceVotingProposalId(null);
    }
  }

  function renderGovernanceProposalCard(
    proposal: WalletGovernanceResponse['proposals'][number],
    nowUnixSeconds: number
  ) {
    const daoSummary = governance.daos.find((dao) => dao.daoId === proposal.daoId) ?? null;
    const isTrackedDao = governance.trackedDaos.includes(proposal.daoId);
    const isDetectedDao = detectedGovernanceDaoIds.has(proposal.daoId);
    const hasCommunityPower = daoSummary
      ? BigInt(daoSummary.communityVotingPower ?? '0') > 0n || BigInt(daoSummary.delegateCommunityVotingPower ?? '0') > 0n
      : false;
    const hasCouncilPower = daoSummary
      ? BigInt(daoSummary.councilVotingPower ?? '0') > 0n || BigInt(daoSummary.delegateCouncilVotingPower ?? '0') > 0n
      : false;
    const hasDaoVotingPower = hasCommunityPower || hasCouncilPower;
    const proposalVoteSources = proposal.voteSources ?? [];
    const voteSourceSummary = summarizeGovernanceVoteSources(proposalVoteSources);
    const availableVoteSources = proposalVoteSources.filter((source) => !source.hasVoted);
    const hasProposalVoteSources = proposalVoteSources.length > 0;
    const hasDelegatedProposalVoteSource = availableVoteSources.some((source) => source.isDelegate);
    const directVote = proposal.recordedVotes?.find((vote) => !vote.isDelegate);
    const results = [
      ...proposal.choices.map((choice) => ({ label: choice.label, weight: BigInt(choice.voteWeight) })),
      { label: 'Deny', weight: BigInt(proposal.denyVotes) + BigInt(proposal.noVotes) },
      { label: 'Abstain', weight: BigInt(proposal.abstainVotes) }
    ].filter((result, index) => index < proposal.choices.length || result.weight > 0n);
    const totalWeight = results.reduce((total, result) => total + result.weight, 0n);
    const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
    const canVoteNow = proposal.canVote && timeMeta.votingWindowOpen;
    const proposalUrl = buildGovernanceProposalUrl(proposal.daoId, proposal.proposalId);
    const voteActionNote = canVoteNow ? getGovernanceVoteActionNote(voteSourceSummary) : null;
    const inactiveVotingPowerMessage =
      !timeMeta.votingWindowOpen && timeMeta.noteText
        ? timeMeta.noteText
        : proposal.hasVoted && availableVoteSources.length === 0
          ? 'This wallet has already voted on this proposal.'
        : hasDaoVotingPower && availableVoteSources.length === 0
          ? 'This wallet has governance power in this DAO, but the proposal vote source is still being resolved.'
          : availableVoteSources.length > 0
            ? hasDelegatedProposalVoteSource
              ? 'This wallet has delegated voting power available for this proposal.'
              : 'This wallet has voting power available for this proposal.'
          : proposal.votingPowerType === 'community' && hasCouncilPower && !hasCommunityPower
            ? 'This is a Community proposal. This wallet currently has Council voting power in this DAO.'
          : proposal.votingPowerType === 'council' && hasCommunityPower && !hasCouncilPower
            ? 'This is a Council proposal. This wallet currently has Community voting power in this DAO.'
            : hasProposalVoteSources
              ? 'This wallet has a proposal voter record, but that voting power is not currently available.'
            : proposal.votingPowerType === 'unknown' && (hasCommunityPower || hasCouncilPower)
              ? 'This wallet has DAO voting power, but the proposal voting class could not be resolved yet.'
              : hasDaoVotingPower
                ? 'This wallet has governance power in this DAO, but the matching voter record for this proposal is not available yet.'
                : isTrackedDao
                  ? 'This wallet is tracking this DAO, but it does not currently have voting power for this proposal.'
                  : isDetectedDao
                    ? 'This DAO was auto-detected for this wallet, but it does not currently have voting power for this proposal.'
                    : 'This wallet does not currently have voting power for this proposal.';

    return (
      <div key={proposal.proposalId} className="governance-proposal-card" data-vote-open={canVoteNow ? 'true' : 'false'}>
        <div className="governance-proposal-header">
          <div className="governance-proposal-copy">
            <strong className="governance-proposal-title">{proposal.proposalName}</strong>
            <div className="governance-proposal-badges">
              <StatusPill tone="neutral">{formatGovernanceVotingPowerType(proposal.votingPowerType)}</StatusPill>
              <StatusPill tone={timeMeta.badgeTone}>
                {timeMeta.badgeLabel}
              </StatusPill>
            </div>
            {timeMeta.metaText ? <span className="governance-proposal-meta">{timeMeta.metaText}</span> : null}
          </div>
        </div>
        <div className="governance-participation-summary" role="status">
          <strong>{directVote ? `Your vote: ${directVote.choice}` : voteSourceSummary.directVoted > 0 ? 'Your vote is recorded' : voteSourceSummary.directAvailable > 0 ? 'Your vote is available' : 'Your participation'}</strong>
          {voteSourceSummary.delegatedVoted + voteSourceSummary.delegatedAvailable > 0 ? (
            <span className="muted">Delegated votes: {voteSourceSummary.delegatedVoted} cast{voteSourceSummary.delegatedAvailable > 0 ? ` · ${voteSourceSummary.delegatedAvailable} available` : ''}</span>
          ) : null}
          {!canVoteNow && (!proposal.hasVoted || !timeMeta.votingWindowOpen) ? <span className="muted">{inactiveVotingPowerMessage}</span> : null}
        </div>
        {totalWeight > 0n ? (
          <div className="governance-results">
            <span className="muted">Current results · share of cast vote weight</span>
            {results.map((result, index) => {
              const percentage = Number((result.weight * 1000n + totalWeight / 2n) / totalWeight) / 10;
              return (
                <div key={index} className="governance-result-row">
                  <div className="governance-result-labels"><span>{result.label}</span><span>{percentage}%</span></div>
                  <div className="governance-result-track" aria-hidden="true"><div style={{ width: `${percentage}%` }} /></div>
                </div>
              );
            })}
          </div>
        ) : <span className="muted">No votes cast yet</span>}
        {canVoteNow ? (
          <>
            {voteActionNote ? <p className="muted governance-proposal-note">{voteActionNote}</p> : null}
            <div className="governance-vote-actions">
              {proposal.choices.map((choice) => (
                <Button
                  key={`${proposal.proposalId}:${choice.rank}`}
                  tone="primary"
                  disabled={
                    governanceVotingProposalId === proposal.proposalId || !governanceVotingFallbackReady
                  }
                  onClick={() =>
                    void handleGovernanceVote({
                      daoId: proposal.daoId,
                      governanceProgramId: proposal.governanceProgramId,
                      governanceId: proposal.governanceId,
                      proposalId: proposal.proposalId,
                      proposalOwnerRecordId: proposal.proposalOwnerRecordId,
                      tokenOwnerRecordId: proposal.tokenOwnerRecordId,
                      governingTokenMint: proposal.governingTokenMint,
                      voteKind: 'approve',
                      choiceRank: choice.rank,
                      voteSources: proposal.voteSources
                    })
                  }
                >
                  {governanceVotingProposalId === proposal.proposalId ? 'Submitting…' : choice.label}
                </Button>
              ))}
              {proposal.hasDenyOption ? (
                <Button
                  tone="secondary"
                  disabled={
                    governanceVotingProposalId === proposal.proposalId || !governanceVotingFallbackReady
                  }
                  onClick={() =>
                    void handleGovernanceVote({
                      daoId: proposal.daoId,
                      governanceProgramId: proposal.governanceProgramId,
                      governanceId: proposal.governanceId,
                      proposalId: proposal.proposalId,
                      proposalOwnerRecordId: proposal.proposalOwnerRecordId,
                      tokenOwnerRecordId: proposal.tokenOwnerRecordId,
                      governingTokenMint: proposal.governingTokenMint,
                      voteKind: 'deny',
                      voteSources: proposal.voteSources
                    })
                  }
                >
                  {governanceVotingProposalId === proposal.proposalId ? 'Submitting…' : 'Deny'}
                </Button>
              ) : null}
            </div>
          </>
        ) : null}
        <details className="governance-proposal-details">
          <summary>More details</summary>
          <div className="governance-results">
            <span className="muted">{proposal.realmName} · {proposal.state}</span>
            {proposal.votingEndsAt ? <span className="muted">Voting deadline: {new Date(proposal.votingEndsAt * 1000).toLocaleString()}</span> : null}
            {proposal.recordedVotes?.filter((vote) => vote.isDelegate).map((vote) => (
              <span key={vote.governingTokenOwner} className="muted" title={vote.governingTokenOwner}>Delegate {formatAddress(vote.governingTokenOwner)}: {vote.choice}</span>
            ))}
            <strong>Exact vote weights (raw units)</strong>
            {results.map((result, index) => <span key={index} className="muted">{result.label}: {formatWholeNumberString(result.weight.toString())}</span>)}
            <a className="governance-proposal-link" href={proposalUrl} target="_blank" rel="noopener noreferrer" onClick={event => { event.preventDefault(); launchDapp(proposalUrl); }}>Open full proposal <ExternalLink size={13} /></a>
          </div>
        </details>
      </div>
    );
  }

  async function handleUnlockInline() {
    try {
      setUnlocking(true);
      setUnlockError(null);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_unlock',
        password: unlockPassword
      });
      setUnlockPassword('');
      applyUnlockedState(nextState);
    } catch (error) {
      setUnlockError(error instanceof Error ? error.message : 'Unable to unlock wallet.');
    } finally {
      setUnlocking(false);
    }
  }

  function handleUnlockInlineSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleUnlockInline();
  }

  async function handleBiometricUnlockInline() {
    if (!biometricUnlockConfig) {
      return;
    }

    try {
      setBiometricUnlocking(true);
      setUnlockError(null);
      const password = await unlockWithBiometric(biometricUnlockConfig);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_unlock',
        password
      });
      setUnlockPassword('');
      applyUnlockedState(nextState);
    } catch (error) {
      setUnlockError(error instanceof Error ? error.message : 'Unable to unlock with device.');
    } finally {
      setBiometricUnlocking(false);
    }
  }

  async function handleBiometricUnlockForSigning() {
    if (!biometricUnlockConfig) {
      return;
    }

    try {
      setBiometricUnlocking(true);
      setSendError(null);
      setSwapError(null);
      setTokenActionError(null);
      setIncidentError(null);
      setGovernanceVoteError(null);
      const password = await unlockWithBiometric(biometricUnlockConfig);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_unlock',
        password
      });
      setGovernancePassword('');
      setBridgePassword('');
      setStakePassword('');
      setSwapPassword('');
      setBurnPassword('');
      setIncidentPassword('');
      applyUnlockedState(nextState);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to unlock with device.';
      setSendError(message);
      setBridgeError(message);
      setStakeError(message);
      setGovernanceVoteError(message);
      setSwapError(message);
      setTokenActionError(message);
      setIncidentError(message);
    } finally {
      setBiometricUnlocking(false);
    }
  }

  async function handleBiometricUnlockForGovernance() {
    if (!biometricUnlockConfig) {
      return;
    }

    try {
      setBiometricUnlocking(true);
      setGovernanceVoteError(null);
      const password = await unlockWithBiometric(biometricUnlockConfig);
      setGovernancePassword(password);
    } catch (error) {
      setGovernanceVoteError(error instanceof Error ? error.message : 'Unable to unlock with device.');
    } finally {
      setBiometricUnlocking(false);
    }
  }

  async function handleEnableBiometricFromSettings() {
    if (!activeWallet?.publicKey || !biometricSettingsPassword.trim()) {
      return;
    }

    try {
      setBiometricSettingsBusy(true);
      setBiometricSettingsError(null);
      const config = await createBiometricUnlock(biometricSettingsPassword);
      await sendRuntimeMessage({
        type: 'wallet_set_biometric_unlock',
        config
      });
      setBiometricSettingsPassword('');
      await refresh();
    } catch (error) {
      setBiometricSettingsError(error instanceof Error ? error.message : 'Unable to enable biometric unlock.');
    } finally {
      setBiometricSettingsBusy(false);
    }
  }

  async function handleDisableBiometricFromSettings() {
    try {
      setBiometricSettingsBusy(true);
      setBiometricSettingsError(null);
      await sendRuntimeMessage({
        type: 'wallet_set_biometric_unlock',
        config: null
      });
      await refresh();
    } catch (error) {
      setBiometricSettingsError(error instanceof Error ? error.message : 'Unable to disable biometric unlock.');
    } finally {
      setBiometricSettingsBusy(false);
    }
  }

  function openExternal(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleResetWallet() {
    const confirmed = window.confirm('This will remove all wallets, approvals, and site connections from this browser. Continue?');
    if (!confirmed) {
      return;
    }

    setUnlockError(null);
    await sendRuntimeMessage<WalletStateResponse>({
      type: 'wallet_reset'
    });
    setUnlockPassword('');
    setShowUnlockPassword(false);
    setReceiveQr(null);
    setAssetDetails(null);
    setSelectedCollectible(null);
    setAssetJsonMetadata(null);
    setAssetActionMode(null);
    setSendResult(null);
    setSwapQuote(null);
    setSwapResult(null);
    setView('home');
    await refresh();
  }

  function renderUnlockWelcomeMenu() {
    return (
      <DropdownMenu.Root open={unlockWelcomeMenuOpen} onOpenChange={setUnlockWelcomeMenuOpen}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={`menu-button unlock-welcome-menu-button ${unlockWelcomeMenuOpen ? 'open' : ''}`.trim()}
            aria-label={unlockWelcomeMenuOpen ? 'Close Grape links' : 'Grape links'}
          >
            {unlockWelcomeMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content sideOffset={8} align="end" className="popup-menu-content wallet-switcher-menu">
            <div className="popup-menu-section">Grape</div>
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                openExternal('https://x.com/grapeprotocol');
              }}
            >
              <span className="wallet-menu-action-copy">
                <XBrandIcon />
                <span>@grapeprotocol</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                openExternal('https://discord.gg/tVFUvAQT');
              }}
            >
              <span className="wallet-menu-action-copy">
                <DiscordBrandIcon />
                <span>Discord</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item
              className="wallet-menu-action wallet-menu-action-danger"
              onSelect={() => {
                void handleResetWallet();
              }}
            >
              Reset wallet
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  function renderWalletMenu() {
    return (
      <DropdownMenu.Root open={walletMenuOpen} onOpenChange={setWalletMenuOpen}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={`menu-button ${walletMenuOpen ? 'open' : ''}`.trim()}
            aria-label={walletMenuOpen ? 'Close wallet menu' : 'Wallet menu'}
          >
            {walletMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content sideOffset={8} align="end" className="popup-menu-content wallet-switcher-menu">
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                setView('security');
              }}
            >
              <span className="wallet-menu-action-copy">
                <ShieldAlert size={15} className="wallet-menu-action-icon" />
                <span>Security</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                void handleOpenInTab();
              }}
            >
              <span className="wallet-menu-action-copy">
                <ExternalLink size={15} className="wallet-menu-action-icon" />
                <span>Open expanded view</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                void handleOpenInSidePanel();
              }}
            >
              <span className="wallet-menu-action-copy">
                <PanelRightOpen size={15} className="wallet-menu-action-icon" />
                <span>Open side panel</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                openExtensionPage('onboarding.html?append=1&mode=create');
              }}
            >
              <span className="wallet-menu-action-copy">
                <Plus size={15} className="wallet-menu-action-icon" />
                <span>Create wallet</span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="wallet-menu-action"
              onSelect={() => {
                openExtensionPage('onboarding.html?append=1&mode=import');
              }}
            >
              <span className="wallet-menu-action-copy">
                <ArrowDownLeft size={15} className="wallet-menu-action-icon" />
                <span>Import wallet</span>
              </span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  function renderWalletSwitcher() {
    const availableChains = visibleChainOptions.filter((chain) =>
      wallet.wallets.some((walletEntry) => walletEntry.chain === chain.id)
    );
    const visibleChain = availableChains.find((chain) => chain.id === walletSwitcherChain) ?? availableChains[0];
    const walletCountByChain = new Map(
      availableChains.map((chain) => [
        chain.id,
        wallet.wallets.filter((walletEntry) => walletEntry.chain === chain.id).length
      ])
    );
    const selectedWalletIdForVisibleChain = visibleChain ? getSelectedWalletIdForChain(wallet, visibleChain.id) : undefined;
    const getWalletCachedValue = (walletEntry: WalletStateResponse['wallet']['wallets'][number]) => {
      const account =
        walletEntry.accounts.find((candidate) => candidate.id === walletEntry.selectedAccountId) ??
        walletEntry.accounts[0];
      if (!account) return null;
      const network = wallet.chainState[walletEntry.chain].selectedNetwork;
      return walletAssetValueCache[`${walletEntry.id}:${network}:${account.publicKey}`] ?? null;
    };
    const visibleWallets = wallet.wallets.filter((entry) => showSui || entry.chain !== 'sui');
    const cachedWalletValues = visibleWallets
      .map((walletEntry) => getWalletCachedValue(walletEntry)?.data.totalUsdValue)
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const allWalletsTotal = cachedWalletValues.reduce((sum, value) => sum + value, 0);
    const groupedWallets = [
      { key: 'hardware', label: 'Hardware Wallets' },
      { key: 'imported', label: 'Imported Wallets' },
      { key: 'created', label: 'Created Wallets' },
      { key: 'watch', label: 'Viewer Wallets' }
    ]
      .map((group) => ({
        ...group,
        wallets: wallet.wallets.filter(
          (walletEntry) =>
            walletEntry.chain === visibleChain?.id && getWalletGroupKey(walletEntry.source, walletEntry.signer.kind) === group.key
        )
      }))
      .filter((group) => group.wallets.length > 0);

    return (
      <DropdownMenu.Root open={walletSwitcherOpen} onOpenChange={setWalletSwitcherOpen}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={`menu-button wallet-switcher-button ${walletSwitcherOpen ? 'open' : ''}`.trim()}
            aria-label={walletSwitcherOpen ? 'Close wallet switcher' : 'Switch wallet'}
            title="Switch wallet"
          >
            {walletSwitcherOpen ? <X size={18} /> : <Landmark size={16} />}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content sideOffset={8} align="end" className="popup-menu-content wallet-switcher-menu">
            <div className="popup-menu-section">Wallets</div>
            <div className="wallet-switcher-total">
              <span>Total cached value</span>
              <strong>{maskSensitiveValue(formatUsd(allWalletsTotal) ?? '$0.00', privacyMode)}</strong>
              <small>{cachedWalletValues.length} of {visibleWallets.length} wallets valued</small>
            </div>
            {availableChains.length > 1 ? (
              <div className="wallet-switcher-chain-tabs" role="tablist" aria-label="Wallet chains">
                {availableChains.map((chain) => {
                  const active = visibleChain?.id === chain.id;
                  return (
                    <button
                      key={chain.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`wallet-switcher-chain-tab ${active ? 'active' : ''}`.trim()}
                      title={chain.label}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setWalletSwitcherChain(chain.id);
                      }}
                    >
                      <span className="wallet-switcher-chain-copy">
                        <ChainLogoBadge chain={chain.id} />
                        <span className="wallet-switcher-chain-code">{chain.label}</span>
                      </span>
                      <span className="wallet-switcher-chain-count">{walletCountByChain.get(chain.id) ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {groupedWallets.map((group) => (
              <div key={group.key} className="wallet-menu-group">
                <div className="wallet-menu-group-label">{group.label}</div>
                <div className="wallet-menu-list">
                  {group.wallets.map((walletEntry) => {
                    const walletPublicKey =
                      walletEntry.accounts.find((account) => account.id === walletEntry.selectedAccountId)?.publicKey ??
                      walletEntry.accounts[0]?.publicKey;
                    const isActiveWallet = selectedWalletIdForVisibleChain === walletEntry.id;
                    const sourceBadge = getWalletSourceBadge(walletEntry.source, walletEntry.signer.kind);
                    const cachedValue = getWalletCachedValue(walletEntry);
                    const cachedValueLabel = formatUsd(cachedValue?.data.totalUsdValue);

                    return (
                      <div key={walletEntry.id} className="wallet-menu-row">
                        <DropdownMenu.Item
                          className={`wallet-menu-item ${isActiveWallet ? 'active' : ''}`.trim()}
                          onSelect={() => {
                            void handleWalletSelect(walletEntry.id);
                          }}
                        >
                          <div className="wallet-menu-copy">
                            <div className="wallet-menu-heading">
                              <strong>{walletEntry.name}</strong>
                              <span
                                className={`wallet-source-badge ${sourceBadge.tone}`.trim()}
                                title={sourceBadge.label}
                                aria-label={sourceBadge.label}
                              >
                                {sourceBadge.icon}
                              </span>
                              <button
                                type="button"
                                className="wallet-menu-copy-button"
                                aria-label={`Copy address for ${walletEntry.name}`}
                                title={`Copy ${formatAddress(walletPublicKey)}`}
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  void handleCopyWalletAddress(walletEntry.id, walletPublicKey);
                                }}
                              >
                                {copiedWalletId === walletEntry.id ? <Check size={12} /> : <Copy size={12} />}
                              </button>
                              <button
                                type="button"
                                className="wallet-menu-edit-button"
                                aria-label={`Rename ${walletEntry.name}`}
                                title={`Rename ${walletEntry.name}`}
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  void handleWalletRename(walletEntry.id, walletEntry.name);
                                }}
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                className="wallet-menu-remove-button"
                                aria-label={`Remove ${walletEntry.name}`}
                                title={`Remove ${walletEntry.name}`}
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  void handleWalletRemove(walletEntry.id, walletEntry.name);
                                }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <div className="muted mono">{formatAddress(walletPublicKey)}</div>
                          </div>
                          <div className="wallet-menu-value">
                            <strong>{maskSensitiveValue(cachedValueLabel ?? '—', privacyMode)}</strong>
                            {isActiveWallet ? <StatusPill tone="success">Active</StatusPill> : null}
                          </div>
                        </DropdownMenu.Item>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  function renderLockedWelcome() {
    return (
      <div className="unlock-welcome-shell">
        <Card className="unlock-welcome-card">
          {renderUnlockWelcomeMenu()}
          <div className="unlock-welcome-brand">
            <img className="unlock-welcome-logo" src={GRAPE_LOGO_URL} alt="Grape" />
            <h2 className="unlock-welcome-title">Grape Wallet</h2>
          </div>

          <form className="unlock-welcome-form" onSubmit={handleUnlockInlineSubmit}>
            <div className="unlock-password-shell">
              <Input
                type={showUnlockPassword ? 'text' : 'password'}
                value={unlockPassword}
                onChange={(event) => setUnlockPassword(event.target.value)}
                placeholder="Password"
                className="unlock-password-input"
              />
              <button
                type="button"
                className="unlock-password-toggle"
                aria-label={showUnlockPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowUnlockPassword((value) => !value)}
              >
                {showUnlockPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              {biometricSupported && activeWallet?.biometricEnabled ? (
                <button
                  type="button"
                  className="biometric-inline-button"
                  aria-label="Unlock with device"
                  title="Unlock with device"
                  onClick={() => void handleBiometricUnlockInline()}
                  disabled={biometricUnlocking}
                >
                  <Fingerprint size={16} />
                </button>
              ) : null}
            </div>

            {unlockError ? <p className="danger-box">{redactRpcDetails(unlockError)}</p> : null}

            <Button
              type="submit"
              className="button-block unlock-submit-button"
              disabled={unlocking || !unlockPassword.trim()}
            >
              {unlocking ? 'Unlocking...' : 'Unlock'}
            </Button>

            <p className="muted unlock-welcome-helper">
              Unlock once per session. Grape stays unlocked until you lock it or the idle timeout expires.
            </p>
          </form>
        </Card>
      </div>
    );
  }

  function renderHome() {
    const showPrivateBalance = import.meta.env.VITE_GRAPE_PRIVACY_RINGS_ENABLED === 'true' && privateBalanceAddonEnabled && isSolanaChain && activeWallet?.signerKind === 'software' && !!activePublicKey && !wallet.hiddenPrivateBalances?.includes(`${activePublicKey}:${wallet.selectedNetwork}`);
    const privateUsd = showPrivateBalance && homePrivateValue?.identity === `${activePublicKey}:${wallet.selectedNetwork}` ? homePrivateValue.usd : null;
    const combinedPortfolioValue = privateUsd !== null && typeof assets.totalUsdValue === 'number' ? formatUsd(assets.totalUsdValue + privateUsd) ?? portfolioValue : portfolioValue;
    const nativeAssetName = assets.nativeName ?? (isZcashChain ? 'Zcash' : isEthereumChain ? 'Ethereum' : isSuiChain ? 'Sui' : isMonadChain ? 'Monad' : 'Solana');
    const nativeAssetSymbol = assets.nativeSymbol ?? (isZcashChain ? 'ZEC' : isEthereumChain ? 'ETH' : isSuiChain ? 'SUI' : isMonadChain ? 'MON' : 'SOL');
    const activeHomeTab =
      (isSuiChain || isMonadChain || isEthereumChain || isZcashChain) &&
      (homeTab === 'collectibles' || homeTab === 'staking' || homeTab === 'rebalance' || homeTab === 'community' || homeTab === 'governance')
        ? 'tokens'
        : homeTab;
    const nativeAssetId = isZcashChain ? 'zcash' : isEthereumChain ? 'ethereum' : isMonadChain ? 'monad' : isSuiChain ? 'sui' : 'sol';
    const allocation = [
      { id: nativeAssetId, name: nativeAssetSymbol, value: assets.nativeValueUsd ?? 0 },
      ...visibleHomeTokens.map((token) => ({ id: `${token.mint}:${token.programId}`, name: token.symbol ?? token.name ?? 'Token', value: token.valueUsd ?? 0 }))
    ].filter((item) => Number.isFinite(item.value) && item.value > 0).sort((a, b) => b.value - a.value);
    const allocationTotal = allocation.reduce((total, item) => total + item.value, 0);
    const allocationRows = allocation.slice(0, 4);
    if (allocation.length > 4) allocationRows.push({ id: 'other', name: 'Other assets', value: allocation.slice(4).reduce((total, item) => total + item.value, 0) });

    return (
      <>
        <Card className="wallet-home-card">
          <div className="portfolio-sky" key={wallet.selectedTheme} aria-hidden="true">
            {wallet.selectedTheme === 'grape' && <>
              <svg viewBox="0 0 400 200" preserveAspectRatio="none" focusable="false">
                {Array.from({ length: 10 }, (_, i) => (
                  <path key={i} d={`M-20 ${70 + i * 6} C100 ${185 - i * 4} 260 ${25 + i * 8} 420 ${54 + i * 8}`} />
                ))}
              </svg>
              <span className="portfolio-star" />
              <span className="portfolio-star" />
              <span className="portfolio-star" />
            </>}
          </div>
          <div className="wallet-home-topbar">
            <div className="wallet-home-network stack-tight">
              {renderChainSwitcher(true)}
              <StatusPill tone={wallet.selectedNetwork === 'devnet' ? 'warning' : 'success'}>{selectedNetworkLabel}</StatusPill>
            </div>
            <div className="wallet-home-controls">
              <button
                type="button"
                className={`mini-icon-button subtle wallet-refresh-button ${manualRefreshStatus} ${manualRefreshStatus === 'refreshing' ? 'mini-icon-button-loading' : ''}`.trim()}
                onClick={() => void handleManualRefresh()}
                aria-label={manualRefreshStatus === 'refreshing' ? 'Refreshing wallet' : manualRefreshStatus === 'success' ? 'Wallet updated' : manualRefreshStatus === 'error' ? 'Refresh failed' : 'Refresh wallet'}
                title={manualRefreshStatus === 'refreshing' ? 'Refreshing…' : manualRefreshStatus === 'success' ? 'Updated' : manualRefreshStatus === 'error' ? 'Refresh failed — try again' : 'Refresh wallet'}
                disabled={manualRefreshStatus === 'refreshing'}
              >
                {manualRefreshStatus === 'refreshing'
                  ? <LoaderCircle size={14} />
                  : manualRefreshStatus === 'success'
                    ? <Check size={14} />
                    : <RefreshCcw size={14} />}
              </button>
              {renderWalletSwitcher()}
              {isPopupSurface ? <button type="button" className="mini-icon-button subtle" onClick={() => void handleOpenInTab()} aria-label="Expand wallet" title="Expand wallet"><Maximize2 size={18} /></button> : null}
              {renderWalletMenu()}
            </div>
          </div>

          <div className="portfolio-copy">
            <span className="portfolio-eyebrow">Portfolio balance</span>
            {assetsLoading ? (
              <div className="skeleton-block skeleton-line skeleton-hero-balance" />
            ) : (
              <button type="button" className="hero-balance balance-visibility-toggle"
                onClick={() => void setPrivacyMode(!privacyMode)}
                aria-label={privacyMode ? 'Show balances' : 'Hide balances'}
                aria-pressed={privacyMode}
                title={privacyMode ? 'Show balances' : 'Hide balances'}>
                <span>{maskSensitiveValue(combinedPortfolioValue, privacyMode)}</span>
                <span className="balance-hover-icon" aria-hidden="true">{privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}</span>
              </button>
            )}
          </div>

          <div className="wallet-home-header compact wallet-home-header-compact">
            <div className="wallet-address-inline">
              <button
                type="button"
                className="wallet-address-row wallet-address-copy-trigger"
                onClick={handleCopyAddress}
                title={activePublicKey ?? 'Unknown'}
                aria-label="Copy wallet address"
              >
                <div className="mono account-primary" title={activePublicKey ?? 'Unknown'}>
                  {formatAddress(activePublicKey)}
                </div>
              </button>
              <button
                type="button"
                className={`mini-icon-button subtle ${copiedAddress ? 'copied' : ''}`.trim()}
                onClick={handleCopyAddress}
                aria-label={copiedAddress ? 'Address copied' : 'Copy wallet address'}
                title={copiedAddress ? 'Copied' : 'Copy address'}
              >
                {copiedAddress ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          <div className="quick-actions compact home-quick-actions">
            <button type="button" className="quick-action-card" onClick={() => openSend(nativeAssetId)} aria-label="Send" title="Send" disabled={isWatchOnlyWallet}>
              <span className="quick-action-icon action-send"><SendHorizontal size={18} /></span>
              <span>Send</span>
            </button>
            <button
              type="button"
              className="quick-action-card"
              onClick={() => {
                setSwapQuote(null);
                setSwapResult(null);
                setSwapError(null);
                setView('swap');
              }}
              aria-label="Swap"
              title="Swap"
              disabled={isWatchOnlyWallet}
            >
              <span className="quick-action-icon action-swap"><ArrowLeftRight size={18} /></span>
              <span>Swap</span>
            </button>
            <button
              type="button"
              className="quick-action-card"
              onClick={() => {
                setBridgeQuote(null);
                setBridgeResult(null);
                setBridgeError(null);
                setView('bridge');
              }}
              aria-label="Bridge"
              title={isSuiChain ? 'Bridge source coming soon on Sui' : 'Bridge'}
              disabled={isWatchOnlyWallet || isSuiChain}
            >
              <span className="quick-action-icon action-bridge"><ArrowUpRight size={18} /></span>
              <span>Bridge</span>
            </button>
            <button type="button" className="quick-action-card" onClick={() => setView('receive')} aria-label="Receive" title="Receive">
              <span className="quick-action-icon action-receive"><QrCode size={18} /></span>
              <span>Receive</span>
            </button>
          </div>

          {showPrivateBalance && activePublicKey ? <PrivateBalanceHome
            key={`${activePublicKey}:${wallet.selectedNetwork}`}
            owner={activePublicKey} network={wallet.selectedNetwork}
            configuredEndpoint={getPrivacyRpcEndpoint(wallet.selectedNetwork, wallet.customRpcUrls)}
            publicUsd={assets.totalUsdValue ?? null} publicLabel={portfolioValue}
            solPrice={assets.nativePriceUsd ?? null} hidden={privacyMode}
            onPrivateValue={onHomePrivateValue} onHide={() => setPrivateBalanceVisible(false)}
          /> : null}

          {isSolanaChain ? (
            <>
              <div className="wallet-home-shortcuts">
                <button
                  type="button"
                  className="wallet-shortcut-card"
                  onClick={() => setHomeTab('community')}
                  aria-label="Open community reputation"
                >
                  <span className="wallet-shortcut-label">OG Reputation</span>
                  <strong>
                    {reputationLoading
                      ? 'Loading...'
                      : reputation.spaces.length > 0
                        ? `${formatWholeNumberString(totalEffectiveReputationPoints)} pts`
                        : wallet.trackedReputationSpaceIds.length > 0
                          ? 'No points yet'
                          : 'Add spaces'}
                  </strong>
                  <span className="wallet-shortcut-meta">
                    {reputation.spaces.length > 0
                      ? `Latest s. ${formatWholeNumberString(totalLatestSeasonReputationPoints)} pts`
                      : `${reputation.spaces.length} space${reputation.spaces.length === 1 ? '' : 's'}`}
                  </span>
                </button>
                <button
                  type="button"
                  className="wallet-shortcut-card"
                  onClick={() => setHomeTab('governance')}
                  aria-label="Open governance proposals"
                >
                  <span className="wallet-shortcut-label">Governance</span>
                  <strong>
                    {governanceLoading
                      ? 'Loading...'
                      : liveGovernanceProposalCount > 0
                        ? `${liveGovernanceProposalCount} live`
                        : totalGovernanceDaoCount > 0
                          ? (selectedGovernanceDao ? 'No live' : 'View DAOs')
                          : 'Scanning DAOs'}
                  </strong>
                  <span className="wallet-shortcut-meta">
                    {totalGovernanceDaoCount} DAO{totalGovernanceDaoCount === 1 ? '' : 's'}
                  </span>
                </button>
              </div>
              <button
                type="button"
                className="wallet-inline-shortcut"
                onClick={() => { setHomeTab('community'); setPendingVerificationScroll(true); }}
                aria-label="Open verification"
              >
                <span className="wallet-inline-shortcut-label">Verification</span>
                <strong>
                  {verificationLoading
                    ? 'Loading...'
                    : verification.totalVerified > 0
                      ? `${verification.totalVerified} verified`
                      : verificationLinkedIdentityCount > 0
                        ? `${verificationLinkedIdentityCount} linked`
                        : trackedVerificationDaoCount > 0
                          ? 'Verify now'
                          : 'Add spaces'}
                </strong>
                <span className="wallet-inline-shortcut-meta">
                  {trackedVerificationDaoCount} space{trackedVerificationDaoCount === 1 ? '' : 's'}
                </span>
              </button>
            </>
          ) : null}
        </Card>

        {isWatchOnlyWallet ? (
          <p className="warning-box">This is a watch-only wallet. You can view assets, receive funds, and connect to dApps, but signing is disabled.</p>
        ) : null}

        <Tabs.Root value={activeHomeTab} onValueChange={(value) => setHomeTab(value as HomeTab)}>
          <Tabs.List className="content-tabs wallet-home-tabs" aria-label="Wallet content">
            <Tabs.Trigger className="content-tab content-tab-primary" value="tokens">
              <span className="content-tab-copy">Assets</span>
            </Tabs.Trigger>
            {isSolanaChain && rebalanceAddonEnabled ? (
              <Tabs.Trigger className="content-tab content-tab-primary" value="rebalance">
                <span className="content-tab-copy">Rebalance</span>
                <span className="experimental-tab-dot" aria-label="Experimental" />
              </Tabs.Trigger>
            ) : null}
            {isSolanaChain ? (
              <Tabs.Trigger className="content-tab content-tab-primary" value="community">
                <span className="content-tab-copy">Community</span>
              </Tabs.Trigger>
            ) : null}
            {isSolanaChain ? (
              <Tabs.Trigger className="content-tab content-tab-primary" value="governance">
                <span className="content-tab-copy">Governance</span>
              </Tabs.Trigger>
            ) : null}
            <Tabs.Trigger className="content-tab content-tab-primary" value="activity">
              <span className="content-tab-copy">Activity</span>
            </Tabs.Trigger>
            {isSolanaChain ? (
              <>
                <Tabs.Trigger className="content-tab content-tab-secondary" value="collectibles">
                  <span className="content-tab-copy">NFTs</span>
                </Tabs.Trigger>
                <Tabs.Trigger className="content-tab content-tab-secondary" value="staking">
                  <span className="content-tab-copy">Staking</span>
                </Tabs.Trigger>
              </>
            ) : null}
          </Tabs.List>

          <Tabs.Content value="tokens" className="desktop-portfolio-grid">
            <Card className="asset-panel-card wallet-asset-table">
              <div className="desktop-asset-head" aria-hidden="true"><span>Asset</span><span>Price / 24h change</span><span>Balance</span></div>
              {assetsLoading ? (
                <div className="token-list">
                  <AssetSkeletonRow />
                  <AssetSkeletonRow />
                  <AssetSkeletonRow />
                </div>
              ) : (
                <>
                  <button type="button" className="token-row-button" onClick={() => openSend(nativeAssetId)}>
                    <div className="token-item token-item-interactive">
                      <div className="token-leading">
                        <TokenAvatar
                          token={{ symbol: nativeAssetSymbol, logoUri: assets.nativeLogoUri }}
                          fallbackLabel={nativeAssetSymbol.slice(0, 1)}
                          sol={isSolanaChain}
                        />
                        <div className="token-copy">
                          <strong className="token-name">{nativeAssetName}</strong>
                          <span className="desktop-token-symbol">{nativeAssetSymbol}</span>
                          <div className="token-subline">
                            <span className="token-subtitle">{nativeAssetUnitPrice ?? nativeAssetSymbol}</span>
                            {nativeAssetChange ? (
                              <span className={`token-change ${assets.nativePriceChange24h && assets.nativePriceChange24h < 0 ? 'negative' : 'positive'}`.trim()}>
                                {nativeAssetChange}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="desktop-token-market">
                        <span>{nativeAssetUnitPrice ?? '—'}</span>
                        {nativeAssetChange ? <span className={`token-change ${(assets.nativePriceChange24h ?? 0) < 0 ? 'negative' : 'positive'}`}>{nativeAssetChange}</span> : null}
                      </div>
                      <div className="token-amount-group">
                        <div className="token-amount">{maskSensitiveValue(nativeAssetValue ?? homeBalance, privacyMode)}</div>
                        {nativeAssetValue ? <div className="token-subtitle token-amount-subtitle">{maskSensitiveValue(homeBalance, privacyMode)}</div> : null}
                      </div>
                    </div>
                  </button>

                  {visibleHomeTokens.length === 0 ? (
                    <p className="muted">
                      {isSolanaChain
                        ? 'No SPL token balances found yet.'
                        : isSuiChain
                          ? 'No additional Sui coin balances found yet.'
                          : isMonadChain
                            ? 'No additional Monad token balances found yet.'
                            : 'No additional Ethereum token balances found yet.'}
                    </p>
              ) : (
                    <div className="token-list">
                      {visibleHomeTokens.map((token) => (
                        <TokenRow
                          key={`${token.mint}:${token.programId}`}
                          token={token}
                          privacyMode={privacyMode}
                          onSelect={isSolanaChain ? () => openAssetDetails(token) : undefined}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </Card>
            <aside className="desktop-portfolio-rail" aria-label="Portfolio overview">
              <section className="dashboard-panel">
                <span className="dashboard-eyebrow">Portfolio overview</span>
                <h2>Your allocation</h2>
                <p className="dashboard-description">Current value of your displayed assets.</p>
                {assetsLoading ? <p className="muted" role="status">Loading balances…</p> : privacyMode ? <p className="muted">Balances are hidden.</p> : allocationRows.length ? (
                  <>
                    <div className="allocation-bar" aria-hidden="true">
                      {allocationRows.map((item, index) => <span key={item.id} data-color={index} style={{ flexGrow: item.value / allocationTotal }} />)}
                    </div>
                    <div className="allocation-list">
                      {allocationRows.map((item, index) => (
                        <div className="allocation-row" key={item.id}>
                          <span className="allocation-dot" data-color={index} aria-hidden="true" />
                          <span>{item.name}</span>
                          <strong>{(item.value / allocationTotal * 100).toFixed(1)}%</strong>
                          <small>{formatUsd(item.value)}</small>
                        </div>
                      ))}
                    </div>
                  </>
                ) : <p className="muted">Allocation appears when priced assets are available.</p>}
              </section>
              <section className="dashboard-panel dashboard-actions">
                <span className="dashboard-eyebrow">Explore your wallet</span>
                <button type="button" onClick={() => setHomeTab('activity')}><span><strong>Recent activity</strong><small>Review your transactions</small></span><ChevronRight size={18} /></button>
                {isSolanaChain ? <button type="button" onClick={() => setHomeTab('governance')}><span><strong>Your DAOs</strong><small>Voting power and proposals</small></span><ChevronRight size={18} /></button> : null}
                <button type="button" onClick={() => setView('discover')}><span><strong>Discover apps</strong><small>Explore the ecosystem</small></span><ChevronRight size={18} /></button>
              </section>
            </aside>
            <section className="desktop-dashboard-lower dashboard-panel">
              <div className="dashboard-section-title"><div><span className="dashboard-eyebrow">Your ecosystem</span><h2>Explore and participate</h2></div><button type="button" onClick={() => setView('discover')}>View all apps <ChevronRight size={16} /></button></div>
              <div className="dashboard-app-grid">
                {[...DISCOVER_DAPPS_BY_CHAIN[selectedChainValue]].sort((a, b) => Number('featured' in b && b.featured) - Number('featured' in a && a.featured)).slice(0, 4).map((app) => (
                  <button className="dashboard-app" type="button" key={app.url} onClick={() => launchDapp(app.url)}>
                    <DiscoverAppIcon name={app.name} url={app.url} />
                    <strong>{app.name}</strong><small>{app.category}</small><ExternalLink size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <p className="dashboard-description">Third-party apps. Review connection and signing requests carefully.</p>
            </section>
            <section className="desktop-dashboard-lower dashboard-panel">
              <div className="dashboard-section-title"><div><span className="dashboard-eyebrow">Wallet timeline</span><h2>Recent activity</h2></div><button type="button" onClick={() => setHomeTab('activity')}>View activity <ChevronRight size={16} /></button></div>
              {activityLoading ? <p className="muted">Loading activity…</p> : activityError ? <p className="muted">Activity is unavailable. Open Activity to retry.</p> : activity.length ? (
                <div className="dashboard-timeline">
                  {activity.slice(0, 4).map((item) => <button type="button" key={item.signature} onClick={() => { setExpandedActivitySignature(item.signature); setHomeTab('activity'); }}>
                    <span className="dashboard-timeline-icon"><Clock3 size={18} /></span><span><strong>{formatActivityType(item.type)}</strong><small>{privacyMode ? 'Transaction details hidden' : item.description}</small></span><span className="dashboard-timeline-meta"><strong>{item.status}</strong><small>{formatActivityTime(item.timestamp)}</small></span>
                  </button>)}
                </div>
              ) : <p className="dashboard-description">Open Activity to explore this wallet’s transaction history.</p>}
            </section>
          </Tabs.Content>

          {isSolanaChain && rebalanceAddonEnabled ? (
            <Tabs.Content value="rebalance">
              <Card className="asset-panel-card rebalance-panel">
                <div className="rebalance-header">
                  <div className="rebalance-header-copy">
                    <div className="rebalance-title-row">
                      <strong className="governance-panel-title">Portfolio rebalancer</strong>
                      <StatusPill tone="warning">Experimental</StatusPill>
                    </div>
                    <p className="muted governance-panel-description">
                      Build a custom allocation and rebalance through USDC with fresh Jupiter quotes.
                    </p>
                  </div>
                  <div className={`rebalance-stable-badge ${rebalanceStableValueUsd >= 1 ? 'ready' : 'needed'}`}>
                    <span>USDC</span>
                    <strong>{formatUsd(rebalanceStableValueUsd) ?? '$0.00'}</strong>
                    <small>{rebalanceStableValueUsd >= 1 ? 'ready' : 'needed'}</small>
                  </div>
                </div>

                <div className="rebalance-inventory-summary">
                  <div><small>Total inventory</small><strong>{formatUsd(assets.totalUsdValue) ?? '$0.00'}</strong></div>
                  <div><small>Linked value</small><strong>{formatUsd(rebalanceLinkedValueUsd) ?? '$0.00'}</strong></div>
                  <div><small>Unlinked</small><strong>{formatUsd(rebalanceUnlinkedValueUsd) ?? '$0.00'}</strong></div>
                </div>

                <div className="rebalance-group-bar">
                  <label>
                    <span className="muted">Active group</span>
                    <Input
                      value={rebalanceGroupName}
                      maxLength={32}
                      disabled={rebalanceExecuting}
                      onChange={(event) => setRebalanceGroupName(event.target.value)}
                      aria-label="Rebalance group name"
                    />
                  </label>
                  <StatusPill tone="success">
                    {rebalanceSelectedMints.size + 1} asset{rebalanceSelectedMints.size === 0 ? '' : 's'} linked
                  </StatusPill>
                </div>

                {rebalanceStableValueUsd < 1 ? (
                  <div className="rebalance-stable-note warning-box">
                    <AlertTriangle size={15} />
                    <span>Add a little USDC for safer routing. Overweight assets will still be harvested into USDC first.</span>
                  </div>
                ) : null}

                <div className="rebalance-add-asset">
                  <div className="rebalance-add-copy">
                    <strong>Add an asset</strong>
                    <small className="muted">Search Jupiter by symbol, name, or paste a Solana mint.</small>
                  </div>
                  <div className="rebalance-search-row">
                    <Input
                      value={rebalanceAssetQuery}
                      disabled={rebalanceExecuting || rebalanceAssetSearching}
                      placeholder="NVDAx, JUP, or mint address"
                      onChange={(event) => {
                        setRebalanceAssetQuery(event.target.value);
                        setRebalanceAssetResults([]);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void handleSearchRebalanceAssets();
                      }}
                    />
                    <Button tone="secondary" disabled={!rebalanceAssetQuery.trim() || rebalanceAssetSearching} onClick={() => void handleSearchRebalanceAssets()}>
                      {rebalanceAssetSearching ? 'Searching…' : 'Search'}
                    </Button>
                  </div>
                  {rebalanceAssetResults.length > 0 ? (
                    <div className="rebalance-search-results">
                      {rebalanceAssetResults.map((asset) => {
                        const alreadyLinked = rebalanceSelectedMints.has(asset.mint);
                        return (
                          <button key={asset.mint} type="button" disabled={alreadyLinked} onClick={() => addRebalanceAsset(asset)}>
                            <span><strong>{asset.symbol}</strong><small>{asset.assetClass === 'stock' ? 'Tokenized stock' : 'Crypto asset'}</small></span>
                            <span><strong>{formatUsd(asset.priceUsd) ?? 'Unpriced'}</strong><small>{alreadyLinked ? 'Linked' : 'Add'}</small></span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                <div className="rebalance-filter-row" aria-label="Rebalance asset filters">
                  <span className="muted">Include</span>
                  <button
                    type="button"
                    className="rebalance-filter-chip"
                    disabled={rebalanceExecuting}
                    onClick={() => {
                      applyRebalanceSelection(rebalanceAssets.filter((asset) => asset.assetClass !== 'stablecoin').map((asset) => asset.mint));
                    }}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="rebalance-filter-chip"
                    disabled={rebalanceExecuting}
                    onClick={() => {
                      applyRebalanceSelection(rebalanceAssets.filter((asset) => asset.assetClass === 'crypto').map((asset) => asset.mint));
                    }}
                  >
                    Crypto
                  </button>
                  <button
                    type="button"
                    className="rebalance-filter-chip"
                    disabled={rebalanceExecuting || rebalanceStockCount === 0}
                    onClick={() => {
                      applyRebalanceSelection(rebalanceAssets.filter((asset) => asset.assetClass === 'stock').map((asset) => asset.mint));
                    }}
                  >
                    Stocks {rebalanceStockCount > 0 ? rebalanceStockCount : ''}
                  </button>
                </div>

                <div className="rebalance-allocation-bar">
                  <span>
                    <strong>Target allocation</strong>
                    <small className={Math.abs(rebalanceTargetTotal - 100) <= 0.01 ? 'success-text' : 'warning-text'}>
                      {rebalanceTargetTotal.toFixed(2)}% of 100%
                    </small>
                  </span>
                  <Button tone="secondary" disabled={rebalanceExecuting} onClick={() => setRebalanceTargetWeights(equalRebalanceWeights(rebalanceSelectedMints))}>
                    Equalize
                  </Button>
                </div>

                <div className="rebalance-assets" role="group" aria-label="Assets to rebalance">
                  <div className="rebalance-asset-row rebalance-asset-row-fixed">
                    <span className="rebalance-asset-check"><Check size={14} /></span>
                    <span><strong>USDC</strong><small>Settlement · {formatUsd(rebalanceStableValueUsd) ?? '$0.00'} current</small></span>
                    <label className="rebalance-weight-field">
                      <Input
                        inputMode="decimal"
                        value={rebalanceTargetWeights[REBALANCE_STABLE_MINT] ?? ''}
                        disabled={rebalanceExecuting}
                        aria-label="USDC target percentage"
                        onChange={(event) => {
                          setRebalanceTargetWeights((current) => ({ ...current, [REBALANCE_STABLE_MINT]: event.target.value.replace(/[^\d.]/g, '').slice(0, 6) }));
                          setRebalancePlan([]);
                        }}
                      />
                      <span>%</span>
                    </label>
                  </div>
                  {rebalanceAssets.filter((asset) => asset.mint !== REBALANCE_STABLE_MINT).map((asset) => {
                    const selected = rebalanceSelectedMints.has(asset.mint);
                    return (
                      <div key={asset.mint} className={`rebalance-asset-row ${selected ? 'selected' : ''}`}>
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={rebalanceExecuting}
                          onChange={() => {
                            const next = new Set(rebalanceSelectedMints);
                            if (next.has(asset.mint)) next.delete(asset.mint); else next.add(asset.mint);
                            applyRebalanceSelection(next);
                          }}
                        />
                        <span>
                          <strong>{asset.symbol}</strong>
                          <small>
                            {asset.assetClass === 'stock' ? 'Tokenized stock · ' : 'Crypto · '}
                            {formatUsd(asset.valueUsd) ?? '$0.00'} current
                          </small>
                        </span>
                        {selected ? (
                          <label className="rebalance-weight-field">
                            <Input
                              inputMode="decimal"
                              value={rebalanceTargetWeights[asset.mint] ?? ''}
                              disabled={rebalanceExecuting}
                              aria-label={`${asset.symbol} target percentage`}
                              onChange={(event) => {
                                setRebalanceTargetWeights((current) => ({ ...current, [asset.mint]: event.target.value.replace(/[^\d.]/g, '').slice(0, 6) }));
                                setRebalancePlan([]);
                              }}
                            />
                            <span>%</span>
                          </label>
                        ) : <strong>{formatUsd(asset.valueUsd) ?? '$0.00'}</strong>}
                      </div>
                    );
                  })}
                </div>

                {selectedRebalanceStockCount > 0 ? (
                  <p className="rebalance-stock-disclosure muted">
                    Tokenized stocks provide economic exposure, not shareholder or voting rights. Availability and eligibility vary by jurisdiction.
                  </p>
                ) : null}

                <div className="rebalance-controls">
                  <label className="stack-tight">
                    <span className="muted">Slippage (bps)</span>
                    <Input
                      inputMode="numeric"
                      value={rebalanceSlippageBps}
                      disabled={rebalanceExecuting}
                      onChange={(event) => setRebalanceSlippageBps(event.target.value.replace(/\D/g, '').slice(0, 4))}
                    />
                  </label>
                  {!canUseUnlockedSigner ? (
                    <label className="stack-tight">
                      <span className="muted">Wallet password</span>
                      <Input type="password" value={rebalancePassword} disabled={rebalanceExecuting} onChange={(event) => setRebalancePassword(event.target.value)} />
                    </label>
                  ) : null}
                </div>

                {rebalanceError ? <p className="danger-box">{redactRpcDetails(rebalanceError)}</p> : null}
                {rebalanceProgress ? <p className={rebalanceExecuting ? 'warning-box' : 'success-box'}>{rebalanceProgress}</p> : null}
                {rebalancePlan.length > 0 ? (
                  <div className="rebalance-plan">
                    <div className="rebalance-plan-heading">
                      <strong>Proposed swaps</strong>
                      <StatusPill tone="neutral">{rebalancePlan.length}</StatusPill>
                    </div>
                    <div className="rebalance-plan-explanation">
                      <strong>Why these swaps?</strong>
                      <span>
                        This plan moves the basket toward your custom target percentages. Overweight positions are sold through USDC to fund underweight positions.
                      </span>
                    </div>
                    {rebalancePlan.map((leg, index) => (
                      <div key={leg.id} className="rebalance-leg">
                        <span>{index + 1}</span>
                        <div>
                          <strong>{leg.label}</strong>
                          <small>{leg.amountUi} {leg.input.symbol} · about {formatUsd(leg.valueUsd) ?? '$0.00'}</small>
                          <span className="rebalance-leg-allocation">
                            {formatUsd(leg.currentValueUsd) ?? '$0.00'} current → {formatUsd(leg.targetValueUsd) ?? '$0.00'} target
                          </span>
                          <p className="rebalance-leg-reason">{leg.reason}</p>
                        </div>
                        <StatusPill tone={leg.side === 'sell' ? 'warning' : 'success'}>{leg.side}</StatusPill>
                      </div>
                    ))}
                    <p className="muted governance-proposal-note">Each leg is a separate on-chain transaction. Execution stops immediately if a quote or signature fails.</p>
                  </div>
                ) : null}
                <div className="governance-vote-actions">
                  <Button tone="secondary" disabled={rebalanceExecuting || rebalanceAssets.length < 1 || Math.abs(rebalanceTargetTotal - 100) > 0.01} onClick={buildRebalancePlan}>
                    Preview rebalance
                  </Button>
                  {rebalancePlan.length > 0 ? (
                    <Button disabled={rebalanceExecuting || isWatchOnlyWallet || !rebalanceSlippageBps} onClick={() => void executeRebalancePlan()}>
                      {rebalanceExecuting ? 'Rebalancing…' : `Execute ${rebalancePlan.length} swap${rebalancePlan.length === 1 ? '' : 's'}`}
                    </Button>
                  ) : null}
                </div>
                {rebalanceSignatures.length > 0 ? <p className="muted">Confirmed transactions: {rebalanceSignatures.length}</p> : null}
              </Card>
            </Tabs.Content>
          ) : null}

          {isSolanaChain ? (
            <Tabs.Content value="community">
              <div>
              <CommunityPanel
                reputation={reputation} verification={verification}
                reputationLoading={reputationLoading} verificationLoading={verificationLoading}
                reputationError={reputationError} verificationError={verificationError}
                effectivePoints={totalEffectiveReputationPoints} latestSeasonPoints={totalLatestSeasonReputationPoints}
                trackedVerificationSpaces={Array.from(new Set([...wallet.trackedVerificationSpaceIds, ...verification.trackedSpaces]))}
                daoNames={verificationDaoNameMap} verificationRef={verificationSectionRef}
                formatPoints={formatWholeNumberString} formatAddress={formatAddress} formatTime={formatRelativeTimeFromNow}
                onManage={openCommunitySettings}
                onRefreshVerification={() => setVerificationRefreshNonce((value) => value + 1)}
                onOpenReputation={(daoId) => launchDapp(buildOgReputationSpaceUrl(daoId))}
                onOpenVerification={(daoId) => launchDapp(buildVerificationSpaceUrl(daoId))}
              />
              </div>
            </Tabs.Content>
          ) : null}

          {isSolanaChain ? (
            <Tabs.Content value="governance">
              <div>
              <Card className="asset-panel-card community-panel-card community-hub governance-hub">
                <header className="community-hub-heading governance-hub-heading">
                  <div>
                    <h2>Governance</h2>
                    <p>{selectedGovernanceDao ? `${visibleGovernanceDaos.find((dao) => dao.daoId === selectedGovernanceDao)?.realmName ?? 'DAO'} proposals` : `${totalGovernanceDaoCount} participating DAO${totalGovernanceDaoCount === 1 ? '' : 's'} · highest power first`}</p>
                  </div>
                  <div className="governance-hub-tools">
                    <button
                      type="button"
                      className="community-hub-icon-button"
                      disabled={governanceLoading}
                      onClick={() => setGovernanceRefreshNonce((value) => value + 1)}
                      aria-label="Refresh governance"
                      title="Refresh governance"
                    >
                      <RefreshCcw size={14} className={governanceLoading ? 'community-hub-spinning' : undefined} />
                    </button>
                    <button type="button" className="community-hub-tool" onClick={() => openCommunitySettings('governance')}><Settings size={14} /> Manage</button>
                  </div>
                </header>

        {!selectedCommunityId && !selectedGovernanceDao ? <CommunityDashboard
          key={`${activePublicKey}:${wallet.selectedNetwork}`}
          daos={visibleGovernanceDaos}
          reputation={reputation}
          verification={verification}
          proposals={governance.proposals.filter(proposal => visibleGovernanceDaoIds.has(proposal.daoId))}
          loading={governanceLoading || reputationLoading || verificationLoading}
          incomplete={!!(governanceError || reputationError || verificationError || governance.warnings?.length || governance.discoveryWarnings?.length)}
          privacy={privacyMode}
          formatPower={formatVotingPower}
          onDao={(id) => { setSelectedCommunityId(id); setSelectedGovernanceDao(visibleGovernanceDaoIds.has(id) ? id : null); setHomeTab('governance'); }}
          onManage={openCommunitySettings}
        /> : null}

                {governanceVoteResult ? (
                  <p className="success-box">
                    Vote submitted. Signature {formatAddress(governanceVoteResult.signature)}
                  </p>
                ) : null}
                {governanceVoteError ? <p className="danger-box">{redactRpcDetails(governanceVoteError)}</p> : null}
                {selectedCommunityId || selectedGovernanceDao ? <CommunityWorkspace
                  id={(selectedCommunityId || selectedGovernanceDao)!}
                  governanceView={fullGovernanceWorkspace ? 'full' : 'overview'}
                  onGovernanceView={view => setGovernanceWorkspaceView({ id: workspaceId, view })}
                  dao={visibleGovernanceDaos.find(dao => dao.daoId === (selectedCommunityId || selectedGovernanceDao))}
                  reputation={reputation.spaces.find(space => space.daoId === workspaceReputationId)}
                  reputationSpaceId={workspaceReputationId}
                  verificationSpaceId={workspaceVerificationId}
                  identities={verification.identities.filter(identity => identity.daoId === workspaceVerificationId && identity.currentWalletLinked)}
                  tokens={visibleHomeTokens.filter(token => { const dao = visibleGovernanceDaos.find(item => item.daoId === (selectedCommunityId || selectedGovernanceDao)); return dao && (token.mint === dao.communityMint || token.mint === dao.councilMint); })}
                  privacy={privacyMode}
                  loading={reputationLoading || verificationLoading}
                  incomplete={!!(reputationError || verificationError || governanceError)}
                  formatPower={formatVotingPower}
                  onBack={() => { setSelectedCommunityId(null); setSelectedGovernanceDao(null); setGovernanceWorkspaceView({ id: '', view: 'overview' }); }}
                  onManage={openCommunitySettings}
                  onToken={openAssetDetails}
                /> : null}
                {governanceLoading ? <p className="muted">{selectedGovernanceDao ? 'Loading selected DAO proposals…' : 'Loading DAO memberships…'}</p> : null}
                {governanceError ? <p className="danger-box">{redactRpcDetails(governanceError)}</p> : null}
                {governance.warnings?.length ? <div className="danger-box">{Array.from(new Set(governance.warnings)).map((warning) => <p key={warning}>{warning}</p>)}</div> : null}
                {!selectedGovernanceDao && !selectedCommunityId && governance.discoveryWarnings?.length ? <details className="muted governance-discovery-note"><summary>Additional DAO discovery is limited</summary><p>The DAOs shown above were found. Some other programs could not be fully checked.</p>{Array.from(new Set(governance.discoveryWarnings)).map((warning) => <p key={warning}>{warning}</p>)}</details> : null}
                <div id="wallet-governance-proposals" className="governance-proposals-workspace">
                {(() => {
                  if (fullGovernanceWorkspace || !selectedGovernanceDao || governanceLoading || governanceError || (governance.warnings?.length && !visibleGovernanceProposals.length)) return null;
                  const nowUnixSeconds = Math.floor(Date.now() / 1000);
                  const activeProposals = visibleGovernanceProposals.filter((proposal) => {
                    const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
                    return proposal.stateCode === 2 && timeMeta.votingWindowOpen;
                  });
                  const activeProposalsNeedingVote = activeProposals.filter(
                    (proposal) => summarizeGovernanceVoteSources(proposal.voteSources ?? []).availableCount > 0
                  );
                  const activeProposalsVoted = activeProposals.filter(
                    (proposal) => {
                      const summary = summarizeGovernanceVoteSources(proposal.voteSources ?? []);
                      return summary.availableCount === 0 && summary.votedCount > 0;
                    }
                  );
                  const activeProposalsUnavailable = activeProposals.filter(
                    (proposal) => {
                      const summary = summarizeGovernanceVoteSources(proposal.voteSources ?? []);
                      return summary.availableCount === 0 && summary.votedCount === 0;
                    }
                  );
                  const finalizingProposals = visibleGovernanceProposals.filter((proposal) => {
                    const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
                    return proposal.stateCode === 2 && !timeMeta.votingWindowOpen;
                  });
                  const recentProposals = visibleGovernanceProposals
                    .filter((proposal) => proposal.stateCode !== 2)
                    .sort((left, right) => (right.votingEndsAt ?? right.votingAt ?? right.draftAt ?? 0) - (left.votingEndsAt ?? left.votingAt ?? left.draftAt ?? 0))
                    .slice(0, 5);
                  if (activeProposals.length === 0 && finalizingProposals.length === 0 && recentProposals.length === 0) {
                    return (
                      <div className="community-empty-state">
                        <strong>No proposals found</strong>
                        <p className="muted">
                          This DAO has no proposals available to show right now.
                        </p>
                      </div>
                    );
                  }
                  return (
                    <>
                      {activeProposals.length > 0 && governanceNeedsSigningFallback ? (
                        <div className="stack">
                          <label className="stack">
                            <span className="muted">Governance signing password</span>
                            <div className="send-input-shell send-input-shell-sign">
                              <Input
                                type="password"
                                value={governancePassword}
                                onChange={(event) => setGovernancePassword(event.target.value)}
                                placeholder={governanceVotingReady ? 'Optional password fallback' : 'Password required to sign'}
                              />
                              {biometricSupported && activeWallet?.biometricEnabled ? (
                                <button
                                  type="button"
                                  className="biometric-inline-button"
                                  onClick={() => void handleBiometricUnlockForGovernance()}
                                  aria-label="Unlock with device"
                                  title="Unlock with device"
                                  disabled={biometricUnlocking}
                                >
                                  <Fingerprint size={16} />
                                </button>
                              ) : null}
                            </div>
                          </label>
                          <p className="muted">
                            Enter your password or use device unlock before voting on proposals.
                          </p>
                        </div>
                      ) : null}
                      {activeProposals.length > 0 ? (
                        <div className="governance-proposal-list">
                          {activeProposalsNeedingVote.length > 0 ? (
                            <div className="governance-proposal-group-heading">
                              <strong>Needs your vote</strong>
                              <StatusPill tone="warning">{activeProposalsNeedingVote.length}</StatusPill>
                            </div>
                          ) : null}
                          {activeProposalsNeedingVote.map((proposal) => renderGovernanceProposalCard(proposal, nowUnixSeconds))}
                          {activeProposalsVoted.length > 0 ? (
                            <div className="governance-proposal-group-heading">
                              <strong>Participation recorded</strong>
                              <StatusPill tone="success">{activeProposalsVoted.length}</StatusPill>
                            </div>
                          ) : null}
                          {activeProposalsVoted.map((proposal) => renderGovernanceProposalCard(proposal, nowUnixSeconds))}
                          {activeProposalsUnavailable.map((proposal) => renderGovernanceProposalCard(proposal, nowUnixSeconds))}
                        </div>
                      ) : (
                        <div className="community-empty-state governance-empty-subtle">
                          <strong>No open votes</strong>
                          <p className="muted">There are no proposals with an open voting window right now.</p>
                        </div>
                      )}
                      {finalizingProposals.length > 0 ? (
                        <div className="governance-proposal-section">
                          <button
                            type="button"
                            className="governance-finalizing-toggle"
                            onClick={() => setGovernanceShowFinalizing((current) => !current)}
                            aria-expanded={governanceShowFinalizing}
                          >
                            <span className="governance-finalizing-copy">
                              <strong>Needs finalization</strong>
                              <span className="muted">
                                Voting has ended on {finalizingProposals.length} proposal{finalizingProposals.length === 1 ? '' : 's'}.
                              </span>
                            </span>
                            <span className="governance-finalizing-meta">
                              <StatusPill tone="warning">{finalizingProposals.length}</StatusPill>
                              {governanceShowFinalizing ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </span>
                          </button>
                          {governanceShowFinalizing ? (
                            <div className="governance-proposal-list governance-finalizing-list">
                              {finalizingProposals.map((proposal) => renderGovernanceProposalCard(proposal, nowUnixSeconds))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                      {recentProposals.length > 0 ? (
                        <section className="governance-recent-section" aria-label="Recent proposals">
                          <div className="governance-proposal-group-heading">
                            <strong>Recent proposals</strong>
                            <StatusPill tone="neutral">{recentProposals.length}</StatusPill>
                          </div>
                          <div className="governance-recent-list">
                            {recentProposals.map((proposal) => {
                              const proposalUrl = buildGovernanceProposalUrl(proposal.daoId, proposal.proposalId);
                              const proposalTimestamp = proposal.votingEndsAt ?? proposal.votingAt ?? proposal.draftAt;
                              const recordedVote = proposal.recordedVotes?.map((vote) => `${vote.isDelegate ? 'Delegate' : 'You'}: ${vote.choice}`).join(' · ');
                              return (
                                <button
                                  type="button"
                                  className="governance-recent-row"
                                  key={proposal.proposalId}
                                  onClick={() => launchDapp(proposalUrl)}
                                  aria-label={`Open recent proposal ${proposal.proposalName} on governance.so`}
                                >
                                  <span className="governance-recent-copy">
                                    <strong>{proposal.proposalName}</strong>
                                    <small>{proposal.state}{proposalTimestamp ? ` · ${new Date(proposalTimestamp * 1000).toLocaleDateString()}` : ''}</small>
                                  </span>
                                  {recordedVote ? <span className="governance-recent-vote"><Check size={12} /> {recordedVote}</span> : null}
                                  <ExternalLink size={13} className="community-hub-external" />
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      ) : null}
                    </>
                  );
                })()}
                </div>
              </Card>
              </div>
            </Tabs.Content>
          ) : null}

          <Tabs.Content value="collectibles">
              <Card className="asset-panel-card nft-gallery-panel">
              {foxReminderLink.mint && foxReminderLink.owner !== activePublicKey ? <p className="muted">Fox mission reminder: select wallet {formatAddress(foxReminderLink.owner ?? '')} to view and claim your Fox.</p> : null}
              {isSolanaChain && wallet.selectedNetwork === "mainnet-beta" && activePublicKey ? <TensorListings key={activePublicKey} owner={activePublicKey} unlocked={canUseUnlockedSigner || state?.activeWallet?.signerKind === "ledger"} watchOnly={isWatchOnlyWallet} /> : null}
              {collectibleItems.length > 0 ? (
                <NftGallery key={activePublicKey + ':' + wallet.selectedNetwork} items={collectibleItems} report={isSolanaChain && wallet.selectedNetwork === 'mainnet-beta' && activePublicKey ? { owner: activePublicKey, onInspect: openCollectibleDetails } : undefined} renderItem={(item) => (
                  <CollectibleCard key={item.mint} item={item} missionOwner={isSolanaChain && wallet.selectedNetwork === 'mainnet-beta' ? activePublicKey : undefined} onSelect={() => openCollectibleDetails(item)} />
                )} />
              ) : (
                <p className="muted">No NFT collections found for this wallet on {wallet.selectedNetwork}.</p>
              )}
            </Card>
          </Tabs.Content>

          <Tabs.Content value="activity">
            <Card className="asset-panel-card activity-panel-card">
              {!isSolanaChain && !activityError && !activityLoading ? (
                <p className="muted">
                  {isSuiChain
                    ? 'Sui activity is coming soon. For now, Grape supports holdings and native SUI send.'
                    : isMonadChain
                      ? 'Indexed Monad history is coming soon. Grape already records sends made here and supports MON, custom tokens, dApps, and bridging.'
                      : 'Ethereum activity is coming soon. For now, Grape supports holdings and native ETH send.'}
                </p>
              ) : null}
              {activityError ? <p className="danger-box">{redactRpcDetails(activityError)}</p> : null}
              {!activityError && activityLoading ? <p className="muted">Loading recent activity...</p> : null}
              {isSolanaChain && !activityError && !activityLoading && activity.length === 0 ? (
                <p className="muted">
                  {state?.wallet.setup === 'ready'
                    ? 'No recent activity found for the past few days.'
                    : 'Set up a wallet to load activity.'}
                </p>
              ) : null}
              {!activityError && activity.length > 0 ? (
                <div className="activity-groups">
                  {groupActivityByDay(activity).map((group) => (
                    <section key={group.label} className="activity-group">
                      <div className="activity-group-header">
                        <span className="activity-group-label">{group.label}</span>
                      </div>
                      <div className="activity-list">
                        {group.items.map((item) => (
                          <ActivityRow
                            key={item.signature}
                            item={item}
                            owner={activePublicKey ?? ""}
                            tokens={assets.tokens}
                            privacy={privacyMode}
                            expanded={expandedActivitySignature === item.signature}
                            network={wallet.selectedNetwork}
                            onToggle={() =>
                              setExpandedActivitySignature((current) => (current === item.signature ? null : item.signature))
                            }
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}
            </Card>
          </Tabs.Content>

          {isSolanaChain ? (
          <Tabs.Content value="staking">
            <StakingWorkspace
              key={`${activePublicKey ?? ''}:${wallet.selectedNetwork}`}
              accounts={stakeAccounts} validators={stakeValidators} loading={stakeLoading}
              error={stakeError} warnings={stakeWarnings} result={stakeResult} busy={stakeSubmitting}
              balanceLamports={assets.lamports} solPrice={assets.nativePriceUsd ?? null}
              owner={activePublicKey ?? ''} privacy={privacyMode} watchOnly={isWatchOnlyWallet}
              network={wallet.selectedNetwork} signingReady={canUseUnlockedSigner || !!stakePassword.trim()}
              onRefresh={() => void refreshStakeAccounts()}
              onClearFeedback={() => { setStakeError(null); setStakeResult(null); setStakePassword(''); }}
              onStake={handleCreateStake} onUnstake={handleDeactivateStake} onWithdraw={handleWithdrawStake}
              signingControl={!isWatchOnlyWallet && !state?.canUseUnlockedSigner ? (
                <div className="staking-password-shell">
                  <Input
                    type={showUnlockPassword ? 'text' : 'password'}
                    value={stakePassword}
                    onChange={(event) => setStakePassword(event.target.value)}
                    placeholder="Password to sign"
                  />
                  <button
                    type="button"
                    className="unlock-password-toggle"
                    aria-label={showUnlockPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowUnlockPassword((value) => !value)}
                  >
                    {showUnlockPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  {biometricSupported && activeWallet?.biometricEnabled ? (
                    <button
                      type="button"
                      className="biometric-inline-button"
                      aria-label="Unlock with device"
                      title="Unlock with device"
                      onClick={() => void handleBiometricUnlockInline()}
                      disabled={biometricUnlocking}
                    >
                      <Fingerprint size={16} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            />
          </Tabs.Content>
          ) : null}
        </Tabs.Root>

      </>
    );
  }

  function renderSend() {
    if (isWatchOnlyWallet) {
      return (
        <Card title="Watch-only wallet">
          <p className="warning-box">This wallet can track assets and connect to dApps, but it cannot send or sign transactions.</p>
          <Button tone="secondary" onClick={() => setView('home')}>
            Back to wallet
          </Button>
        </Card>
      );
    }

    const privateSendAvailable = !!import.meta.env.VITE_HOUDINI_API_URL && state?.wallet.chainState[selectedChain].selectedNetwork === 'mainnet-beta' && !selectedSendCollectible && !!selectedAsset && assetId !== 'custom-evm-token';
    if (privateSendReview && privateSendAvailable && selectedAsset && state?.activeAccount) {
      const source = { id: selectedAsset.id, chain: selectedChain, symbol: selectedAsset.symbol, native: ['sol', 'sui', 'eth', 'mon', 'zec'].includes(selectedAsset.asset.kind), address: selectedAsset.asset.kind === 'spl-token' ? selectedAsset.asset.mint : selectedAsset.asset.kind === 'evm-token' ? selectedAsset.asset.tokenAddress : selectedAsset.asset.kind === 'sui-coin' ? selectedAsset.asset.coinType : undefined };
      const destination = recipientResolution?.requestedRecipient === recipient ? recipientResolution.recipient : recipient.trim();
      return <HoudiniSwapPanel key={state.activeAccount.publicKey + source.id + amount + destination} endpoint={import.meta.env.VITE_HOUDINI_API_URL.trim()} owner={state.activeAccount.publicKey} assets={[source]} privateSend={{ asset: source, amount, recipient: destination }} onBack={() => setPrivateSendReview(false)} onUsePublic={() => { setSendPrivate(false); setPrivateSendReview(false); }} onFund={(asset, entry) => { openSend(asset.id); setRecipient(entry.order.depositAddress); setAmount(depositAmount(entry)); setPassword(''); setHoudiniDeposit({ entry, assetId: asset.id, owner: state.activeAccount!.publicKey }); }} />;
    }

    const isCollectibleSend = !!selectedSendCollectible;
    const isNativeSend =
      selectedAsset?.asset.kind === 'sol' ||
      selectedAsset?.asset.kind === 'sui' ||
      selectedAsset?.asset.kind === 'mon' ||
      selectedAsset?.asset.kind === 'eth' ||
      selectedAsset?.asset.kind === 'zec';
    const isCustomEvmToken = selectedAsset?.asset.kind === 'evm-token' && assetId === 'custom-evm-token';
    const nativeSendLabel = assets.nativeName ?? (isZcashChain ? 'Zcash' : isEthereumChain ? 'Ethereum' : isSuiChain ? 'Sui' : isMonadChain ? 'Monad' : 'Solana');
    const nativeSendSymbol = assets.nativeSymbol ?? (isZcashChain ? 'ZEC' : isEthereumChain ? 'ETH' : isSuiChain ? 'SUI' : isMonadChain ? 'MON' : 'SOL');
    const selectedAssetName =
      isNativeSend
        ? nativeSendLabel
        : selectedSendCollectible?.name ??
          selectedTokenHolding?.name ??
          (isCustomEvmToken ? customEvmTokenPreview?.name : null) ??
          selectedTokenHolding?.symbol ??
          selectedAsset?.label ??
          'Token';
    const selectedAssetSymbol =
      isNativeSend
        ? nativeSendSymbol
        : selectedSendCollectible?.symbol ??
          selectedTokenHolding?.symbol ??
          (isCustomEvmToken ? customEvmTokenPreview?.symbol : null) ??
          selectedAsset?.label.replace(/ token$/i, '') ??
          'Token';
    const selectedAmountNumber = Number(amount || '0');
    const selectedUnitPrice = isNativeSend ? assets.nativePriceUsd ?? null : selectedTokenHolding?.priceUsd ?? null;
    const selectedFiatValue =
      isCollectibleSend
        ? null
        : Number.isFinite(selectedAmountNumber) && typeof selectedUnitPrice === 'number'
          ? formatUsd(selectedAmountNumber * selectedUnitPrice)
          : null;
    const availableBalanceLabel = isCollectibleSend
      ? '1 NFT available'
      : isCustomEvmToken
        ? customEvmTokenPreview
          ? privacyMode ? '***' : customEvmTokenPreview.amount
          : customEvmTokenLoading
            ? 'Loading token...'
            : customEvmTokenError
              ? 'Token unavailable'
              : 'Enter contract'
        : selectedAsset?.balance ?? 'Unavailable';
    const solanaNativeBalance = typeof assets.lamports === 'number' ? assets.lamports / 1_000_000_000 : 0;
    const solanaGasWarning =
      wallet.selectedChain !== 'solana' || !selectedAsset || isCollectibleSend
        ? null
        : selectedAsset.asset.kind === 'spl-token'
          ? solanaNativeBalance < SOLANA_TOKEN_SEND_RESERVE_SOL
            ? 'This wallet may not have enough SOL for network fees and recipient token account creation.'
            : null
          : selectedAsset.asset.kind === 'sol' && Number.isFinite(selectedAmountNumber) && selectedAmountNumber > 0
            ? solanaNativeBalance <= selectedAmountNumber + SOLANA_SEND_FEE_RESERVE_SOL
              ? 'Leave some SOL in the wallet for network fees.'
              : null
            : null;

    function handleMaxAmount() {
      if (isCollectibleSend) {
        setAmount('1');
        return;
      }

      if (isNativeSend) {
        const baseUnits = typeof assets.lamports === 'number' ? assets.lamports : 0;
        const nativeDecimals = assets.nativeDecimals ?? 9;
        const reservedBaseUnits = isEthereumChain ? 10_000_000_000_000n : isMonadChain ? 1_000_000_000_000_000 : isSuiChain ? 1_000_000 : 10_000;
        const normalizedReservedBaseUnits =
          typeof reservedBaseUnits === 'bigint' ? Number(reservedBaseUnits) : reservedBaseUnits;
        const sendableBaseUnits = Math.max(baseUnits - normalizedReservedBaseUnits, 0);
        setAmount((sendableBaseUnits / 10 ** nativeDecimals).toFixed(Math.min(nativeDecimals, 9)).replace(/\.?0+$/, ''));
        return;
      }

      if (selectedTokenHolding) {
        setAmount(selectedTokenHolding.amount);
        return;
      }

      if (isCustomEvmToken && customEvmTokenPreview) {
        setAmount(customEvmTokenPreview.amount);
      }
    }

    if (submitting) {
      return (
        <>
          <ActionStatusCard
            tone="warning"
            title="Sending transfer"
            message="Grape is signing and submitting the transfer. Keep this window open until it completes."
          />
          {sendError ? <p className="danger-box">{redactRpcDetails(sendError)}</p> : null}
        </>
      );
    }

    if (sendResult) {
      return (
        <>
          <ActionStatusCard tone="success" title="Transfer sent" message="Your transfer was submitted successfully.">
            <div className="action-status-details">
              <KeyValueRow
                label="Signature"
                value={<span className="mono transfer-signature">{sendResult.signature}</span>}
              />
              <KeyValueRow label="Recipient" value={<span className="mono">{formatAddress(sendResult.recipient)}</span>} />
              {sendResult.requestedRecipient !== sendResult.recipient ? (
                <KeyValueRow label="Domain" value={<span className="mono">{sendResult.requestedRecipient}</span>} />
              ) : null}
            </div>
            <div className="inline wrap-actions action-status-actions">
              <Button tone="secondary" onClick={() => setSendResult(null)}>
                Send another
              </Button>
              <Button onClick={() => setView('home')}>Done</Button>
            </div>
          </ActionStatusCard>
          {surfaceError ? <p className="danger-box">{redactRpcDetails(surfaceError)}</p> : null}
        </>
      );
    }

    return (
      <>
        <Card className="send-flow-card">
          <div className="send-flow-header">
            <button type="button" className="send-back-button" onClick={() => setView('home')} aria-label="Back to wallet">
              <ArrowLeft size={20} />
            </button>
            <h2>Send</h2>
          </div>

          <div className="send-flow-hero">
            <div className="send-flow-amount-row">
              <input
                className="send-flow-amount-input"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
                inputMode="decimal"
                aria-label="Amount"
                readOnly={isCollectibleSend}
              />
              <button type="button" className="send-max-button" onClick={handleMaxAmount} disabled={isCollectibleSend && amount === '1'}>
                {isCollectibleSend ? 'NFT' : 'Max'}
              </button>
            </div>
            <div className="send-flow-amount-meta">
              <span>{selectedFiatValue ?? (isCollectibleSend ? 'Collectible transfer' : `Send ${selectedAssetSymbol}`)}</span>
              <span>{availableBalanceLabel}</span>
            </div>
          </div>

          <div className="send-field-stack">
            <div className="send-field-group">
              <label className="send-field-label">Token</label>
              <div className="send-asset-picker">
                <button
                  type="button"
                  className={`send-select-shell send-select-button ${sendAssetPickerOpen ? 'open' : ''}`.trim()}
                  aria-label="Select token"
                  aria-expanded={sendAssetPickerOpen}
                  disabled={sendAssetOptions.length <= 1}
                  onClick={() => setSendAssetPickerOpen((value) => !value)}
                >
                  <AssetPickerOptionRow option={selectedAsset} privacyMode={privacyMode} />
                  <ChevronDown className="send-select-chevron" size={18} />
                </button>
                {sendAssetPickerOpen && sendAssetOptions.length > 1 ? (
                  <div className="send-asset-menu">
                    <div className="popup-menu-section">Assets</div>
                    <div className="send-asset-menu-list">
                      {sendAssetOptions.map((option) => (
                        <AssetPickerOptionRow
                          key={option.id}
                          option={option}
                          privacyMode={privacyMode}
                          active={option.id === assetId}
                          onSelect={() => {
                            setAssetId(option.id);
                            if (option.id.startsWith('collectible:')) {
                              setAmount('1');
                            }
                            setSendAssetPickerOpen(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {isCustomEvmToken ? (
              <div className="send-field-group">
                <label className="send-field-label">Token contract</label>
                <div className="send-input-shell">
                  <Input
                    value={customEvmTokenAddress}
                    onChange={(event) => setCustomEvmTokenAddress(event.target.value)}
                    placeholder="Paste ERC-20 / Monad token contract"
                    className="send-recipient-input"
                  />
                </div>
                {customEvmTokenError ? <p className="danger-box">{redactRpcDetails(customEvmTokenError)}</p> : null}
              </div>
            ) : null}

            <div className="send-field-group">
              <label className="send-field-label">Recipient</label>
              <div className="send-input-shell send-input-shell-action">
                <Input
                  value={recipient}
                  onChange={(event) => setRecipient(event.target.value)}
                  placeholder={isSolanaChain ? 'Address or .sol/.skr domain' : `${nativeSendLabel} wallet address`}
                  className="send-recipient-input"
                />
                <button
                  type="button"
                  className="biometric-inline-button"
                  onClick={() => void handleOpenRecipientScanner()}
                  aria-label={recipientScannerVisible && !isPopupSurface ? 'Close recipient QR scanner' : 'Scan recipient QR'}
                  title={recipientScannerVisible && !isPopupSurface ? 'Close scanner' : 'Scan recipient QR'}
                >
                  <QrCode size={16} />
                </button>
              </div>
              {recipientScannerVisible ? (
                <div className="device-link-scanner">
                  <video ref={recipientScannerVideoRef} className="device-link-scanner-video" muted />
                  <p className="device-link-scanner-copy">
                    {recipientScannerLoading ? 'Opening camera...' : 'Point the camera at a wallet QR to fill the recipient.'}
                  </p>
                  {recipientScannerError ? <p className="danger-box">{redactRpcDetails(recipientScannerError)}</p> : null}
                </div>
              ) : null}
              {recipientResolutionLoading ? <p className="muted">Resolving domain...</p> : null}
              {recipientResolution && recipientResolution.requestedRecipient !== recipientResolution.recipient ? (
                <p className="muted">
                  Resolves to <span className="mono">{recipientResolution.recipient}</span>
                </p>
              ) : null}
              {recipientResolutionError ? <p className="danger-box">{redactRpcDetails(recipientResolutionError)}</p> : null}
              {recipient.trim() ? (
                <div className="send-inline-actions">
                  <Button
                    tone="secondary"
                    onClick={() => {
                      setContactEditorVisible((current) => !current);
                      setContactError(null);
                      if (!contactLabel.trim()) {
                        setContactLabel(existingContact?.label ?? suggestRecipientLabel(recipient));
                      }
                    }}
                  >
                    {existingContact ? 'Update contact' : 'Save as contact'}
                  </Button>
                </div>
              ) : null}
              {contactEditorVisible ? (
                <div className="send-contact-editor">
                  <Input
                    value={contactLabel}
                    onChange={(event) => setContactLabel(event.target.value)}
                    placeholder="Contact label"
                    maxLength={64}
                    className="send-recipient-input"
                  />
                  <div className="send-inline-actions">
                    <Button tone="secondary" onClick={() => void handleSaveContact()} disabled={contactSubmitting}>
                      {contactSubmitting ? 'Saving...' : existingContact ? 'Update' : 'Save'}
                    </Button>
                    <Button
                      tone="secondary"
                      onClick={() => {
                        setContactEditorVisible(false);
                        setContactLabel('');
                        setContactError(null);
                      }}
                      disabled={contactSubmitting}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : null}
              {contactError ? <p className="danger-box">{redactRpcDetails(contactError)}</p> : null}
            </div>

            {contacts.length > 0 ? (
              <div className="send-field-group">
                <label className="send-field-label">Contacts</label>
                <div className="recipient-list">
                  {contacts.map((entry) => (
                    <div key={entry.id} className={`recipient-chip-shell ${normalizedRecipient === entry.recipient ? 'active' : ''}`.trim()}>
                      <button
                        type="button"
                        className={`recipient-chip ${normalizedRecipient === entry.recipient ? 'active' : ''}`.trim()}
                        onClick={() => {
                          setRecipient(entry.recipient);
                          setContactEditorVisible(false);
                          setContactError(null);
                        }}
                        title={`${entry.label} · ${entry.recipient}`}
                      >
                        <span className="recipient-chip-label">{entry.label}</span>
                        <span className="recipient-chip-meta mono">{formatRecipientSummary(entry.recipient)}</span>
                      </button>
                      <button
                        type="button"
                        className="recipient-chip-remove"
                        aria-label={`Remove contact ${entry.label}`}
                        title="Remove contact"
                        onClick={() => void handleContactRemove(entry.id)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {recentRecipients.length > 0 ? (
              <div className="send-field-group">
                <label className="send-field-label">Recent</label>
                <div className="recipient-list">
                  {recentRecipients.map((entry) => (
                    <div key={entry.address} className={`recipient-chip-shell ${recipient === entry.address ? 'active' : ''}`.trim()}>
                      <button
                        type="button"
                        className={`recipient-chip ${recipient === entry.address ? 'active' : ''}`.trim()}
                        onClick={() => setRecipient(entry.address)}
                        title={entry.address}
                      >
                        <span className="mono">{formatAddress(entry.address)}</span>
                      </button>
                      <button
                        type="button"
                        className="recipient-chip-remove"
                        aria-label={`Remove recent recipient ${entry.address}`}
                        title="Remove recent recipient"
                        onClick={() => void handleRecentRecipientRemove(entry.address)}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

          {houdiniDeposit ? <div className="houdini-order"><strong>Confirm Houdini deposit</strong><p>You are about to deposit exactly {depositAmount(houdiniDeposit.entry)} {houdiniDeposit.entry.from.symbol}. This signed transfer starts the private send.</p><p className="mono">Houdini deposit: {houdiniDeposit.entry.order.depositAddress}</p><p className="mono">Final recipient: {houdiniDeposit.entry.recipient}</p><p>Expected delivery: {houdiniDeposit.entry.order.outAmount} {houdiniDeposit.entry.to.symbol}</p><p className="muted">Only approve this deposit once. Delivery status is saved in this wallet.</p></div> : null}
            {!houdiniDeposit && privateSendAvailable ? <SendPrivacyPicker value={sendPrivate} onChange={setSendPrivate} /> : null}

            {!canUseUnlockedSigner ? (
              <div className="send-field-group">
                <label className="send-field-label">Password</label>
                <div className="send-input-shell send-input-shell-sign">
                  <Input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password required to sign"
                    className="send-recipient-input"
                  />
                  {biometricSupported && activeWallet?.biometricEnabled ? (
                    <button
                      type="button"
                      className="biometric-inline-button"
                      onClick={() => void handleBiometricUnlockForSigning()}
                      aria-label="Unlock with device"
                      title="Unlock with device"
                      disabled={biometricUnlocking}
                    >
                      <Fingerprint size={16} />
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="muted send-flow-helper">Wallet unlocked. No password needed to send.</p>
            )}
          </div>
        </Card>

        {solanaGasWarning ? <p className="warning-box">{solanaGasWarning}</p> : null}
        {sendError ? <p className="danger-box">{redactRpcDetails(sendError)}</p> : null}
        {surfaceError ? <p className="danger-box">{redactRpcDetails(surfaceError)}</p> : null}

        <div className="inline wrap-actions send-flow-actions">
          <Button
            className="button-block"
            disabled={
              !selectedAsset ||
              !recipient.trim() ||
              !amount.trim() ||
              (isCustomEvmToken && (customEvmTokenLoading || !customEvmTokenPreview))
            }
            onClick={handleSend}
          >
            {sendPrivate && !houdiniDeposit ? 'Review private send' : houdiniDeposit ? `Deposit ${depositAmount(houdiniDeposit.entry)} ${houdiniDeposit.entry.from.symbol}` : 'Send now'}
          </Button>
        </div>
      </>
    );
  }

  function renderReceive() {
    return (
      <>
        <Card className="receive-panel">
          <div className="receive-card">
            <strong>{CHAIN_OPTIONS.find((chain) => chain.id === selectedChain)?.label ?? selectedChain} · {selectedNetworkLabel}</strong>
            {receiveQr && receiveQr.address === activePublicKey && (receiveQr.url ? (
              <div className="receive-qr-shell">
                <img className="receive-qr" src={receiveQr.url} alt="Wallet address QR code" />
              </div>
            ) : <span role="status">QR unavailable. Copy the address below.</span>)}
            <div className="receive-address">
              <div className="mono receive-address-value">{activePublicKey}</div>
              <Button tone="secondary" className="button-block" onClick={handleCopyAddress} disabled={!activePublicKey}>
                {copiedAddress ? 'Copied address' : 'Copy address'}
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  function renderDiscover() {
    const query = discoverQuery.trim().toLowerCase();
    const discoverDapps = DISCOVER_DAPPS_BY_CHAIN[selectedChainValue];
    const discoverOrigins = new Set(discoverDapps.map((dapp) => new URL(dapp.url).origin));
    const discoverCategories = DISCOVER_CATEGORIES.filter(
      (category) => category === 'All' || category === 'Spend & cash out' || discoverDapps.some((dapp) => dapp.category === category)
    );
    const recentConnections = [...(state?.permissions ?? [])]
      .filter((connection) => {
        try {
          return discoverOrigins.has(new URL(connection.origin).origin);
        } catch {
          return false;
        }
      })
      .sort((left, right) => right.updatedAt - left.updatedAt)
      .slice(0, 6);
    const visibleDapps = discoverDapps.filter((dapp) =>
      (discoverCategory === 'All' || dapp.category === discoverCategory) &&
      (!query || `${dapp.name} ${dapp.description} ${dapp.category}`.toLowerCase().includes(query))
    );
    const chainLabel = CHAIN_OPTIONS.find((chain) => chain.id === selectedChainValue)?.label ?? 'Web3';
    const paymentGroups = [
            { title: 'Spend', providers: [
              { name: 'Bitrefill', description: 'Gift cards, mobile top-ups and eSIMs', url: 'https://www.bitrefill.com/' },
              { name: 'Zebec', description: 'Explore crypto payment cards', url: 'https://zebec.io/cards' }
            ] },
            { title: 'Cash out', providers: [
              { name: 'MoonPay', description: 'Sell crypto for supported bank or card payouts', url: 'https://www.moonpay.com/sell' },
              { name: 'Transak', description: 'Explore crypto-to-fiat withdrawals and availability', url: 'https://transak.com/off-ramp' }
            ] }
          ];
    const matchesProvider = (provider: { name: string; description: string }, title: string) =>
      !query || `${provider.name} ${provider.description} ${title}`.toLowerCase().includes(query);
    const openDapp = (url: string) => launchDapp(url, embedGrapeApps);

    return (
      <div className="discover-page">
        <section className="discover-hero">
          <div className="discover-hero-icon" aria-hidden="true"><Globe2 size={22} /></div>
          <div>
            <h2>Explore {chainLabel}</h2>
            <p>{selectedChainValue === 'zcash' ? ZCASH_DISCOVER_NOTE : `Discover ${chainLabel} apps or return to connected sites.`}</p>
          </div>
        </section>

        <label className="discover-open-preference"><input type="checkbox" checked={embedGrapeApps} onChange={event => { setEmbedGrapeApps(event.target.checked); setPreferEmbeddedDapps(event.target.checked); }} /><span><strong>Open Grape apps within the extension</strong><small>governance.so and its subdomains, plus round-trip.ai.studio. Other apps open in browser tabs.</small></span></label>

        <label className="discover-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={discoverQuery}
            onChange={(event) => setDiscoverQuery(event.target.value)}
            placeholder={discoverCategory === 'Spend & cash out' ? 'Search providers' : 'Search dApps'}
            aria-label={discoverCategory === 'Spend & cash out' ? 'Search providers' : 'Search dApps'}
          />
        </label>

        <div className="discover-category-strip" aria-label="dApp categories">
          {discoverCategories.map((category) => (
            <button
              key={category}
              type="button"
              className={discoverCategory === category ? 'active' : ''}
              aria-pressed={discoverCategory === category}
              onClick={() => { setDiscoverCategory(category); setDiscoverQuery(''); }}
            >
              {category}
            </button>
          ))}
        </div>

        {discoverCategory === 'Spend & cash out' ? (
        <section className="discover-section" aria-labelledby="spend-cash-out-title">
          <div className="discover-section-heading">
            <h3 id="spend-cash-out-title">Spend &amp; cash out</h3>
            <span>External services</span>
          </div>
          <p className="muted">Put your crypto to use. Continue on the provider’s website in a new tab.</p>
          {paymentGroups.filter((group) => group.providers.some((provider) => matchesProvider(provider, group.title))).map((group) => (
            <div key={group.title} className="discover-payment-group">
              <h4>{group.title}</h4>
              <div className="discover-app-list">
                {group.providers.filter((provider) => matchesProvider(provider, group.title)).map((provider) => (
                  <a key={provider.name} className="discover-app-row discover-provider-link" href={provider.url} target="_blank" rel="noopener noreferrer" aria-label={`${provider.name}: ${provider.description}. Opens in a new tab`}>
                    <DiscoverAppIcon name={provider.name} url={provider.url} />
                    <span className="discover-app-copy">
                      <strong>{provider.name}</strong>
                      <small>{provider.description}</small>
                    </span>
                    <ExternalLink size={17} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          ))}
          {query && !paymentGroups.some((group) => group.providers.some((provider) => matchesProvider(provider, group.title))) ? <p className="discover-empty">No providers match “{discoverQuery.trim()}”.</p> : null}
          <p className="discover-disclaimer">Availability depends on your country, asset and network. Check fees, limits and identity requirements with the provider before sending funds.</p>
        </section>

        ) : (<>
        {DISCOVER_FEED_SOURCES[selectedChainValue]?.length || selectedChainValue === 'monad' ? (
          <section className="discover-section discover-feed" aria-labelledby="discover-feed-title">
            <div className="discover-section-heading">
              <h3 id="discover-feed-title">Ecosystem news</h3>
              <span>{chainLabel}</span>
            </div>
            <div className="discover-news-sources">
              {(DISCOVER_FEED_SOURCES[selectedChainValue] ?? [{ label: 'Monad News', siteUrl: 'https://monad.xyz/blog', feedUrl: '' }]).map(source => (
                <a key={source.siteUrl} href={source.siteUrl} target="_blank" rel="noopener noreferrer">{source.label}<ExternalLink size={12} /></a>
              ))}
            </div>
            {!discoverFeedLoading && discoverFeed.length === 0 ? <p className="muted">{selectedChainValue === 'monad' ? 'Read ecosystem announcements on the official Monad blog.' : 'Headlines are unavailable right now. Visit the sources above for the latest news.'}</p> : null}
            <div className="discover-feed-list">
              {discoverFeed.map((item) => (
                <button key={item.id} type="button" className="discover-feed-row" onClick={() => openDapp(item.url)}>
                  <DiscoverAppIcon name={item.source} url={item.url} />
                  <span className="discover-feed-copy">
                    <span className="discover-feed-meta"><strong>{item.source}</strong><small>{formatFeedAge(item.publishedAt)}</small></span>
                    <span className="discover-feed-title">{item.title}</span>
                    {item.summary ? <small className="discover-feed-summary">{item.summary}</small> : null}
                  </span>
                  <ExternalLink size={14} aria-hidden="true" />
                </button>
              ))}
              {discoverFeedLoading && discoverFeed.length === 0 ? (
                <div className="discover-feed-skeleton" aria-label="Loading latest updates"><span /><span /><span /></div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="discover-section" aria-labelledby="recent-dapps-title">
          <div className="discover-section-heading">
            <h3 id="recent-dapps-title">Recently connected</h3>
            <span>{recentConnections.length}</span>
          </div>
          {recentConnections.length > 0 ? (
            <div className="discover-recent-grid">
              {recentConnections.map((connection) => {
                let hostname = connection.origin;
                try { hostname = new URL(connection.origin).hostname.replace(/^www\./, ''); } catch { /* Keep the origin. */ }
                const label = connection.title?.trim() || hostname;
                return (
                  <button key={connection.origin} type="button" className="discover-recent-card" onClick={() => openDapp(connection.origin)}>
                    <DiscoverAppIcon name={label} url={connection.origin} faviconUrl={connection.faviconUrl} />
                    <span className="discover-recent-copy">
                      <strong>{label}</strong>
                      <small>{hostname}</small>
                    </span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="discover-empty discover-empty-recent">Connected {chainLabel} apps will appear here.</p>
          )}
        </section>

        <section className="discover-section" aria-labelledby="discover-dapps-title">
          <div className="discover-section-heading">
            <h3 id="discover-dapps-title">{selectedChainValue === 'zcash' ? 'Zcash apps & tools' : 'Discover dApps'}</h3>
            <span>{visibleDapps.length}</span>
          </div>
          <div className="discover-app-list">
            {visibleDapps.map((dapp) => (
              <button key={dapp.url} type="button" className="discover-app-row" onClick={() => openDapp(dapp.url)}>
                <DiscoverAppIcon name={dapp.name} url={dapp.url} />
                <span className="discover-app-copy">
                  <strong>{dapp.name}</strong>
                  <small>{dapp.description}</small>
                </span>
                <span className="discover-app-badges">
                  <span className="discover-app-category">{dapp.category}</span>
                  {embedGrapeApps && getEmbeddedDappUrl(dapp.url) ? <span className="discover-featured">In Grape</span> : null}
                  {'featured' in dapp && dapp.featured ? <span className="discover-featured">Featured</span> : null}
                </span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            ))}
            {visibleDapps.length === 0 ? <p className="discover-empty">No dApps match “{discoverQuery.trim()}”.</p> : null}
          </div>
        </section>
        </>)}
        <p className="discover-disclaimer">Third-party apps are not operated by Grape. Review each request before connecting or signing.</p>
      </div>
    );
  }

  function renderAsset() {
    const isCollectibleView = !!selectedCollectible;
    const showMetadataCards = isCollectibleView || !assetActionMode;
    const preliminaryToken = !isCollectibleView ? selectedTokenHolding : null;

    const renderPreliminaryTokenDetails = (status: 'loading' | 'error') => {
      if (!preliminaryToken) return null;
      const preliminaryValue = typeof preliminaryToken.valueUsd === 'number' ? formatUsd(preliminaryToken.valueUsd) : null;

      return (
        <Card className="asset-detail-card asset-detail-preliminary">
          <div className="send-flow-header asset-detail-topbar">
            <button type="button" className="send-back-button" onClick={() => setView('home')} aria-label="Back to wallet">
              <ArrowLeft size={20} />
            </button>
            <TokenAvatar
              token={preliminaryToken}
              fallbackLabel={preliminaryToken.symbol?.slice(0, 1) ?? 'T'}
            />
            <div className="asset-detail-title">
              <h2>{preliminaryToken.name ?? preliminaryToken.symbol ?? 'Token'}</h2>
              <span>{preliminaryToken.symbol ?? formatAddress(preliminaryToken.mint)}</span>
            </div>
          </div>

          <div className="asset-detail-hero">
            <div className="asset-detail-copy">
              <span className="asset-detail-kicker">Your balance</span>
              <div className="hero-balance asset-detail-balance">
                {maskSensitiveValue(preliminaryToken.amount, privacyMode)}
              </div>
              <div className="muted">
                {preliminaryToken.symbol ?? formatAddress(preliminaryToken.mint)}
                {preliminaryValue ? ` · ${maskSensitiveValue(preliminaryValue, privacyMode)}` : ''}
              </div>
            </div>
          </div>

          <div className="quick-actions compact asset-detail-actions asset-detail-preliminary-actions">
            <button type="button" className="quick-action-card" onClick={() => openSend(assetId)} disabled={isWatchOnlyWallet}>
              <span className="quick-action-icon"><SendHorizontal size={18} /></span>
              <span>Send</span>
            </button>
            <button type="button" className="quick-action-card" onClick={() => openSwapForAsset(assetId)} disabled={isWatchOnlyWallet}>
              <span className="quick-action-icon"><ArrowLeftRight size={18} /></span>
              <span>Swap</span>
            </button>
          </div>

          {status === 'loading' ? (
            <div className="asset-detail-enrichment-status" role="status">
              <span className="asset-detail-loading-dot" aria-hidden="true" />
              <span>Loading market data, activity, and on-chain details…</span>
            </div>
          ) : (
            <p className="danger-box">{redactRpcDetails(assetDetailsError)}</p>
          )}
        </Card>
      );
    };

    if (isCollectibleView && !isSolanaChain) {
      const item = selectedCollectible;
      return (
        <Card className="asset-detail-card">
          <div className="send-flow-header asset-detail-topbar">
            <button type="button" className="send-back-button" onClick={() => setView('home')} aria-label="Back to wallet"><ArrowLeft size={20} /></button>
            <h2>NFT Details</h2>
          </div>
          {item.imageUri ? <img className="collectible-cover-image" src={item.imageUri} alt={item.name ?? 'NFT'} referrerPolicy="no-referrer" /> : null}
          <div className="stack">
            <KeyValueRow label="Name" value={item.name ?? 'NFT'} />
            <KeyValueRow label="Collection" value={item.collectionName ?? item.collectionSymbol ?? 'Unverified collection'} />
            <KeyValueRow label={isSuiChain ? 'Object ID' : 'Token ID'} value={<span className="mono">{formatAddress(item.mint)}</span>} />
            {item.programId ? <KeyValueRow label={isSuiChain ? 'Object type' : 'Contract'} value={<span className="mono">{formatAddress(item.programId)}</span>} /> : null}
          </div>
        </Card>
      );
    }

    if (assetDetailsLoading) {
      const preliminaryDetails = renderPreliminaryTokenDetails('loading');
      if (preliminaryDetails) return preliminaryDetails;
      return (
        <Card title={isCollectibleView ? 'NFT Details' : 'Token'}>
          <p className="muted">Loading {isCollectibleView ? 'NFT' : 'token'} details...</p>
        </Card>
      );
    }

    if (assetDetailsError) {
      const preliminaryDetails = renderPreliminaryTokenDetails('error');
      if (preliminaryDetails) return preliminaryDetails;
      return (
        <Card title={isCollectibleView ? 'NFT Details' : 'Token'}>
          <p className="danger-box">{redactRpcDetails(assetDetailsError)}</p>
        </Card>
      );
    }

    if (!assetDetails) {
      return (
        <Card title={isCollectibleView ? 'NFT Details' : 'Token'}>
          <p className="muted">{isCollectibleView ? 'Select an NFT from Collectibles to inspect it.' : 'Select a token from the Tokens tab to manage it.'}</p>
        </Card>
      );
    }

    const tokenValue =
      selectedTokenHolding && typeof selectedTokenHolding.valueUsd === 'number'
        ? formatUsd(selectedTokenHolding.valueUsd)
        : null;
    const canCloseAccount = !isWatchOnlyWallet && Number(assetDetails.amount) === 0 && !assetDetails.delegate;
    const canBurn = !isWatchOnlyWallet && Number(assetDetails.amount) > 0;
    const detailActionTitle = canBurn ? 'Burn token' : canCloseAccount ? 'Close account' : 'Close account after burning all tokens';
    const detailActionIcon = canBurn ? <Flame size={18} /> : <Trash2 size={18} />;
    const explorerNetwork = wallet.selectedNetwork;
    const tokenImage = assetJsonMetadata?.imageUri ?? selectedCollectible?.imageUri ?? assetDetails.logoUri;
    const burnAmountNumber = Number(burnAmount);
    const selectedHoldingAmount = Number(selectedTokenHolding?.amount);
    const burnUnitPriceUsd =
      selectedTokenHolding?.priceUsd ??
      (typeof selectedTokenHolding?.valueUsd === 'number' && Number.isFinite(selectedHoldingAmount) && selectedHoldingAmount > 0
        ? selectedTokenHolding.valueUsd / selectedHoldingAmount
        : null);
    const burnValueUsd =
      Number.isFinite(burnAmountNumber) &&
      burnAmountNumber > 0 &&
      typeof burnUnitPriceUsd === 'number' &&
      Number.isFinite(burnUnitPriceUsd)
        ? burnAmountNumber * burnUnitPriceUsd
        : null;
    const burnConfirmationPhrase = `BURN ${(assetDetails.symbol?.trim() || 'TOKEN').toUpperCase()}`;
    const requiresValueConfirmation = burnValueUsd !== null && burnValueUsd > 0;
    const burnAmountIsValid =
      Number.isFinite(burnAmountNumber) && burnAmountNumber > 0 && burnAmountNumber <= Number(assetDetails.amount);
    const burnConfirmationIsValid =
      !requiresValueConfirmation || burnConfirmation.trim().toUpperCase() === burnConfirmationPhrase;

    if (isCollectibleView && selectedCollectible) return <NftDetailView
      key={selectedCollectible.mint}
      missions={{ owner: activePublicKey ?? '', unlocked: canUseUnlockedSigner || state?.activeWallet?.signerKind === 'ledger', watchOnly: isWatchOnlyWallet, onChanged: () => void refresh() }}
      item={selectedCollectible} details={assetDetails} metadata={assetJsonMetadata} loading={assetJsonLoading}
      network={wallet.selectedNetwork} onBack={() => setView('home')}
      onSend={() => openSendForCollectible(selectedCollectible)}
      unlocked={canUseUnlockedSigner || state?.activeWallet?.signerKind === 'ledger'}
      onBurn={async password => {
        await sendRuntimeMessage<TokenActionResponse>({ type: 'wallet_burn_token', mint: assetDetails.mint, accountAddress: assetDetails.accountAddress, amount: '1', decimals: 0, programId: assetDetails.programId, collectible: true, password });
        setView('home');
        await refresh();
      }}
      canSend={!isWatchOnlyWallet && !!selectedCollectible.accountAddress && !!selectedCollectible.programId}
      explorer={address => buildExplorerUrl(address, explorerNetwork)}
      marketplace={<details className="tensor-marketplace-disclosure"><summary>Sell or manage on Tensor<ChevronDown size={16} /></summary><TensorMarketplace key={activePublicKey + selectedCollectible.mint} owner={activePublicKey ?? ''} unlocked={canUseUnlockedSigner || state?.activeWallet?.signerKind === 'ledger'} onChanged={() => void refresh()} mint={selectedCollectible.mint} network={wallet.selectedNetwork} watchOnly={isWatchOnlyWallet} /></details>}
    />;

    return (
      <div className="asset-desktop-dashboard">
        <Card className="asset-detail-card">
          <div className="send-flow-header asset-detail-topbar">
            <button type="button" className="send-back-button" onClick={() => setView('home')} aria-label="Back to wallet">
              <ArrowLeft size={20} />
            </button>
            <TokenAvatar
              token={{ symbol: assetDetails.symbol, logoUri: tokenImage }}
              fallbackLabel={assetDetails.symbol?.slice(0, 1) ?? 'T'}
            />
            <div className="asset-detail-title">
              <h2>{assetDetails.name ?? assetDetails.symbol ?? 'Token'}</h2>
              <span>{assetDetails.symbol ?? formatAddress(assetDetails.mint)}</span>
            </div>
          </div>

          <div className="asset-detail-hero">
            <div className="asset-detail-copy">
              <span className="asset-detail-kicker">Your balance</span>
              <div className="hero-balance asset-detail-balance">
                {maskSensitiveValue(formatDecimalAmountString(assetDetails.amount), privacyMode)}
              </div>
              <div className="muted">
                {`${assetDetails.symbol ?? formatAddress(assetDetails.mint)}${tokenValue ? ` · ${maskSensitiveValue(tokenValue, privacyMode)}` : ''}`}
              </div>
            </div>
          </div>

            <div className="quick-actions compact asset-detail-actions">
              <button type="button" className="quick-action-card" onClick={() => openSend(assetId)} aria-label="Send token" title="Send" disabled={isWatchOnlyWallet}>
                <span className="quick-action-icon"><SendHorizontal size={18} /></span>
                <span>Send</span>
              </button>
              <button type="button" className="quick-action-card" onClick={() => openSwapForAsset(assetId)} aria-label="Swap token" title="Swap" disabled={isWatchOnlyWallet}>
                <span className="quick-action-icon"><ArrowLeftRight size={18} /></span>
                <span>Swap</span>
              </button>
              <button
                type="button"
                className="quick-action-card"
                onClick={() => {
                  setTokenActionError(null);
                  setTokenActionResult(null);
                  if (canBurn) {
                    void handleOpenBurn();
                  } else {
                    setAssetActionMode('close');
                  }
                }}
                aria-label={detailActionTitle}
                title={detailActionTitle}
                disabled={assessingBurn || isWatchOnlyWallet || (canBurn ? !canBurn : !canCloseAccount)}
              >
                <span className="quick-action-icon">{detailActionIcon}</span>
                <span>{canBurn ? assessingBurn ? 'Checking…' : 'Burn' : 'Close'}</span>
              </button>
            </div>

          {!isCollectibleView && assetDetails.confidentialTransfer?.mintEnabled ? (
            <div className="confidential-transfer-card">
              <div className="confidential-transfer-heading">
                <span className="confidential-transfer-icon"><ShieldAlert size={17} /></span>
                <div>
                  <strong>Confidential transfers</strong>
                  <span>Token-2022 confidential balances supported</span>
                </div>
                <StatusPill tone={assetDetails.confidentialTransfer.accountApproved ? 'success' : 'neutral'}>
                  {assetDetails.confidentialTransfer.accountConfigured
                    ? assetDetails.confidentialTransfer.accountApproved
                      ? 'Ready'
                      : 'Approval needed'
                    : 'Setup needed'}
                </StatusPill>
              </div>
              <div className="confidential-transfer-facts">
                <span>Account {assetDetails.confidentialTransfer.accountConfigured ? 'configured' : 'not configured'}</span>
                <span>{assetDetails.confidentialTransfer.autoApproveNewAccounts ? 'Automatic approval' : 'Issuer approval'}</span>
                <span>{assetDetails.confidentialTransfer.auditorConfigured ? 'Auditor enabled' : 'No auditor'}</span>
              </div>
              {assetDetails.confidentialTransfer.auditorConfigured ? (
                <p>The mint auditor can decrypt confidential transfer amounts.</p>
              ) : null}
              <div className="confidential-transfer-actions">
                {!assetDetails.confidentialTransfer.accountConfigured ? (
                  confidentialAction !== 'configure' ? (
                    <Button disabled={confidentialSubmitting || isWatchOnlyWallet} onClick={() => setConfidentialAction('configure')}>
                      Set up confidential account
                    </Button>
                  ) : null
                ) : assetDetails.confidentialTransfer.accountApproved ? (
                  <>
                    <button type="button" disabled={!assetDetails.confidentialTransfer.accountApproved} onClick={() => setConfidentialAction('deposit')}>Move to private</button>
                    <button type="button" onClick={() => void handleConfidentialTokenAction('balance')}>Reveal balance</button>
                    <button type="button" disabled={!assetDetails.confidentialTransfer.accountApproved} onClick={() => void handleConfidentialTokenAction('apply')}>Make spendable</button>
                    <button type="button" disabled={!assetDetails.confidentialTransfer.accountApproved} onClick={() => setConfidentialAction('withdraw')}>Withdraw</button>
                    <button type="button" disabled={!assetDetails.confidentialTransfer.accountApproved} onClick={() => setConfidentialAction('transfer')}>Send privately</button>
                    {assetDetails.tokenWrap ? <button type="button" onClick={() => setConfidentialAction('unwrap')}>Convert back</button> : null}
                  </>
                ) : (
                  <button type="button" onClick={() => void handleConfidentialTokenAction('balance')}>Reveal balance</button>
                )}
              </div>
              {confidentialAction ? (
                <div className="confidential-transfer-form">
                  <div className="confidential-transfer-form-copy">
                    <strong>{confidentialAction === 'configure' ? 'Set up confidential account' : confidentialAction === 'deposit' ? 'Move into privacy' : confidentialAction === 'withdraw' ? 'Return to public balance' : confidentialAction === 'transfer' ? 'Send privately' : confidentialAction === 'unwrap' ? 'Convert to original token' : 'Apply pending balance'}</strong>
                    <span>{confidentialAction === 'configure' ? 'Grape derives encryption keys from your wallet signature and configures this token account. Your private keys are never stored.' : confidentialAction === 'deposit' ? 'This moves tokens from your visible public balance into the encrypted pending balance. Apply them next to make them spendable.' : confidentialAction === 'withdraw' ? 'This decrypts the selected amount and returns it to your visible public token balance.' : confidentialAction === 'transfer' ? 'The amount and resulting balances are encrypted. Wallet addresses and participation remain public.' : confidentialAction === 'unwrap' ? 'First withdraw confidential funds to the public wrapped balance, then convert that amount back 1:1.' : 'This combines incoming pending funds with your private available balance so they can be sent or withdrawn.'}</span>
                  </div>
                  {confidentialAction === 'deposit' || confidentialAction === 'withdraw' || confidentialAction === 'transfer' || confidentialAction === 'unwrap' ? (
                    <Input
                      value={confidentialAmount}
                      onChange={(event) => setConfidentialAmount(event.target.value)}
                      inputMode="decimal"
                      placeholder={`Amount in ${assetDetails.symbol ?? 'tokens'}`}
                    />
                  ) : null}
                  {confidentialAction === 'transfer' ? (
                    <Input
                      value={confidentialDestination}
                      onChange={(event) => setConfidentialDestination(event.target.value)}
                      placeholder="Recipient wallet or token account"
                    />
                  ) : null}
                  {!canUseUnlockedSigner ? (
                    <Input
                      type="password"
                      value={confidentialPassword}
                      onChange={(event) => setConfidentialPassword(event.target.value)}
                      placeholder="Wallet password"
                    />
                  ) : null}
                  <div className="confidential-transfer-form-actions">
                    <Button tone="secondary" onClick={() => setConfidentialAction(null)}>Cancel</Button>
                    <Button disabled={confidentialSubmitting} onClick={() => void (confidentialAction === 'unwrap' ? handleUnwrapConfidentialToken() : handleConfidentialTokenAction(confidentialAction))}>
                      {confidentialSubmitting ? 'Preparing proofs…' : 'Continue'}
                    </Button>
                  </div>
                </div>
              ) : null}
              {!assetDetails.confidentialTransfer.accountConfigured ? (
                confidentialAction !== 'configure' ? <p>Setup creates the encrypted account state required for private balances. It does not move any tokens.</p> : null
              ) : !assetDetails.confidentialTransfer.accountApproved ? (
                <p>This mint requires issuer approval. Private deposits and transfers become available after the issuer approves this account.</p>
              ) : !confidentialAction ? (
                <div className="confidential-transfer-flow" aria-label="Confidential transfer steps">
                  <span><b>1</b><small>Move in</small></span>
                  <i>→</i>
                  <span><b>2</b><small>Activate</small></span>
                  <i>→</i>
                  <span><b>3</b><small>Send</small></span>
                </div>
              ) : null}
              {confidentialError ? <p className="error-text">{redactRpcDetails(confidentialError)}</p> : null}
              {confidentialResult?.action === 'balance' ? (
                <div className="confidential-transfer-balances">
                  <span><small>Available</small>{confidentialResult.availableBalance} {assetDetails.symbol}</span>
                  <span><small>Pending</small>{confidentialResult.pendingBalance} {assetDetails.symbol}</span>
                </div>
              ) : confidentialResult ? (
                <p>Completed in {confidentialResult.signatures.length} transaction{confidentialResult.signatures.length === 1 ? '' : 's'}.</p>
              ) : null}
            </div>
          ) : null}
          {!isCollectibleView && !assetDetails.confidentialTransfer?.mintEnabled && assetDetails.tokenWrapProgramAvailable ? (
            <div className="confidential-transfer-card token-wrap-card">
              <div className="confidential-transfer-heading">
                <span className="confidential-transfer-icon"><ShieldAlert size={17} /></span>
                <div>
                  <strong>Make this token confidential</strong>
                  <span>Wrap 1:1 and encrypt the resulting balance</span>
                </div>
              </div>
              <p>{assetDetails.tokenWrapProgramAvailable ? 'Grape creates or reuses the canonical wrapped mint, configures privacy, deposits, and applies the balance for you. The original token remains redeemable through Solana’s Token Wrap program.' : 'The canonical Token Wrap program is not deployed on this Solana network yet. Grape will enable this conversion after deployment.'}</p>
              {!makeConfidentialOpen ? (
                <Button disabled={!assetDetails.tokenWrapProgramAvailable || isWatchOnlyWallet || Number(assetDetails.amount) <= 0} onClick={() => setMakeConfidentialOpen(true)}>{assetDetails.tokenWrapProgramAvailable ? 'Make confidential' : 'Not available yet'}</Button>
              ) : (
                <div className="confidential-transfer-form">
                  <Input value={makeConfidentialAmount} onChange={(event) => setMakeConfidentialAmount(event.target.value)} inputMode="decimal" placeholder={`Amount in ${assetDetails.symbol ?? 'tokens'}`} />
                  {!canUseUnlockedSigner ? <Input type="password" value={makeConfidentialPassword} onChange={(event) => setMakeConfidentialPassword(event.target.value)} placeholder="Wallet password" /> : null}
                  <div className="confidential-transfer-form-actions">
                    <Button tone="secondary" onClick={() => setMakeConfidentialOpen(false)}>Cancel</Button>
                    <Button disabled={makeConfidentialSubmitting} onClick={() => void handleMakeTokenConfidential()}>{makeConfidentialSubmitting ? 'Converting…' : 'Continue'}</Button>
                  </div>
                </div>
              )}
              {makeConfidentialError ? <p className="error-text">{redactRpcDetails(makeConfidentialError)}</p> : null}
              {makeConfidentialResult ? <p>Created confidential mint {makeConfidentialResult.wrappedMint.slice(0, 4)}…{makeConfidentialResult.wrappedMint.slice(-4)}. It is now available in Assets.</p> : null}
            </div>
          ) : null}
          {!isCollectibleView && !canBurn ? (
            <div className="danger-box token-cleanup-entry-warning">
              <AlertTriangle size={17} />
              <span>
                {canCloseAccount
                  ? 'This token account is empty. Closing it removes the account and returns its SOL rent to your wallet.'
                  : 'A token account can only be closed after its balance is zero and any delegate is removed.'}
              </span>
            </div>
          ) : null}
        </Card>



        {!isCollectibleView ? (
          <TokenPriceChart
            history={assetDetails.priceHistory ?? []}
            symbol={assetDetails.symbol}
            currentPrice={selectedTokenHolding?.priceUsd}
            marketData={assetDetails.marketData}
          />
        ) : null}

        {!isCollectibleView ? <aside className={inlineSwap ? "desktop-token-trade dashboard-panel inline-swap-panel" : "desktop-token-trade dashboard-panel"}>
          {inlineSwap ? <><h2>Swap</h2>{renderSwap(true)}</> : <>
          <span className="dashboard-eyebrow">Trade this asset</span>
          <h2>Swap {assetDetails.symbol ?? 'token'}</h2>
          <div className="desktop-token-trade-balance">
            <TokenAvatar token={{ symbol: assetDetails.symbol, logoUri: tokenImage }} fallbackLabel={assetDetails.symbol?.slice(0, 1) ?? 'T'} />
            <div><small>Available balance</small><strong>{maskSensitiveValue(formatDecimalAmountString(assetDetails.amount), privacyMode)} {assetDetails.symbol}</strong><small>{maskSensitiveValue(tokenValue ?? 'Value unavailable', privacyMode)}</small></div>
          </div>
          <p className="dashboard-description">Choose an amount and destination token, then review your live quote before confirming.</p>
          <Button className="button-block" disabled={isWatchOnlyWallet} onClick={() => openSwapForAsset(assetId)}>Get swap quote <ArrowLeftRight size={16} /></Button>
          <Button tone="secondary" className="button-block" disabled={isWatchOnlyWallet} onClick={() => openSend(assetId)}>Send {assetDetails.symbol} <SendHorizontal size={16} /></Button>
        </>}</aside> : null}

        {!isCollectibleView && assetJsonMetadata?.description ? <section className="desktop-token-about dashboard-panel"><h2>About {assetDetails.name ?? assetDetails.symbol}</h2><p>{assetJsonMetadata.description}</p></section> : null}

        <details className="asset-advanced-details" open={isCollectibleView}>
          <summary>
            <span>{isCollectibleView ? 'NFT details' : 'Advanced token details'}</span>
            <span className="muted">{isCollectibleView ? 'Collection and metadata' : 'Addresses, authorities, and metadata'}</span>
          </summary>
        <Card title={isCollectibleView ? 'NFT Details' : 'Token details'}>
          <div className="stack asset-detail-info">
            <KeyValueRow label="Mint" value={<span className="mono asset-detail-mono">{assetDetails.mint}</span>} />
            <KeyValueRow label="Token account" value={<span className="mono asset-detail-mono">{assetDetails.accountAddress}</span>} />
            <div className="inline wrap-actions asset-detail-links">
              <Button tone="secondary" onClick={() => window.open(buildExplorerUrl(assetDetails.mint, explorerNetwork), '_blank', 'noopener,noreferrer')}>
                View on Explorer
              </Button>
              <Button tone="secondary" onClick={() => window.open(buildExplorerUrl(assetDetails.accountAddress, explorerNetwork), '_blank', 'noopener,noreferrer')}>
                Token Account on Explorer
              </Button>
            </div>
            <KeyValueRow
              label="Balance"
              value={
                <span>
                  {assetDetails.amount} <span className="muted">({assetDetails.rawAmount} raw)</span>
                </span>
              }
            />
            <KeyValueRow
              label="Decimals / Supply"
              value={
                <span>
                  {assetDetails.decimals} / {assetDetails.supply ?? 'Unavailable'}
                </span>
              }
            />
            <KeyValueRow label="Mint initialized" value={formatBoolean(assetDetails.mintInitialized)} />
            <KeyValueRow label="Mint authority" value={<span className="mono asset-detail-mono">{assetDetails.mintAuthority ?? 'None'}</span>} />
            <KeyValueRow label="Freeze authority" value={<span className="mono asset-detail-mono">{assetDetails.freezeAuthority ?? 'None'}</span>} />
            {!isCollectibleView ? (
              <>
                <KeyValueRow label="Delegate" value={<span className="mono asset-detail-mono">{assetDetails.delegate ?? 'None'}</span>} />
                <KeyValueRow label="Close authority" value={<span className="mono asset-detail-mono">{assetDetails.closeAuthority ?? 'None'}</span>} />
                <KeyValueRow label="Account state" value={assetDetails.accountState ?? 'Unavailable'} />
              </>
            ) : null}
          </div>
        </Card>

        {showMetadataCards ? (
          <>
            <Card title="On-chain Metaplex metadata">
              <div className="stack asset-detail-info">
                <KeyValueRow label="Metadata PDA" value={<span className="mono asset-detail-mono">{assetDetails.metadataPda}</span>} />
                <div className="inline wrap-actions asset-detail-links">
                  <Button tone="secondary" onClick={() => window.open(buildExplorerUrl(assetDetails.metadataPda, explorerNetwork), '_blank', 'noopener,noreferrer')}>
                    Metadata Account on Explorer
                  </Button>
                </div>
                <KeyValueRow
                  label="On-chain Name / Symbol"
                  value={`${assetDetails.metadataName ?? assetDetails.name ?? 'Unavailable'} / ${assetDetails.metadataSymbol ?? assetDetails.symbol ?? 'Unavailable'}`}
                />
                <KeyValueRow label="Royalty" value={assetDetails.sellerFeeBasisPoints == null ? 'Unavailable' : `${assetDetails.sellerFeeBasisPoints} bps`} />
                <KeyValueRow label="Update authority" value={<span className="mono asset-detail-mono">{assetDetails.updateAuthority ?? 'Unavailable'}</span>} />
                <KeyValueRow label="Metadata URI" value={<span className="mono asset-detail-mono">{assetDetails.metadataUri ?? 'Unavailable'}</span>} />
              </div>
            </Card>

            {assetDetails.metadataUri || tokenImage || assetJsonMetadata?.description ? (
              <Card title="Off-chain metadata">
                <div className="stack asset-detail-info">
                  {tokenImage ? <img className="asset-detail-preview" src={tokenImage} alt={assetDetails.name ?? assetDetails.symbol ?? 'Token'} /> : null}
                  {assetJsonLoading ? <p className="muted">Loading metadata JSON...</p> : null}
                  {!assetJsonLoading && assetJsonMetadata ? (
                    <>
                      <KeyValueRow
                        label="JSON Name / Symbol"
                        value={`${assetJsonMetadata.name ?? assetDetails.name ?? 'Unavailable'} / ${assetJsonMetadata.symbol ?? assetDetails.symbol ?? 'Unavailable'}`}
                      />
                      {assetJsonMetadata.description ? <p className="muted">{assetJsonMetadata.description}</p> : null}
                      {assetJsonMetadata.externalUrl ? (
                        <Button tone="secondary" onClick={() => window.open(assetJsonMetadata.externalUrl, '_blank', 'noopener,noreferrer')}>
                          Visit website
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </Card>
            ) : null}
          </>
        ) : null}
        </details>

        {!isCollectibleView && (tokenActivityLoading || tokenActivity.length > 0) ? (
          <Card title="Activity" className="asset-activity-card">
            {tokenActivityLoading ? <p className="muted">Loading token activity...</p> : null}
            {!tokenActivityLoading && tokenActivity.length > 0 ? (
              <div className="activity-list">
                {tokenActivity.slice(0, 5).map((item) => (
                  <ActivityRow
                    key={item.signature}
                    item={item}
                    owner={activePublicKey ?? ""}
                    tokens={assets.tokens}
                    privacy={privacyMode}
                    expanded={expandedActivitySignature === item.signature}
                    network={wallet.selectedNetwork}
                    onToggle={() =>
                      setExpandedActivitySignature((current) => (current === item.signature ? null : item.signature))
                    }
                  />
                ))}
              </div>
            ) : null}
            {tokenActivity.length > 5 ? (
              <Button
                tone="secondary"
                className="button-block"
                onClick={() => {
                  setHomeTab('activity');
                  setView('home');
                }}
              >
                View all wallet activity
              </Button>
            ) : null}
          </Card>
        ) : null}

        {!isCollectibleView && assetActionMode === 'burn' ? (
          <div ref={assetActionCardRef}>
          <Card title="Permanently burn tokens" className="token-burn-card">
            <div className="stack">
              <div className="danger-box token-burn-warning">
                <strong>This action is permanent.</strong>
                <span>Burned tokens are destroyed and cannot be restored, transferred, swapped, or refunded.</span>
              </div>
              <label className="stack">
                <span className="muted">Amount</span>
                <div className="send-input-shell token-burn-amount-shell">
                  <Input
                    value={burnAmount}
                    onChange={(event) => {
                      setBurnAmount(event.target.value);
                      setTokenActionError(null);
                    }}
                    placeholder="0"
                    inputMode="decimal"
                  />
                  <button type="button" className="link-button token-burn-max" onClick={() => setBurnAmount(assetDetails.amount)}>Max</button>
                </div>
              </label>
              <div className="token-burn-impact">
                <KeyValueRow label="Token" value={assetDetails.symbol ?? formatAddress(assetDetails.mint)} />
                <KeyValueRow label="Amount destroyed" value={burnAmountIsValid ? burnAmount : 'Enter an amount'} />
                <KeyValueRow label="Estimated value lost" value={burnValueUsd !== null ? formatUsd(burnValueUsd) : 'Price unavailable'} />
                <KeyValueRow label="Remaining balance" value={burnAmountIsValid ? Math.max(0, Number(assetDetails.amount) - burnAmountNumber).toLocaleString(undefined, { maximumFractionDigits: assetDetails.decimals }) : assetDetails.amount} />
              </div>
              {requiresValueConfirmation ? (
                <label className="stack token-burn-confirmation">
                  <span className="warning-box">
                    This token has an estimated value of {formatUsd(burnValueUsd)}. Type <strong>{burnConfirmationPhrase}</strong> to confirm that you intend to destroy it.
                  </span>
                  <Input
                    value={burnConfirmation}
                    onChange={(event) => setBurnConfirmation(event.target.value)}
                    placeholder={burnConfirmationPhrase}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
              ) : null}
              {!canUseUnlockedSigner ? (
                <label className="stack">
                  <span className="muted">Password</span>
                  <div className="send-input-shell send-input-shell-sign">
                    <Input
                      type="password"
                      value={burnPassword}
                      onChange={(event) => setBurnPassword(event.target.value)}
                      placeholder="Password required to sign"
                    />
                    {biometricSupported && activeWallet?.biometricEnabled ? (
                      <button
                        type="button"
                        className="biometric-inline-button"
                        onClick={() => void handleBiometricUnlockForSigning()}
                        aria-label="Unlock with device"
                        title="Unlock with device"
                        disabled={biometricUnlocking}
                      >
                        <Fingerprint size={16} />
                      </button>
                    ) : null}
                  </div>
                </label>
              ) : (
                <p className="muted">Wallet is already unlocked. Burn and close actions can sign without re-entering your password.</p>
              )}
              <Button
                tone="danger"
                className="button-block"
                disabled={
                  tokenActionSubmitting === 'burn' ||
                  !burnAmountIsValid ||
                  !burnConfirmationIsValid ||
                  (!canUseUnlockedSigner && !burnPassword.trim())
                }
                onClick={() => void handleBurnToken()}
              >
                {tokenActionSubmitting === 'burn' ? 'Burning...' : 'Permanently burn'}
              </Button>
            </div>
          </Card>
          </div>
        ) : null}

        {!isCollectibleView && assetActionMode === 'close' ? (
          <div ref={assetActionCardRef}>
          <Card title="Close account">
            <div className="stack">
              <p className="muted">
                Closing reclaims the SOL rent from this token account. The balance must be zero and no delegate can remain.
              </p>
              <KeyValueRow label="Delegate" value={<span className="mono">{assetDetails.delegate ? formatAddress(assetDetails.delegate) : 'None'}</span>} />
              <KeyValueRow
                label="Close authority"
                value={<span className="mono">{assetDetails.closeAuthority ? formatAddress(assetDetails.closeAuthority) : 'None'}</span>}
              />
              <Button
                tone="secondary"
                className="button-block"
                disabled={tokenActionSubmitting === 'close' || !canCloseAccount || (!canUseUnlockedSigner && !burnPassword.trim())}
                onClick={() => void handleCloseTokenAccount()}
              >
                {tokenActionSubmitting === 'close' ? 'Closing...' : 'Close token account'}
              </Button>
              {!canCloseAccount ? (
                <p className="warning-box">Revoke any delegate before closing this account.</p>
              ) : null}
            </div>
          </Card>
          </div>
        ) : null}

        {tokenActionResult ? (
          <Card title="Completed">
            <div className="stack">
              <KeyValueRow label="Action" value={tokenActionResult.action} />
              <KeyValueRow label="Signature" value={<span className="mono transfer-signature">{tokenActionResult.signature}</span>} />
            </div>
          </Card>
        ) : null}

        {tokenActionError ? <p className="danger-box">{redactRpcDetails(tokenActionError)}</p> : null}
      </div>
    );
  }

  function openCommunitySettings(section: 'reputation' | 'verification' | 'governance') {
    pendingManageSection.current = section;
    setActiveSettingsCategory(section);
    setExpandedSettingsSections(new Set([section]));
    setView('settings');
  }

  function renderSuiNotice(dismissible = false) {
    if (!hasLegacySui || (dismissible && suiNoticeDismissed)) return null;
    return (
      <div className="warning-box stack" role="status">
        <strong>SUI support is ending</strong>
        <span>
          {showSui ? 'Your SUI wallets are still available.' : 'Your SUI wallets are hidden. You can show them again in wallet settings.'}
          {' '}Check your balances and move any assets to a supported SUI wallet.
        </span>
        <div className="inline wrap-actions">
          {!suiOnly ? (
            <Button tone="secondary" onClick={async () => {
              try {
                await sendRuntimeMessage({ type: 'wallet_set_legacy_sui_visibility', visible: !showSui });
                await refresh();
              } catch (error) {
                setSurfaceError(error instanceof Error ? error.message : 'Unable to update SUI visibility.');
              }
            }}>
              {showSui ? 'Hide SUI wallets' : 'Show SUI wallets'}
            </Button>
          ) : null}
          {dismissible ? (
            <Button tone="secondary" onClick={() => {
              localStorage.setItem(SUI_NOTICE_KEY, '1');
              setSuiNoticeDismissed(true);
            }}>Dismiss</Button>
          ) : null}
        </div>
      </div>
    );
  }

  function renderSettings() {
    const trackedReputationCount = wallet.trackedReputationSpaceIds.length;
    const trackedVerificationCount = wallet.trackedVerificationSpaceIds.length;
    const trackedGovernanceCount = wallet.trackedGovernanceDaoIds.length;

    const toggleSettingsSection = (section: SettingsCategory) => {
      setExpandedSettingsSections((previous) => {
        const next = new Set(previous);
        if (next.has(section)) {
          next.delete(section);
        } else {
          next.add(section);
        }
        return next;
      });
    };

    const networkSettings = <SettingsPanel title='Network' description='Choose your chain and network.'>
            <div className="settings-summary-grid"><div className="settings-row">
              <span className="muted">Connected sites</span>
              <strong>{permissions.length}</strong>
            </div>
            <div className="settings-row">
              <span className="muted">Version</span>
              <strong className="mono">{APP_VERSION}</strong>
            </div></div>
            <label className="stack">
              <span className="muted">Chain</span>
              {renderChainSwitcher()}
            </label>
            <label className="stack">
              <span className="muted">Network</span>
              <select
                value={wallet.selectedNetwork}
                onChange={async (event) => {
                  await sendRuntimeMessage({
                    type: 'wallet_set_network',
                    network: event.target.value as 'mainnet-beta' | 'devnet'
                  });
                  await refresh();
                }}
              >
                {isMonadChain || isEthereumChain || isZcashChain ? (
                  <>
                    <option value="mainnet-beta">Mainnet</option>
                    <option value="devnet">{isEthereumChain ? 'Sepolia' : 'Testnet'}</option>
                  </>
                ) : (
                  <>
                    <option value="devnet">Devnet</option>
                    <option value="mainnet-beta">{isSuiChain ? 'Mainnet' : 'Mainnet Beta'}</option>
                  </>
                )}
              </select>
            </label>
            <div className="stack">
              <label className="incident-toggle compact-settings-toggle">
                <input
                  type="checkbox"
                  checked={customRpcEnabled}
                  onChange={(event) => {
                    setCustomRpcEnabled(event.target.checked);
                    if (!event.target.checked) {
                      setCustomRpcError(null);
                    }
                  }}
                />
                <span>
                  <strong>{isZcashChain ? 'Custom indexed API' : 'Custom RPC'}</strong>
                  <small className="muted">
                    {isZcashChain
                      ? `Use a custom transparent-address indexer for ${selectedNetworkLabel}.`
                      : `Use a custom endpoint for ${isSuiChain || isMonadChain || isEthereumChain ? selectedNetworkLabel : wallet.selectedNetwork}.`}
                  </small>
                </span>
              </label>
              {customRpcEnabled ? (
                <>
                  <Input
                    type="password"
                    autoComplete="off"
                    value={customRpcInput}
                    onChange={(event) => setCustomRpcInput(event.target.value)}
                    placeholder={
                      isSuiChain
                        ? 'Custom Sui RPC URL'
                        : isMonadChain
                          ? 'Custom Monad RPC URL'
                          : isEthereumChain
                            ? 'Custom Ethereum RPC URL'
                            : isZcashChain
                              ? 'Custom Zcash indexed API URL'
                            : `Custom ${wallet.selectedNetwork} RPC URL`
                    }
                  />
                  <div className="inline wrap-actions">
                    <Button onClick={() => void handleSaveCustomRpc()} disabled={customRpcBusy || !customRpcInput.trim()}>
                      {customRpcBusy ? 'Saving...' : isZcashChain ? 'Save API' : 'Save RPC'}
                    </Button>
                    {selectedNetworkCustomRpc ? (
                      <Button
                        tone="secondary"
                        onClick={async () => {
                          setCustomRpcBusy(true);
                          setCustomRpcError(null);
                          try {
                            await sendRuntimeMessage(
                              isSuiChain
                                ? {
                                    type: 'wallet_set_sui_custom_rpc',
                                    rpcUrl: null
                                  }
                                : isMonadChain
                                  ? {
                                      type: 'wallet_set_monad_custom_rpc',
                                      rpcUrl: null
                                    }
                                  : isEthereumChain
                                    ? {
                                        type: 'wallet_set_ethereum_custom_rpc',
                                        rpcUrl: null
                                      }
                                  : isZcashChain
                                    ? {
                                        type: 'wallet_set_zcash_custom_rpc',
                                        rpcUrl: null
                                      }
                                  : {
                                    type: 'wallet_set_custom_rpc',
                                    network: wallet.selectedNetwork,
                                    rpcUrl: null
                                  }
                            );
                            await refresh();
                          } catch (error) {
                            setCustomRpcError(error instanceof Error ? error.message : 'Unable to update custom RPC.');
                          } finally {
                            setCustomRpcBusy(false);
                          }
                        }}
                        disabled={customRpcBusy}
                      >
                        Reset to default
                      </Button>
                    ) : null}
                  </div>
                  {customRpcError ? <p className="danger-box">{redactRpcDetails(customRpcError)}</p> : null}
                </>
              ) : selectedNetworkCustomRpc ? (
                <div className="inline wrap-actions">
                  <span className="muted settings-inline-value">Custom endpoint configured</span>
                  <Button
                    tone="secondary"
                    onClick={async () => {
                      await sendRuntimeMessage(
                        isSuiChain
                          ? {
                              type: 'wallet_set_sui_custom_rpc',
                              rpcUrl: null
                            }
                          : isMonadChain
                            ? {
                                type: 'wallet_set_monad_custom_rpc',
                                rpcUrl: null
                              }
                            : isEthereumChain
                              ? {
                                  type: 'wallet_set_ethereum_custom_rpc',
                                  rpcUrl: null
                                }
                            : isZcashChain
                              ? {
                                  type: 'wallet_set_zcash_custom_rpc',
                                  rpcUrl: null
                                }
                            : {
                              type: 'wallet_set_custom_rpc',
                              network: wallet.selectedNetwork,
                              rpcUrl: null
                            }
                      );
                      await refresh();
                    }}
                    disabled={customRpcBusy}
                  >
                    Reset to default
                  </Button>
                </div>
              ) : null}
            </div>

    </SettingsPanel>;
    const displaySettings = <SettingsPanel title='Balance visibility' description='Control what appears in your portfolio.'>
            <label className="incident-toggle compact-settings-toggle">
              <input
                type="checkbox"
                checked={wallet.privacyMode}
                onChange={(event) => void setPrivacyMode(event.target.checked)}
              />
              <span>
                <strong>Privacy mode</strong>
                <small className="muted">Hide portfolio values and token balances with ***</small>
              </span>
            </label>
            <label className="incident-toggle compact-settings-toggle">
              <input
                type="checkbox"
                checked={Boolean(wallet.hideLowValueTokens)}
                onChange={(event) => void setHideLowValueTokens(event.target.checked)}
              />
              <span>
                <strong>Hide low-value tokens</strong>
                <small className="muted">Hide tokens worth less than 0.10 USDC, including tokens without reliable pricing.</small>
              </span>
            </label>

    </SettingsPanel>;
    const addonSettings = <div className="settings-addons-grid">
            {import.meta.env.VITE_GRAPE_PRIVACY_RINGS_ENABLED === 'true' && isSolanaChain ? (
              <div className="stack experimental-addon-setting">
                <label className="incident-toggle compact-settings-toggle">
                  <input type="checkbox" checked={privateBalanceAddonEnabled} disabled={privateVisibilityBusy} onChange={event => { void setPrivateBalanceAddon(event.target.checked); }} />
                  <span className="stack-tight"><strong>Private balances</strong><small className="muted">Opt in to encrypted SOL balances for your Solana software wallets. Enabling this does not move funds.</small></span>
                </label>
                <PrivateBalanceExplainer />
                {privateBalanceAddonEnabled && activePublicKey && activeWallet?.signerKind === 'software' ? <label className="incident-toggle compact-settings-toggle">
                  <input type="checkbox" checked={!wallet.hiddenPrivateBalances?.includes(`${activePublicKey}:${wallet.selectedNetwork}`)} disabled={privateVisibilityBusy} onChange={event => { void setPrivateBalanceVisible(event.target.checked).catch(() => {}); }} />
                  <span className="stack-tight"><strong>Show for this wallet</strong><small className="muted">Show private balance on home for this account and network.</small></span>
                </label> : null}
                {privateVisibilityError ? <p className="danger-box" role="alert">{privateVisibilityError}</p> : null}
              </div>
            ) : null}
            {isSolanaChain ? (
              <div className="stack experimental-addon-setting">
                <label className="incident-toggle compact-settings-toggle">
                  <input
                    type="checkbox"
                    checked={rebalanceAddonEnabled}
                    onChange={(event) => {
                      if (event.target.checked) {
                        setRebalanceEnablePrompt(true);
                        setRebalanceRiskAccepted(false);
                      } else {
                        void setRebalanceAddon(false);
                      }
                    }}
                  />
                  <span>
                    <strong>Experimental rebalancer</strong>
                    <small className="muted">Opt in to multi-transaction portfolio rebalancing through Jupiter.</small>
                  </span>
                </label>
                {rebalanceEnablePrompt && !rebalanceAddonEnabled ? (
                  <div className="experimental-addon-warning">
                    <div className="experimental-addon-warning-title">
                      <AlertTriangle size={16} />
                      <strong>Understand the risks before enabling</strong>
                    </div>
                    <ul>
                      <li>A rebalance uses multiple independent on-chain swaps.</li>
                      <li>If a later swap fails, earlier swaps remain final and the portfolio may be partially rebalanced.</li>
                      <li>Prices, routes, slippage, network fees, and token liquidity can change during execution.</li>
                      <li>Tokenized assets may have issuer, custody, transfer, and jurisdiction restrictions.</li>
                    </ul>
                    <label className="experimental-risk-check">
                      <input
                        type="checkbox"
                        checked={rebalanceRiskAccepted}
                        onChange={(event) => setRebalanceRiskAccepted(event.target.checked)}
                      />
                      <span>I understand that execution is non-atomic and may stop after partial completion.</span>
                    </label>
                    <div className="inline wrap-actions">
                      <Button disabled={!rebalanceRiskAccepted} onClick={() => void setRebalanceAddon(true)}>
                        Enable rebalancer
                      </Button>
                      <Button
                        tone="secondary"
                        onClick={() => {
                          setRebalanceEnablePrompt(false);
                          setRebalanceRiskAccepted(false);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

    </div>;
    const connectionSettings = <SettingsPanel title='App approvals' description='Manage how approved apps connect and request signatures.'>
            <label className="incident-toggle compact-settings-toggle">
              <input
                type="checkbox"
                checked={wallet.autoConnectEnabled}
                onChange={(event) => void setAutoConnect(event.target.checked)}
              />
              <span>
                <strong>Auto-connect trusted dApps</strong>
                <small className="muted">Reconnect approved sites automatically until you close the page or disconnect.</small>
              </span>
            </label>
            <div className="stack">
              <span className="muted">dApp signing mode</span>
              <div className="dapp-mode-grid" role="radiogroup" aria-label="dApp signing mode">
                {[
                  {
                    id: 'strict' as const,
                    title: 'Strict',
                    detail: 'Review every dApp transaction while reusing the unlocked session.',
                    meta: 'Best for normal use'
                  },
                  {
                    id: 'non-strict' as const,
                    title: 'Non-strict',
                    detail: 'Ask once per unlocked session, then reuse it until the wallet locks again.',
                    meta: 'Fastest signing flow'
                  }
                ].map((mode) => {
                  const active = wallet.dappApprovalMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`dapp-mode-card ${active ? 'active' : ''}`.trim()}
                      onClick={async () => {
                        if (active) {
                          return;
                        }
                        const nextState = await sendRuntimeMessage<WalletStateResponse>({
                          type: 'wallet_set_dapp_approval_mode',
                          mode: mode.id
                        });
                        setState(nextState);
                      }}
                    >
                      <span className="dapp-mode-card-header">
                        <strong>{mode.title}</strong>
                        <span className="dapp-mode-card-meta">{active ? 'Active' : mode.meta}</span>
                      </span>
                      <span className="dapp-mode-card-copy">{mode.detail}</span>
                    </button>
                  );
                })}
              </div>
              <p className="muted">This controls dApp transaction approvals. Non-strict mode reuses the current unlocked session instead of asking again each time.</p>
            </div>

    </SettingsPanel>;
    const appearanceSettings = <SettingsPanel title='Look & feel' description='Choose a theme, background, and motion.' className="settings-panel-look">
            <label className="stack">
              <span className="muted">Theme</span>
              <select
                value={wallet.selectedTheme}
                onChange={async (event) => {
                  const nextState = await sendRuntimeMessage<WalletStateResponse>({
                    type: 'wallet_set_theme',
                    theme: event.target.value as typeof wallet.selectedTheme
                  });
                  setState(nextState);
                }}
              >
                {THEMES.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.label}
                  </option>
                ))}
              </select>
            </label>
            {wallet.selectedTheme === 'custom' ? (
              <CustomThemeEditor
                theme={wallet.customTheme}
                onChange={applyCustomTheme}
                onReset={() => applyCustomTheme(DEFAULT_CUSTOM_THEME)}
              />
            ) : null}
            <label className="stack">
              <span className="muted">Background style</span>
              <select
                value={wallet.themeBackgroundStyle}
                onChange={(event) => void applyThemeBackgroundStyle(event.target.value as typeof wallet.themeBackgroundStyle)}
              >
                {THEME_BACKGROUND_STYLES.map((style) => (
                  <option key={style.id} value={style.id}>
                    {style.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="stack">
              <span className="muted">Motion intensity</span>
              <select
                value={wallet.themeMotionIntensity}
                onChange={(event) => void applyThemeMotionIntensity(event.target.value as typeof wallet.themeMotionIntensity)}
              >
                {THEME_MOTION_INTENSITIES.map((intensity) => (
                  <option key={intensity.id} value={intensity.id}>
                    {intensity.label}
                  </option>
                ))}
              </select>
            </label>

    </SettingsPanel>;
    const securitySettings = <SettingsPanel title='Wallet protection' description='Manage unlock methods and security tools.'>
            <div className="stack">
              <div className="settings-row">
                <span className="muted">Grape Verification Gate</span>
                <strong>Disabled</strong>
              </div>
              <p className="muted">The global Grape verification requirement is turned off for now.</p>
            </div>
            <div className="stack">
              <div className="settings-row">
                <span className="muted">Biometric unlock</span>
                <strong>
                  {biometricSupported
                    ? activeWallet?.biometricEnabled
                      ? 'On'
                      : 'Off'
                    : 'Unavailable'}
                </strong>
              </div>
              {biometricSupported ? (
                activeWallet?.biometricEnabled ? (
                  <Button tone="secondary" onClick={() => void handleDisableBiometricFromSettings()} disabled={biometricSettingsBusy}>
                    {biometricSettingsBusy ? 'Updating...' : 'Disable biometric unlock'}
                  </Button>
                ) : (
                  <>
                    <Input
                      type="password"
                      value={biometricSettingsPassword}
                      onChange={(event) => setBiometricSettingsPassword(event.target.value)}
                      placeholder="Confirm password to enable"
                    />
                    <Button onClick={() => void handleEnableBiometricFromSettings()} disabled={biometricSettingsBusy || !biometricSettingsPassword.trim()}>
                      {biometricSettingsBusy ? 'Enabling...' : 'Enable biometric unlock'}
                    </Button>
                  </>
                )
              ) : (
                <p className="muted">Platform authenticator unavailable on this device.</p>
              )}
              {biometricSettingsError ? <p className="danger-box">{redactRpcDetails(biometricSettingsError)}</p> : null}
            </div>
            <div className="inline">
              {session.locked ? (
                <Button onClick={() => openExtensionPage('unlock.html?redirect=wallet.html')}>Unlock</Button>
              ) : (
                <Button
                  tone="secondary"
                  onClick={async () => {
                    await sendRuntimeMessage({ type: 'wallet_lock' });
                    await refresh();
                  }}
                >
                  Lock
                </Button>
              )}
              <Button tone="secondary" onClick={() => setView('security')}>
                Security
              </Button>
              {isSolanaChain ? (
                <Button tone="secondary" onClick={() => setView('reclaim-rent')}>
                  Reclaim rent
                </Button>
              ) : null}
              <Button tone="secondary" onClick={() => openExtensionPage('options.html')}>
                {wideWallet ? 'Advanced settings' : 'Full settings'}
              </Button>
            </div>
    </SettingsPanel>;

    const renderSettingsSection = (props: {
      section: SettingsCategory;
      title: string;
      summary: string;
      error?: string | null;
      children: ReactNode;
    }) => {
      if (wideWallet && activeSettingsCategory !== props.section) return null;
      const isExpanded = wideWallet || expandedSettingsSections.has(props.section);
      const category = SETTINGS_CATEGORIES.find(item => item.id === props.section)!;

      return (
        <Card className={`settings-section-card${isExpanded ? ' is-expanded' : ''}`}>
          {wideWallet ? <header className="settings-category-heading" tabIndex={-1} ref={node => {
            if (node && pendingManageSection.current === props.section) {
              pendingManageSection.current = null;
              node.focus({ preventScroll: true });
            }
          }}><span className="settings-section-icon"><category.icon size={22} /></span><div><h2>{category.label}</h2><p className="muted">{category.description}</p></div></header> : <button type="button" className="settings-section-toggle" aria-expanded={isExpanded} aria-controls={`settings-content-${props.section}`}
            ref={(node) => {
              if (node && pendingManageSection.current === props.section) {
                pendingManageSection.current = null;
                requestAnimationFrame(() => {
                  node.scrollIntoView({ block: 'start', behavior: 'auto' });
                  node.focus({ preventScroll: true });
                });
              }
            }}
            onClick={() => toggleSettingsSection(props.section)}>
            <span className="settings-section-icon" aria-hidden="true">{props.section === 'wallet' ? <Settings size={20} /> : props.section === 'governance' ? <Landmark size={20} /> : props.section === 'verification' ? <Fingerprint size={20} /> : props.section === 'reputation' ? <Globe2 size={20} /> : <ShieldAlert size={20} />}</span>
            <div className="settings-section-toggle-copy">
              <strong>{props.title}</strong>
              <span className="settings-section-summary">{props.summary}</span>
            </div>
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>}
          {isExpanded ? <div id={`settings-content-${props.section}`} className="settings-section-content">{props.children}</div> : null}
          {props.error ? <p className="danger-box">{props.error}</p> : null}
        </Card>
      );
    };

    return (
      <div className={`settings-workspace${wideWallet ? ' settings-workspace-wide' : ''}`}>
      {wideWallet ? <SettingsNavigation active={activeSettingsCategory} onSelect={category => { setActiveSettingsCategory(category); setExpandedSettingsSections(new Set([['appearance', 'addons', 'connections', 'wallet-security'].includes(category) ? 'wallet' : category])); if (category === activeSettingsCategory) scrollPageToTop(); }} version={APP_VERSION} /> : null}
      <div className="settings-sections">
        {renderSettingsSection({
          section: 'wallet',
          title: 'Wallet',
          summary: selectedNetworkLabel,
          children: (
          <div className="stack settings-panel-grid">
            {renderSuiNotice()}
            {networkSettings}
            {displaySettings}
            {!wideWallet ? <>{addonSettings}{connectionSettings}{appearanceSettings}{securitySettings}</> : null}
          </div>
          )
        })}
        {wideWallet ? <>
          {renderSettingsSection({ section: 'appearance', title: 'Appearance', summary: 'Themes and motion', children: appearanceSettings })}
          {renderSettingsSection({ section: 'addons', title: 'Add-ons', summary: 'Optional wallet tools', children: addonSettings })}
          {renderSettingsSection({ section: 'connections', title: 'Connections', summary: 'App approvals', children: <div className="stack settings-panel-grid">{connectionSettings}<SettingsPanel title="Connected sites" description="Review the apps this wallet has approved."><div className="settings-stat"><strong>{permissions.length}</strong><span className="muted">approved sites</span></div><Button tone="secondary" onClick={() => openExtensionPage('options.html')}>Manage connected sites</Button></SettingsPanel></div> })}
          {renderSettingsSection({ section: 'wallet-security', title: 'Security', summary: 'Wallet protection', children: securitySettings })}
        </> : null}
        {renderSettingsSection({
          section: 'reputation',
          title: 'OG Reputation Spaces',
          summary: trackedReputationCount > 0 ? `${trackedReputationCount} tracked` : 'No spaces tracked',
          error: reputationSpaceError,
          children: (
          <div className="stack">
            <p className="muted">
              Add the reputation spaces this wallet is part of, and Grape will track the wallet&apos;s points in each
              space directly.
            </p>
            <div className="inline wrap-actions">
              <Button tone="secondary" onClick={() => launchDapp(OG_REPUTATION_DISCOVERY_URL)}>
                Discover communities
              </Button>
            </div>
            {selectedChain !== 'solana' ? (
              <p className="muted">Tracked reputation spaces are currently supported for Solana wallets.</p>
            ) : (
              <>
                <div className="inline wrap-actions">
                  <Input
                    value={reputationSpaceInput}
                    onChange={(event) => setReputationSpaceInput(event.target.value)}
                    placeholder="Reputation space address"
                    aria-label="Reputation space address"
                  />
                  <Button onClick={() => void handleAddReputationSpace()} disabled={reputationSpaceSaving || !reputationSpaceInput.trim()}>
                    {reputationSpaceSaving ? 'Saving...' : 'Add space'}
                  </Button>
                </div>
                {wallet.trackedReputationSpaceIds.length > 0 ? (
                  <div className="reputation-space-list">
                    {wallet.trackedReputationSpaceIds.map((daoId) => (
                      <div key={daoId} className="reputation-space-row">
                        <div className="stack compact-stack">
                          <strong>{reputation.spaces.find(space => space.daoId === daoId)?.name || formatAddress(daoId)}</strong>
                          <span className="muted mono settings-inline-value">{daoId}</span>
                        </div>
                        <div className="reputation-space-actions">
                          <Button tone="secondary" onClick={() => launchDapp(buildOgReputationSpaceUrl(daoId))}>
                            Open
                          </Button>
                          <Button tone="secondary" onClick={() => void handleRemoveReputationSpace(daoId)} disabled={reputationSpaceSaving}>
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No reputation spaces are tracked yet.</p>
                )}
              </>
            )}
          </div>
          )
        })}
        {renderSettingsSection({
          section: 'verification',
          title: 'Verification Spaces',
          summary: trackedVerificationCount > 0 ? `${trackedVerificationCount} tracked` : 'No spaces tracked',
          error: verificationSpaceError,
          children: (
          <div className="stack">
            <p className="muted">
              Add the DAO ids you want to verify against. Grape will read this wallet&apos;s linked verification
              identities on-chain and send users to Grape Verification for the actual verify and manage flow.
            </p>
            {selectedChain !== 'solana' ? (
              <p className="muted">Tracked verification spaces are currently supported for Solana wallets.</p>
            ) : (
              <>
                <div className="inline wrap-actions">
                  <Input
                    value={verificationSpaceInput}
                    onChange={(event) => setVerificationSpaceInput(event.target.value)}
                    placeholder="Add verification space DAO id"
                  />
                  <Button
                    onClick={() => void handleAddVerificationSpace()}
                    disabled={verificationSpaceSaving || !verificationSpaceInput.trim()}
                  >
                    {verificationSpaceSaving ? 'Saving...' : 'Add space'}
                  </Button>
                </div>
                {wallet.trackedVerificationSpaceIds.length > 0 ? (
                  <div className="reputation-space-list">
                    {wallet.trackedVerificationSpaceIds.map((daoId) => (
                      <div key={daoId} className="reputation-space-row">
                        <div className="stack compact-stack">
                          <strong>{verificationDaoNameMap.get(daoId) ?? formatAddress(daoId)}</strong>
                          <span className="muted mono settings-inline-value">{daoId}</span>
                        </div>
                        <div className="reputation-space-actions">
                          <Button tone="secondary" onClick={() => launchDapp(buildVerificationSpaceUrl(daoId))}>
                            Open
                          </Button>
                          <Button tone="secondary" onClick={() => void handleRemoveVerificationSpace(daoId)} disabled={verificationSpaceSaving}>
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No verification spaces are tracked yet.</p>
                )}
              </>
            )}
          </div>
          )
        })}
        {renderSettingsSection({
          section: 'governance',
          title: 'Governance DAOs',
          summary:
            detectedGovernanceDaoIds.size > 0
              ? `${detectedGovernanceDaoIds.size} detected • ${trackedGovernanceCount} tracked`
              : trackedGovernanceCount > 0
                ? `${trackedGovernanceCount} tracked`
                : 'No DAOs detected',
          error: governanceDaoError,
          children: (
          <div className="stack">
            <p className="muted">
              Grape auto-detects the Solana DAOs this wallet participates in from governance membership records. You
              can also add extra realm ids manually if you want to track them explicitly.
            </p>
            {selectedChain !== 'solana' ? (
              <p className="muted">Governance proposal tracking is currently supported for Solana wallets.</p>
            ) : (
              <>
                <div className="stack">
                  <div className="inline wrap-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div className="stack compact-stack" style={{ flex: 1 }}>
                      <strong>Scan wallet holdings</strong>
                      <p className="muted" style={{ margin: 0 }}>
                        Find DAOs where this wallet holds more than 0 of the community or council token, then jump
                        straight to deposit.
                      </p>
                    </div>
                    <Button onClick={() => void handleScanGovernanceEligibility()} disabled={governanceEligibilityLoading}>
                      {governanceEligibilityLoading ? 'Scanning...' : 'Scan'}
                    </Button>
                  </div>
                  {governanceEligibility.length > 0 ? (
                    <div className="reputation-space-list">
                      {governanceEligibility.map((dao) => {
                        const isDetected = detectedGovernanceDaoIds.has(dao.daoId);
                        const isTracked = governance.trackedDaos.includes(dao.daoId);
                        const matchedLabels = [
                          dao.communityHolding ? `Community: ${dao.communityHolding?.amount ?? 'Eligible'}` : null,
                          dao.councilHolding ? `Council: ${dao.councilHolding?.amount ?? 'Eligible'}` : null
                        ].filter((value): value is string => !!value);
                        return (
                          <div key={`eligible:${dao.daoId}`} className="reputation-space-row">
                            <div className="stack compact-stack">
                              <div className="inline wrap-actions">
                                <strong>{dao.realmName}</strong>
                                {dao.communityHolding ? <StatusPill tone="neutral">Community</StatusPill> : null}
                                {dao.councilHolding ? <StatusPill tone="neutral">Council</StatusPill> : null}
                                {isDetected ? <StatusPill tone="success">Detected</StatusPill> : null}
                                {!isDetected && isTracked ? <StatusPill tone="neutral">Tracked</StatusPill> : null}
                              </div>
                              <span className="muted mono settings-inline-value">{dao.daoId}</span>
                              <span className="muted">{matchedLabels.join(' • ')}</span>
                            </div>
                            <div className="reputation-space-actions">
                              {!isDetected && !isTracked ? (
                                <Button
                                  tone="secondary"
                                  onClick={() => void handleSaveGovernanceDaos([...wallet.trackedGovernanceDaoIds, dao.daoId])}
                                  disabled={governanceDaoSaving}
                                >
                                  Track
                                </Button>
                              ) : null}
                              <Button
                                tone="secondary"
                                onClick={() => launchDapp(buildGovernanceDaoUrl(dao.daoId))}
                              >
                                Deposit
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : governanceEligibilityScanned && !governanceEligibilityLoading && !governanceEligibilityError ? (
                    <p className="muted">No eligible governance DAOs were found from this wallet&apos;s positive token balances.</p>
                  ) : null}
                  {governanceEligibilityError ? <p className="danger-box">{redactRpcDetails(governanceEligibilityError)}</p> : null}
                </div>
                {governance.daos.length > 0 ? (
                  <div className="stack">
                    <strong>DAO Memberships</strong>
                    <div className="governance-dao-list">
                      {governance.daos
                        .filter((dao: GovernanceDaoSummary) => {
                          const c = BigInt(dao.communityVotingPower ?? '0');
                          const k = BigInt(dao.councilVotingPower ?? '0');
                          const dc = BigInt(dao.delegateCommunityVotingPower ?? '0');
                          const dk = BigInt(dao.delegateCouncilVotingPower ?? '0');
                          return c > 0n || k > 0n || dc > 0n || dk > 0n;
                        })
                        .sort((a: GovernanceDaoSummary, b: GovernanceDaoSummary) => {
                          const decA = BigInt(10 ** (a.communityTokenDecimals ?? 0));
                          const decB = BigInt(10 ** (b.communityTokenDecimals ?? 0));
                          const totalA = (BigInt(a.communityVotingPower ?? '0') + BigInt(a.delegateCommunityVotingPower ?? '0')) / decA
                            + BigInt(a.councilVotingPower ?? '0') + BigInt(a.delegateCouncilVotingPower ?? '0');
                          const totalB = (BigInt(b.communityVotingPower ?? '0') + BigInt(b.delegateCommunityVotingPower ?? '0')) / decB
                            + BigInt(b.councilVotingPower ?? '0') + BigInt(b.delegateCouncilVotingPower ?? '0');
                          return totalB > totalA ? 1 : totalB < totalA ? -1 : 0;
                        })
                        .map((dao: GovernanceDaoSummary) => {
                          const communityPower = BigInt(dao.communityVotingPower ?? '0');
                          const councilPower = BigInt(dao.councilVotingPower ?? '0');
                          const delegateCommunityPower = BigInt(dao.delegateCommunityVotingPower ?? '0');
                          const delegateCouncilPower = BigInt(dao.delegateCouncilVotingPower ?? '0');
                          const dec = dao.communityTokenDecimals ?? 0;
                          const isExpanded = expandedDaoIds.has(dao.daoId);
                          const toggle = () => setExpandedDaoIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(dao.daoId)) next.delete(dao.daoId); else next.add(dao.daoId);
                            return next;
                          });
                          const isMember = communityPower > 0n || councilPower > 0n;
                          const isDelegate = delegateCommunityPower > 0n || delegateCouncilPower > 0n || dao.delegateCount > 0;
                          return (
                            <div key={dao.daoId} className="governance-dao-row">
                              <button type="button" className="governance-dao-header" onClick={toggle}>
                                <div className="governance-dao-header-left">
                                  <span className="governance-dao-name">{dao.realmName}</span>
                                  {dao.role === 'treasury' && <StatusPill tone="neutral">Treasury</StatusPill>}
                                  {isMember && <StatusPill tone="success">Member</StatusPill>}
                                  {isDelegate && <StatusPill tone="neutral">Delegate</StatusPill>}
                                </div>
                                {isExpanded
                                  ? <ChevronDown size={14} className="governance-dao-chevron" />
                                  : <ChevronRight size={14} className="governance-dao-chevron" />}
                              </button>
                              {isExpanded && (
                                <div className="governance-dao-details">
                                  {communityPower > 0n && (
                                    <div className="governance-dao-stat">
                                      <span className="governance-dao-stat-label">Community votes</span>
                                      <span className="governance-dao-stat-value">{formatVotingPower(communityPower, dec)}</span>
                                    </div>
                                  )}
                                  {councilPower > 0n && (
                                    <div className="governance-dao-stat">
                                      <span className="governance-dao-stat-label">Council votes</span>
                                      <span className="governance-dao-stat-value">{formatVotingPower(councilPower, 0)}</span>
                                    </div>
                                  )}
                                  {delegateCommunityPower > 0n && (
                                    <div className="governance-dao-stat">
                                      <span className="governance-dao-stat-label">
                                        Delegated to you{dao.delegateCount > 0 ? ` (${dao.delegateCount} wallet${dao.delegateCount !== 1 ? 's' : ''})` : ''}
                                      </span>
                                      <span className="governance-dao-stat-value">{formatVotingPower(delegateCommunityPower, dec)}</span>
                                    </div>
                                  )}
                                  {delegateCouncilPower > 0n && (
                                    <div className="governance-dao-stat">
                                      <span className="governance-dao-stat-label">
                                        Delegated council{dao.delegateCount > 0 ? ` (${dao.delegateCount} wallet${dao.delegateCount !== 1 ? 's' : ''})` : ''}
                                      </span>
                                      <span className="governance-dao-stat-value">{formatVotingPower(delegateCouncilPower, 0)}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ) : governance.discoveredDaos.length > 0 ? (
                  <div className="stack">
                    <strong>Detected DAOs</strong>
                    <div className="reputation-space-list">
                      {governance.discoveredDaos.map((daoId) => (
                        <div key={`detected:${daoId}`} className="reputation-space-row">
                          <div className="stack compact-stack">
                            <strong>{formatAddress(daoId)}</strong>
                            <span className="muted mono settings-inline-value">{daoId}</span>
                          </div>
                          <div className="reputation-space-actions">
                            <StatusPill tone="success">Detected</StatusPill>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="muted">No governance DAOs have been auto-detected for this wallet yet.</p>
                )}
                <div className="inline wrap-actions">
                  <Input
                    value={governanceDaoInput}
                    onChange={(event) => setGovernanceDaoInput(event.target.value)}
                    placeholder="Track an extra governance DAO realm id"
                  />
                  <Button onClick={() => void handleAddGovernanceDao()} disabled={governanceDaoSaving || !governanceDaoInput.trim()}>
                    {governanceDaoSaving ? 'Saving...' : 'Add tracked DAO'}
                  </Button>
                </div>
                {wallet.trackedGovernanceDaoIds.length > 0 ? (
                  <div className="stack">
                    <strong>Manual tracked DAOs</strong>
                    <div className="reputation-space-list">
                      {wallet.trackedGovernanceDaoIds.map((daoId) => (
                        <div key={daoId} className="reputation-space-row">
                          <div className="stack compact-stack">
                            <strong>{formatAddress(daoId)}</strong>
                            <span className="muted mono settings-inline-value">{daoId}</span>
                          </div>
                          <div className="reputation-space-actions">
                            <Button tone="secondary" onClick={() => void handleRemoveGovernanceDao(daoId)} disabled={governanceDaoSaving}>
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="muted">No extra governance DAOs are manually tracked.</p>
                )}
              </>
            )}
          </div>
          )
        })}
        {renderSettingsSection({
          section: 'help',
          title: 'Help & FAQ',
          summary: 'Wallet tools, protocols, approvals, and security',
          children: (
            <div className="stack faq-list">
              {WALLET_FAQ.map(([question, answer]) => (
                <details className="faq-item" key={question}>
                  <summary>{question}</summary>
                  <p className="muted">{answer}</p>
                </details>
              ))}
              <div className="inline wrap-actions">
                <Button tone="secondary" onClick={() => openExternal('https://docs.grapes.network')}>Help docs</Button>
                <Button tone="secondary" onClick={() => openExternal('https://discord.gg/grapedao')}>Ask on Discord</Button>
              </div>
            </div>
          )
        })}
      </div>
      </div>
    );
  }

  function renderApproval() {
    if (!activeApproval) {
      return (
        <Card title="Waiting for request">
          <p className="muted">No pending approval is available right now.</p>
        </Card>
      );
    }

    return (
      <ApprovalView
        approvalId={activeApproval.id}
        approval={activeApproval}
        inline
        onResolved={() => {
          setActiveApproval(null);
          setView('home');
          void refresh();
        }}
      />
    );
  }

  function resolveSecurityAssetPresentation(input: {
    mint: string;
    accountAddress?: string | null;
    name?: string;
    symbol?: string;
  }) {
    const matchedToken =
      assets.tokens.find((token) => token.accountAddress === input.accountAddress) ??
      assets.tokens.find((token) => token.mint === input.mint) ??
      null;
    const matchedCollectible =
      collectibleItems.find((item) => item.accountAddress && item.accountAddress === input.accountAddress) ??
      collectibleItems.find((item) => item.mint === input.mint) ??
      null;

    return {
      title:
        matchedCollectible?.name ??
        matchedCollectible?.collectionName ??
        matchedToken?.name ??
        input.name ??
        matchedToken?.symbol ??
        matchedCollectible?.symbol ??
        input.symbol ??
        formatAddress(input.mint),
      symbol:
        matchedToken?.symbol ??
        matchedCollectible?.symbol ??
        input.symbol ??
        null,
      metadataName:
        matchedCollectible?.name ??
        matchedToken?.name ??
        input.name ??
        null,
      metadataSymbol:
        matchedCollectible?.symbol ??
        matchedToken?.symbol ??
        input.symbol ??
        null,
      imageUri: matchedCollectible?.imageUri ?? matchedToken?.logoUri ?? undefined,
      kind: matchedCollectible ? 'Collectible' : 'Token',
      collectionName: matchedCollectible?.collectionName ?? null,
      collectionSymbol: matchedCollectible?.collectionSymbol ?? null
    };
  }

  function renderReclaimRent() {
    const selectedAccounts = reclaimAccounts.filter((account) => selectedReclaimAccounts.has(account.accountAddress));
    const selectedLamports = selectedAccounts.reduce((total, account) => total + account.lamports, 0);
    const allSelected = reclaimAccounts.length > 0 && selectedAccounts.length === reclaimAccounts.length;

    return (
      <Card className="reclaim-rent-card">
        <div className="inline reclaim-rent-heading">
          <button type="button" className="send-back-button" onClick={() => setView(isPopupSurface ? 'settings' : 'security')} aria-label={isPopupSurface ? 'Back to settings' : 'Back to tools'}><ArrowLeft size={20} /></button>
          <div>
            <h2>Reclaim SOL rent</h2>
            <p className="muted">Close empty token accounts you no longer need and recover their rent deposit.</p>
          </div>
        </div>

        <label className="reclaim-account-row reclaim-select-all">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={reclaimAccounts.length === 0}
            onChange={() => setSelectedReclaimAccounts(allSelected ? new Set() : new Set(reclaimAccounts.map((account) => account.accountAddress)))}
          />
          <span className="reclaim-account-copy">
            <strong>Empty accounts</strong>
            <small className="muted">{reclaimAccounts.length} available to reclaim</small>
          </span>
          <strong>{(reclaimAccounts.reduce((total, account) => total + account.lamports, 0) / 1_000_000_000).toFixed(6)} SOL</strong>
        </label>

        <div className="reclaim-account-list">
          {reclaimLoading ? <p className="muted">Scanning token accounts…</p> : null}
          {!reclaimLoading && reclaimAccounts.length === 0 ? <p className="muted">No empty token accounts are currently eligible to close.</p> : null}
          {reclaimAccounts.map((account) => {
            const metadata = assets.tokens.find((token) => token.mint === account.mint);
            const label = metadata?.symbol || metadata?.name || account.symbol || account.name || 'Unknown token';
            const logoUri = metadata?.logoUri || account.logoUri;
            return (
              <label key={account.accountAddress} className="reclaim-account-row">
                <input
                  type="checkbox"
                  checked={selectedReclaimAccounts.has(account.accountAddress)}
                  onChange={() => setSelectedReclaimAccounts((selected) => {
                    const next = new Set(selected);
                    if (next.has(account.accountAddress)) next.delete(account.accountAddress);
                    else next.add(account.accountAddress);
                    return next;
                  })}
                />
                <span className="reclaim-token-icon">
                  {logoUri ? <img src={logoUri} alt="" /> : label.slice(0, 1).toUpperCase()}
                </span>
                <span className="reclaim-account-copy">
                  <strong>{label}</strong>
                  <small className="muted mono">{formatAddress(account.accountAddress)}</small>
                </span>
                <span className="muted">{(account.lamports / 1_000_000_000).toFixed(7)} SOL</span>
              </label>
            );
          })}
        </div>

        <div className="reclaim-summary">
          <div><strong>Reclaim</strong><small className="muted">{selectedAccounts.length} account{selectedAccounts.length === 1 ? '' : 's'} selected</small></div>
          <div className="reclaim-summary-value"><strong>{(selectedLamports / 1_000_000_000).toFixed(6)} SOL</strong><small className="muted">before network fees</small></div>
        </div>
        {!canUseUnlockedSigner && state?.activeWallet?.signerKind !== 'ledger' ? (
          <Input type="password" value={reclaimPassword} onChange={(event) => setReclaimPassword(event.target.value)} placeholder="Wallet password" />
        ) : null}
        {state?.activeWallet?.signerKind === 'ledger' ? <p className="muted">Keep your Ledger connected, unlock it, and open the Solana app. Each transaction requires device approval.</p> : null}
        {reclaimResult ? <p className="success-box">Closed {reclaimResult.closedAccounts} account{reclaimResult.closedAccounts === 1 ? '' : 's'} and reclaimed {(reclaimResult.reclaimedLamports / 1_000_000_000).toFixed(6)} SOL before fees.</p> : null}
        {reclaimError ? <p className="danger-box">{redactRpcDetails(reclaimError)}</p> : null}
        <div className="inline reclaim-actions">
          <Button tone="secondary" onClick={() => setView('settings')}>Cancel</Button>
          <Button
            onClick={() => void handleReclaimRent()}
            disabled={selectedAccounts.length === 0 || reclaimSubmitting || (!canUseUnlockedSigner && state?.activeWallet?.signerKind !== 'ledger' && !reclaimPassword.trim())}
          >
            {reclaimSubmitting ? 'Reclaiming…' : 'Review & reclaim'}
          </Button>
        </div>
      </Card>
    );
  }

  function renderSecurity() {
    if (!isSolanaChain) {
      return (
        <Card title="Security">
          <p className="muted">Security scans and incident response are currently available for Solana wallets only.</p>
        </Card>
      );
    }

    return (
      <>
        {!isPopupSurface ? <IdentityTools key={`${activePublicKey}:${wallet.selectedNetwork}`}
          owner={activePublicKey ?? ''} report={securityReport} loading={securityLoading}
          error={securityError} network={wallet.selectedNetwork}
          onAction={(action) => {
            if (action === 'rent') setView('reclaim-rent');
            else if (action === 'send') openSend('sol');
            else { setHomeTab(action === 'stake' ? 'staking' : action); setView('home'); }
          }}
        /> : null}
        <Card title="Delegation & authority scan">
          <div className="stack">
            <div className="inline security-actions">
              <Button tone="secondary" onClick={() => void refreshSecurityReport()} disabled={securityLoading}>
                <span className="button-icon"><RefreshCcw size={14} /></span>&nbsp;
                {securityLoading ? 'Scanning...' : 'Refresh scan'}
              </Button>
            </div>

            {securityReport?.warnings.length ? (
              <div className="stack">
                {securityReport.warnings.map((warning) => (
                  <p key={warning} className="warning-box">{warning}</p>
                ))}
              </div>
            ) : securityReport ? (
              <p className="success-box">No delegate, close-authority, or mint-authority warnings were found in this scan.</p>
            ) : (
              <p className="muted">Run a scan to inspect token delegates, close authorities, and mint/freeze authorities.</p>
            )}

            {securityReport?.delegatedTokenAccounts.length ? (
              <div className="stack">
                <strong>Delegated token accounts</strong>
                {securityReport.delegatedTokenAccounts.map((item) => {
                  const presentation = resolveSecurityAssetPresentation(item);
                  return (
                    <div key={item.accountAddress} className="security-list-item">
                      <div className="security-list-header">
                        <div className="token-leading">
                          <TokenAvatar
                            token={{ symbol: presentation.symbol ?? undefined, logoUri: presentation.imageUri }}
                            fallbackLabel={(presentation.symbol ?? presentation.title).slice(0, 1)}
                          />
                          <div className="security-list-copy">
                            <strong>{presentation.title}</strong>
                            <div className="security-list-subline">
                              <span className="token-subtitle">{presentation.kind}</span>
                              {presentation.collectionName ? <span className="token-subtitle">{presentation.collectionName}</span> : null}
                              {presentation.symbol ? <span className="token-subtitle">{presentation.symbol}</span> : null}
                            </div>
                          </div>
                        </div>
                        <span className="muted security-list-value">{item.delegatedAmount ?? 'Delegated'}</span>
                      </div>
                      <div className="security-list-meta">
                        {(presentation.metadataName || presentation.metadataSymbol) ? (
                          <div>
                            <span className="muted">Metadata</span>
                            <span>
                              {presentation.metadataName ?? 'Unnamed'}
                              {presentation.metadataSymbol ? ` · ${presentation.metadataSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        {presentation.collectionName ? (
                          <div>
                            <span className="muted">Collection</span>
                            <span>
                              {presentation.collectionName}
                              {presentation.collectionSymbol ? ` · ${presentation.collectionSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        <div><span className="muted">Token account</span> <span className="mono">{formatAddress(item.accountAddress)}</span></div>
                        <div><span className="muted">Mint</span> <span className="mono">{formatAddress(item.mint)}</span></div>
                        <div><span className="muted">Delegate</span> <span className="mono">{formatAddress(item.delegate)}</span></div>
                        {item.closeAuthority ? (
                          <div><span className="muted">Close authority</span> <span className="mono">{formatAddress(item.closeAuthority)}</span></div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {securityReport?.externalCloseAuthorities.length ? (
              <div className="stack">
                <strong>External close authorities</strong>
                {securityReport.externalCloseAuthorities.map((item) => {
                  const presentation = resolveSecurityAssetPresentation(item);
                  return (
                    <div key={item.accountAddress} className="security-list-item">
                      <div className="security-list-header">
                        <div className="token-leading">
                          <TokenAvatar
                            token={{ symbol: presentation.symbol ?? undefined, logoUri: presentation.imageUri }}
                            fallbackLabel={(presentation.symbol ?? presentation.title).slice(0, 1)}
                          />
                          <div className="security-list-copy">
                            <strong>{presentation.title}</strong>
                            <div className="security-list-subline">
                              <span className="token-subtitle">{presentation.kind}</span>
                              {presentation.collectionName ? <span className="token-subtitle">{presentation.collectionName}</span> : null}
                              {presentation.symbol ? <span className="token-subtitle">{presentation.symbol}</span> : null}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="security-list-meta">
                        {(presentation.metadataName || presentation.metadataSymbol) ? (
                          <div>
                            <span className="muted">Metadata</span>
                            <span>
                              {presentation.metadataName ?? 'Unnamed'}
                              {presentation.metadataSymbol ? ` · ${presentation.metadataSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        {presentation.collectionName ? (
                          <div>
                            <span className="muted">Collection</span>
                            <span>
                              {presentation.collectionName}
                              {presentation.collectionSymbol ? ` · ${presentation.collectionSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        <div><span className="muted">Token account</span> <span className="mono">{formatAddress(item.accountAddress)}</span></div>
                        <div><span className="muted">Mint</span> <span className="mono">{formatAddress(item.mint)}</span></div>
                        <div><span className="muted">Close authority</span> <span className="mono">{formatAddress(item.closeAuthority)}</span></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {securityReport?.controlledMints.length ? (
              <div className="stack">
                <strong>Controlled mints</strong>
                {securityReport.controlledMints.map((mint) => {
                  const presentation = resolveSecurityAssetPresentation(mint);
                  const authorityLabels = [
                    mint.controlsMintAuthority ? 'Mint authority' : null,
                    mint.controlsFreezeAuthority ? 'Freeze authority' : null
                  ].filter((label): label is string => !!label);

                  return (
                    <div key={mint.mint} className="security-list-item">
                      <div className="security-list-header">
                        <div className="token-leading">
                          <TokenAvatar
                            token={{ symbol: presentation.symbol ?? undefined, logoUri: presentation.imageUri }}
                            fallbackLabel={(presentation.symbol ?? presentation.title).slice(0, 1)}
                          />
                          <div className="security-list-copy">
                            <strong>{presentation.title}</strong>
                            <div className="security-list-subline">
                              <span className="token-subtitle">Mint</span>
                              {presentation.collectionName ? <span className="token-subtitle">{presentation.collectionName}</span> : null}
                              {presentation.symbol ? <span className="token-subtitle">{presentation.symbol}</span> : null}
                            </div>
                          </div>
                        </div>
                        <span className="muted security-list-value">{authorityLabels.join(' · ')}</span>
                      </div>
                      <div className="security-list-meta">
                        {(presentation.metadataName || presentation.metadataSymbol) ? (
                          <div>
                            <span className="muted">Metadata</span>
                            <span>
                              {presentation.metadataName ?? 'Unnamed'}
                              {presentation.metadataSymbol ? ` · ${presentation.metadataSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        {presentation.collectionName ? (
                          <div>
                            <span className="muted">Collection</span>
                            <span>
                              {presentation.collectionName}
                              {presentation.collectionSymbol ? ` · ${presentation.collectionSymbol}` : ''}
                            </span>
                          </div>
                        ) : null}
                        <div><span className="muted">Mint</span> <span className="mono">{formatAddress(mint.mint)}</span></div>
                        {mint.mintAuthority ? (
                          <div><span className="muted">Mint authority</span> <span className="mono">{formatAddress(mint.mintAuthority)}</span></div>
                        ) : null}
                        {mint.freezeAuthority ? (
                          <div><span className="muted">Freeze authority</span> <span className="mono">{formatAddress(mint.freezeAuthority)}</span></div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </Card>

        <Card title="Incident response">
          <div className="stack">
            <p className="muted">
              One action flow to contain compromise: revoke delegates, sweep assets to a safe wallet, and rotate authorities where this wallet still has control.
            </p>
            <label className="stack">
              <span className="muted">Safe wallet destination</span>
              <Input
                value={incidentSafeWallet}
                onChange={(event) => setIncidentSafeWallet(event.target.value)}
                placeholder="Safe wallet public key"
              />
            </label>
            {recentRecipients.length > 0 ? (
              <div className="recipient-list">
                {recentRecipients.map((entry) => (
                  <div key={entry.address} className={`recipient-chip-shell ${incidentSafeWallet === entry.address ? 'active' : ''}`.trim()}>
                    <button
                      type="button"
                      className={`recipient-chip ${incidentSafeWallet === entry.address ? 'active' : ''}`.trim()}
                      onClick={() => setIncidentSafeWallet(entry.address)}
                      title={entry.address}
                    >
                      <span className="mono">{formatAddress(entry.address)}</span>
                    </button>
                    <button
                      type="button"
                      className="recipient-chip-remove"
                      aria-label={`Remove recent recipient ${entry.address}`}
                      title="Remove recent recipient"
                      onClick={() => void handleRecentRecipientRemove(entry.address)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <label className="stack">
              <span className="muted">Reserve SOL for fees</span>
              <Input
                value={incidentReserveSol}
                onChange={(event) => setIncidentReserveSol(event.target.value)}
                placeholder="0.02"
                inputMode="decimal"
              />
            </label>
            <div className="incident-toggle-list">
              {[
                ['revokeDelegates', 'Revoke all token delegates'],
                ['sweepSplTokens', 'Sweep SPL token balances'],
                ['sweepSol', 'Sweep SOL balance (minus reserve)'],
                ['rotateCloseAuthorities', 'Rotate token account close authorities'],
                ['rotateMintAuthorities', 'Rotate mint / freeze authorities on discovered mints']
              ].map(([key, label]) => (
                <label key={key} className="incident-toggle">
                  <input
                    type="checkbox"
                    checked={incidentOptions[key as keyof typeof incidentOptions]}
                    onChange={(event) =>
                      setIncidentOptions((current) => ({
                        ...current,
                        [key]: event.target.checked
                      }))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {!canUseUnlockedSigner ? (
              <label className="stack">
                <span className="muted">Password</span>
                <div className="send-input-shell send-input-shell-sign">
                  <Input
                    type="password"
                    value={incidentPassword}
                    onChange={(event) => setIncidentPassword(event.target.value)}
                    placeholder="Password required to sign"
                  />
                  {biometricSupported && activeWallet?.biometricEnabled ? (
                    <button
                      type="button"
                      className="biometric-inline-button"
                      onClick={() => void handleBiometricUnlockForSigning()}
                      aria-label="Unlock with device"
                      title="Unlock with device"
                      disabled={biometricUnlocking}
                    >
                      <Fingerprint size={16} />
                    </button>
                  ) : null}
                </div>
              </label>
            ) : null}
            <Button
              className="button-block"
              disabled={isWatchOnlyWallet || incidentSubmitting || !incidentSafeWallet.trim() || (!canUseUnlockedSigner && !incidentPassword.trim())}
              onClick={() => void handleRunIncidentResponse()}
            >
              <span className="button-icon"><ShieldAlert size={16} /></span>
              {incidentSubmitting ? 'Containing...' : 'Contain compromise'}
            </Button>
            {isWatchOnlyWallet ? <p className="warning-box">Incident response actions require a signing wallet. Watch-only wallets cannot execute them.</p> : null}
            {incidentError ? <p className="danger-box">{redactRpcDetails(incidentError)}</p> : null}
            {incidentResult?.warnings.length ? (
              <div className="stack">
                {incidentResult.warnings.map((warning) => (
                  <p key={warning} className="warning-box">{warning}</p>
                ))}
              </div>
            ) : null}
          </div>
        </Card>

        {incidentResult ? (
          <Card title="Incident response result">
            <div className="stack">
              <KeyValueRow label="Safe wallet" value={<span className="mono">{formatAddress(incidentResult.safeWallet)}</span>} />
              {incidentResult.actions.map((action) => (
                <div key={action.kind} className="security-list-item">
                  <div>
                    <strong>{action.kind}</strong>
                    <div className="muted">{action.itemCount} item{action.itemCount === 1 ? '' : 's'}</div>
                  </div>
                  <span className="muted">{action.signatures.length} tx</span>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {securityError ? <p className="danger-box">{redactRpcDetails(securityError)}</p> : null}
      </>
    );
  }

  function renderSwap(embedded = false) {
    if (isWatchOnlyWallet) {
      return (
        <Card title="Watch-only wallet">
          <p className="warning-box">This wallet can view assets and connect to dApps, but it cannot swap or sign transactions.</p>
          <Button tone="secondary" onClick={() => setView('home')}>
            Back to wallet
          </Button>
        </Card>
      );
    }

    const isLedgerSwap = state?.activeWallet?.signerKind === 'ledger' && selectedChainValue === 'ethereum';
    const inputAssetSymbol =
      selectedSwapInputAsset?.asset.kind === 'sol' || selectedSwapInputAsset?.asset.kind === 'sui' || selectedSwapInputAsset?.asset.kind === 'mon' || selectedSwapInputAsset?.asset.kind === 'eth'
        ? selectedSwapInputAsset.symbol
        : selectedSwapInputHolding?.symbol ?? selectedSwapInputAsset?.label.replace(/ token$/i, '') ?? 'Token';
    const inputAssetBalance = selectedSwapInputAsset?.balance ?? '0';
    const isNativeSwapOutput = effectiveSwapOutputMint === nativeSwapMint;
    const outputAssetSymbol = swapUseCustomOutputMint
      ? effectiveSwapOutputMint
        ? formatAddress(effectiveSwapOutputMint)
        : 'Custom mint'
      : selectedSwapOutputToken?.symbol ?? selectedSwapOutputOption?.symbol ?? formatAddress(effectiveSwapOutputMint || swapOutputMint);
    const outputAssetBalance =
      isNativeSwapOutput
        ? privacyMode
          ? '***'
          : homeBalance
        : selectedSwapOutputToken
        ? privacyMode
          ? '***'
          : formatTokenAmount(selectedSwapOutputToken)
        : selectedSwapOutputOption?.symbol
          ? 'Not owned yet'
          : 'Unknown';
    const activeSwapRoute =
      swapQuote?.routes.find((route) => route.id === swapSelectedRouteId) ??
      swapQuote?.routes[0] ??
      null;
    const quoteOutputValue = activeSwapRoute ? `${activeSwapRoute.outputAmountUi} ${outputAssetSymbol}` : '0';
    const inputAmountNumber = Number(swapAmount || '0');
    const inputUnitPrice = ['sol', 'eth', 'mon', 'sui', 'zec'].includes(selectedSwapInputAsset?.asset.kind ?? '')
      ? assets.nativePriceUsd ?? null
      : selectedSwapInputHolding?.priceUsd ?? null;
    const inputValueUsd = inputUnitPrice != null && Number.isFinite(inputAmountNumber)
      ? formatUsd(inputAmountNumber * inputUnitPrice)
      : null;
    const normalizedInputSearch = swapInputSearch.trim().toLowerCase();
    const filteredSwapInputOptions = assetOptions.filter((option) => {
      if (!normalizedInputSearch) return true;
      const mint = option.asset.kind === 'spl-token' ? option.asset.mint : option.id;
      return `${option.label} ${mint}`.toLowerCase().includes(normalizedInputSearch);
    });
    const normalizedOutputSearch = swapStockSearch.trim().toLowerCase();
    const filteredSwapOutputOptions = swapOutputPickerOptions.filter((option) =>
      !normalizedOutputSearch || `${option.name} ${option.symbol} ${option.id}`.toLowerCase().includes(normalizedOutputSearch)
    );
    const quickSwapOutputOptions = COMMON_SWAP_TOKENS
      .map((token) => swapOutputPickerOptions.find((option) => option.id === token.mint))
      .filter((option): option is AssetPickerDisplayOption => Boolean(option));

    if (submittingSwap) {
      return (
        <>
          <ActionStatusCard
            tone="warning"
            title="Submitting swap"
            message="Grape is signing and broadcasting the swap transaction. Keep this window open until it completes."
          />
          {swapError ? <p className="danger-box" role="alert">{redactRpcDetails(swapError)}</p> : null}
        </>
      );
    }

    if (swapResult) {
      return (
        <>
          <ActionStatusCard tone="success" title="Swap submitted" message="Your swap transaction was submitted successfully.">
            <div className="action-status-details">
              <KeyValueRow
                label="Signature"
                value={<span className="mono transfer-signature">{swapResult.signature}</span>}
              />
              <KeyValueRow label="From" value={swapResult.inputAmountUi} />
              <KeyValueRow label="To" value={swapResult.outputAmountUi} />
            </div>
            <div className="inline wrap-actions action-status-actions">
              <Button
                tone="secondary"
                onClick={() => {
                  setSwapResult(null);
                  setSwapQuote(null);
                }}
              >
                Swap again
              </Button>
              <Button onClick={() => { if (embedded) { setSwapResult(null); setSwapQuote(null); setSwapAmount(''); } else setView('home'); }}>Done</Button>
            </div>
          </ActionStatusCard>
          {swapError ? <p className="danger-box" role="alert">{redactRpcDetails(swapError)}</p> : null}
        </>
      );
    }

    function setSwapAmountByRatio(ratio: number) {
      if (!selectedSwapInputAsset) {
        return;
      }
      const sourceAmount =
        selectedSwapInputAsset.asset.kind === 'sol' || selectedSwapInputAsset.asset.kind === 'sui' || selectedSwapInputAsset.asset.kind === 'mon' || selectedSwapInputAsset.asset.kind === 'eth'
          ? Math.max((assets.lamports ?? 0) / 10 ** (assets.nativeDecimals ?? 9) - (selectedChainValue === 'solana' ? 0.00001 : 0), 0)
          : Number(selectedSwapInputHolding?.amount ?? '0');
      const nextAmount = Math.max(sourceAmount * ratio, 0);
      setSwapAmount(formatSwapAmountInput(nextAmount, selectedSwapInputDecimals));
      setSwapQuote(null);
      setSwapResult(null);
    }

    function handleFlipSwapDirection() {
      const nextOutputMint = effectiveSwapOutputMint;
      const nextInputId =
        nextOutputMint === nativeSwapMint
          ? selectedChainValue
          : assets.tokens.find((token) => token.mint === nextOutputMint)
            ? `${nextOutputMint}:${assets.tokens.find((token) => token.mint === nextOutputMint)?.programId}`
            : null;
      const currentInputMint = selectedSwapInputAsset?.asset.kind === 'sol' || selectedSwapInputAsset?.asset.kind === 'sui' || selectedSwapInputAsset?.asset.kind === 'mon' || selectedSwapInputAsset?.asset.kind === 'eth'
        ? nativeSwapMint
        : selectedSwapInputAsset?.asset.kind === 'spl-token' ? selectedSwapInputAsset.asset.mint
          : selectedSwapInputAsset?.asset.kind === 'sui-coin' ? selectedSwapInputAsset.asset.coinType
            : selectedSwapInputAsset?.asset.kind === 'evm-token' ? selectedSwapInputAsset.asset.tokenAddress : null;

      if (!nextInputId || !currentInputMint) {
        return;
      }

      setSwapInputAssetId(nextInputId);
      setSwapAmount((current) => sanitizeDecimalInput(current, getSwapAssetDecimals(assetOptions.find((option) => option.id === nextInputId) ?? null)));
      setSwapOutputMint(currentInputMint);
      setSwapUseCustomOutputMint(false);
      setSwapCustomOutputMint('');
      setSwapQuote(null);
      setSwapResult(null);
    }

    return (
      <>
        <Card className="swap-flow-card">
          {swapAdvisory ? <p className="success-box">{swapAdvisory}</p> : null}

          <div className="swap-flow-shell">
            <section className="swap-leg">
              <div className="swap-leg-header">
                <span className="send-field-label">Sell</span>
              </div>

              <div className="swap-leg-main">
                <div className="send-asset-picker">
                  <button
                    type="button"
                    className={`send-select-shell send-select-button swap-select-shell ${swapInputPickerOpen ? 'open' : ''}`.trim()}
                    aria-label="Select input asset"
                    aria-expanded={swapInputPickerOpen}
                    onClick={() => { setSwapOutputPickerOpen(false); setSwapInputPickerOpen((value) => !value); }}
                  >
                    <SwapAssetSelectorSummary option={selectedSwapInputAsset} />
                    <ChevronDown className="send-select-chevron" size={18} />
                  </button>
                  {swapInputPickerOpen ? (
                    <div className="send-asset-menu swap-asset-menu" onKeyDown={(event) => { if (event.key === 'Escape') { setSwapInputPickerOpen(false); event.stopPropagation(); (event.currentTarget.parentElement?.querySelector('.swap-select-shell') as HTMLButtonElement | null)?.focus(); } }}>
                      <div className="swap-picker-heading"><strong>Select sell token</strong><button type="button" aria-label="Close sell token picker" onClick={() => setSwapInputPickerOpen(false)}><X size={18} /></button></div>
                      <label className="swap-asset-search">
                        <Search size={17} />
                        <input
                          value={swapInputSearch}
                          onChange={(event) => setSwapInputSearch(event.target.value)}
                          placeholder="Search your assets by name or address"
                          autoFocus
                        />
                      </label>
                      <div className="popup-menu-section">Your assets</div>
                      <div className="send-asset-menu-list">
                        {filteredSwapInputOptions.map((option) => (
                          <AssetPickerOptionRow
                            key={option.id}
                            option={option}
                            privacyMode={privacyMode}
                            active={option.id === swapInputAssetId}
                            onSelect={() => {
                              setSwapInputAssetId(option.id);
                              setSwapAmount((current) => sanitizeDecimalInput(current, getSwapAssetDecimals(option)));
                              setSwapInputPickerOpen(false);
                              setSwapInputSearch('');
                              setSwapQuote(null);
                              setSwapResult(null);
                            }}
                          />
                        ))}
                        {filteredSwapInputOptions.length === 0 ? <p className="swap-asset-empty muted">No owned asset matches that search.</p> : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="swap-leg-value-row">
                  <input
                    className="swap-leg-amount"
                    value={swapAmount}
                    onChange={(event) => {
                      setSwapAmount(sanitizeDecimalInput(event.target.value, selectedSwapInputDecimals));
                      setSwapQuote(null);
                      setSwapResult(null);
                    }}
                    placeholder="0"
                    inputMode="decimal"
                    aria-label="Swap amount"
                  />
                </div>
                <div className="swap-leg-meta muted">
                  <span>{inputValueUsd ?? 'Price unavailable'}</span>
                  <div className="swap-balance-shortcuts">
                    <span title={selectedSwapInputAsset.balance}>Balance: {selectedSwapInputAsset.balance}</span>
                    <button type="button" aria-label="Use half of available sell balance" onClick={() => setSwapAmountByRatio(0.5)}>Half</button>
                    <button type="button" aria-label="Use maximum available sell balance" onClick={() => setSwapAmountByRatio(1)}>Max</button>
                  </div>
                </div>
              </div>
            </section>

            <button type="button" className="swap-flip-button" onClick={handleFlipSwapDirection} aria-label="Flip swap direction">
              <ArrowLeftRight size={18} />
            </button>

            <section className="swap-leg">
              <div className="swap-leg-header">
                <span className="send-field-label">Buy</span>
              </div>

              <div className="swap-leg-main">
                <div className="send-asset-picker">
                  <button
                    type="button"
                    className={`send-select-shell send-select-button swap-select-shell ${swapOutputPickerOpen ? 'open' : ''}`.trim()}
                    aria-label="Select output asset"
                    aria-expanded={swapOutputPickerOpen}
                    onClick={() => { setSwapInputPickerOpen(false); setSwapOutputPickerOpen((value) => !value); }}
                  >
                    <SwapAssetSelectorSummary
                      option={{
                        id: swapUseCustomOutputMint ? `custom:${effectiveSwapOutputMint}` : effectiveSwapOutputMint,
                        name: swapUseCustomOutputMint ? 'Custom mint' : selectedSwapOutputToken?.name ?? selectedSwapOutputOption?.name ?? selectedSwapOutputOption?.symbol ?? outputAssetSymbol,
                        symbol: outputAssetSymbol,
                        balance: outputAssetBalance,
                        logoUri:
                          swapUseCustomOutputMint
                            ? selectedSwapOutputToken?.logoUri
                            : isNativeSwapOutput
                              ? SOLANA_LOGO_URL
                              : selectedSwapOutputToken?.logoUri,
                        sol: !swapUseCustomOutputMint && isNativeSwapOutput
                      }}
                    />
                    <ChevronDown className="send-select-chevron" size={18} />
                  </button>
                  {swapOutputPickerOpen ? (
                    <div className="send-asset-menu swap-asset-menu" onKeyDown={(event) => { if (event.key === 'Escape') { setSwapOutputPickerOpen(false); event.stopPropagation(); (event.currentTarget.parentElement?.querySelector('.swap-select-shell') as HTMLButtonElement | null)?.focus(); } }}>
                      <div className="swap-picker-heading"><strong>Select buy token</strong><button type="button" aria-label="Close buy token picker" onClick={() => setSwapOutputPickerOpen(false)}><X size={18} /></button></div>
                      <label className="swap-asset-search">
                        <Search size={17} />
                        <input
                          value={swapStockSearch}
                          onChange={(event) => setSwapStockSearch(event.target.value)}
                          placeholder={swapDiscoverySearching ? 'Searching Jupiter…' : 'Search by name or paste address'}
                          autoFocus
                        />
                      </label>
                      <div className="swap-asset-quick-pills" aria-label="Quick asset choices">
                        {quickSwapOutputOptions.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            className={option.id === effectiveSwapOutputMint && !swapUseCustomOutputMint ? 'active' : ''}
                            onClick={() => {
                              setSwapUseCustomOutputMint(false);
                              setSwapCustomOutputMint('');
                              setSwapOutputMint(option.id);
                              setSwapOutputPickerOpen(false);
                              setSwapStockSearch('');
                              setSwapQuote(null);
                            }}
                          >
                            <span>{option.symbol.slice(0, 2)}</span>{option.symbol}
                          </button>
                        ))}
                      </div>
                      <div className="popup-menu-section">{normalizedOutputSearch ? 'Search results' : 'Popular assets'}</div>
                      <div className="send-asset-menu-list">
                        {filteredSwapOutputOptions.slice(0, normalizedOutputSearch ? 30 : 15).map((option) => (
                          <AssetPickerOptionRow
                            key={option.id}
                            option={option}
                            privacyMode={privacyMode}
                            active={!swapUseCustomOutputMint && option.id === swapOutputMint}
                            onSelect={() => {
                              setSwapUseCustomOutputMint(false);
                              setSwapOutputMint(option.id);
                              setSwapOutputPickerOpen(false);
                              setSwapStockSearch('');
                              setSwapQuote(null);
                              setSwapResult(null);
                            }}
                          />
                        ))}
                        {!swapDiscoverySearching && normalizedOutputSearch.length >= 2 && filteredSwapOutputOptions.length === 0 ? (
                          <p className="swap-asset-empty muted">No Jupiter asset matches that name or address.</p>
                        ) : null}
                      </div>
                      <p className="swap-asset-menu-note muted">Tokenized stocks provide economic exposure without shareholder voting rights. Eligibility varies by jurisdiction.</p>
                    </div>
                  ) : null}
                </div>

                <div className="swap-leg-value-row">
                  <div className="swap-leg-quote" aria-live="polite">{quotingSwap ? 'Fetching quote…' : activeSwapRoute ? `${activeSwapRoute.outputAmountUi} ${activeSwapRoute.outputSymbol ?? outputAssetSymbol}` : '—'}</div>
                </div>
                <div className="swap-leg-meta muted">
                  <span>Estimated received</span>
                  <span>Balance: {outputAssetBalance}</span>
                </div>
              </div>
            </section>
          </div>

          <div className="swap-settings-row">
            <label className="swap-slippage-chip">
              <span>Slippage</span>
              <input
                value={swapSlippageBps}
                onChange={(event) => {
                  setSwapSlippageBps(event.target.value);
                  setSwapQuote(null);
                }}
                inputMode="numeric"
                aria-label="Slippage in basis points"
              />
              <span>bps</span>
            </label>
          </div>

          {wallet.selectedNetwork !== 'mainnet-beta' ? (
            <p className="warning-box">Native swaps are available only on mainnet-beta.</p>
          ) : null}
        </Card>

        {swapQuote ? (
          <Card title="Quote">
            <div className="stack">
              {swapQuote.routes.length > 1 ? (
                <div className="swap-route-picker">
                  {swapQuote.routes.map((route) => {
                    const active = route.id === (swapSelectedRouteId ?? swapQuote.selectedRouteId);
                    return (
                      <button
                        key={route.id}
                        type="button"
                        className={`swap-route-option ${active ? 'active' : ''}`.trim()}
                        onClick={() => setSwapSelectedRouteId(route.id)}
                      >
                        <div className="swap-route-option-copy">
                          <strong>{route.label}</strong>
                          <span>{route.routeLabels.length > 0 ? route.routeLabels.join(' -> ') : 'Jupiter route'}</span>
                        </div>
                        <div className="swap-route-option-meta">
                          <strong>{route.outputAmountUi}</strong>
                          <span>{route.priceImpactPct ?? 'Impact n/a'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <KeyValueRow label="Estimated output" value={`${activeSwapRoute?.outputAmountUi ?? '0'} ${outputAssetSymbol}`} />
              {activeSwapRoute?.minimumReceivedUi ? <KeyValueRow label="Minimum received" value={`${activeSwapRoute.minimumReceivedUi} ${activeSwapRoute.outputSymbol ?? outputAssetSymbol}`} /> : null}
              <KeyValueRow label="Slippage" value={`${swapQuote.slippageBps} bps`} />
              <KeyValueRow label="Price impact" value={activeSwapRoute?.priceImpactPct ?? 'Unavailable'} />
              <KeyValueRow
                label="Route"
                value={activeSwapRoute?.routeLabels.length ? activeSwapRoute.routeLabels.join(' -> ') : 'Jupiter route'}
              />
              {selectedChainValue === 'ethereum' ? (
                <p className="muted">Keep some ETH for network fees. Selling an ERC-20 token may require an approval transaction before the swap.</p>
              ) : null}
              {isLedgerSwap ? (
                <p className="muted">Connect and unlock your Ledger, open the Ethereum app, and approve the swap on the device. Token approvals require separate confirmation.</p>
              ) : !canUseUnlockedSigner ? (
                <label className="stack">
                  <span className="muted">Password</span>
                  <div className="send-input-shell send-input-shell-sign">
                    <Input
                      type="password"
                      value={swapPassword}
                      onChange={(event) => setSwapPassword(event.target.value)}
                      placeholder="Password required to sign"
                    />
                    {biometricSupported && activeWallet?.biometricEnabled ? (
                      <button
                        type="button"
                        className="biometric-inline-button"
                        onClick={() => void handleBiometricUnlockForSigning()}
                        aria-label="Unlock with device"
                        title="Unlock with device"
                        disabled={biometricUnlocking}
                      >
                        <Fingerprint size={16} />
                      </button>
                    ) : null}
                  </div>
                </label>
              ) : (
                <p className="muted">Wallet is already unlocked. You can sign the swap without re-entering your password.</p>
              )}
            </div>
          </Card>
        ) : null}

        {swapError ? <p className="danger-box" role="alert">{redactRpcDetails(swapError)}</p> : null}

        <div className="inline wrap-actions send-flow-actions">
          {swapQuote ? (
            <Button
              className="button-block"
              disabled={
                submittingSwap ||
                quotingSwap ||
                !activeSwapRoute ||
                wallet.selectedNetwork !== 'mainnet-beta' ||
                (!isLedgerSwap && !canUseUnlockedSigner && !swapPassword.trim())
              }
              onClick={() => void handleExecuteSwap()}
            >
              {submittingSwap ? isLedgerSwap ? 'Approve on Ledger / confirming…' : 'Confirming swap…' : isLedgerSwap ? 'Swap with Ledger' : 'Swap now'}
            </Button>
          ) : swapError ? (
            <Button
              className="button-block"
              disabled={
                quotingSwap ||
                wallet.selectedNetwork !== 'mainnet-beta' ||
                !selectedSwapInputAsset ||
                !swapAmount.trim() ||
                !effectiveSwapOutputMint ||
                effectiveSwapOutputMint.length < 32 ||
                !Number.isFinite(Number(swapSlippageBps))
              }
              onClick={() => void handleGetSwapQuote(Date.now())}
            >
              {quotingSwap ? 'Updating quote...' : 'Retry quote'}
            </Button>
          ) : (
            <Button
              className="button-block"
              disabled
            >
              {quotingSwap ? 'Updating quote...' : 'Quote updates automatically'}
            </Button>
          )}
        </div>
      </>
    );
  }

  function renderBridge() {
    const sourceChainOption = visibleChainOptions.find((option) => option.id === selectedChain) ?? visibleChainOptions[0];
    const destinationChainOption =
      visibleChainOptions.find((option) => option.id === bridgeDestinationChain) ?? bridgeDestinationChainOptions[0] ?? null;
    const stablecoin = bridgeAsset === 'USDC';
    const sourceToken = stablecoin ? assets.tokens.find(token => selectedChain === 'solana' ? token.mint === BRIDGE_USDC_ADDRESS[selectedChain] : token.mint.toLowerCase() === BRIDGE_USDC_ADDRESS[selectedChain]?.toLowerCase()) : undefined;
    const sourceSymbol = stablecoin ? 'USDC' : assets.nativeSymbol ?? LIFI_NATIVE_SYMBOL[selectedChain];
    const sourceName = stablecoin ? 'USD Coin' : assets.nativeName ?? sourceChainOption?.label ?? sourceSymbol;
    const bridgeSourceBalance = stablecoin ? `${sourceToken ? formatTokenAmount(sourceToken) : '0'} USDC` : homeBalance;
    const activeBridgeRoute =
      bridgeQuote?.routes.find((route) => route.id === bridgeSelectedRouteId) ??
      bridgeQuote?.routes[0] ??
      null;
    const bridgeCanExecute =
      activeBridgeRoute ? hasExecutableBridgeTransaction(activeBridgeRoute.quoteResponse, selectedChain) : false;
    const zcashBridgeAssetId = selectedChain === 'solana' ? 'sol' : selectedChain;

    if (
      bridgeDestinationChain === 'zcash' &&
      bridgeZcashReview &&
      bridgeRecipientValid &&
      bridgeDestinationAddress &&
      state?.activeAccount &&
      import.meta.env.VITE_HOUDINI_API_URL?.trim()
    ) {
      return (
        <HoudiniZcashBridgePanel
          endpoint={import.meta.env.VITE_HOUDINI_API_URL.trim()}
          owner={state.activeAccount.publicKey}
          asset={{ id: zcashBridgeAssetId, chain: selectedChain, symbol: sourceSymbol, native: true }}
          recipient={bridgeDestinationAddress}
          onBack={() => {
            setBridgeZcashReview(false);
          }}
          onFund={(asset, entry) => {
            openSend(asset.id);
            setRecipient(entry.order.depositAddress);
            setAmount(depositAmount(entry));
            setPassword('');
            setHoudiniDeposit({ entry, assetId: asset.id, owner: state.activeAccount!.publicKey });
          }}
        />
      );
    }

    if (isWatchOnlyWallet) {
      return (
        <Card title="Watch-only wallet">
          <p className="warning-box">This wallet can view assets and connect to dApps, but it cannot bridge or sign transactions.</p>
          <Button tone="secondary" onClick={() => setView('home')}>
            Back to wallet
          </Button>
        </Card>
      );
    }

    if (isSuiChain) {
      return (
        <Card title="Bridge">
          <p className="muted">Bridge source is coming soon for Sui wallets.</p>
          <Button tone="secondary" onClick={() => setView('home')}>
            Back to wallet
          </Button>
        </Card>
      );
    }

    if (bridgeDestinationChainOptions.length === 0) {
      return (
        <Card title="Bridge">
          <p className="warning-box">No supported bridge destinations are available for this source chain yet.</p>
          <Button tone="secondary" onClick={() => openExtensionPage('onboarding.html')}>
            Add another wallet
          </Button>
        </Card>
      );
    }

    if (submittingBridge) {
      return (
        <>
          <ActionStatusCard
            tone="warning"
            title="Submitting bridge"
            message="Grape is signing the source-chain transaction and handing it off to the bridge route. Keep this window open until it completes."
          />
          {bridgeError ? <p className="danger-box">{redactRpcDetails(bridgeError)}</p> : null}
        </>
      );
    }

    if (bridgeResult) {
      return (
        <>
          <ActionStatusCard tone="success" title="Bridge started" message="Your bridge transaction was submitted successfully. Final settlement can take a little longer across chains.">
            <div className="action-status-details">
              <KeyValueRow label="Signature" value={<span className="mono transfer-signature">{bridgeResult.signature}</span>} />
              <KeyValueRow label="From" value={`${bridgeResult.fromAmountUi} ${bridgeResult.fromSymbol}`} />
              <KeyValueRow label="To" value={`${bridgeResult.toAmountUi} ${bridgeResult.toSymbol}`} />
              <KeyValueRow label="Destination" value={<span className="mono">{formatAddress(bridgeResult.destinationAddress)}</span>} />
            </div>
            <div className="inline wrap-actions action-status-actions">
              <Button
                tone="secondary"
                onClick={() => {
                  setBridgeResult(null);
                  setBridgeQuote(null);
                  setBridgeAmount('');
                }}
              >
                Bridge again
              </Button>
              <Button onClick={() => setView('home')}>Done</Button>
            </div>
          </ActionStatusCard>
          {bridgeError ? <p className="danger-box">{redactRpcDetails(bridgeError)}</p> : null}
        </>
      );
    }

    return (
      <>
        <Card className="swap-flow-card bridge-flow-card">
          <div className="send-flow-header">
            <button type="button" className="send-back-button" onClick={() => setView('home')} aria-label="Back to wallet">
              <ArrowLeft size={20} />
            </button>
            <h2>Bridge</h2>
          </div>

          <label className="stack"><span className="send-field-label">Asset to bridge</span><select aria-label="Bridge asset" value={bridgeAsset} disabled={submittingBridge} onChange={event => { bridgeQuoteRequestRef.current = 0; setBridgeAsset(event.target.value as BridgeAsset); setBridgeAmount(''); setBridgeQuote(null); setBridgeResult(null); }}><option value="native">{assets.nativeSymbol ?? LIFI_NATIVE_SYMBOL[selectedChain]} → destination native coin</option>{BRIDGE_USDC_ADDRESS[selectedChain] ? <option value="USDC">USDC → USDC</option> : null}</select></label>
          {stablecoin ? <p className="muted">Send USDC and receive Circle-issued USDC on the destination chain. Keep {LIFI_NATIVE_SYMBOL[selectedChain]} in your wallet for network fees.{selectedChain === 'ethereum' || selectedChain === 'monad' ? ' If needed, confirming also approves the quoted USDC amount before bridging.' : ''}</p> : null}
          <div className="swap-flow-shell bridge-flow-shell">
            <section className="swap-leg">
              <div className="swap-leg-header">
                <span className="send-field-label">From</span>
                <span className="bridge-source-balance">{privacyMode ? 'Balance hidden' : `Available ${bridgeSourceBalance}`}</span>
              </div>
              <div className="swap-leg-main">
                <div className="send-select-shell swap-select-shell bridge-source-shell">
                  <AssetPickerOptionRow
                    option={{
                      id: selectedChain,
                      name: sourceName,
                      symbol: sourceSymbol,
                      balance: privacyMode ? '***' : bridgeSourceBalance,
                      logoUri: stablecoin ? sourceToken?.logoUri : assets.nativeLogoUri,
                      sol: !stablecoin && isSolanaChain
                    }}
                    privacyMode={privacyMode}
                  />
                </div>
                <div className="swap-leg-value-row">
                  <input
                    className="swap-leg-amount"
                    value={bridgeAmount}
                    onChange={(event) => {
                      setBridgeAmount(event.target.value);
                      setBridgeQuote(null);
                      setBridgeResult(null);
                    }}
                    placeholder="0"
                    inputMode="decimal"
                    aria-label="Bridge amount"
                  />
                </div>
              </div>
            </section>

            <button type="button" className="swap-flip-button bridge-center-pill" aria-label="Bridge direction" disabled>
              <ArrowDown size={18} />
            </button>

            <section className="swap-leg">
              <div className="swap-leg-header">
                <span className="send-field-label">{stablecoin ? 'To · USDC' : 'To'}</span>
              </div>

              <div className="bridge-destination-grid">
                <DropdownMenu.Root open={bridgeChainPickerOpen} onOpenChange={setBridgeChainPickerOpen}>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className={`send-select-shell send-select-button bridge-select-shell ${bridgeChainPickerOpen ? 'open' : ''}`.trim()}
                      aria-label="Select destination chain"
                    >
                      <div className="bridge-select-copy">
                        {destinationChainOption ? <ChainLogoBadge chain={destinationChainOption.id} /> : null}
                        <div className="bridge-select-text">
                          <strong>{destinationChainOption?.label ?? 'Select chain'}</strong>
                          <span className="muted">Destination chain</span>
                        </div>
                      </div>
                      <ChevronDown className="send-select-chevron" size={18} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content className="popup-menu-content chain-selector-menu" sideOffset={8} align="start">
                      <div className="popup-menu-section">Bridge destination</div>
                      {bridgeDestinationChainOptions.map((option) => (
                        <DropdownMenu.Item
                          key={option.id}
                          className={`wallet-menu-action ${bridgeDestinationChain === option.id ? 'active' : ''}`.trim()}
                          onSelect={() => {
                            setBridgeDestinationChain(option.id);
                            setBridgeDestinationWalletId('');
                            setBridgeQuote(null);
                            setBridgeResult(null);
                          }}
                        >
                          <span className="wallet-menu-action-copy">
                            <ChainLogoBadge chain={option.id} />
                            <span>{option.label}</span>
                          </span>
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>

                <DropdownMenu.Root open={bridgeWalletPickerOpen} onOpenChange={setBridgeWalletPickerOpen}>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className={`send-select-shell send-select-button bridge-select-shell ${bridgeWalletPickerOpen ? 'open' : ''}`.trim()}
                      aria-label="Select destination wallet"
                    >
                      <div className="bridge-select-copy">
                        <span className="wallet-source-badge created" aria-hidden="true">
                          {selectedBridgeDestinationWallet ? selectedBridgeDestinationWallet.name.slice(0, 1).toUpperCase() : '?'}
                        </span>
                        <div className="bridge-select-text">
                          <strong>{bridgeUsesExternalAddress ? 'Other wallet' : selectedBridgeDestinationWallet?.name ?? 'Select wallet'}</strong>
                          <span className="mono muted">{formatAddress(bridgeDestinationAddress ?? undefined)}</span>
                        </div>
                      </div>
                      <ChevronDown className="send-select-chevron" size={18} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content className="popup-menu-content" sideOffset={8} align="start">
                      <div className="popup-menu-section">Destination wallet</div>
                      <DropdownMenu.Item className="wallet-menu-action" onSelect={() => { setBridgeDestinationWalletId('external'); setBridgeWalletPickerOpen(false); setBridgeQuote(null); }}>Enter another address</DropdownMenu.Item>
                      <div className="wallet-menu-list">
                        {bridgeDestinationWallets.map((walletEntry) => {
                          const account =
                            walletEntry.accounts.find((candidate) => candidate.id === walletEntry.selectedAccountId) ??
                            walletEntry.accounts[0];
                          return (
                            <button
                              key={walletEntry.id}
                              type="button"
                              className={`wallet-menu-item ${selectedBridgeDestinationWallet?.id === walletEntry.id ? 'active' : ''}`.trim()}
                              onClick={() => {
                                setBridgeDestinationWalletId(walletEntry.id);
                                setBridgeWalletPickerOpen(false);
                                setBridgeQuote(null);
                                setBridgeResult(null);
                              }}
                            >
                              <div className="wallet-menu-copy">
                                <div className="wallet-menu-heading">
                                  <strong>{walletEntry.name}</strong>
                                  {destinationChainOption ? <ChainLogoBadge chain={destinationChainOption.id} className="wallet-chain-badge" /> : null}
                                </div>
                                <div className="mono muted">{formatAddress(account?.publicKey)}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>

              {bridgeUsesExternalAddress ? (
                <label className="bridge-recipient-field">
                  <span className="muted">Recipient address</span>
                  <input aria-label="Bridge recipient address" value={bridgeExternalAddress} placeholder={`Paste a ${destinationChainOption?.label ?? ''} address`} spellCheck={false} autoComplete="off" onChange={(event) => { bridgeQuoteRequestRef.current = 0; setBridgeExternalAddress(event.target.value); setBridgeQuote(null); }} />
                  {bridgeExternalAddress.trim() && !bridgeRecipientValid ? <span className="danger-text">Enter a valid address for this chain.</span> : null}
                </label>
              ) : null}
              {bridgeDestinationAddress ? (
                <div className="bridge-destination-preview">
                  <span className="muted">Destination address</span>
                  <span className="mono">{bridgeDestinationAddress}</span>
                </div>
              ) : null}
            </section>
          </div>
        </Card>

        {bridgeDestinationChain === 'zcash' ? (
          <Card title="Zcash recipient">
            <p className="muted">Review exchange quotes for this recipient on Zcash.</p>
            <Button disabled={!bridgeRecipientValid} onClick={() => setBridgeZcashReview(true)}>Continue to Zcash quotes</Button>
          </Card>
        ) : <Card title="Quote">
          {bridgeError ? <p className="danger-box">{redactRpcDetails(bridgeError)}</p> : null}
          {quotingBridge ? (
            <p className="muted">Fetching the best route…</p>
          ) : bridgeQuote ? (
            <div className="stack bridge-quote-stack">
              {bridgeQuote.routes.length > 1 ? (
                <div className="swap-route-picker">
                  {bridgeQuote.routes.map((route) => {
                    const active = route.id === (bridgeSelectedRouteId ?? bridgeQuote.selectedRouteId);
                    return (
                      <button
                        key={route.id}
                        type="button"
                        className={`swap-route-option ${active ? 'active' : ''}`.trim()}
                        onClick={() => setBridgeSelectedRouteId(route.id)}
                      >
                        <div className="swap-route-option-copy">
                          <strong>{route.label}</strong>
                          <span>{route.routeLabels.length > 0 ? route.routeLabels.join(' → ') : 'Bridge route'}</span>
                        </div>
                        <div className="swap-route-option-meta">
                          <strong>{route.toAmountUi}</strong>
                          <span>{route.feeUsd ? `$${route.feeUsd}` : 'Fee n/a'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <div className="bridge-quote-grid">
                <KeyValueRow label="You send" value={`${activeBridgeRoute?.fromAmountUi ?? '0'} ${activeBridgeRoute?.fromSymbol ?? sourceSymbol}`} />
                <KeyValueRow label="You receive" value={`${activeBridgeRoute?.toAmountUi ?? '0'} ${activeBridgeRoute?.toSymbol ?? sourceSymbol}`} />
                <KeyValueRow
                  label="Minimum received"
                  value={
                    activeBridgeRoute?.minimumReceivedUi
                      ? `${activeBridgeRoute.minimumReceivedUi} ${activeBridgeRoute.toSymbol}`
                      : 'Unavailable'
                  }
                />
                <KeyValueRow label="Estimated fees" value={activeBridgeRoute?.feeUsd ? `$${activeBridgeRoute.feeUsd}` : 'Unavailable'} />
              </div>
              <KeyValueRow label="Destination" value={`${destinationChainOption?.label ?? bridgeDestinationChain} · ${bridgeUsesExternalAddress ? formatAddress(bridgeDestinationAddress) : selectedBridgeDestinationWallet?.name ?? 'Wallet'}`} />
              <KeyValueRow
                label="Route"
                value={activeBridgeRoute?.routeLabels.length ? activeBridgeRoute.routeLabels.join(' → ') : 'Bridge route'}
              />
              {!bridgeCanExecute ? <p className="warning-box">This quoted route is not directly executable in Grape yet. Try a different destination or amount.</p> : null}
            </div>
          ) : (
            <p className="muted">
              Enter an amount and choose a destination wallet. Grape will fetch a route automatically.
            </p>
          )}

          {!canUseUnlockedSigner ? (
            <label className="stack">
              <span className="muted">Password</span>
              <div className="send-input-shell send-input-shell-sign">
                <Input
                  type="password"
                  value={bridgePassword}
                  onChange={(event) => setBridgePassword(event.target.value)}
                  placeholder="Password required to sign"
                  className="send-sign-input"
                />
                {biometricSupported && activeWallet?.biometricEnabled ? (
                  <button
                    type="button"
                    className="biometric-inline-button"
                    aria-label="Unlock with device"
                    title="Unlock with device"
                    onClick={() => void handleBiometricUnlockInline()}
                    disabled={biometricUnlocking}
                  >
                    <Fingerprint size={16} />
                  </button>
                ) : null}
              </div>
            </label>
          ) : null}

          <div className="inline wrap-actions action-status-actions">
            <Button tone="secondary" onClick={() => void handleGetBridgeQuote()} disabled={quotingBridge || !bridgeRecipientValid || !bridgeAmount.trim() || !bridgeDestinationChain}>
              {quotingBridge ? 'Quoting...' : 'Refresh quote'}
            </Button>
            <Button
              onClick={() => void handleExecuteBridge()}
              disabled={
                !bridgeQuote ||
                !bridgeCanExecute ||
                !bridgeRecipientValid ||
                submittingBridge ||
                quotingBridge ||
                (!canUseUnlockedSigner && !bridgePassword.trim())
              }
            >
              Bridge now
            </Button>
          </div>
        </Card>}
      </>
    );
  }

  return (
    <PageShell
      eyebrow={view === 'home' || view === 'asset' || view === 'send' || view === 'bridge' ? null : undefined}
      title={
        view === 'home'
          ? ''
          : view === 'discover'
            ? 'Discover'
          : view === 'send'
            ? ''
            : view === 'receive'
              ? 'Receive'
              : view === 'swap'
                ? 'Swap'
                : view === 'bridge'
                  ? ''
                : view === 'asset'
                  ? ''
                  : view === 'approval'
                    ? 'Review request'
                  : view === 'security'
                    ? (isPopupSurface ? 'Security' : 'Tools')
                    : view === 'reclaim-rent'
                      ? 'Reclaim rent'
                    : 'Settings'
      }
      subtitle={
        view === 'home'
          ? undefined
          : view === 'discover'
            ? undefined
          : view === 'send'
            ? undefined
            : view === 'receive'
              ? 'Share your wallet address safely.'
              : view === 'swap'
                ? 'Get a Jupiter quote and swap from your wallet.'
                : view === 'bridge'
                  ? undefined
                : view === 'asset'
                  ? undefined
                  : view === 'approval'
                    ? 'Approve or reject this request from the currently open wallet surface.'
                  : view === 'security'
                    ? 'Check delegates and run containment actions.'
                    : view === 'reclaim-rent'
                      ? 'Recover SOL held by empty token accounts.'
                    : 'Manage your wallet and connections.'
      }
      actions={view === 'home' || view === 'send' || view === 'bridge' ? undefined : <div className="inline popup-actions">{isPopupSurface ? <button type="button" className="mini-icon-button subtle" onClick={() => void handleOpenInTab()} aria-label="Expand wallet" title="Expand wallet"><Maximize2 size={18} /></button> : null}{renderWalletMenu()}</div>}
    >
      {view === 'home' ? renderSuiNotice(true) : null}
      {view === 'home' ? renderHome() : null}
      {view === 'discover' ? renderDiscover() : null}
      {view === 'send' ? renderSend() : null}
      {view === 'receive' ? renderReceive() : null}
      {view === 'asset' ? renderAsset() : null}
      {view === 'approval' ? renderApproval() : null}
      {view === 'security' ? renderSecurity() : null}
      {view === 'reclaim-rent' ? renderReclaimRent() : null}
      {view === 'swap' ? <div className="standalone-swap"><button type="button" className="workspace-back" disabled={submittingSwap} onClick={() => setView(assetDetails ? 'asset' : 'home')}><ArrowLeft size={18} /> {assetDetails ? 'Back to token' : 'Back to wallet'}</button>{renderSwap()}</div> : null}
      {view === 'bridge' ? renderBridge() : null}
      {view === 'settings' ? renderSettings() : null}
      {surfaceError && view !== 'send' ? <p className="danger-box">{redactRpcDetails(surfaceError)}</p> : null}

      <nav className="bottom-nav" aria-label="Wallet navigation" onClick={scrollPageToTop}>
        <div className="desktop-nav-brand" aria-hidden="true"><img src="/icons/grape_logo_white.svg" alt="" /><span>Grape</span></div>
        <button
          type="button"
          className={`bottom-nav-item ${view === 'home' ? 'active' : ''} ${view === 'home' && homeTab !== 'tokens' && homeTab !== 'rebalance' ? 'desktop-overview-inactive' : ''}`.trim()}
          onClick={() => { setHomeTab('tokens'); setView('home'); }}
          aria-current={view === 'home' && (!wideWallet || homeTab === 'tokens' || homeTab === 'rebalance') ? 'page' : undefined}
          aria-label="Home"
          title="Home"
        >
          <Home size={20} /><span className="desktop-nav-label">Overview</span>
        </button>
        {isSolanaChain ? <button type="button" className={`bottom-nav-item desktop-tools-nav ${view === 'security' || view === 'reclaim-rent' ? 'active' : ''}`} onClick={() => setView('security')} aria-current={view === 'security' || view === 'reclaim-rent' ? 'page' : undefined} aria-label="Tools" title="Tools"><ShieldAlert size={20} /><span className="desktop-nav-label">Tools</span></button> : null}
        <div className="desktop-dashboard-navigation">
          <span className="dashboard-eyebrow">Your wallet</span>
          {([
            { tab: 'activity', label: 'Activity', icon: <Clock3 size={20} /> },
            ...(isSolanaChain ? [
              { tab: 'community', label: 'Community', icon: <Globe2 size={20} /> },
              { tab: 'governance', label: 'Governance', icon: <Landmark size={20} /> },
              { tab: 'staking', label: 'Staking', icon: <ArrowUpRight size={20} /> },
              { tab: 'collectibles', label: 'NFTs', icon: <QrCode size={20} /> }
            ] : [])
          ] as { tab: HomeTab; label: string; icon: ReactNode }[]).map((entry) => (
            <button type="button" key={entry.tab} aria-label={entry.label} className={`bottom-nav-item ${view === 'home' && homeTab === entry.tab ? 'active' : ''}`} aria-current={wideWallet && view === 'home' && homeTab === entry.tab ? 'page' : undefined} title={entry.label} onClick={() => { setHomeTab(entry.tab); setView('home'); }}>{entry.icon}<span className="desktop-nav-label">{entry.label}</span></button>
          ))}
          <span className="dashboard-eyebrow">Explore</span>
        </div>
        <button
          type="button"
          className={`bottom-nav-item ${view === 'discover' ? 'active' : ''}`.trim()}
          onClick={() => setView('discover')}
          aria-current={view === 'discover' ? 'page' : undefined}
          aria-label="Discover dApps"
          title="Discover dApps"
        >
          <Globe2 size={20} /><span className="desktop-nav-label">Discover</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item ${view === 'settings' ? 'active' : ''}`.trim()}
          onClick={() => setView('settings')}
          aria-current={view === 'settings' ? 'page' : undefined}
          aria-label="Settings"
          title="Settings"
        >
          <Settings size={20} /><span className="desktop-nav-label">Settings</span>
        </button>
      </nav>
    </PageShell>
  );
}

function mountWalletSurface() {
  const isWidePopupDocument = document.body.dataset.page === 'popup' && window.innerWidth > 600;
  if (isWidePopupDocument) {
    window.location.replace(chrome.runtime.getURL(`wallet.html${window.location.search}`));
    return;
  }

  mountPage(<PopupPage />);
}

mountWalletSurface();
