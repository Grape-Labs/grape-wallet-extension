import { createMobileFoxService, type MobileFoxRequest } from './src/foxActions';
import { submitMobileFoxAction } from './src/wallet';
import { WalletResetLink } from './src/WalletResetLink';
import { resetMobileWalletState } from './src/wallet';
import { bridgeToken, BRIDGE_USDC_ADDRESS, defaultBridgeDestination, validateBridgeQuoteSelection, type BridgeAsset } from '@grape/core';
import { NativePrivateBalanceGuide } from './src/NativePrivateBalanceGuide';
import { NativeSettingsWorkspace, SettingsPanelGrid, MobileSettingsPanel, SettingsQrFrame } from './src/NativeSettingsWorkspace';
import { settingsCategoryForSection, type MobileSettingsCategory } from './src/settingsLayout';
import { MobilePrivateBalance } from './src/MobilePrivateBalance';
import { privateWalletKey } from './src/solanaPrivacy';
import { approvalAuthenticationMethod, approvalWarningCopy, UNAVAILABLE_BALANCE_PREVIEW } from '@grape/core';
import { PortfolioSectionTabs, type PortfolioSection } from './src/PortfolioSectionTabs';
import { NftsScreen } from './src/NftsScreen';
import { StakingScreen, type MobileStakeNotice } from './src/StakingScreen';
import { createMobileStakingService, type MobileStakeRequest } from './src/solanaStaking';
import { redactRpcDetails } from '@grape/core';
import { getWalletLayout } from './src/walletLayout';
import { TabletWalletSidebar, PortfolioHeaderLayout, tabletLayoutStyles } from './src/TabletWalletLayout';
import { getSwapShortcutAmount } from './src/swapShortcut';
import { normalizeDecimalSeparator, sanitizeDecimalInput, normalizeDecimalInputForSubmit } from './src/amountInput';
import { BottomSheetModalProvider, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView, ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { SelectionSheet, SheetSearchInput } from './src/SelectionSheet';
import { GrapeStartupMark } from './src/GrapeStartupMark';
import { rememberPickerSelection, prioritizeRecent, parsePickerRecents, type PickerRecents } from './src/pickerRecents';
import { createDeferredWalletNavigation } from './src/walletNavigationPolicy';
import { createNavigationContainerRef, StackActions } from '@react-navigation/native';
import { NativeWalletNavigation, isWalletTab, type WalletStack, type WalletRoute } from './src/NativeWalletNavigation';
import { createDraftWriteQueue, parseSendDraft, sendDraftKey, serializeSendDraft, type SendDraft } from './src/sendDraft';
import { activityStatusLabel } from './src/activityDetails';
import { createReviewConfirmation, type TransactionReview } from './src/transactionReview';
import { fetchSubmissionStatus, recordSubmission } from './src/submissionTracking';
import { normalizeDiscoverUrlInput } from './src/discoverNavigation';
import { openDiscoverExternally } from './src/discoverExternal';
import { getExactSendRatio } from './src/sendAmount';
import { ZCASH_DISCOVER_APPS, ZCASH_DISCOVER_NOTE } from '@grape/core';
import { isValidBridgeRecipient } from '@grape/core';
import { SendPrivacyPicker } from './src/SendPrivacyPicker';
import { HoudiniSwapPanel } from './src/HoudiniSwapPanel';
import { depositAmount, depositProblem, recordHoudiniDeposit, type HoudiniOrder } from '../../packages/houdini/src/client';
import { hasPositiveGovernancePower, compareGovernancePower } from '../../packages/solana/src/governancePower';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import bs58 from 'bs58';
import { Buffer } from 'buffer';
import { Connection, PublicKey } from '@solana/web3.js';
import {
  initializeMWAEventListener,
  initializeMobileWalletAdapterSession,
  MWARequestFailReason,
  MWARequestType,
  MWASessionEventType,
  resolve as resolveMWARequest,
  type MWARequest,
  type MWASessionEvent,
  type MobileWalletAdapterConfig
} from '@solana-mobile/mobile-wallet-adapter-walletlib';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import * as LocalAuthentication from 'expo-local-authentication';
import { deleteItemAsync as deleteSecureItem, getItemAsync as getSecureItem, setItemAsync as setSecureItem } from 'expo-secure-store';
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import WebView from 'react-native-webview';
import type { WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import {
  AccessibilityInfo,
  findNodeHandle,
  AppState,
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Easing,
  Image,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  Dimensions,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Polygon, Polyline, RadialGradient as SvgRadialGradient, Rect, Stop, SvgUri, Text as SvgText } from 'react-native-svg';
import {
  Button as PaperButton,
  Checkbox,
  MD3DarkTheme,
  Modal as PaperModal,
  Portal,
  Provider as PaperProvider,
  SegmentedButtons,
  TextInput as PaperTextInput
} from 'react-native-paper';

import { DEFAULT_CUSTOM_THEME, DEFAULT_THEME, parseDeviceLinkPayloadText, type CustomThemeConfig, type GrapeTheme } from '@grape/core';
import { chains, getMobileTheme, mobileThemes, type MobileThemePalette } from './src/theme';
import {
  addWalletSet,
  addMobileLedgerWallets,
  addPrivateKeyWallet,
  burnMobileSolanaToken,
  closeMobileSolanaTokenAccount,
  createBridgeActivity,
  createSwapActivity,
  createEmptyMobileWalletState,
  createSendActivity,
  createWalletMnemonic,
  createPrivateKeyWallet,
  createMobileLedgerWalletState,
  createWalletSet,
  castWalletGovernanceVote,
  createMobileDeviceLinkSession,
  executeWalletBridge,
  prepareWalletRoute,
  getRouteNativeAmount,
  getWalletSwapMaximum,
  getWalletSwapBalance,
  getWalletBridgeMaximum,
  getZcashSubmissionStatus,
  type PreparedMobileRoute,
  executeWalletSwap,
  exportMobileWalletPrivateKey,
  importMobileDeviceLink,
  signAndSendMobileSolanaProviderTransaction,
  signMobileSolanaProviderMessage,
  signMobileSolanaProviderTransaction,
  signMobileSolanaProviderTransactions,
  type MobileActivity,
  type MobileAsset,
  type MobileDerivedAccountCandidate,
  type MobileDeviceLinkSession,
  type MobileSwapQuote,
  type MobileWallet,
  type MobileWalletState,
  getSelectedWallet,
  getWalletBridgeQuote,
  getWalletSwapQuote,
  isValidMnemonic,
  loadMobileWalletState,
  loadWalletReputation,
  loadWalletVerification,
  loadWalletGovernance,
  removeMobileWallet,
  loadWalletActivity,
  loadMobileTokenActivity,
  scanMobileMnemonicAccounts,
  loadWalletAssets,
  loadWalletAssetsFast,
  loadMobileMonadTokenAsset,
  MOBILE_WALLET_PASSCODE_LENGTH,
  persistMobileWalletState,
  sendWalletAsset,
  submitMobileStake,
  estimateWalletSend,
  updateTrackedGovernanceDaos,
  updateTrackedReputationSpaces,
  updateTrackedVerificationSpaces,
  updateMobileWalletLabel,
  unlockMobileWalletState,
  validateMobileWalletCredential
} from './src/wallet';
import type { MobileBridgeQuoteSummary, MobileJupiterToken } from './src/config';
import {
  fetchMobileJupiterPrices,
  fetchMobileSolanaTokenMarket,
  fetchMobileJupiterStocks,
  getMobileSolanaRpcUrl,
  getMobilePrivacyRpcUrl,
  getMobileEthereumRpcUrl,
  getMobileMonadRpcUrl,
  getMobileSupportedBridgeDestinations,
  MOBILE_JUPITER_SOL_MINT,
  setMobileSolanaCustomRpcUrl,
  searchMobileLifiTokens,
  searchMobileJupiterTokens
} from './src/config';
import type { MobileTokenMarketData, MobileTokenPriceHistoryPoint } from './src/config';
import type { MobileLedgerAccount, MobileLedgerDevice } from './src/ledger';
import type {
  MobileGovernanceEligibleDao,
  MobileGovernanceResponse,
  MobileGovernanceVoteResponse
} from './src/governance';
import { scanMobileGovernanceDaoEligibility } from './src/governance';
import type { MobileReputationResponse } from './src/reputation';
import type { MobileVerificationResponse } from './src/verification';
import {
  createMobileDeterministicPasskeyWalletSetup,
  getMobileDeterministicPasskeyWalletSupportStatus,
  getMobileDeterministicPasskeyWalletUnavailableMessage,
  getMobileDeterministicPasskeyWalletPassword
} from './src/passkeys';
import { entropyToWalletMnemonic, type WalletMnemonicLength } from '../../packages/solana/src/mnemonic';
import { inspectTransaction, type TransactionSummary } from '../../packages/solana/src/transactions';

const APP_VERSION = Constants.expoConfig?.version ?? 'unknown';
const LEDGER_ACCOUNT_SCAN_BATCH_SIZE = 10;
const SOLANA_TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const SOLANA_TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');
const SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const MWA_CONFIG: MobileWalletAdapterConfig = {
  maxTransactionsPerSigningRequest: 10,
  maxMessagesPerSigningRequest: 10,
  supportedTransactionVersions: ['legacy', 0],
  noConnectionWarningTimeoutMs: 3_000,
  optionalFeatures: ['solana:signTransactions']
};
const THEME_BACKGROUND_ASSETS: Partial<Record<GrapeTheme, number>> = {
  grape: require('./assets/bg_grape_dark.png'),
  comic: require('./assets/bg_comic.png'),
  matrix: require('./assets/bg_matrix.png'),
  tron: require('./assets/bg_tron.png'),
  apple: require('./assets/bg_glass.png'),
  'liquid-chrome': require('./assets/bg_chrome.png')
};

type Screen = 'loading' | 'setup' | 'locked' | 'ready';
type SetupMode = 'create' | 'passkey' | 'import';
type SetupStep = 'choose' | 'details';
type PasskeyRecoveryMode = 'passkey-phrase' | 'passkey-only' | 'trusted-recovery';
type ImportKind = 'mnemonic' | 'private-key' | 'restore' | 'ledger';
type MainTab = 'nfts' | 'staking' | 'home' | 'receive' | 'discover' | 'governance' | 'activity' | 'settings';

type DiscoverProviderRequest = {
  id: string;
  method: 'connect' | 'disconnect' | 'signMessage' | 'signTransaction' | 'signAllTransactions' | 'signAndSendTransaction' | 'sendTransaction'
    | 'zcash_requestAccounts' | 'zcash_getAccounts' | 'zcash_getAddresses' | 'zcash_getBalance' | 'zcash_sendTransaction' | 'zcash_disconnect';
  origin?: {
    origin?: string;
    href?: string;
    title?: string;
  };
  params?: Record<string, unknown>;
};

type DiscoverApproval = {
  request: DiscoverProviderRequest;
  origin: string;
  originHost: string;
  rememberOrigin: boolean;
};

type DiscoverBookmark = {
  url: string;
  title: string;
  iconUrl: string;
};

type DiscoverTab = {
  id: string;
  url: string;
  title: string;
};

type MobileRebalanceLeg = {
  id: string;
  side: 'sell' | 'buy';
  asset: MobileAsset;
  inputAsset: MobileAsset;
  outputAsset: MobileAsset;
  amount: string;
  valueUsd: number;
  currentValueUsd: number;
  targetValueUsd: number;
  targetWeightPct: number;
  reason: string;
};

const WALLET_FAQ = [
  { question: 'Which networks does Grape support?', answer: 'Grape can manage Solana, Sui, Monad, and Ethereum wallets. Available actions vary by chain, so the wallet only shows tools and Discover recommendations that apply to the selected network.' },
  { question: 'How do swaps and bridges work?', answer: 'Solana swaps use Jupiter routing. Cross-chain routes use LI.FI where supported. Always review the input token, output token, minimum received, price impact, fees, and destination chain before signing.' },
  { question: 'What is the portfolio rebalancer?', answer: 'The optional Solana rebalancer plans multiple Jupiter swaps around target allocations. Each swap is independent, so a partial rebalance is possible if a later transaction fails.' },
  { question: 'What can I do in Discover?', answer: 'Discover provides chain-specific dApp recommendations, search, bookmarks, recent sites, and browser tabs. Selecting another wallet chain changes the directory. Mobile wallet injection is currently limited to supported Solana dApps; other chain sites remain available for browsing.' },
  { question: 'Does Grape support Saga and Seeker dApps?', answer: 'Yes on Android. Grape supports the Solana Mobile Wallet Adapter flow used by Saga, Seeker, and other Android devices. A native dApp can open Grape to connect, sign messages, sign transactions, or sign and send transactions with an explicit approval.' },
  { question: 'What should I check on an approval?', answer: 'Confirm the requesting site, network, assets sent and received, USD estimates, fees, and warnings. Simulation and price data are estimates, and an unknown program warning deserves extra care.' },
  { question: 'Why is a token price or 24-hour change missing?', answer: 'Market values appear only when Grape can match an asset to reliable pricing data. Unpriced assets still show their balance and identifier instead of a potentially misleading estimate.' },
  { question: 'What are Burn and Reclaim rent?', answer: 'Burn permanently destroys the selected token amount. Reclaim rent closes eligible empty Solana token accounts and returns their rent deposit. Grape adds stronger warnings when a token has known value and verifies closing eligibility again before submission.' },
  { question: 'How do governance, verification, and reputation work?', answer: 'For Solana wallets, Grape can detect governance participation, track proposals and voting power, and surface configured Grape Verification and OG Reputation spaces. Some DAOs with custom voter-weight plugins may require protocol-specific support.' },
  { question: 'How are my wallet and recovery data protected?', answer: 'Wallet secrets are encrypted on the device. Biometrics can unlock the local session when enabled, while your recovery phrase, private key, passkey recovery, or Ledger remains the authority for recovery and signing. Never share recovery material or pairing codes.' },
  { question: 'Can I use my own RPC?', answer: 'Yes. Custom RPC settings let you replace the default endpoint for a network. RPC providers can observe wallet addresses and requests, so only use a provider you trust and never paste secret keys into an RPC field.' }
] as const;

const GRAPE_DISCOVER_DEFAULT_URL = '';
const OG_REPUTATION_DISCOVERY_URL = 'https://vine.governance.so';
const MOBILE_SWAP_SLIPPAGE_BPS = 50;
const MOBILE_REBALANCE_STABLE_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const MOBILE_POPULAR_SWAP_SYMBOLS = ['USDC', 'USDT', 'SOL', 'JUP', 'BONK'] as const;
const PASSKEY_WALLET_CREATION_ENABLED = false;
const MOBILE_WALLET_VALUE_CACHE_KEY = 'grape:wallet-value-cache:v1';
const MOBILE_WALLET_VALUE_CACHE_TTL_MS = 5 * 60 * 1000;
const MOBILE_DISCOVER_BOOKMARKS_KEY = 'grape:discover-bookmarks:v1';
const MOBILE_DISCOVER_TABS_KEY = 'grape:discover-tabs:v1';
const MOBILE_SOLANA_RPC_STORAGE_KEY = 'grape.solana-rpc.v1';

function mobileJupiterTokenToAsset(
  token: MobileJupiterToken,
  priceUsd: number | null = token.usdPrice ?? null
): MobileAsset {
  const stock = token.tags?.includes('stocks') || token.tags?.includes('xstocks');
  const stablecoin = token.id === MOBILE_REBALANCE_STABLE_MINT || ['USDC', 'USDT'].includes(token.symbol.toUpperCase());
  return {
    id: `jupiter:${token.id}`,
    name: token.name || token.symbol,
    symbol: token.symbol,
    amountLabel: 'Not owned',
    amountUi: 0,
    valueLabel: priceUsd && priceUsd > 0 ? `$${priceUsd.toLocaleString(undefined, { maximumFractionDigits: 4 })} price` : '',
    priceUsd,
    priceChange24h: null,
    logoUri: token.logoURI,
    chain: 'solana',
    address: token.id,
    decimals: token.decimals,
    description: stock ? 'Tokenized stock · Jupiter' : 'Jupiter token',
    tokenType: token.id === MOBILE_JUPITER_SOL_MINT ? 'native' : 'spl',
    programId: token.tokenProgram,
    assetClass: stock ? 'stock' : stablecoin ? 'stablecoin' : 'crypto'
  };
}

function parseMobileUsdLabel(value: string | undefined) {
  if (!value) return 0;
  const parsed = Number(value.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getMobileAssetPriceUsd(asset: MobileAsset) {
  if (typeof asset.priceUsd === 'number' && Number.isFinite(asset.priceUsd) && asset.priceUsd >= 0) {
    return asset.priceUsd;
  }
  const labeled = parseMobileUsdLabel(asset.valueLabel);
  if (asset.valueLabel.includes('price')) return labeled;
  return asset.amountUi && asset.amountUi > 0 ? labeled / asset.amountUi : 0;
}

function formatMobileUnitPrice(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return value.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value >= 1 ? 2 : value >= 0.01 ? 4 : 6,
    maximumFractionDigits: value >= 1 ? 2 : value >= 0.01 ? 4 : 8
  });
}

function formatMobilePriceChange(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function formatMobileCompactUsd(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '--';
  const absoluteValue = Math.abs(value);
  const units = [
    { threshold: 1_000_000_000_000, suffix: 'T' },
    { threshold: 1_000_000_000, suffix: 'B' },
    { threshold: 1_000_000, suffix: 'M' },
    { threshold: 1_000, suffix: 'K' }
  ];
  const unit = units.find((candidate) => absoluteValue >= candidate.threshold);
  if (!unit) return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const compactValue = value / unit.threshold;
  return `$${compactValue.toFixed(1).replace(/\.0$/, '')}${unit.suffix}`;
}

function formatApprovalUsd(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value >= 100 ? 0 : 2,
    maximumFractionDigits: value >= 100 ? 0 : value >= 0.01 ? 2 : 8
  }).format(value);
}

function formatApprovalFeeSol(lamports: number) {
  return `${(lamports / 1_000_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 9
  })} SOL`;
}

function deriveMobileAssociatedTokenAddresses(owner: string, mint?: string) {
  if (!mint) return [];
  try {
    const ownerKey = new PublicKey(owner);
    const mintKey = new PublicKey(mint);
    return [SOLANA_TOKEN_PROGRAM_ID, SOLANA_TOKEN_2022_PROGRAM_ID].map((tokenProgramId) =>
      PublicKey.findProgramAddressSync(
        [ownerKey.toBuffer(), tokenProgramId.toBuffer(), mintKey.toBuffer()],
        SOLANA_ASSOCIATED_TOKEN_PROGRAM_ID
      )[0].toBase58()
    );
  } catch {
    return [];
  }
}
const GRAPE_DISCOVER_WALLET_ICON =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAAGVn0euAAAABGdBTUEAALGPC/xhBQAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAYKADAAQAAAABAAAAYAAAAACpM19OAAABnWlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iWE1QIENvcmUgNi4wLjAiPgogICA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPgogICAgICA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIgogICAgICAgICAgICB4bWxuczpleGlmPSJodHRwOi8vbnMuYWRvYmUuY29tL2V4aWYvMS4wLyI+CiAgICAgICAgIDxleGlmOlBpeGVsWERpbWVuc2lvbj41MTI8L2V4aWY6UGl4ZWxYRGltZW5zaW9uPgogICAgICAgICA8ZXhpZjpQaXhlbFlEaW1lbnNpb24+NTEyPC9leGlmOlBpeGVsWURpbWVuc2lvbj4KICAgICAgPC9yZGY6RGVzY3JpcHRpb24+CiAgIDwvcmRmOlJERj4KPC94OnhtcG1ldGE+CrgvSFcAABjESURBVHgB7V0HlCRHee6eDXenfEI5HJYQIJTRI5xlJcIDwxPBCCGULNmEBxJIFjbPzwbx1pb0wM9EG2xLYMmERzgJBSQOnYIXUBZnnYRY6Y69uLe3t2lmZ6ZnplNV//7+nq3emp7uSTu7dyddv7dbVX+qv6qrq6v/+v8aw5jPRbiYX6UNZZVF8KBOwEzqemxqan8dF+ULjryOC5YfPMDEFRHcw+Uxi97Aac1le/QjBjAhp55PT3MavzIKIPzgUZXntK/XeAunSgDn6y6FdJ3gLkaOjlaO4VTBOV9zMcKx6DOc0irq4YQJVFpDrArjG+kwzguPQhWlT1mFS0xZmhRByc3Jf3Qm6J0NpSsJ7na6kPMtEYeEkiQV6L1imi5XQuafbnLdUzcTvZolCQrKukRdNVNH6PkaItOM6KI7zcRlT35/S4mOWE20ZNoR54POLAtarQuK8hMlOk0Vhgp0MOdVLTKgGhVDurItbwSiILmHcHl+8BKnFUf+G6dKWF06Olp8FQMdW/5HHTIJwNL0Kz9OxyXRhTDfpi+nItMQAwZlVA1ega5Io4vgXoXCBycCtJIhQQ7X0gptDU2F6Elm9PFcnT842FuDnE8hTRsnCNbO+PKLSbKZZ8IVH0rCtQVLqzxNSM3YVkQspOTLz0+W6AzO+zLIPj9Oh3GeaRwRrB7K2Su4zNeLU3SkJ2mI80pGagqaQCGfeIKWuR79typbLt1cLFI4khkWF5i1xIc9ojMUfWrKjHyN59xTmGjDhuIhXFYMpZK4Si97XrCWy75P6xRN0xQPaUkRFafpRLdCf6/Kvhv8SuVVqleoYE1TZuJLJ0wqx2E6fcOx7eaND2AUHKgzUECeXuY8T3RxWFtlzGg+BNe1RNj0eFuCGhGjAqHjG3WLTtdWfmiA+qVF17bFtMuIh133ZO4GvopS/ldXFWGhmNiGldBpIS5nmConpVNCXIq/TyThamB4BYoRz3tzDXC2kFbJTt8/Lw1XJ6cR4Ywnr2V8/PID2lknqFMAHodoMmxFRuJ0zYwlP3hwR9l7YzUvv1bw6Uuc50fWlfTjgkuXcLngyc/agm7hfNJVV0HRlf/CXTCaN686ZGnv7Zy3neA+IzD+yHkIMafK7kCPabylWs70llz/lllcUh21MJ1QzzOVXnYE3bmj6Lxe59bxOrwmrxPpeSbSy3peCUiCpc6m09N0tBKaLforl/T2nK7KmDszeLk8pwS2NZtOTdFRzMiX0iwISOIFFC0hGee61U8XValOr/hS0zhxszLe0+8rlejSJIF1oyiJqBlMlIzne8ioueENecrQSAraxESsvbqwrvx3lec0mO02zjcUmITEi/33zDi0ivoVHkXplulmVfadYA3TlKcpce5SdKkpM+vIeJlxSTCdp+17UNpMh+sC5pX3LPndYPZrkzXFS/7WwKMXldYqnVclbpYujgtyc3TZLGx+yxWlWbwChifBFL2etn0PmNmfoHfJkvFtXdC886yxl6XrgjLd36r2XGnLLeAJLRMYk2LG+EJbk9u8m7YnCVgzPr4vPjjLfAsaXVYQ/Hy+7ZqRsnsrVHwdHagUHvP9dzVTrhIEjzG9FwS5ZrRx/O1btixVdcVxHZXHHXEBCywHwb3tClCKuEGwdcz2z0njz7riQkFkKfqsEH+VRrvocFbKDWhjScgfiiCA6aP28nGXij599b6xsX0WXblWKoTSocat0HZC0/I0Z7nyxtq+q5bwqeJ7MtiYhKv4wV09sx/PSfgSTIpJcBgCK8YAtaxbw4YPbqHUh6riyi+zAo4frEkSopSbLPpn6/i1Y7QP4/je6HCVz7vyHxjv+sHvFKzjVGDVxsKSBDAcyteY4RWd5cirGT85Q+HXkYJzih52GafD4vmKQ59nmpEJ5zVxnF5u5TbN6AzxfG/GXBGHcRlfDn/kdMlS4yRO9QuqF7m8evXwkouwK6DjVL4nY5zMeVlZ0tj4rxgapdwTfBXL9IFCyf/zaglDICAbf4/jLuUVTAjaruVHfT94SpU5lcHsU815SS94Yu75QTkfKi1pkmlLFfm5Rnq1hRsepiWsMAvGZ0zNmFaCGMeXKuvpxETpcMahgeHHho5TecgP7dLlsrxBwbqasgLYqhlJEsqWdMaXCsnfZ55LobkziVfBhoZoP5bhedTdpaiqQEosRnGpskoHB6nXteWPGIepJcAW2b2b1lKNgRIN/EaIRi/7+KxwCvQexa9S36GfM01+wjlewbqeYkdtR6iIxB5NgcKZhsuVvPiIqsyaobcxTL98l1YPr6YlTJMdpgPQiOcZj29Tz6vIbyva/AQ1nHVUHfNOrWl6O1fKPZsmTCmVhmc402Dsy0Y0C4KTDn2LK9/0UK5mqOiVMR7D4gEdFs9LtzprxeGLUmYFeczHKxMOPRjiYv9KE3MbjMzjzdAVTILP7Z/GZSxaGXfihZierFDdLrq9mV4dp+MyNp4X7oFtpxesZ+lQVkiW6OuN+JgGxo7pRjTt4FpZSrQkr3epEa7n8aK1mzFggRoZtJrRLioeb4l7uYdFme6MVzw5WH1JMZ4M6o7FJ15Jt8qBU7V/hcpq/8TO+pdXt+rcK2dvDyxmD2Sl/Cfs8ha04c3r4KFR8t+xmHq0XVee5E260mn59dTAT6aFWjeRvWLEt89tgbR1EnzEDiuFYfb72zgnFvuH2FS1yDHduBDhbmCcrpWyqqcV2pZoYCr8HQuFXXR7M4ZNRK9VCmwmOr0ZfRwPC+A9zI998NviuI7K474fLpvZgtaqgKFC4WDViFZ5mA777M8yH9ua2uFrSFu1q9V/hTVkAjLry79TjUBvfvWpLB2QxPNimY6sSPkzRYuOipxmkujbhrFgeIXe3TYjGJRSraZ5X36hk3oa8wwMdLzgs0XwECu/0xNXwcCLyan24rsL+FPTPr2zsRK7CDvlio+yytPlZDePbqjVce+2VLnZE1rnfDNzXEv0HRC11YBxl04tC3k7e4QU/VqrmSXoIjjv3QmPkB9N2f7bWJc+aSznNCDDLrhygPng/PfNDdOV0JuBcdtL7qm2kN8F7n44U1/NsK5fA7D7wM4fGmRrRzEMWZ78YRymymU/uEPl46kX0BZl5I3jrG4/zKoCuEK+NFWmM9ktEr11PR5CTNnVq+TRNzZW6NjRovM6WKxXKzin/LDmKuKSp2BexN05X8hgXOFhQn+B3THXT5WPwt2Jpl54TN7UlTuBCsKXCzY4vhQXqJQYmpzcL46btqsOX+jluhcgOiJ0eCk69UsSlqPksj02LrftMguD4akSZyzYVYeAkkPXx3FchsV6J/MOYvjF8QxHw6w4XJV3Wu5JTGNjeCpYR+kIzHwsqOzW+wd7gh5lXJpgxkHJGrdHpp0uuicyruTUTgJxOUzDmytxeLzccBY6Yrkfvv6FzGyMM+KuHBGH1ZXJqBs+PWbmMKZzPNpcRx8DZExjWQxUV2zYgB07+rYwR39P8L44p2mYofHq2WHr0DiOy3xvMhmjDpctO+sZv++Snvc9sZ0aKoiHfyfTzuviW8mXLgS9959V6Nx/168GLFx00aoehBhsmMNUc8Wy+BjLmMp7b4rjsDMzs3WqfKSqAyELA0xTduhTCtZxWqrQ37AwVDLFQpAWucwX8i9hCymcUbiMYcUzZnTx9hJ2ZEYVAD7dW1We5YD+SaTR+yVfoncWyvQeRdOx0nFGXUkWjh2UZ+I0cNWLXmjYSwt7W6eBslmlGDuv67hsliKHXkUDF8Hojui0Heexb/VFFg5FnCQh5TJ9ivEVbFYk4dHT4ctrdHTOnV+n43035gedvb3Js6HztZxn30SuAIq+P4kJnoKhgkk4hjGvEEG4C9mIhunS8EnwhrOQztDfb5zF5XLZ+F8drvKZHiPVX28AsTdMJ6X5G0WflKL3R5LgjWAtN0C6Qbjh3Ndn1IxfJTwIDE/l4+mAYQYMy5h0TBynl+FqFq5edVjX8rxzyLcXO5C/iAuFs+kFeDZCfx8Mpa12ia7UaXjHknn5Qi/PuDbdPjhQH2bEeMjp7jexrghXwJe+kwiF6nyAqlTVdZBToW+qcjwtWxSt/30vCJ3A2fNWr7OreVZcKYHdye/wFimXpUfPqX1h3koV2FJVdCq1Z+h8pYxr0UUKjkjKT7EbMJd5C1fRLFjKrsCqck6xC/nLpMpca84MmYQfHJzzjQvlwB05iW7BYBir4cdMWgWeRZ9kxdw8XZxKU5LhVi3vOafRLBiclcMtT92sw1brb5kGb4DU7aQJuEozTUdxkbMta3kaTewJeK8kwgHEe2F2I89MfTH15YzwrY5lc7hBmCarEXxeDcj0m6nzunSNJ7liuHdfmKbAvscb4Yzj28YjaTQLBufddb79mF2u0Ctxx+lUhscv0D+s03Ged/mZLg5ftLJS0psRf8mV2tP0DgVjT30OAYfit0QwUX1J8dKCPfsZzl7+i6ZwvCJ2E1DK6Sm7FcRphR08rdNwnt0U4nS7omyilx9XyrlT4rI0JRQNJmCfQx/S6HYJnP0fWMFGlbMfBdOwX0UjunZw85qF9IrMXuNVejkpL/LGEwxfcqLRNWNv1xoAC1DTVWTvgUYYPC23GhNJDdylMGFV47Q4ACZNEUya8LJvPMzSeBcczh4orFx4raF94xXCkyX0SGSPljhutymLHF2u2oBIgftQfq+coesw62AjHxeOpthtlE1ThF1qVCP0lF1w0nh2S7g3SqdzqLmYoks47Hy3VHKvUnt7IIw0X9xuIMN80bFXLF/ae7wv6bgDzZ79YIU3LJiVMA2P5Hrk1keM/k3Xmqa7uIq9TGvb6nlnlkj+GC4cqdYjfbLV82wzgKPP4xNC/MXLtHsW5gnYRnQ8Fsu3YfPovHjHYSWUhwV1LTynng4yxHtNCDsk6u8194Od5nV9Zs+b+k3zrXhrHBXn9Qzanjfkxw83+x6M4xa6/ATRsjOIHltmmmdiLWEjoPS8Ff39848R66biGx3nBOwVbdZHMdwTnLyUNz8BD65268ImWS8HhSKQdKxGJuwI8Mf7QLvyOqV/1rIO5RNblA4YL+Utrntip/IWhA8HoH1HKcgpOm3LZtc9rVuVrSM6CL6Aa/Q67ICe4fjsbtURl8ODBnXeqdeJ8OjxzbZdZ6+I8y5aGZ6ifQjki+wRUDbAmT5XLpQCI657Ct4nM6pTMBqL8CG+/qVi9Ty7+da7zXVPsqS8Ne5YhPeRzEl5zXzlx/lTTcZxwrQyXBnv3afHDLcsoaQ7LsyVx/Sbz6XRdwOOs932PfEwY22/adRNA7wLJ8jYKgx6Hl4iLxgmDcMfJttPPYX9eg2vIIx9MqZcvo9p8m7kSb1m5rReg07pNc1Ecwq8EddlA/nZo/v6unfqVzc6QckY97yVmG6ewRz56Db49yj4QqfsFSaCuehZxOzUuDeoJ6TdFB3+IvutDlca76R2q33zfgK6pUgncgq+/OcDejM3MK8kI/9/JeOEtx5gZgeJlp7gGsfu0yOO6yPzGGGaR+IErP3xvWGKwPCX9mamPJKTODx2W8nwt71+2bIxnJjX0BraiX4ve56cT3+mj/AdZbFwO8sL1Jtds+gukH4NxWawNQ1X4OjabcMCIw0XKTNp+2fD3f5+/gbQR6ieB86z4T89bVc3trci+AHeul/jMwN1unjelcFzRY/+Gk5HZtETV2p4CdxIoxcBDmedLPn0rdHZ+T1n0zk44e+XTfSsVATdPV7xVi5S93VWzSCccnG68m1ah0RZNFDiyJUcbD9ZvDixcmztQodhmqdJuFeHJ0C0xlWlYh7czEmW0SofjrkQrCPryjon8VmevIX93zvrpQXiypb8d7NjsVKYRyEc8b++KVd7GINe/TBOSUHn5BUPp+ixR+InN+o8nM/Z4jIsL0OPPJ0XN3Yq7zbe65wuy2t0HugpLZ9uHpqkOnd1Ve8wwpVKrvxX3JyIlds6XfJ3j0CZmbJ4f6QZMjhECHtG6S4p3LBxiw5Dh00oPnTo6PZK9VBK1fBGKc42j7b7WUZ+1g24EU+2Ij6i6uO04smfNKJPwlV8qongyJXFBUl0iwZjZ210XmQjQaTGQ61UjjiA76nOAP/Mdi2Gphn/jE3nK15OcW5R06/Tp4azByDIYkTxQc86R8Vm9Sq8Ho2CqWq4mcO64luQFM67Z+BxjJ7NAqaHZhXdDtc4RLFEMXDqhxya8Sm8ZdONqiNR9zQ/TQqXluKY17MiJcGctejDabTN4Djc/GKt/gChQuFefTO+NPy8lqGW6/kGGUIJhym5qcVz22/+xMPXH6wD1QubMIkmAIWPp1hqznlbE+2Hw18PitPEy0uW9FrQM9qR7uuVTXniMlR5ad+cLzE8DPxi0di1G0cI0/iVGhFwRZ/YiDP4lbJJ6WSBXuu4wV2Kh1PXCzY6XvCgjUAxjNY/TeJjGL8QrbL8NE5lilYovgiyvqDHbUfealXoQ+unaP8kfugZWVLhWlxCnS/hbxP+1rmC7sARap+ZaHKoy9gYHYLVVbRMRjseSKprUWHDO+lQzOPhCU/cmZgWyggbeYeuRN6it4NmM+NbvSCnhHiZa7YiagOdFzqFtMrLdOicO3gwcMwNOjw6dLIVGdggGp6Z8c+Lt0Edx8Uy0J6xnVb3nLT0utrO4yCyfoTQ1Jx/hFWbsG35UzwVNUtGdEa2jHkc8/DJ+HZYypWtwrl4GF0r0FmfxBHc0fshqbNcN7inUPDfPbR9boNnaKhwcD7vvwshOzVPVpwfYT8bEGxy9fi4fdyqVUOhqwafkJgr0am2TTexbjoPymNow/+gLa4OR1sf6kpEZNs93YSBf6MIyj2sK6vy6NihkZFy3TZjksjJSToCjY9s/hh5vmU1XuPrctBp1cPhZivHjfkJfyjqNGl5PkqddVV66ykCxgbHxuwVaby7DZxHMzqwpJR3nOCO1pUjk0eY4uUbwfJa5a9Y9FHFy6llNV+mJsnGTfuZksNtQVDbsUl0uyWsrEVp4HVZzLXRgRjpJ6PBvmq8U0kOjk5ruNBetjg1kN2aOzK5Z3fQsdA9MmNwm9LqnA98XsvQtIr7+jLRMg/GyrzorQ8fTuOFzR6bVUY0XQg/M55GG4cPGAMZLA2jkDOEsE0iBE2zl8Y50ssyb8zA0hotefU2pXPtJhhMA7Wf/VZ6rEZcZbyQ+zlkTj0BOAtzzfBTycfHxHm57Dr0FcWLJ8nK5fyzeV5X52km8STBijPig0oOp9ymJLrdEgZ9TQSRRevuAC/RUjb9YHY7R2d7TvCo3uC0PML61pcK4tJ4w628uBhTzktpfDocdL+uFOmsuAxVtqZwKKq28pn9zYyOpjIlc9FTXlpyJF+s4esr2bmGVwry+jlDxhwlfpNxKxp9n1uiHyC9AzFpf5j79Jqjc8r0PfzVGOYYy7S4UX8A7yrI+D7SX0DmljnO2RzsE9DhOtU5xQn/LIRO1txEbgO3RdHscak16Z+LKWWqrvExAOJHf7xl3Uz07khq6ACOXMevudyAm6abdqqSAGMc0yTxKtjMFjrIrcydehVTIyqyzngyz1F8e3ya/z0tRwzrjQEOYtBM6zxapxv+xGRCy/Mj9Brw2aq3MLqfaXeO5+BhdHJOyWCdWDcbOrKuCdW+PEBekT6mGo1xLHn+b7dlOIj6B0oGOm1ibAMlBvI3k2tN0rno+OhpYt2a8XQb3/Bx7XZlLC/TZ7xZyQ18Y9vmh43nVLm1lMze/swbFC2iYn931OvN1LhlRZeU7nhyeh3ODNymcLpuCrbQ6aLfAByOv101CsF9hx+90mUPtTYuE6c6G5OKIdNLx3Pwqyq3kx7xxkMOgw6R9VbXrR05exTt1Ho6CquayM6DyPrBVjqQ+AU8Qx8UFbob004YVqqmIZ5EIHMSsu51p+lDqy5qvmrhlzXXrWSwTqzbHtWZnSqLYMqzOGA4arygrD2Z/C5wpsQFiONtuopSslQq/WDayVHini3XhZs4Z/mELqxTp+3ZI/kKQ3Qwws2fVR2mUozKX3t5+oQ97r8dMfeI9Zi7UN7MP2Y3tpbqjmhgGOOYZo4DT4ZLIz4+rPCC/Ti8lAZ1HOdZB9Zlj+zEbihdxmOPaaWhHR+dujW3qXUzsL2JVuDUypqbF+94rpPr7kYbXjYyEC6d8bbTW3jUqg5D5w/B72JJu43cgs1/3ITIrs8yWTbX0a6sVxS9N0Gn4yMLxoTq5U3TVZ12AH595Colh2Wy7E5lLRRfZPZdqAraldvXj8BBzewFW3LkddGurIzmsQETtxHKblfIK40eP4XVh6kj+skaeIU+g5PC2jaGEQxoIe/sIxDKhOxXWn921F5vnFZiypjzNXUQJtTGngCBFiueddr0I1hmR8q8UpncYToZ6/8a512M6N+iI9+a1ic4oGIlaGr2FVgGy0rj2Qtv0gMyR5/Gs1DjFqJGdsMUPMzbRPxedKs9kH+UluPwm8/hwIPn8BUbfUWrm8AwxjEN07Yqdy/d3h7Y2wO7sgf+H7nH/6XkToLfAAAAAElFTkSuQmCC";
const GRAPE_DISCOVER_WALLET_ICON_JS = JSON.stringify(GRAPE_DISCOVER_WALLET_ICON);
const GRAPE_DISCOVER_FAVORITES = [
  { label: 'Grape Governance', subtitle: 'Open the Grape DAO directly', url: 'https://www.governance.so/dao/By2sVGZXwfQq6rAiAM3rNPJ9iQfb5e2QhnF4YjJ4Bip' },
  { label: 'Verification', subtitle: 'Manage verified identities', url: 'https://verification.governance.so' },
  { label: 'Access', subtitle: 'Open token-gated communities', url: 'https://access.governance.so' },
  { label: 'Reputation', subtitle: 'Explore community reputation', url: OG_REPUTATION_DISCOVERY_URL },
  { label: 'Governance', subtitle: 'Participate in DAO proposals', url: 'https://governance.so' }
] as const;

const SOLANA_DISCOVER_FAVORITES = [
  { label: 'Roundtrip', subtitle: 'Community-built travel app', url: 'https://round-trip.ai.studio/' },
  { label: 'Jupiter', subtitle: 'Swap, trade, and earn', url: 'https://jup.ag' },
  { label: 'Famous Fox Federation', subtitle: 'Fox tools and ecosystem', url: 'https://famousfoxes.com' },
  { label: 'Tensor', subtitle: 'Trade Solana NFTs', url: 'https://www.tensor.trade' },
  { label: 'Magic Eden', subtitle: 'Explore Solana collectibles', url: 'https://magiceden.io' },
  { label: 'Kamino', subtitle: 'Borrow, lend, and liquidity', url: 'https://kamino.com' },
  { label: 'Sanctum', subtitle: 'Liquid staking on Solana', url: 'https://app.sanctum.so' }
] as const;

const SUI_DISCOVER_FAVORITES = [
  { label: 'Cetus', subtitle: 'Swap and provide concentrated liquidity', url: 'https://app.cetus.zone' },
  { label: 'NAVI Protocol', subtitle: 'Lend, borrow, and manage Sui assets', url: 'https://app.naviprotocol.io' },
  { label: 'Suilend', subtitle: 'Lending and liquid staking on Sui', url: 'https://app.suilend.fi' },
  { label: 'Bluefin', subtitle: 'Trade spot and perpetual markets', url: 'https://trade.bluefin.io' },
  { label: 'Scallop', subtitle: 'Lend, borrow, swap, and bridge', url: 'https://app.scallop.io' },
  { label: 'Aftermath', subtitle: 'Trade, stake, and bridge Sui assets', url: 'https://aftermath.finance' },
  { label: 'Turbos', subtitle: 'Swap and explore Sui liquidity pools', url: 'https://app.turbos.finance' },
  { label: 'SuiVision', subtitle: 'Explore Sui accounts and transactions', url: 'https://suivision.xyz' }
] as const;

const MONAD_DISCOVER_FAVORITES = [
  { label: 'Monad App Hub', subtitle: 'Official directory of apps on Monad', url: 'https://app.monad.xyz' },
  { label: 'Kuru', subtitle: 'Trade on Monad’s on-chain order book', url: 'https://app.kuru.io' },
  { label: 'Uniswap', subtitle: 'Swap tokens and provide liquidity', url: 'https://app.uniswap.org' },
  { label: 'PancakeSwap', subtitle: 'Trade and provide liquidity on Monad', url: 'https://pancakeswap.finance' },
  { label: 'LFJ', subtitle: 'Trade and explore Monad liquidity pools', url: 'https://lfj.gg/monad' },
  { label: 'aPriori', subtitle: 'Liquid staking and MEV infrastructure', url: 'https://stake.apr.io' },
  { label: 'Magma', subtitle: 'Liquid staking for Monad', url: 'https://www.magmastaking.xyz' },
  { label: 'Monadscan', subtitle: 'Explore Monad accounts and transactions', url: 'https://monadscan.com' }
] as const;

const ETHEREUM_DISCOVER_FAVORITES = [
  { label: 'Uniswap', subtitle: 'Swap tokens and provide liquidity', url: 'https://app.uniswap.org' },
  { label: 'Aave', subtitle: 'Lend and borrow Ethereum assets', url: 'https://app.aave.com' },
  { label: 'Lido', subtitle: 'Liquid staking for Ethereum', url: 'https://stake.lido.fi' },
  { label: 'Safe', subtitle: 'Manage assets with a smart multisig', url: 'https://app.safe.global' },
  { label: 'Curve', subtitle: 'Trade stablecoins and provide liquidity', url: 'https://curve.finance' },
  { label: 'CoW Swap', subtitle: 'Trade with intent-based execution', url: 'https://swap.cow.fi' },
  { label: 'OpenSea', subtitle: 'Discover and trade collectibles', url: 'https://opensea.io' },
  { label: 'ENS', subtitle: 'Manage Ethereum names and identity', url: 'https://app.ens.domains' },
  { label: 'Etherscan', subtitle: 'Explore accounts and transactions', url: 'https://etherscan.io' }
] as const;

const ZCASH_DISCOVER_FAVORITES = ZCASH_DISCOVER_APPS.map((app) => ({
  label: app.name,
  subtitle: app.description,
  url: app.url
}));

const DISCOVER_FAVORITES_BY_CHAIN: Record<MobileWalletState['selectedChain'], readonly { label: string; subtitle: string; url: string }[]> = {
  solana: SOLANA_DISCOVER_FAVORITES,
  sui: SUI_DISCOVER_FAVORITES,
  monad: MONAD_DISCOVER_FAVORITES,
  ethereum: ETHEREUM_DISCOVER_FAVORITES,
  zcash: ZCASH_DISCOVER_FAVORITES
};

function getDiscoverSiteIcon(url: string) {
  try {
    return `${new URL(url).origin}/favicon.ico`;
  } catch {
    return '';
  }
}

function DiscoverSiteIcon(props: { uri?: string; fallbackColor: string; style: object }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [props.uri]);
  if (!props.uri || failed) {
    return <Feather name="globe" size={24} color={props.fallbackColor} />;
  }
  if (isSvgUri(props.uri)) {
    return <SvgUri uri={props.uri} width={24} height={24} style={props.style} onError={() => setFailed(true)} />;
  }
  return <Image source={{ uri: props.uri }} style={props.style} onError={() => setFailed(true)} />;
}

function createDiscoverTab(url = GRAPE_DISCOVER_DEFAULT_URL, title = 'New tab'):
  DiscoverTab {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url,
    title
  };
}

const CUSTOM_THEME_FIELDS: Array<{ key: keyof CustomThemeConfig; label: string }> = [
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'text', label: 'Text' },
  { key: 'accent', label: 'Accent' },
  { key: 'accent2', label: 'Accent 2' }
];

const GRAPE_DISCOVER_INJECTED_JS = `
(function () {
  if (window.__grapeDiscoverInitialized) return;
  window.__grapeDiscoverInitialized = true;
  if (typeof window.Event !== 'function') {
    window.Event = function Event(type, params) {
      this.type = type;
      this.bubbles = !!(params && params.bubbles);
      this.cancelable = !!(params && params.cancelable);
      this.defaultPrevented = false;
    };
    window.Event.prototype.preventDefault = function () {
      if (this.cancelable) {
        this.defaultPrevented = true;
      }
    };
  }
  if (typeof window.CustomEvent !== 'function') {
    window.CustomEvent = function CustomEvent(type, params) {
      let event = null;
      if (window.document && typeof window.document.createEvent === 'function') {
        event = window.document.createEvent('CustomEvent');
        event.initCustomEvent(type, !!(params && params.bubbles), !!(params && params.cancelable), params ? params.detail : undefined);
        return event;
      }
      event = new window.Event(type, params);
      event.detail = params ? params.detail : undefined;
      return event;
    };
    window.CustomEvent.prototype = window.Event.prototype;
  }
  const pending = new Map();
  const listeners = { connect: new Set(), disconnect: new Set(), accountChanged: new Set() };
  function randomId() {
    return 'grape-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  function normalizeBytes(value) {
    if (value instanceof Uint8Array) return value;
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    throw new Error('Expected Uint8Array-compatible bytes.');
  }
  function bytesToBase64(bytes) {
    const normalized = normalizeBytes(bytes);
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < normalized.length; offset += chunkSize) {
      binary += String.fromCharCode.apply(null, Array.from(normalized.subarray(offset, offset + chunkSize)));
    }
    return btoa(binary);
  }
  function base64ToBytes(base64) {
    const binary = atob(base64);
    const output = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      output[index] = binary.charCodeAt(index);
    }
    return output;
  }
  function decodeShortVec(bytes, start) {
    let value = 0;
    let offset = start;
    let shift = 0;
    while (offset < bytes.length) {
      const next = bytes[offset];
      value |= (next & 0x7f) << shift;
      offset += 1;
      if ((next & 0x80) === 0) {
        break;
      }
      shift += 7;
    }
    return { value, offset };
  }
  function applySignedPayload(transaction, serializedBase64) {
    try {
      const bytes = base64ToBytes(serializedBase64);
      const decoded = decodeShortVec(bytes, 0);
      const signatures = [];
      let cursor = decoded.offset;
      for (let index = 0; index < decoded.value; index += 1) {
        signatures.push(bytes.slice(cursor, cursor + 64));
        cursor += 64;
      }
      if (Array.isArray(transaction.signatures)) {
        if (transaction.signatures.length > 0 && transaction.signatures[0] && typeof transaction.signatures[0] === 'object' && 'signature' in transaction.signatures[0]) {
          for (let index = 0; index < Math.min(transaction.signatures.length, signatures.length); index += 1) {
            transaction.signatures[index].signature = signatures[index];
          }
        } else {
          transaction.signatures = signatures;
        }
      }
    } catch (error) {
      console.warn('Grape Discover could not apply returned signatures', error);
    }
    return transaction;
  }
  function createPublicKeyLike(value) {
    return {
      toBase58: function () { return value; },
      toString: function () { return value; },
      toJSON: function () { return value; }
    };
  }
  function base58ToBytes(value) {
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const bytes = [0];
    for (let index = 0; index < value.length; index += 1) {
      const char = value[index];
      const alphabetIndex = alphabet.indexOf(char);
      if (alphabetIndex < 0) {
        throw new Error('Invalid base58 value.');
      }
      let carry = alphabetIndex;
      for (let inner = 0; inner < bytes.length; inner += 1) {
        const next = bytes[inner] * 58 + carry;
        bytes[inner] = next & 255;
        carry = next >> 8;
      }
      while (carry > 0) {
        bytes.push(carry & 255);
        carry >>= 8;
      }
    }
    for (let index = 0; index < value.length && value[index] === '1'; index += 1) {
      bytes.push(0);
    }
    return new Uint8Array(bytes.reverse());
  }
  const STANDARD_CONNECT = 'standard:connect';
  const STANDARD_DISCONNECT = 'standard:disconnect';
  const STANDARD_EVENTS = 'standard:events';
  const SOLANA_SIGN_MESSAGE = 'solana:signMessage';
  const SOLANA_SIGN_TRANSACTION = 'solana:signTransaction';
  const SOLANA_CHAINS = ['solana:mainnet', 'solana:devnet'];
  const WALLET_STANDARD_ICON = ${GRAPE_DISCOVER_WALLET_ICON_JS};
  const walletStandardListeners = new Set();
  function getWalletStandardAccounts() {
    if (!provider.publicKey) {
      return [];
    }
    return [{
      address: provider.publicKey.toBase58(),
      publicKey: base58ToBytes(provider.publicKey.toBase58()),
      chains: SOLANA_CHAINS,
      features: [STANDARD_CONNECT, STANDARD_DISCONNECT, STANDARD_EVENTS, SOLANA_SIGN_MESSAGE, SOLANA_SIGN_TRANSACTION],
      label: 'Account 1',
      icon: WALLET_STANDARD_ICON
    }];
  }
  function emitWalletStandardChange() {
    walletStandardListeners.forEach(function (listener) {
      try {
        listener({ accounts: getWalletStandardAccounts() });
      } catch (error) {
        console.warn('Grape Discover wallet-standard listener error', error);
      }
    });
  }
  function emit(event, payload) {
    listeners[event].forEach(function (listener) {
      try {
        listener(payload);
      } catch (error) {
        console.warn('Grape Discover listener error', error);
      }
    });
  }
  function post(message) {
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function postSiteMetadata() {
    const icon = document.querySelector('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');
    post({
      type: 'grape-site-metadata',
      iconUrl: icon && icon.href ? icon.href : '',
      title: document.title || '',
      href: window.location.href
    });
  }
  setTimeout(postSiteMetadata, 0);
  window.addEventListener('load', postSiteMetadata);
  function originPayload() {
    return {
      origin: window.location.origin,
      href: window.location.href,
      title: document.title
    };
  }
  function request(method, params) {
    const id = randomId();
    return new Promise(function (resolve, reject) {
      pending.set(id, { resolve: resolve, reject: reject, method: method });
      post({ type: 'grape-provider-request', id: id, method: method, params: params || {}, origin: originPayload() });
    });
  }
  function serializeTransaction(transaction) {
    if (!transaction || typeof transaction.serialize !== 'function') {
      throw new Error('Transaction serialization is not available.');
    }
    try {
      return bytesToBase64(transaction.serialize({ requireAllSignatures: false, verifySignatures: false }));
    } catch (_error) {
      return bytesToBase64(transaction.serialize());
    }
  }
  const provider = {
    isGrape: true,
    name: 'Grape',
    icon: WALLET_STANDARD_ICON,
    providers: [],
    publicKey: null,
    isConnected: false,
    on: function (event, listener) { listeners[event] && listeners[event].add(listener); },
    off: function (event, listener) { listeners[event] && listeners[event].delete(listener); },
    once: function (event, listener) {
      const wrapped = function (payload) {
        provider.off(event, wrapped);
        listener(payload);
      };
      provider.on(event, wrapped);
    },
    connect: function (options) {
      return request('connect', { silent: !!(options && options.onlyIfTrusted) }).then(function (result) {
        provider.publicKey = createPublicKeyLike(result.publicKey);
        provider.isConnected = true;
        emit('connect', provider.publicKey);
        emit('accountChanged', provider.publicKey);
        emitWalletStandardChange();
        return { publicKey: provider.publicKey };
      });
    },
    disconnect: function () {
      return request('disconnect', {}).then(function () {
        provider.publicKey = null;
        provider.isConnected = false;
        emit('disconnect');
        emit('accountChanged', null);
        emitWalletStandardChange();
      });
    },
    signMessage: function (message) {
      return request('signMessage', { message: bytesToBase64(message) }).then(function (result) {
        return {
          publicKey: createPublicKeyLike(result.publicKey),
          signature: base64ToBytes(result.signature)
        };
      });
    },
    signTransaction: function (transaction) {
      return request('signTransaction', { transaction: serializeTransaction(transaction) }).then(function (result) {
        return applySignedPayload(transaction, result.transaction);
      });
    },
    signAllTransactions: function (transactions) {
      return request('signAllTransactions', { transactions: transactions.map(serializeTransaction) }).then(function (result) {
        return transactions.map(function (transaction, index) {
          return applySignedPayload(transaction, result.transactions[index]);
        });
      });
    },
    signAndSendTransaction: function (transaction) {
      return request('signAndSendTransaction', { transaction: serializeTransaction(transaction) });
    },
    sendTransaction: function (transaction, connection, options) {
      if (connection && typeof connection.sendRawTransaction === 'function') {
        return provider.signTransaction(transaction).then(function (signedTransaction) {
          if (signedTransaction && typeof signedTransaction.serialize === 'function') {
            try {
              return connection.sendRawTransaction(
                signedTransaction.serialize({ requireAllSignatures: false, verifySignatures: false }),
                options
              );
            } catch (_error) {
              return connection.sendRawTransaction(signedTransaction.serialize(), options);
            }
          }
          throw new Error('Signed transaction cannot be serialized.');
        });
      }

      return request('sendTransaction', { transaction: serializeTransaction(transaction) }).then(function (result) {
        return typeof result === 'string' ? result : result.signature;
      });
    },
    request: function (args) {
      if (!args || typeof args.method !== 'string') {
        throw new Error('Unsupported provider request.');
      }
      if (args.method === 'connect') return provider.connect(args.params);
      if (args.method === 'disconnect') return provider.disconnect();
      if (args.method === 'signMessage') return provider.signMessage(args.params && args.params.message);
      if (args.method === 'signTransaction') return provider.signTransaction(args.params && args.params.transaction);
      if (args.method === 'signAllTransactions') return provider.signAllTransactions(args.params && args.params.transactions);
      if (args.method === 'signAndSendTransaction') return provider.signAndSendTransaction(args.params && args.params.transaction);
      if (args.method === 'sendTransaction') return provider.sendTransaction(args.params && args.params.transaction);
      throw new Error('Unsupported provider request method: ' + args.method);
    }
  };
  provider.providers = [provider];
  const walletStandardWallet = {
    version: '1.0.0',
    name: 'Grape',
    icon: WALLET_STANDARD_ICON,
    chains: SOLANA_CHAINS,
    features: {
      [STANDARD_CONNECT]: {
        version: '1.0.0',
        connect: async function (input) {
          await provider.connect({ onlyIfTrusted: !!(input && input.silent) });
          return { accounts: getWalletStandardAccounts() };
        }
      },
      [STANDARD_DISCONNECT]: {
        version: '1.0.0',
        disconnect: async function () {
          await provider.disconnect();
        }
      },
      [STANDARD_EVENTS]: {
        version: '1.0.0',
        on: function (event, listener) {
          if (event !== 'change') {
            return function () {};
          }
          walletStandardListeners.add(listener);
          return function () {
            walletStandardListeners.delete(listener);
          };
        }
      },
      [SOLANA_SIGN_MESSAGE]: {
        version: '1.1.0',
        signMessage: async function () {
          const inputs = Array.prototype.slice.call(arguments);
          return Promise.all(inputs.map(async function (input) {
            const result = await provider.signMessage(input.message);
            return {
              signedMessage: input.message,
              signature: result.signature,
              signatureType: 'ed25519'
            };
          }));
        }
      },
      [SOLANA_SIGN_TRANSACTION]: {
        version: '1.0.0',
        supportedTransactionVersions: ['legacy', 0],
        signTransaction: async function () {
          const inputs = Array.prototype.slice.call(arguments);
          return Promise.all(inputs.map(async function (input) {
            const encoded = bytesToBase64(input.transaction);
            const result = await request('signTransaction', { transaction: encoded });
            return {
              signedTransaction: base64ToBytes(result.transaction)
            };
          }));
        }
      }
    },
    get accounts() {
      return getWalletStandardAccounts();
    }
  };
  function registerWalletStandardWallet(wallet) {
    const callback = function (api) {
      if (api && typeof api.register === 'function') {
        api.register(wallet);
      }
    };
    try {
      const navigatorWallets = window.navigator.wallets || (window.navigator.wallets = []);
      navigatorWallets.push(function (api) {
        callback(api);
      });
    } catch (error) {
      console.warn('Grape Discover wallet-standard navigator registration failed', error);
    }
  }
  window.__grapeDiscoverBridge = {
    handleNativeResponse: function (response) {
      const pendingRequest = pending.get(response.id);
      if (!pendingRequest) return;
      pending.delete(response.id);
      if (response.success) {
        pendingRequest.resolve(response.result);
      } else {
        pendingRequest.reject(new Error(response.error && response.error.message ? response.error.message : 'Provider request failed.'));
      }
    }
  };
  window.grape = provider;
  window.grapeSolana = provider;
  if (!window.solana || typeof window.solana !== 'object') {
    window.solana = provider;
  } else if (Array.isArray(window.solana.providers) && !window.solana.providers.includes(provider)) {
    window.solana.providers = window.solana.providers.concat(provider);
  }
  const zcashListeners = {};
  function emitZcash(event, payload) {
    (zcashListeners[event] || []).slice().forEach(function (listener) {
      try { listener(payload); } catch (error) { console.warn('Grape Zcash listener error', error); }
    });
  }
  const zcashProvider = {
    isGrape: true,
    request: function (args) {
      if (!args || typeof args.method !== 'string' || [
        'zcash_requestAccounts', 'zcash_getAccounts', 'zcash_getAddresses',
        'zcash_getBalance', 'zcash_sendTransaction', 'zcash_disconnect'
      ].indexOf(args.method) < 0) {
        return Promise.reject(new Error('Unsupported Zcash provider request.'));
      }
      const first = Array.isArray(args.params) ? args.params[0] : args.params;
      return request(args.method, first && typeof first === 'object' ? first : {}).then(function (result) {
        if (args.method === 'zcash_requestAccounts') emitZcash('accountsChanged', result);
        if (args.method === 'zcash_disconnect') emitZcash('disconnect');
        return result;
      });
    },
    on: function (event, listener) {
      zcashListeners[event] = zcashListeners[event] || [];
      if (zcashListeners[event].indexOf(listener) < 0) zcashListeners[event].push(listener);
    },
    removeListener: function (event, listener) {
      zcashListeners[event] = (zcashListeners[event] || []).filter(function (entry) { return entry !== listener; });
    },
    disconnect: function () { return zcashProvider.request({ method: 'zcash_disconnect' }); }
  };
  window.grapeZcash = zcashProvider;
  window.grapewallet = { isGrapeWallet: true, version: '1.0.0', zcash: zcashProvider };
  if (!window.zcash) window.zcash = zcashProvider;
  try { window.dispatchEvent(new Event('grapewallet#initialized')); } catch (_error) {}
  registerWalletStandardWallet(walletStandardWallet);
  post({ type: 'grape-provider-ready', origin: originPayload() });
})();
true;
`;

function chainMeta(chain: (typeof chains)[number]['id']) {
  return chains.find((item) => item.id === chain) ?? chains[0];
}

function shortenAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatActivityTime(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function formatWalletSource(wallet: MobileWallet) {
  switch (wallet.source) {
    case 'created':
      return 'Created in Grape';
    case 'imported-private-key':
      return 'Imported private key';
    case 'ledger':
      return 'Ledger hardware wallet';
    case 'imported-mnemonic':
    default:
      return 'Imported recovery phrase';
  }
}

const walletSourceOrder: MobileWallet['source'][] = ['created', 'imported-mnemonic', 'imported-private-key', 'ledger'];

function getWalletSourceGroupLabel(source: MobileWallet['source']) {
  switch (source) {
    case 'created': return 'Created in Grape';
    case 'imported-mnemonic': return 'Recovery phrase imports';
    case 'imported-private-key': return 'Private key imports';
    case 'ledger': return 'Ledger wallets';
  }
}

function groupWalletsBySource(wallets: MobileWallet[]) {
  return walletSourceOrder
    .map((source) => ({ source, label: getWalletSourceGroupLabel(source), wallets: wallets.filter((wallet) => wallet.source === source) }))
    .filter((group) => group.wallets.length > 0);
}

function maskValue(value: string, privacyMode: boolean) {
  return privacyMode ? '***' : value;
}

function getCredentialLabel(kind: MobileWalletState['credentialKind']) {
  return kind === 'passcode' ? 'passcode' : 'password';
}

function getCredentialTitle(kind: MobileWalletState['credentialKind']) {
  return kind === 'passcode' ? 'Passcode' : 'Password';
}

function getCredentialInvalidMessage(kind: MobileWalletState['credentialKind']) {
  if (kind === 'passcode') {
    return `Use a ${MOBILE_WALLET_PASSCODE_LENGTH}-digit passcode.`;
  }

  return 'Use a password with at least 8 characters.';
}

// Display only: keep full precision in governance records and transactions.
function formatGovernanceAmount(value: string | number) {
  const amount = Number(String(value).replace(/,/g, ''));
  if (!Number.isFinite(amount)) return String(value);
  const magnitude = Math.abs(amount);
  for (const [scale, suffix] of [[1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']] as const) {
    if (magnitude >= scale * 0.99995) return `${Number((amount / scale).toFixed(1))}${suffix}`;
  }
  if (magnitude > 0 && magnitude < 0.01) return amount < 0 ? '>−0.01' : '<0.01';
  return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function formatWholeNumberString(value: string | null | undefined) {
  if (!value) {
    return '0';
  }
  try {
    return BigInt(value).toLocaleString();
  } catch {
    return value;
  }
}

function formatVerificationPlatformLabel(platform: MobileVerificationResponse['identities'][number]['platform']) {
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

function formatGovernanceVotingPowerType(
  type: MobileGovernanceResponse['proposals'][number]['votingPowerType']
) {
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

function buildGovernanceProposalUrl(daoId: string, proposalId: string) {
  return `https://governance.so/proposal/${daoId}/${proposalId}`;
}

function formatGovernanceVoteSourceLabel(
  source: MobileGovernanceResponse['proposals'][number]['voteSources'][number]
) {
  return source.isDelegate
    ? `delegated power from ${shortenAddress(source.governingTokenOwner)}`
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
  voteSources: MobileGovernanceResponse['proposals'][number]['voteSources']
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

function formatVoteSourceCount(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function getGovernanceVoteActionNote(summary: GovernanceVoteSourceSummary) {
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

function formatRelativeTimeFromNow(targetUnixSeconds: number, nowUnixSeconds = Math.floor(Date.now() / 1000)) {
  const deltaSeconds = Math.trunc(targetUnixSeconds - nowUnixSeconds);
  const absSeconds = Math.abs(deltaSeconds);
  const safeFormat = (value: number, unit: Intl.RelativeTimeFormatUnit) => {
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
        const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
        return rtf.format(value, unit);
      }
    } catch {
      // Fall back below for Android/Hermes builds without full Intl support.
    }

    const absValue = Math.abs(value);
    const label = absValue === 1 ? unit.slice(0, -1) : unit;
    if (value === 0) return 'now';
    return value > 0 ? `in ${absValue} ${label}` : `${absValue} ${label} ago`;
  };

  if (absSeconds < 60) {
    return safeFormat(deltaSeconds, 'second');
  }
  if (absSeconds < 3600) {
    return safeFormat(Math.trunc(deltaSeconds / 60), 'minute');
  }
  if (absSeconds < 86400) {
    return safeFormat(Math.trunc(deltaSeconds / 3600), 'hour');
  }
  if (absSeconds < 604800) {
    return safeFormat(Math.trunc(deltaSeconds / 86400), 'day');
  }
  return safeFormat(Math.trunc(deltaSeconds / 604800), 'week');
}

function getGovernanceProposalTimeMeta(
  proposal: MobileGovernanceResponse['proposals'][number],
  nowUnixSeconds = Math.floor(Date.now() / 1000)
) {
  const voteSourceSummary = summarizeGovernanceVoteSources(proposal.voteSources ?? []);
  const hasRemainingVotes = voteSourceSummary.availableCount > 0;
  const hasAnyVotes = voteSourceSummary.votedCount > 0;

  if (!proposal.votingEndsAt) {
    return {
      badgeLabel: hasRemainingVotes ? (hasAnyVotes ? 'Partially voted' : 'Vote now') : hasAnyVotes ? 'Voted' : proposal.state,
      badgeSuccess: hasRemainingVotes ? !hasAnyVotes : hasAnyVotes,
      badgeWarning: hasRemainingVotes ? hasAnyVotes : false,
      metaText: null as string | null,
      noteText: null as string | null,
      votingWindowOpen: true
    };
  }

  const votingWindowOpen = proposal.votingEndsAt > nowUnixSeconds;
  const relativeTime = formatRelativeTimeFromNow(proposal.votingEndsAt, nowUnixSeconds);

  if (votingWindowOpen) {
    return {
      badgeLabel: hasRemainingVotes ? (hasAnyVotes ? 'Partially voted' : 'Vote now') : hasAnyVotes ? 'Voted' : 'Ending',
      badgeSuccess: hasRemainingVotes ? !hasAnyVotes : hasAnyVotes,
      badgeWarning: hasRemainingVotes ? hasAnyVotes : false,
      metaText: `Ending ${relativeTime}`,
      noteText: null as string | null,
      votingWindowOpen
    };
  }

  if (proposal.stateCode === 2) {
    return {
      badgeLabel: 'Finalizing',
      badgeSuccess: false,
      badgeWarning: true,
      metaText: `Ended ${relativeTime}`,
      noteText: 'Voting has ended. This proposal is awaiting on-chain finalization.',
      votingWindowOpen
    };
  }

  return {
    badgeLabel: proposal.state === 'Completed' || proposal.state === 'Executing' ? proposal.state : 'Ended',
    badgeSuccess: false,
    badgeWarning: false,
    metaText: `Ended ${relativeTime}`,
    noteText: null as string | null,
    votingWindowOpen
  };
}

function buildOgReputationSpaceUrl(daoId: string) {
  return `https://reputation.governance.so/dao/${daoId}`;
}

function buildVerificationSpaceUrl(daoId: string) {
  return `https://verification.governance.so/?daoId=${encodeURIComponent(daoId)}`;
}

function getAssetSubtitle(asset: MobileAsset, selectedChainLabel: string, selectedChainShort: string) {
  const unitPrice = formatMobileUnitPrice(asset.priceUsd);
  if (unitPrice) {
    return unitPrice;
  }

  const normalizedName = asset.name.trim().toLowerCase();
  const normalizedChainLabel = selectedChainLabel.trim().toLowerCase();
  const normalizedSymbol = asset.symbol.trim().toUpperCase();
  const normalizedChainShort = selectedChainShort.trim().toUpperCase();

  if (
    (normalizedName === normalizedChainLabel || normalizedName === normalizedSymbol.toLowerCase()) &&
    normalizedSymbol === normalizedChainShort
  ) {
    return null;
  }

  if (normalizedName === normalizedSymbol.toLowerCase()) {
    return null;
  }

  if (asset.chain === 'solana' && asset.address && asset.metadataSource !== 'native') {
    return `${asset.symbol}  ${shortenAddress(asset.address)}`;
  }

  return asset.symbol;
}

function getMobileAssetAmountDecimals(asset: MobileAsset | null | undefined) {
  if (!asset) {
    return 9;
  }

  return asset.tokenType === 'spl' ? asset.decimals ?? 0 : 9;
}

function formatSwapAmountInput(amount: number, maxDecimals: number) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }

  const safeDecimals = Number.isFinite(maxDecimals) ? Math.max(0, Math.floor(maxDecimals)) : 0;
  const precision = Math.min(safeDecimals, amount >= 1_000 ? 2 : amount >= 1 ? 6 : 9);
  return amount.toFixed(precision).replace(/\.?0+$/, '');
}

function formatMobileTokenQuantity(asset: MobileAsset): string {
  const numeric = typeof asset.amountUi === 'number'
    ? asset.amountUi
    : Number(asset.amountLabel.replace(/,/g, '').trim().split(/\s+/)[0]);

  if (!Number.isFinite(numeric)) {
    return asset.amountLabel;
  }

  const absolute = Math.abs(numeric);
  if (absolute >= 1_000_000_000) {
    return `${(numeric / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 2 })}B ${asset.symbol}`;
  }
  if (absolute >= 1_000_000) {
    return `${(numeric / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 2 })}M ${asset.symbol}`;
  }

  const maximumFractionDigits =
    absolute >= 1
      ? 2
      : absolute >= 0.01
        ? 4
        : absolute >= 0.0001
          ? 6
          : Math.min(Math.max(asset.decimals ?? 8, 8), 12);
  return `${numeric.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits
  })} ${asset.symbol}`;
}

function isSvgUri(uri?: string) {
  return typeof uri === 'string' && (uri.trim().toLowerCase().includes('.svg') || uri.trim().toLowerCase().startsWith('data:image/svg+xml'));
}

function dedupeVisibleWallets(wallets: MobileWallet[]) {
  const seen = new Set<string>();
  return wallets.filter((wallet) => {
    const key = `${wallet.chain}:${wallet.address.trim().toLowerCase()}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

async function openOgReputationSpace(daoId: string) {
  const url = buildOgReputationSpaceUrl(daoId);
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  }
}

async function openVerificationSpace(daoId: string) {
  const url = buildVerificationSpaceUrl(daoId);
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  }
}


function formatDiscoverUrlDisplay(input: string) {
  const trimmed = input.trim();
  if (!trimmed) {
    return 'New tab';
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.host.replace(/^www\./i, '');
    const normalizedPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    const compactPath =
      normalizedPath.length > 18 ? `${normalizedPath.slice(0, 15)}...` : normalizedPath;
    const querySuffix = parsed.search ? '?...' : '';
    const hashSuffix = parsed.hash ? '#...' : '';
    return `${host}${compactPath}${querySuffix}${hashSuffix}`;
  } catch {
    return trimmed.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  }
}

function normalizeScannedRecipientInput(input: string) {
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

function normalizeScannedRestorePayloadInput(input: string) {
  const trimmed = input.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('grape-link:{') || trimmed.startsWith('{')) {
    return trimmed;
  }
  if (trimmed.startsWith('grape-link:')) {
    return `grape-link:${trimmed.slice('grape-link:'.length).replace(/\s+/g, '')}`;
  }
  return trimmed.replace(/\s+/g, '');
}

function waitForNextFrame() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

function formatShortAddress(address: string) {
  if (!address) {
    return 'Unknown';
  }
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function parseOriginFromUrl(value: string) {
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return '';
  }
}

function isHexColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function GrapeApp() {
  const safeAreaInsets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const [screen, setScreen] = useState<Screen>('loading');
  const [launchStatus, setLaunchStatus] = useState('Loading your wallet state');
  const [mainTab, setMainTabState] = useState<MainTab>('home');
  const navigationRef = useRef(createNavigationContainerRef<WalletStack>()).current;
  const [nativeRoute, setNativeRoute] = useState<WalletRoute>('home');
  const deferredNavigation = useRef(createDeferredWalletNavigation()).current;
  const navigationBusy = useRef(false);
  const assetSelectionId = useRef(0);
  const assetActivitySelectionId = useRef(0);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const [transactionReview, setTransactionReview] = useState<TransactionReview | null>(null);
  const submissionBusy = useRef(false);
  const [appVisibility, setAppVisibility] = useState(AppState.currentState);
  const [balanceUnit, setBalanceUnit] = useState<'USD' | 'SOL'>('USD');
  const [walletState, setWalletState] = useState<MobileWalletState>(createEmptyMobileWalletState());
  const [error, setError] = useState<string | null>(null);
  const [setupMode, setSetupMode] = useState<SetupMode>('create');
  const [setupStep, setSetupStep] = useState<SetupStep>('choose');
  const [mnemonicLength, setMnemonicLength] = useState<WalletMnemonicLength>(12);
  const [generatedMnemonic, setGeneratedMnemonic] = useState(() => createWalletMnemonic(12));
  const [importKind, setImportKind] = useState<ImportKind>('mnemonic');
  const [passkeyRecoveryMode, setPasskeyRecoveryMode] = useState<PasskeyRecoveryMode>('passkey-only');
  const [importMnemonic, setImportMnemonic] = useState('');
  const [mnemonicAccountCandidates, setMnemonicAccountCandidates] = useState<MobileDerivedAccountCandidate[]>([]);
  const [selectedMnemonicAccountPaths, setSelectedMnemonicAccountPaths] = useState<string[]>([]);
  const [mnemonicAccountScanLoading, setMnemonicAccountScanLoading] = useState(false);
  const [ledgerDevices, setLedgerDevices] = useState<MobileLedgerDevice[]>([]);
  const [ledgerAccounts, setLedgerAccounts] = useState<MobileLedgerAccount[]>([]);
  const [ledgerAccountScanCount, setLedgerAccountScanCount] = useState(LEDGER_ACCOUNT_SCAN_BATCH_SIZE);
  const [selectedLedgerDeviceId, setSelectedLedgerDeviceId] = useState<string | null>(null);
  const [selectedLedgerAccountPaths, setSelectedLedgerAccountPaths] = useState<string[]>([]);
  const [ledgerScanLoading, setLedgerScanLoading] = useState(false);
  const ledgerScanStopRef = useRef<(() => void) | null>(null);
  const [importPrivateKey, setImportPrivateKey] = useState('');
  const [importPrivateKeyChain, setImportPrivateKeyChain] = useState<MobileWalletState['selectedChain']>('solana');
  const [restorePayload, setRestorePayload] = useState('');
  const [restorePairingCode, setRestorePairingCode] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasswordConfirm, setSetupPasswordConfirm] = useState('');
  const [confirmBackedUp, setConfirmBackedUp] = useState(false);
  const [confirmPasskeyOnlyAccess, setConfirmPasskeyOnlyAccess] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [assets, setAssets] = useState<MobileAsset[]>([]);
  const [assetsWalletId, setAssetsWalletId] = useState<string | null>(null);
  const [walletValueCache, setWalletValueCache] = useState<Record<string, { valueUsd: number; cachedAt: number }>>({});
  const [remoteActivity, setRemoteActivity] = useState<MobileActivity[]>([]);
  const [selectedAssetId, setSelectedAssetIdState] = useState<string | null>(null);
  const [assetPriceHistory, setAssetPriceHistory] = useState<MobileTokenPriceHistoryPoint[]>([]);
  const [assetMarketData, setAssetMarketData] = useState<MobileTokenMarketData | null>(null);
  const [assetPriceHistoryLoading, setAssetPriceHistoryLoading] = useState(false);
  const [assetPriceRange, setAssetPriceRange] = useState<7 | 30 | 90>(30);
  const [assetDetailsExpanded, setAssetDetailsExpanded] = useState(false);
  const [assetCleanupMode, setAssetCleanupMode] = useState<'burn' | 'close' | null>(null);
  const [assetBurnAmount, setAssetBurnAmount] = useState('');
  const [assetBurnConfirmation, setAssetBurnConfirmation] = useState('');
  const [assetCleanupLoading, setAssetCleanupLoading] = useState(false);
  const [assetCleanupError, setAssetCleanupError] = useState<string | null>(null);
  const [selectedAssetActivity, setSelectedAssetActivityState] = useState<MobileActivity | null>(null);
  const [assetTokenActivity, setAssetTokenActivity] = useState<MobileActivity[]>([]);
  const [assetTokenActivityLoading, setAssetTokenActivityLoading] = useState(false);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [manualAssetRefreshStatus, setManualAssetRefreshStatus] = useState<'idle' | 'refreshing' | 'success' | 'error'>('idle');
  useEffect(() => {
    if (manualAssetRefreshStatus !== 'success' && manualAssetRefreshStatus !== 'error') return;
    const timer = setTimeout(() => setManualAssetRefreshStatus('idle'), manualAssetRefreshStatus === 'success' ? 1800 : 3000);
    return () => clearTimeout(timer);
  }, [manualAssetRefreshStatus]);
  const [activityRefreshNonce, setActivityRefreshNonce] = useState(0);
  const [activityRefreshFailed, setActivityRefreshFailed] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [sendRecipient, setSendRecipient] = useState('');
  const [savedSendDraft, setSavedSendDraft] = useState<SendDraft | null>(null);
  const [loadedDraftKey, setLoadedDraftKey] = useState<string | null>(null);
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);
  const draftWriteQueue = useRef(createDraftWriteQueue()).current;
  const [activityDetailId, setActivityDetailId] = useState<string | null>(null);
  const [copiedActivityId, setCopiedActivityId] = useState(false);
  const [sendAmount, setSendAmount] = useState('');
  const [sendLoading, setSendLoading] = useState(false);
  const [stakingBusy, setStakingBusy] = useState(false);
  const [foxError, setFoxError] = useState<string | null>(null);
  const [foxNotice, setFoxNotice] = useState<string | null>(null);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [homePrivateValue, setHomePrivateValue] = useState<{ walletId: string; usd: number | null } | null>(null);
  const onPrivateValue = useCallback((walletId: string, usd: number | null) => setHomePrivateValue(current => current?.walletId === walletId && current.usd === usd ? current : { walletId, usd }), []);
  const [stakingError, setStakingError] = useState<string | null>(null);
  const [stakingNotice, setStakingNotice] = useState<MobileStakeNotice | null>(null);
  const [stakingReloadToken, setStakingReloadToken] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [walletListExpanded, setWalletListExpanded] = useState(false);
  const [homeWalletMenuExpanded, setHomeWalletMenuExpanded] = useState(false);
  const [labelWallet, setLabelWallet] = useState<MobileWallet | null>(null);
  const [walletLabelInput, setWalletLabelInput] = useState('');
  const [chainPickerVisible, setChainPickerVisible] = useState(false);
  const [walletPickerSearch, setWalletPickerSearch] = useState('');
  const [chainPickerSearch, setChainPickerSearch] = useState('');
  const [pickerRecents, setPickerRecents] = useState<PickerRecents>({});
  const pickerRecentsRef = useRef<PickerRecents>({});
  const pickerWrites = useRef(createDraftWriteQueue()).current;
  type PickerName = 'wallet' | 'chain' | 'send' | 'swapInput' | 'swapOutput';
  const pickerTriggers = useRef<Record<PickerName, View | null>>({ wallet: null, chain: null, send: null, swapInput: null, swapOutput: null });
  const pickerOrigin = useRef<{ name: PickerName; route: WalletRoute } | null>(null);

  const sendScreenVisible = nativeRoute === 'send';
  function setSendScreenVisible(visible: boolean) { setFlowVisible('send', visible); }
  const [sendAssetId, setSendAssetId] = useState<string | null>(null);
  const [sendAssetPickerVisible, setSendAssetPickerVisible] = useState(false);
  const [sendAssetSearch, setSendAssetSearch] = useState('');
  const [monadTokenAddress, setMonadTokenAddress] = useState('');
  const [monadTokenAsset, setMonadTokenAsset] = useState<MobileAsset | null>(null);
  const [monadTokenLoading, setMonadTokenLoading] = useState(false);
  const [monadTokenError, setMonadTokenError] = useState<string | null>(null);
  const [sendPrivate, setSendPrivate] = useState(false);
  const [privateSendReview, setPrivateSendReview] = useState(false);
  const [houdiniDeposit, setHoudiniDeposit] = useState<{ entry: HoudiniOrder; assetId: string; owner: string } | null>(null);
  const swapScreenVisible = nativeRoute === 'swap';
  function setSwapScreenVisible(visible: boolean) { setFlowVisible('swap', visible); }
  const [swapInputAssetId, setSwapInputAssetId] = useState<string | null>(null);
  const [swapOutputAssetId, setSwapOutputAssetId] = useState<string | null>(null);
  const [swapInputPickerVisible, setSwapInputPickerVisible] = useState(false);
  const [swapOutputPickerVisible, setSwapOutputPickerVisible] = useState(false);
  const [swapAssetSearch, setSwapAssetSearch] = useState('');
  const [swapDiscoveredAssets, setSwapDiscoveredAssets] = useState<MobileAsset[]>([]);
  const [swapDiscoveryLoading, setSwapDiscoveryLoading] = useState(false);
  const [swapAmount, setSwapAmount] = useState('');
  const [swapQuote, setSwapQuote] = useState<MobileSwapQuote | null>(null);
  const [swapSelectedRouteId, setSwapSelectedRouteId] = useState<string | null>(null);
  const [swapQuoteLoading, setSwapQuoteLoading] = useState(false);
  const [swapExecuteLoading, setSwapExecuteLoading] = useState(false);
  const [swapError, setSwapError] = useState<string | null>(null);
  const rebalanceScreenVisible = nativeRoute === 'rebalance';
  function setRebalanceScreenVisible(visible: boolean) { setFlowVisible('rebalance', visible); }
  const [rebalanceAssetSearch, setRebalanceAssetSearch] = useState('');
  const [rebalanceSelectedMints, setRebalanceSelectedMints] = useState<Set<string>>(new Set());
  const [rebalanceWeights, setRebalanceWeights] = useState<Record<string, string>>({});
  const [rebalancePlan, setRebalancePlan] = useState<MobileRebalanceLeg[]>([]);
  const [rebalanceError, setRebalanceError] = useState<string | null>(null);
  const [rebalanceExecuting, setRebalanceExecuting] = useState(false);
  const [rebalanceProgress, setRebalanceProgress] = useState<string | null>(null);
  const [rebalanceRiskAccepted, setRebalanceRiskAccepted] = useState(false);
  const [rebalanceEnablePrompt, setRebalanceEnablePrompt] = useState(false);
  const bridgeScreenVisible = nativeRoute === 'bridge';
  function setBridgeScreenVisible(visible: boolean) { setFlowVisible('bridge', visible); }
  const [bridgeAsset, setBridgeAsset] = useState<BridgeAsset>('native');
  const [bridgeAmount, setBridgeAmount] = useState('');
  const [bridgeToChain, setBridgeToChain] = useState<MobileWalletState['selectedChain']>('ethereum');
  const [bridgeDestinationWalletId, setBridgeDestinationWalletId] = useState<string | null>(null);
  const [bridgeExternalAddress, setBridgeExternalAddress] = useState('');
  const [bridgeZcashReview, setBridgeZcashReview] = useState(false);
  const bridgeRequestRef = useRef(0);
  const swapRequestRef = useRef(0);
  const sendRequestRef = useRef(0);
  const [bridgeQuote, setBridgeQuote] = useState<MobileBridgeQuoteSummary | null>(null);
  const [bridgeSelectedRouteId, setBridgeSelectedRouteId] = useState<string | null>(null);
  const [bridgeQuoteLoading, setBridgeQuoteLoading] = useState(false);
  const [bridgeExecuteLoading, setBridgeExecuteLoading] = useState(false);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [walletComposerVisible, setWalletComposerVisible] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [passkeyUnavailableMessage, setPasskeyUnavailableMessage] = useState<string | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const automaticBiometricUnlockAttemptedRef = useRef(false);
  const [reputation, setReputation] = useState<MobileReputationResponse>({
    spaces: [],
    totalPoints: '0',
    totalEffectivePoints: '0',
    source: 'none',
    refreshedAt: Date.now()
  });
  const [reputationLoading, setReputationLoading] = useState(false);
  const [reputationError, setReputationError] = useState<string | null>(null);
  const [reputationSpaceInput, setReputationSpaceInput] = useState('');
  const [reputationSaving, setReputationSaving] = useState(false);
  const [verificationSpaceInput, setVerificationSpaceInput] = useState('');
  const [verificationSaving, setVerificationSaving] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verification, setVerification] = useState<MobileVerificationResponse>({
    trackedSpaces: [],
    identities: [],
    totalVerified: 0,
    source: 'none',
    refreshedAt: Date.now()
  });
  const [verificationRefreshNonce, setVerificationRefreshNonce] = useState(0);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationLoadError, setVerificationLoadError] = useState<string | null>(null);
  const [governance, setGovernance] = useState<MobileGovernanceResponse>({
    trackedDaos: [],
    discoveredDaos: [],
    daos: [],
    memberDaos: 0,
    proposals: [],
    source: 'none',
    network: 'mainnet-beta',
    refreshedAt: Date.now()
  });
  const [selectedGovernanceDao, setSelectedGovernanceDao] = useState<string | null>(null);
  const [governanceRefreshNonce, setGovernanceRefreshNonce] = useState(0);
  const [governanceLoading, setGovernanceLoading] = useState(false);
  const [governanceError, setGovernanceError] = useState<string | null>(null);
  const [governanceDaoInput, setGovernanceDaoInput] = useState('');
  const [governanceSaving, setGovernanceSaving] = useState(false);
  const [governanceVotingProposalId, setGovernanceVotingProposalId] = useState<string | null>(null);
  const [governanceVoteError, setGovernanceVoteError] = useState<string | null>(null);
  const [governanceVoteResult, setGovernanceVoteResult] = useState<MobileGovernanceVoteResponse | null>(null);
  const [governanceShowFinalizing, setGovernanceShowFinalizing] = useState(false);
  const [expandedGovernanceProposal, setExpandedGovernanceProposal] = useState<string | null>(null);
  const [governanceEligibility, setGovernanceEligibility] = useState<MobileGovernanceEligibleDao[]>([]);
  const [governanceEligibilityLoading, setGovernanceEligibilityLoading] = useState(false);
  const [governanceEligibilityError, setGovernanceEligibilityError] = useState<string | null>(null);
  const [governanceEligibilityScanned, setGovernanceEligibilityScanned] = useState(false);
  const [exportPassword, setExportPassword] = useState('');

  useEffect(() => {
    if (!PASSKEY_WALLET_CREATION_ENABLED && setupMode === 'passkey') {
      setSetupMode('create');
    }
  }, [setupMode]);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportReveal, setExportReveal] = useState(false);
  const [exportedPrivateKey, setExportedPrivateKey] = useState<string | null>(null);
  const [copyReceipt, setCopyReceipt] = useState<{ address: string } | null>(null);
  useEffect(() => {
    if (!copyReceipt) return;
    const timer = setTimeout(() => setCopyReceipt(null), 1600);
    return () => clearTimeout(timer);
  }, [copyReceipt]);
  const [copiedPrivateKey, setCopiedPrivateKey] = useState(false);
  const [exportVerifiedWalletId, setExportVerifiedWalletId] = useState<string | null>(null);
  const [deviceLinkSession, setDeviceLinkSession] = useState<MobileDeviceLinkSession | null>(null);
  const [deviceLinkLoading, setDeviceLinkLoading] = useState(false);
  const mainScrollRef = useRef<ScrollView>(null);
  const mainScreenContentRef = useRef<View>(null);
  const settingsSectionRefs = useRef<Record<string, View | null>>({});
  const pendingManageSection = useRef<string | null>(null);
  const [activeSettingsCategory, setActiveSettingsCategory] = useState<MobileSettingsCategory>('wallet');
  const [expandedSettingsSections, setExpandedSettingsSections] = useState<Set<string>>(() => new Set(['current-wallet', 'backup']));
  const [solanaRpcInput, setSolanaRpcInput] = useState('');
  const [solanaRpcStatus, setSolanaRpcStatus] = useState<string | null>(null);
  const [solanaRpcSaving, setSolanaRpcSaving] = useState(false);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [qrScannerTarget, setQrScannerTarget] = useState<'restore' | 'send' | null>(null);
  const [discoverUrlInput, setDiscoverUrlInput] = useState(GRAPE_DISCOVER_DEFAULT_URL);
  const [discoverUrl, setDiscoverUrl] = useState(GRAPE_DISCOVER_DEFAULT_URL);
  const [discoverCurrentUrl, setDiscoverCurrentUrl] = useState(GRAPE_DISCOVER_DEFAULT_URL);
  const [discoverTitle, setDiscoverTitle] = useState('New tab');
  const [discoverSiteIconUrl, setDiscoverSiteIconUrl] = useState('');
  const [discoverCanGoBack, setDiscoverCanGoBack] = useState(false);
  const [discoverCanGoForward, setDiscoverCanGoForward] = useState(false);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverLoadError, setDiscoverLoadError] = useState<string | null>(null);
  const [discoverControlsExpanded, setDiscoverControlsExpanded] = useState(true);
  const [discoverMenuOpen, setDiscoverMenuOpen] = useState(false);
  const [discoverBookmarks, setDiscoverBookmarks] = useState<DiscoverBookmark[]>([]);
  const [discoverTabs, setDiscoverTabs] = useState<DiscoverTab[]>(() => [createDiscoverTab()]);
  const [activeDiscoverTabId, setActiveDiscoverTabId] = useState('');
  const [discoverBrowserStateLoaded, setDiscoverBrowserStateLoaded] = useState(false);
  const [discoverConnectedOrigins, setDiscoverConnectedOrigins] = useState<string[]>([]);
  const [discoverApproval, setDiscoverApproval] = useState<DiscoverApproval | null>(null);
  const [discoverApprovalPassword, setDiscoverApprovalPassword] = useState('');
  const [discoverPasswordFallback, setDiscoverPasswordFallback] = useState(false);
  const [mwaRequest, setMwaRequest] = useState<MWARequest | null>(null);
  const [mwaStatus, setMwaStatus] = useState<string | null>(null);
  const [approvalTransactionSummary, setApprovalTransactionSummary] = useState<TransactionSummary | null>(null);
  const [approvalTransactionLoading, setApprovalTransactionLoading] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const discoverWebViewRef = useRef<WebView>(null);
  const discoverAddressRef = useRef<TextInput>(null);
  const discoverAddressEditing = useRef(false);
  useEffect(() => {
    if (!discoverLoading) return;
    const timeout = setTimeout(() => {
      discoverWebViewRef.current?.stopLoading();
      setDiscoverLoading(false);
      setDiscoverLoadError('This page is taking too long to respond. Try again or open it in your browser.');
      setDiscoverControlsExpanded(true);
    }, 25_000);
    return () => clearTimeout(timeout);
  }, [discoverLoading, discoverUrl, activeDiscoverTabId]);
  useEffect(() => {
    if (mainTab !== 'discover' || !discoverControlsExpanded || discoverUrl) return;
    const frame = requestAnimationFrame(() => discoverAddressRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [mainTab, activeDiscoverTabId, discoverControlsExpanded, discoverUrl]);
  const activeDiscoverTab = useMemo(
    () => discoverTabs.find((tab) => tab.id === activeDiscoverTabId) ?? discoverTabs[0],
    [activeDiscoverTabId, discoverTabs]
  );
  const discoverIsBookmarked = useMemo(
    () => discoverBookmarks.some((bookmark) => bookmark.url === (discoverCurrentUrl || discoverUrl)),
    [discoverBookmarks, discoverCurrentUrl, discoverUrl]
  );

  useEffect(() => {
    let cancelled = false;
    const discoverTransactions = discoverApproval
      ? discoverApproval.request.method === 'signAllTransactions'
        ? Array.isArray(discoverApproval.request.params?.transactions)
          ? discoverApproval.request.params.transactions.filter((entry): entry is string => typeof entry === 'string')
          : []
        : typeof discoverApproval.request.params?.transaction === 'string'
          ? [discoverApproval.request.params.transaction]
          : []
      : [];
    const mwaTransactions = mwaRequest && (
      mwaRequest.__type === MWARequestType.SignTransactionsRequest ||
      mwaRequest.__type === MWARequestType.SignAndSendTransactionsRequest
    )
      ? mwaRequest.payloads.map((payload) => Buffer.from(payload).toString('base64'))
      : [];
    const transaction = discoverTransactions[0] ?? mwaTransactions[0];

    if (!transaction) {
      setApprovalTransactionSummary(null);
      setApprovalTransactionLoading(false);
      return () => { cancelled = true; };
    }

    setApprovalTransactionLoading(true);
    void inspectTransaction(transaction, new Connection(getMobileSolanaRpcUrl(), 'confirmed'))
      .then(async (summary) => {
        const pricingMints = [...new Set([
          MOBILE_JUPITER_SOL_MINT,
          ...summary.balanceChanges.map((change) =>
            change.assetAddress?.trim() || (change.assetLabel === 'SOL' ? MOBILE_JUPITER_SOL_MINT : '')
          )
        ].filter(Boolean))];
        const pricing: Record<string, { usdPrice: number | null; priceChange24h: number | null }> =
          await fetchMobileJupiterPrices(pricingMints).catch(() => ({}));
        const solPrice = pricing[MOBILE_JUPITER_SOL_MINT]?.usdPrice ?? null;
        return {
          ...summary,
          feeUsd: summary.estimatedFeeLamports != null && solPrice != null
            ? (summary.estimatedFeeLamports / 1_000_000_000) * solPrice
            : null,
          balanceChanges: summary.balanceChanges.map((change) => {
            const mint = change.assetAddress?.trim() || (change.assetLabel === 'SOL' ? MOBILE_JUPITER_SOL_MINT : '');
            const price = mint ? pricing[mint]?.usdPrice ?? null : null;
            const rawAmount = Number(change.rawAmount);
            return {
              ...change,
              priceUsd: price,
              valueUsd: price != null && Number.isFinite(rawAmount) ? (rawAmount / 10 ** change.decimals) * price : null
            };
          })
        } satisfies TransactionSummary;
      })
      .then((summary) => {
        if (!cancelled) setApprovalTransactionSummary(summary);
      })
      .catch(() => {
        if (!cancelled) setApprovalTransactionSummary(null);
      })
      .finally(() => {
        if (!cancelled) setApprovalTransactionLoading(false);
      });

    return () => { cancelled = true; };
  }, [discoverApproval, mwaRequest]);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      AsyncStorage.getItem(MOBILE_DISCOVER_BOOKMARKS_KEY),
      AsyncStorage.getItem(MOBILE_DISCOVER_TABS_KEY)
    ]).then(([bookmarksRaw, tabsRaw]) => {
      if (!mounted) return;
      try {
        const bookmarks = bookmarksRaw ? JSON.parse(bookmarksRaw) as DiscoverBookmark[] : [];
        if (Array.isArray(bookmarks)) setDiscoverBookmarks(bookmarks.filter((item) => item?.url && item?.title));
      } catch {
        // Keep an empty bookmark library if older browser data is malformed.
      }
      try {
        const savedTabs = tabsRaw ? JSON.parse(tabsRaw) as DiscoverTab[] : [];
        const validTabs = Array.isArray(savedTabs) ? savedTabs.filter((item) => item?.id && typeof item.url === 'string') : [];
        if (validTabs.length > 0) {
          setDiscoverTabs(validTabs);
          setActiveDiscoverTabId(validTabs[0].id);
          setDiscoverUrl(validTabs[0].url);
          setDiscoverCurrentUrl(validTabs[0].url);
          setDiscoverUrlInput(validTabs[0].url);
          setDiscoverControlsExpanded(!validTabs[0].url);
        }
      } catch {
        // Keep the default tab if older browser data is malformed.
      }
      setDiscoverBrowserStateLoaded(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    let active = true;
    const listener = initializeMWAEventListener(
      (request) => {
        if (!active) return;
        setMwaStatus(null);
        setMwaRequest(request);
      },
      (sessionEvent: MWASessionEvent) => {
        if (!active) return;
        if (sessionEvent.__type === MWASessionEventType.LowPowerNoConnectionEvent) {
          setMwaStatus('Android battery saver blocked the dApp connection. Disable battery saver and try again.');
          return;
        }
        if (sessionEvent.__type === MWASessionEventType.SessionErrorEvent) {
          setMwaStatus('The Mobile Wallet Adapter session could not be completed.');
          return;
        }
        if (
          sessionEvent.__type === MWASessionEventType.SessionServingCompleteEvent ||
          sessionEvent.__type === MWASessionEventType.SessionTerminatedEvent
        ) {
          setMwaRequest(null);
          setTimeout(() => BackHandler.exitApp(), 120);
        }
      }
    );

    const startSession = async (url: string | null) => {
      if (!url?.startsWith('solana-wallet:')) return;
      try {
        setMwaStatus('Connecting to the Solana dApp…');
        await initializeMobileWalletAdapterSession('Grape Wallet', MWA_CONFIG);
        if (active) setMwaStatus(null);
      } catch (unknownError) {
        const message = unknownError instanceof Error ? unknownError.message : 'Unable to start Mobile Wallet Adapter.';
        if (active && !message.toLowerCase().includes('already created')) setMwaStatus(message);
      }
    };

    void Linking.getInitialURL().then(startSession);
    const urlSubscription = Linking.addEventListener('url', ({ url }) => void startSession(url));
    return () => {
      active = false;
      listener.remove();
      urlSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (
      screen !== 'locked' ||
      automaticBiometricUnlockAttemptedRef.current ||
      !walletState.biometricEnabled ||
      !biometricAvailable ||
      walletState.passkeyWallet ||
      submitLoading ||
      biometricLoading
    ) {
      return;
    }

    automaticBiometricUnlockAttemptedRef.current = true;
    void handleBiometricUnlock({ silentCancellation: true });
  }, [biometricAvailable, biometricLoading, screen, submitLoading, walletState.biometricEnabled, walletState.passkeyWallet]);

  useEffect(() => {
    if (!activeDiscoverTabId && discoverTabs[0]) setActiveDiscoverTabId(discoverTabs[0].id);
  }, [activeDiscoverTabId, discoverTabs]);

  useEffect(() => {
    if (!discoverBrowserStateLoaded) return;
    void AsyncStorage.setItem(MOBILE_DISCOVER_BOOKMARKS_KEY, JSON.stringify(discoverBookmarks));
  }, [discoverBookmarks, discoverBrowserStateLoaded]);

  useEffect(() => {
    if (!discoverBrowserStateLoaded) return;
    void AsyncStorage.setItem(MOBILE_DISCOVER_TABS_KEY, JSON.stringify(discoverTabs));
  }, [discoverBrowserStateLoaded, discoverTabs]);

  useEffect(() => {
    const iconUrls = [...GRAPE_DISCOVER_FAVORITES, ...Object.values(DISCOVER_FAVORITES_BY_CHAIN).flat()]
      .map((favorite) => getDiscoverSiteIcon(favorite.url));
    void Promise.all(iconUrls.filter((iconUrl) => !isSvgUri(iconUrl)).map((iconUrl) => Image.prefetch(iconUrl).catch(() => false)));
  }, []);
  useEffect(() => {
    if (mainTab === 'discover') {
      setDiscoverControlsExpanded(!discoverUrl);
    }
  }, [mainTab]);
  const parsedRestorePayload = useMemo(() => {
    if (!restorePayload.trim()) {
      return null;
    }
    try {
      return parseDeviceLinkPayloadText(restorePayload);
    } catch {
      return null;
    }
  }, [restorePayload]);


  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (mounted) setReduceMotion(enabled); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  function requestNavigation(action: () => void) {
    if (!navigationRef.isReady()) return;
    deferredNavigation.request(action, navigationBusy.current);
  }

  function setMainTab(tab: MainTab) {
    if (isWalletTab(tab)) {
      if (!navigationRef.isReady()) setMainTabState(tab);
      requestNavigation(() => {
        const root = navigationRef.getRootState();
        if (root && root.index > 0) navigationRef.dispatch({ ...StackActions.popToTop(), target: root.key });
        navigationRef.navigate('tabs', { screen: tab });
      });
    } else {
      requestNavigation(() => navigationRef.navigate(tab));
    }
  }

  function setFlowVisible(route: 'send' | 'swap' | 'bridge' | 'rebalance', visible: boolean) {
    if (visible) { dismissSelectionPickers(); requestNavigation(() => navigationRef.navigate(route)); }
    else if (navigationRef.isReady() && navigationRef.getCurrentRoute()?.name === route) {
      requestNavigation(() => { if (navigationRef.getCurrentRoute()?.name === route && navigationRef.canGoBack()) navigationRef.goBack(); });
    }
  }

  function setSelectedAssetId(id: string | null) {
    if (id) {
      const selectionId = ++assetSelectionId.current;
      setSelectedAssetIdState(id);
      setSelectedAssetActivityState(null);
      setAssetCleanupMode(null);
      setAssetBurnConfirmation('');
      requestNavigation(() => navigationRef.navigate('asset', { selectionId }));
    } else if (['asset', 'assetActivity'].includes(navigationRef.getCurrentRoute()?.name ?? '')) {
      requestNavigation(() => navigationRef.dispatch(StackActions.popToTop()));
    } else setSelectedAssetIdState(null);
  }

  function setSelectedAssetActivity(activity: MobileActivity | null) {
    if (activity) {
      const selectionId = ++assetActivitySelectionId.current;
      setSelectedAssetActivityState(activity);
      requestNavigation(() => navigationRef.navigate('assetActivity', { selectionId }));
    } else if (navigationRef.getCurrentRoute()?.name === 'assetActivity') requestNavigation(() => navigationRef.goBack());
    else setSelectedAssetActivityState(null);
  }

  function handleNativeSceneClosed(route: string, selectionId?: number) {
    const active = navigationRef.getCurrentRoute()?.name;
    if (route === 'asset' && selectionId === assetSelectionId.current && active !== 'asset' && active !== 'assetActivity') setSelectedAssetIdState(null);
    if (route === 'assetActivity' && selectionId === assetActivitySelectionId.current && active !== 'assetActivity') setSelectedAssetActivityState(null);
  }

  function handleNativeRouteChange() {
    const route = navigationRef.getCurrentRoute()?.name as WalletRoute | undefined;
    if (!route) return;
    if (route !== nativeRoute) dismissSelectionPickers();
    setNativeRoute(route);
    if (isWalletTab(route)) setMainTabState(route);
    Keyboard.dismiss();
  }

  function handleMainTabPress(tab: MainTab) {
    Keyboard.dismiss();
    if (tab === mainTab) {
      mainScrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
      return;
    }
    setMainTab(tab);
  }

  const returnToSetupChoices = useCallback(() => {
    Keyboard.dismiss();
    setSetupStep('choose');
    setError(null);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || screen !== 'setup' || setupStep !== 'details') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (qrScannerVisible) setQrScannerVisible(false);
      else if (!submitLoading && !biometricLoading) returnToSetupChoices();
      return true;
    });
    return () => subscription.remove();
  }, [screen, setupStep, qrScannerVisible, submitLoading, biometricLoading, returnToSetupChoices]);

  useEffect(() => {
    if (Platform.OS !== 'android' || screen !== 'ready') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      // Approval sheets must be explicitly approved or rejected, never silently dismissed.
      if (sendLoading || swapExecuteLoading || bridgeExecuteLoading || submitLoading || biometricLoading || discoverApproval || mwaRequest) return true;
      Keyboard.dismiss();
      if (transactionReview) { setTransactionReview(null); return true; }
      if (activityDetailId) { setActivityDetailId(null); return true; }
      if (qrScannerVisible) { setQrScannerVisible(false); return true; }
      if (sendAssetPickerVisible) { setSendAssetPickerVisible(false); return true; }
      if (swapInputPickerVisible) { setSwapInputPickerVisible(false); return true; }
      if (swapOutputPickerVisible) { setSwapOutputPickerVisible(false); return true; }
      if (chainPickerVisible) { setChainPickerVisible(false); return true; }
      if (homeWalletMenuExpanded) { setHomeWalletMenuExpanded(false); return true; }
      if (walletComposerVisible) { setWalletComposerVisible(false); return true; }
      if (privateSendReview) { setPrivateSendReview(false); return true; }
      if (bridgeZcashReview) { setBridgeZcashReview(false); return true; }
      if (nativeRoute === 'discover') {
        if (discoverMenuOpen) { setDiscoverMenuOpen(false); return true; }
        if (discoverControlsExpanded && discoverUrl) { setDiscoverControlsExpanded(false); return true; }
        if (discoverCanGoBack) { discoverWebViewRef.current?.goBack(); return true; }
      }
      return false;
    });
    return () => subscription.remove();
  }, [nativeRoute, activityDetailId, transactionReview, screen, mainTab, sendLoading, swapExecuteLoading, bridgeExecuteLoading, submitLoading, biometricLoading, discoverApproval, mwaRequest,
    qrScannerVisible, sendAssetPickerVisible, swapInputPickerVisible, swapOutputPickerVisible, chainPickerVisible,
    homeWalletMenuExpanded, walletComposerVisible, privateSendReview, bridgeZcashReview, sendScreenVisible,
    swapScreenVisible, rebalanceScreenVisible, bridgeScreenVisible, discoverMenuOpen, discoverControlsExpanded,
    discoverUrl, discoverCanGoBack, selectedAssetId, selectedAssetActivity]);

  const stackSigningBusy = privacyBusy || stakingBusy || sendLoading || swapExecuteLoading || bridgeExecuteLoading || rebalanceExecuting || assetCleanupLoading || submitLoading || biometricLoading;
  navigationBusy.current = stackSigningBusy;
  const stackRemovalBlocked = stackSigningBusy || !!transactionReview || !!discoverApproval || !!mwaRequest || !!activityDetailId || qrScannerVisible || walletComposerVisible;
  useEffect(() => {
    deferredNavigation.flush(stackSigningBusy);
  }, [deferredNavigation, stackSigningBusy]);

  const selectedWallet = useMemo(() => getSelectedWallet(walletState), [walletState]);
  const copiedReceiveAddress = Boolean(copyReceipt && copyReceipt.address === selectedWallet?.address);
  const portfolioStakingAvailable = selectedWallet?.chain === 'solana';
  const portfolioNftsAvailable = !!selectedWallet && ['solana', 'ethereum', 'monad', 'sui'].includes(selectedWallet.chain);
  useEffect(() => { setSubmissionNotice(null); setTransactionReview(null); setActivityDetailId(null); setStakingError(null); setStakingNotice(null); }, [selectedWallet?.id, screen]);
  useEffect(() => { deferredNavigation.clear(); if (navigationRef.isReady()) navigationRef.resetRoot({ index: 0, routes: [{ name: 'tabs' }] }); }, [selectedWallet?.id, walletState.selectedChain, navigationRef, deferredNavigation]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppVisibility(state);
      if (state !== 'active') setTransactionReview(null);
    });
    return () => subscription.remove();
  }, []);
  const approvalEpoch = useRef(0);
  useEffect(() => { approvalEpoch.current += 1; }, [screen, appVisibility, selectedWallet?.id]);
  const latestWalletState = useRef(walletState);
  latestWalletState.current = walletState;

  useEffect(() => {
    if (screen !== 'ready' || appVisibility !== 'active' || !selectedWallet) return;
    const pending = walletState.activities.filter((item) => walletState.wallets.some(wallet => wallet.id === item.walletId && wallet.chain === item.chain) && item.status === 'unknown' && item.signature && ['solana', 'ethereum', 'monad', 'zcash'].includes(item.chain)).slice(0, 20);
    if (!pending.length) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function reconcile() {
      const results = await Promise.all(pending.map(async (item) => ({
        item, status: item.chain === 'zcash' ? await getZcashSubmissionStatus(item.signature) : await fetchSubmissionStatus(item.chain, item.signature, item.chain === 'solana' ? getMobileSolanaRpcUrl() : item.chain === 'ethereum' ? getMobileEthereumRpcUrl() : getMobileMonadRpcUrl())
      })));
      if (!active) return;
      const updates = results.filter(({ status }) => status !== 'unknown');
      if (updates.length) {
        const current = latestWalletState.current;
        const next = { ...current, activities: current.activities.map((item) => {
          const update = updates.find((entry) => entry.item.id === item.id && entry.item.walletId === item.walletId);
          return update ? { ...item, status: update.status } : item;
        }) };
        latestWalletState.current = next;
        setWalletState(next);
        void persistMobileWalletState(next).catch(() => undefined);
      } else {
        timer = setTimeout(() => { void reconcile(); }, 15_000);
      }
    }
    void reconcile();
    return () => { active = false; clearTimeout(timer); };
  }, [appVisibility, screen, selectedWallet, walletState.activities, walletState.wallets]);
  const pickerAssetScope = selectedWallet ? `assets:${selectedWallet.chain}:${selectedWallet.id}` : 'assets:none';
  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem('grape:picker-recents').then((raw) => {
      if (!mounted) return;
      const next = { ...parsePickerRecents(raw), ...pickerRecentsRef.current };
      pickerRecentsRef.current = next;
      setPickerRecents(next);
    }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (!discoverApproval && !mwaRequest) return;
    setHomeWalletMenuExpanded(false); setChainPickerVisible(false); setSendAssetPickerVisible(false);
    setSwapInputPickerVisible(false); setSwapOutputPickerVisible(false);
  }, [discoverApproval, mwaRequest]);
  function rememberSelection(scope: string, id: string) {
    const next = rememberPickerSelection(pickerRecentsRef.current, scope, id);
    pickerRecentsRef.current = next;
    setPickerRecents(next);
    void pickerWrites(() => AsyncStorage.setItem('grape:picker-recents', JSON.stringify(next))).catch(() => undefined);
    if (walletState.hapticsEnabled !== false && Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
  }
  function dismissSelectionPickers() {
    setHomeWalletMenuExpanded(false); setChainPickerVisible(false); setSendAssetPickerVisible(false);
    setSwapInputPickerVisible(false); setSwapOutputPickerVisible(false);
  }
  function openSelectionPicker(name: PickerName) {
    Keyboard.dismiss();
    pickerOrigin.current = { name, route: nativeRoute };
    if (name === 'wallet') { setWalletPickerSearch(''); setHomeWalletMenuExpanded(true); }
    if (name === 'chain') { setChainPickerSearch(''); setChainPickerVisible(true); }
    if (name === 'send') { setSendAssetSearch(''); setSendAssetPickerVisible(true); }
    if (name === 'swapInput') { setSwapAssetSearch(''); setSwapInputPickerVisible(true); }
    if (name === 'swapOutput') { setSwapAssetSearch(''); setSwapOutputPickerVisible(true); }
  }
  function restorePickerFocus() {
    const origin = pickerOrigin.current;
    if (!origin || discoverApproval || mwaRequest) return;
    requestAnimationFrame(() => {
      if (navigationRef.getCurrentRoute()?.name !== origin.route) return;
      const target = pickerTriggers.current[origin.name];
      if (!target) return;
      const handle = findNodeHandle(target);
      if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
    });
  }

  const discoverWallet = useMemo(
    () => (selectedWallet?.chain === 'solana' ? selectedWallet : walletState.wallets.find((wallet) => wallet.chain === 'solana') ?? null),
    [selectedWallet, walletState.wallets]
  );
  const discoverZcashWallet = useMemo(
    () => (selectedWallet?.chain === 'zcash' ? selectedWallet : walletState.wallets.find((wallet) => wallet.chain === 'zcash') ?? null),
    [selectedWallet, walletState.wallets]
  );
  const discoverApprovalWallet = discoverApproval?.request.method.startsWith('zcash_') ? discoverZcashWallet : discoverWallet;
  const selectedChainMeta = chainMeta(walletState.selectedChain);
  const selectedDiscoverFavorites = DISCOVER_FAVORITES_BY_CHAIN[walletState.selectedChain];
  const activeTheme = useMemo(
    () => getMobileTheme(walletState.selectedTheme ?? DEFAULT_THEME, walletState.customTheme),
    [walletState.customTheme, walletState.selectedTheme]
  );
  const setupCredentialKind: MobileWalletState['credentialKind'] = 'password';
  const setupCredentialLabel = getCredentialLabel(setupCredentialKind);
  const setupCredentialTitle = getCredentialTitle(setupCredentialKind);
  const setupCredentialInvalidMessage = getCredentialInvalidMessage(setupCredentialKind);
  const walletCredentialLabel = getCredentialLabel(walletState.credentialKind);
  const walletCredentialTitle = getCredentialTitle(walletState.credentialKind);
  const biometricFallbackLabel = walletState.passkeyWallet ? 'Use passkey' : `Use ${walletCredentialLabel}`;
  const deviceScreen = Dimensions.get('screen');
  const tabletDevice = Platform.OS === 'ios' ? Platform.isPad : Math.min(deviceScreen.width, deviceScreen.height) >= 600;
  const layout = getWalletLayout(width, height, fontScale, safeAreaInsets.left + safeAreaInsets.right, tabletDevice);
  const styles = useMemo(() => createStyles(activeTheme, layout.tablet), [activeTheme, layout.tablet]);
  const backgroundAsset = THEME_BACKGROUND_ASSETS[activeTheme.id];
  const isCompact = width < 390;
  const isWide = layout.tablet;
  const dashboardColumns = layout.columns;
  const contentMaxWidth = isWide ? 1180 : 560;
  const screenPadding = layout.padding;
  const footerSafeInset = Platform.OS === 'android' ? Math.max(safeAreaInsets.bottom, 12) : safeAreaInsets.bottom;
  const footerClearance = isWide ? safeAreaInsets.bottom + 12 : 74 + footerSafeInset;
  const paperTheme = useMemo(
    () => ({
        ...MD3DarkTheme,
        roundness: 7,
        colors: {
          ...MD3DarkTheme.colors,
          primary: activeTheme.grape,
          secondary: '#b57bff',
          background: activeTheme.bg,
          surface: activeTheme.panel,
          surfaceVariant: 'rgba(255,255,255,0.06)',
          backdrop: Platform.OS === 'android' ? 'rgba(4, 6, 12, 0.76)' : MD3DarkTheme.colors.backdrop,
          outline: activeTheme.panelBorder,
          onSurface: activeTheme.text,
          onSurfaceVariant: activeTheme.muted,
          error: activeTheme.danger
        }
      }),
    [activeTheme]
  );
  const launchHalo = useRef(new Animated.Value(0.35)).current;
  const screenEnterOpacity = useRef(new Animated.Value(0)).current;
  const screenEnterLift = useRef(new Animated.Value(12)).current;
  const screenEnterScale = useRef(new Animated.Value(0.98)).current;
  const refreshSpin = useRef(new Animated.Value(0)).current;
  const lockBreathScale = useRef(new Animated.Value(1)).current;
  const lockHaloPulse = useRef(new Animated.Value(0.18)).current;
  const chainWallets = useMemo(
    () => dedupeVisibleWallets(walletState.wallets.filter((wallet) => wallet.chain === walletState.selectedChain)),
    [walletState.selectedChain, walletState.wallets]
  );
  useEffect(() => {
    setHomeWalletMenuExpanded(false);
  }, [walletState.selectedChain]);
  const availableChains = useMemo(
    () => chains.filter((item) => walletState.wallets.some((wallet) => wallet.chain === item.id)),
    [walletState.wallets]
  );
  const walletGroups = useMemo(() => groupWalletsBySource(dedupeVisibleWallets(walletState.wallets)), [walletState.wallets]);
  const chainWalletGroups = useMemo(() => groupWalletsBySource(chainWallets), [chainWallets]);
  const cachedWalletValues = walletState.wallets
    .map((wallet) => walletValueCache[wallet.id]?.valueUsd)
    .filter((value): value is number => Number.isFinite(value));
  const cachedWalletTotal = cachedWalletValues.reduce((sum, value) => sum + value, 0);
  const formatCachedWalletValue = (value: number) =>
    value.toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  const filteredActivity = useMemo(
    () => {
      if (!selectedWallet) {
        return [];
      }

      const local = walletState.activities.filter((activity) => activity.walletId === selectedWallet.id);
      const remote = remoteActivity.filter((activity) => activity.walletId === selectedWallet.id);
      const merged = new Map<string, MobileActivity>();

      [...remote, ...local].forEach((activity) => {
        const key = activity.signature || activity.id;
        if (!merged.has(key)) {
          merged.set(key, activity);
        }
      });

      return [...merged.values()].sort((left, right) => right.timestamp - left.timestamp);
    },
    [remoteActivity, selectedWallet, walletState.activities]
  );
  const activityDetail = filteredActivity.find((item) => (item.signature || item.id) === activityDetailId) ?? null;
  const headlineAsset = assets[0];
  const pricedPortfolio = useMemo(() => {
    const pricedAssets = assets.filter((asset) => /^\s*\$/.test(asset.valueLabel));
    return {
      count: pricedAssets.length,
      totalUsd: pricedAssets.reduce((sum, asset) => sum + parseMobileUsdLabel(asset.valueLabel), 0)
    };
  }, [assets]);
  const solPriceUsd = getMobileAssetPriceUsd(assets.find((asset) => asset.symbol.toUpperCase() === 'SOL') ?? ({ valueLabel: '' } as MobileAsset));
  const canShowSolBalance = pricedPortfolio.count > 0 && solPriceUsd > 0;
  const publicHoldingsSummary = pricedPortfolio.count > 0
    ? balanceUnit === 'SOL' && canShowSolBalance
      ? `${(pricedPortfolio.totalUsd / solPriceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} SOL`
      : `$${pricedPortfolio.totalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : assets.length === 0
      ? '--'
      : headlineAsset ? formatMobileTokenQuantity(headlineAsset) : '--';
  const privateHomeVisible = selectedWallet?.chain === 'solana' && selectedWallet.source !== 'ledger' && walletState.privateBalanceAddonEnabled && !walletState.hiddenPrivateBalances?.includes(privateWalletKey(selectedWallet));
  const knownPrivateUsd = privateHomeVisible && homePrivateValue?.walletId === selectedWallet?.id ? homePrivateValue?.usd : null;
  const holdingsSummary = knownPrivateUsd != null && pricedPortfolio.count > 0
    ? balanceUnit === 'SOL' && canShowSolBalance
      ? `${((pricedPortfolio.totalUsd + knownPrivateUsd) / solPriceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} SOL`
      : `$${(pricedPortfolio.totalUsd + knownPrivateUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : publicHoldingsSummary;
  const portfolioAssets = useMemo(() => assets.filter(asset => asset.tokenType !== 'nft'), [assets]);
  const visibleSortedAssets = useMemo(() => {
    return portfolioAssets
      .filter((asset) => asset.tokenType === 'native' || asset.tokenType === 'nft' || !walletState.hideZeroBalances || (asset.amountUi ?? 0) > 0)
      .filter((asset) => {
        if (!walletState.hideLowValueTokens || asset.tokenType === 'native' || asset.tokenType === 'nft') return true;
        if (!/^\s*\$/.test(asset.valueLabel)) return false;
        const labeledValue = parseMobileUsdLabel(asset.valueLabel);
        const holdingValue = asset.valueLabel.includes('price')
          ? labeledValue * (asset.amountUi ?? 0)
          : labeledValue;
        return holdingValue >= 0.1;
      })
      .sort((left, right) => {
        const valueDifference = parseMobileUsdLabel(right.valueLabel) - parseMobileUsdLabel(left.valueLabel);
        if (Math.abs(valueDifference) > 0.000001) return valueDifference;
        const amountDifference = (right.amountUi ?? 0) - (left.amountUi ?? 0);
        if (Math.abs(amountDifference) > 0.000001) return amountDifference;
        return left.symbol.localeCompare(right.symbol);
      });
  }, [portfolioAssets, walletState.hideLowValueTokens, walletState.hideZeroBalances]);
  const selectedAsset = useMemo(
    () => assets.find((asset) => asset.id === selectedAssetId) ?? null,
    [assets, selectedAssetId]
  );
  useEffect(() => {
    void AsyncStorage.getItem(MOBILE_WALLET_VALUE_CACHE_KEY).then((raw) => {
      if (!raw) return;
      try {
        setWalletValueCache(JSON.parse(raw) as Record<string, { valueUsd: number; cachedAt: number }>);
      } catch {
        // Ignore corrupt display-only cache entries.
      }
    });
  }, []);
  useEffect(() => {
    if (!selectedWallet || assetsLoading) return;
    const valueUsd = assets.reduce((sum, asset) => sum + parseMobileUsdLabel(asset.valueLabel), 0);
    if (!Number.isFinite(valueUsd)) return;
    setWalletValueCache((current) => {
      const next = { ...current, [selectedWallet.id]: { valueUsd, cachedAt: Date.now() } };
      void AsyncStorage.setItem(MOBILE_WALLET_VALUE_CACHE_KEY, JSON.stringify(next));
      return next;
    });
  }, [assets, assetsLoading, selectedWallet]);
  useEffect(() => {
    if (!walletListExpanded && !homeWalletMenuExpanded) return;
    let active = true;
    const staleWallets = walletState.wallets.filter((candidate) => {
      const cached = walletValueCache[candidate.id];
      return !cached || Date.now() - cached.cachedAt >= MOBILE_WALLET_VALUE_CACHE_TTL_MS;
    });
    void (async () => {
      for (let index = 0; index < staleWallets.length; index += 3) {
        const batch = staleWallets.slice(index, index + 3);
        const results = await Promise.allSettled(batch.map((candidate) => loadWalletAssetsFast(candidate)));
        if (!active) return;
        setWalletValueCache((current) => {
          const next = { ...current };
          results.forEach((result, resultIndex) => {
            if (result.status !== 'fulfilled') return;
            const valueUsd = result.value.reduce((sum, asset) => sum + parseMobileUsdLabel(asset.valueLabel), 0);
            next[batch[resultIndex].id] = { valueUsd, cachedAt: Date.now() };
          });
          void AsyncStorage.setItem(MOBILE_WALLET_VALUE_CACHE_KEY, JSON.stringify(next));
          return next;
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [homeWalletMenuExpanded, walletListExpanded, walletState.wallets]);
  useEffect(() => {
    let active = true;
    setAssetPriceHistory([]);
    setAssetMarketData(null);
    setAssetPriceRange(30);
    setAssetDetailsExpanded(false);
    setSelectedAssetActivityState(null);
    setAssetTokenActivity([]);
    if (!selectedAsset || selectedAsset.chain !== 'solana' || !selectedAsset.address) {
      setAssetPriceHistoryLoading(false);
      return () => {
        active = false;
      };
    }

    setAssetPriceHistoryLoading(true);
    void fetchMobileSolanaTokenMarket(selectedAsset.address)
      .then((market) => {
        if (active) {
          setAssetPriceHistory(market.history);
          setAssetMarketData(market.marketData);
        }
      })
      .catch(() => {
        if (active) setAssetPriceHistory([]);
      })
      .finally(() => {
        if (active) setAssetPriceHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAsset?.address, selectedAsset?.chain]);
  useEffect(() => {
    let active = true;
    if (!selectedAsset || selectedAsset.chain !== 'solana' || !selectedWallet) {
      setAssetTokenActivity([]);
      setAssetTokenActivityLoading(false);
      return () => {
        active = false;
      };
    }

    setAssetTokenActivityLoading(true);
    const activityAddress = selectedAsset.accountAddress ?? selectedWallet.address;
    void loadMobileTokenActivity(selectedWallet, activityAddress)
      .then((items) => {
        if (active) setAssetTokenActivity(items);
      })
      .catch(() => {
        if (active) setAssetTokenActivity([]);
      })
      .finally(() => {
        if (active) setAssetTokenActivityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAsset?.accountAddress, selectedAsset?.chain, selectedAsset?.id, selectedWallet]);
  const totalEffectiveReputationPoints = useMemo(
    () => formatWholeNumberString(reputation.totalEffectivePoints),
    [reputation.totalEffectivePoints]
  );
  const totalLatestSeasonReputationPoints = useMemo(
    () => formatWholeNumberString(reputation.spaces.reduce((sum, space) => sum + BigInt(space.latestSeasonPoints), BigInt(0)).toString()),
    [reputation.spaces]
  );
  const trackedVerificationSpaceCount = useMemo(
    () => walletState.trackedVerificationSpaceIds.length,
    [walletState.trackedVerificationSpaceIds]
  );
  const verifiedIdentityCount = useMemo(
    () => verification.identities.filter((identity) => identity.verified).length,
    [verification.identities]
  );
  const verifiedDaoCount = useMemo(
    () => new Set(verification.identities.filter((identity) => identity.verified).map((identity) => identity.daoId)).size,
    [verification.identities]
  );
  const trustedDappOrigins = useMemo(
    () => new Set((walletState.trustedDappOrigins ?? []).map((origin) => origin.toLowerCase())),
    [walletState.trustedDappOrigins]
  );
  const discoverApprovalRequiresReauth =
    !!discoverApproval && walletState.dappApprovalMode === 'strict' && !['connect', 'zcash_requestAccounts'].includes(discoverApproval.request.method);
  const discoverAuthMethod = approvalAuthenticationMethod({ requiresReauth: discoverApprovalRequiresReauth, passkey: !!walletState.passkeyWallet, deviceAvailable: walletState.biometricEnabled && biometricAvailable, passwordFallback: discoverPasswordFallback });
  useEffect(() => { setSelectedGovernanceDao(null); setGovernance((current) => ({ ...current, daos: [], proposals: [] })); }, [selectedWallet?.address]);
  const visibleGovernanceDaos = useMemo(
    () => governance.daos.filter((dao) => dao.votingPower?.some((power) => hasPositiveGovernancePower(power.amount))).sort((a, b) => compareGovernancePower(b.votingPower ?? [], a.votingPower ?? []) || a.realmName.localeCompare(b.realmName) || a.daoId.localeCompare(b.daoId)),
    [governance.daos]
  );
  const participatingGovernanceDaoIds = useMemo(
    () => new Set(visibleGovernanceDaos.map((dao) => dao.daoId)), [visibleGovernanceDaos]
  );
  const visibleGovernanceProposals = useMemo(
    () => governance.proposals.filter((proposal) => participatingGovernanceDaoIds.has(proposal.daoId) && proposal.daoId === selectedGovernanceDao),
    [governance.proposals, participatingGovernanceDaoIds, selectedGovernanceDao]
  );
  const actionableGovernanceProposalCount = visibleGovernanceProposals.filter((proposal) => proposal.canVote).length;
  const totalGovernanceDaoCount = participatingGovernanceDaoIds.size;
  const sendAssets = useMemo(
    () => {
      const transferable = assets.filter((asset) => asset.tokenType !== 'nft');
      return monadTokenAsset && !transferable.some((asset) => asset.id === monadTokenAsset.id) ? [...transferable, monadTokenAsset] : transferable;
    },
    [assets, monadTokenAsset]
  );
  const selectedSendAsset = useMemo(() => {
    if (sendAssetId) {
      return sendAssets.find((asset) => asset.id === sendAssetId) ?? null;
    }

    return sendAssets[0] ?? null;
  }, [sendAssets, sendAssetId]);
  useEffect(() => {
    if (!sendScreenVisible || selectedWallet?.chain !== 'monad') {
      setMonadTokenAsset(null);
      setMonadTokenError(null);
      setMonadTokenLoading(false);
      return;
    }
    const tokenAddress = monadTokenAddress.trim();
    if (!tokenAddress) {
      setMonadTokenAsset(null);
      setMonadTokenError(null);
      return;
    }
    let cancelled = false;
    const timeout = setTimeout(() => {
      setMonadTokenLoading(true);
      void loadMobileMonadTokenAsset(selectedWallet.address, tokenAddress)
        .then((asset) => {
          if (cancelled) return;
          setMonadTokenAsset(asset);
          setSendAssetId(asset.id);
          setMonadTokenError(null);
        })
        .catch((tokenError) => {
          if (cancelled) return;
          setMonadTokenAsset(null);
          setMonadTokenError(tokenError instanceof Error ? tokenError.message : 'Unable to load this Monad token.');
        })
        .finally(() => {
          if (!cancelled) setMonadTokenLoading(false);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [monadTokenAddress, selectedWallet?.address, selectedWallet?.chain, sendScreenVisible]);
  useEffect(() => {
    if (screen !== 'ready' || !sendScreenVisible || !selectedWallet) return;
    let active = true;
    const key = sendDraftKey(selectedWallet.id, selectedWallet.chain);
    setLoadedDraftKey(null);
    setSavedSendDraft(null);
    setDraftSaveFailed(false);
    void draftWriteQueue(() => AsyncStorage.getItem(key)).then((raw) => {
      if (!active) return;
      setSavedSendDraft(parseSendDraft(raw, selectedWallet.id, selectedWallet.chain));
      setLoadedDraftKey(key);
    }).catch(() => { if (active) { setDraftSaveFailed(true); setLoadedDraftKey(null); } });
    return () => { active = false; };
  }, [screen, sendScreenVisible, selectedWallet, draftWriteQueue]);

  useEffect(() => {
    if (screen !== 'ready' || !sendScreenVisible || !selectedWallet || !selectedSendAsset || sendLoading || houdiniDeposit || privateSendReview || savedSendDraft) return;
    const key = sendDraftKey(selectedWallet.id, selectedWallet.chain);
    if (loadedDraftKey !== key || selectedSendAsset.tokenType === 'nft') return;
    const draft: SendDraft = { version: 1, walletId: selectedWallet.id, chain: selectedWallet.chain, assetId: selectedSendAsset.id, symbol: selectedSendAsset.symbol, recipient: sendRecipient, amount: sendAmount, privateSend: sendPrivate, updatedAt: Date.now() };
    void draftWriteQueue(() => sendRecipient.trim() || sendAmount.trim()
      ? AsyncStorage.setItem(key, serializeSendDraft(draft)) : AsyncStorage.removeItem(key)
    ).then(() => setDraftSaveFailed(false)).catch(() => setDraftSaveFailed(true));
  }, [screen, sendScreenVisible, selectedWallet, selectedSendAsset, sendLoading, houdiniDeposit, privateSendReview, savedSendDraft, loadedDraftKey, sendRecipient, sendAmount, sendPrivate, draftWriteQueue]);

  function clearSavedSendDraft(wallet: MobileWallet) {
    setSavedSendDraft(null);
    setLoadedDraftKey(null);
    return draftWriteQueue(() => AsyncStorage.removeItem(sendDraftKey(wallet.id, wallet.chain)));
  }

  function resumeSavedSendDraft() {
    if (!savedSendDraft || !selectedWallet || savedSendDraft.walletId !== selectedWallet.id || savedSendDraft.chain !== selectedWallet.chain) return;
    if (!parseSendDraft(serializeSendDraft(savedSendDraft), selectedWallet.id, selectedWallet.chain)) {
      void clearSavedSendDraft(selectedWallet).catch(() => setDraftSaveFailed(true));
      setError('This draft expired. Start a new send.');
      return;
    }
    const asset = sendAssets.find((item) => item.id === savedSendDraft.assetId && item.tokenType !== 'nft');
    if (!asset) {
      setError('The saved asset is not available. Refresh your balance or discard this draft.');
      return;
    }
    if (savedSendDraft.privateSend && (!process.env.EXPO_PUBLIC_HOUDINI_API_URL || (asset.chain === 'sui' && asset.tokenType !== 'native'))) {
      setError('Private send is unavailable for this draft. Discard it to start a new send.');
      return;
    }
    setSendAssetId(savedSendDraft.assetId);
    setSendRecipient(savedSendDraft.recipient);
    setSendAmount(savedSendDraft.amount);
    setSendPrivate(savedSendDraft.privateSend);
    setPrivateSendReview(false);
    setHoudiniDeposit(null);
    setTransactionReview(null);
    setSavedSendDraft(null);
    setError(null);
  }

  const filteredSendAssets = useMemo(() => {
    const query = sendAssetSearch.trim().toLowerCase();
    if (!query) {
      return prioritizeRecent(sendAssets, pickerRecents[pickerAssetScope] ?? [], (asset) => asset.id);
    }

    return sendAssets.filter((asset) => {
      const haystacks = [
        asset.name,
        asset.symbol,
        asset.address ?? '',
        asset.description ?? ''
      ];

      return haystacks.some((value) => value.toLowerCase().includes(query));
    });
  }, [sendAssetSearch, sendAssets, pickerRecents, pickerAssetScope]);
  const swappableAssets = useMemo(
    () => selectedWallet ? assets.filter((asset) => asset.chain === selectedWallet.chain && asset.tokenType !== 'nft') : [],
    [assets, selectedWallet?.chain]
  );
  const swapSelectableAssets = useMemo(() => {
    const combined = [...swappableAssets, ...swapDiscoveredAssets];
    return combined.filter((asset, index) => {
      const key = asset.address ?? asset.id;
      return combined.findIndex((candidate) => (candidate.address ?? candidate.id) === key) === index;
    });
  }, [swapDiscoveredAssets, swappableAssets]);
  const selectedSwapInputAsset = useMemo(() => {
    if (swapInputAssetId) {
      return swappableAssets.find((asset) => asset.id === swapInputAssetId) ?? null;
    }

    return swappableAssets[0] ?? null;
  }, [swapInputAssetId, swappableAssets]);
  const swapOutputCandidates = useMemo(
    () => swapSelectableAssets.filter((asset) => (asset.address ?? asset.id) !== (selectedSwapInputAsset?.address ?? selectedSwapInputAsset?.id)),
    [selectedSwapInputAsset?.address, selectedSwapInputAsset?.id, swapSelectableAssets]
  );
  const selectedSwapOutputAsset = useMemo(() => {
    if (swapOutputAssetId) {
      return swapOutputCandidates.find((asset) => asset.id === swapOutputAssetId) ?? null;
    }

    return swapOutputCandidates[0] ?? null;
  }, [swapOutputCandidates, swapOutputAssetId]);
  const filteredSwapAssets = useMemo(() => {
    const query = swapAssetSearch.trim().toLowerCase();
    if (!query) {
      return prioritizeRecent(swappableAssets, pickerRecents[pickerAssetScope] ?? [], (asset) => asset.id);
    }

    return swappableAssets.filter((asset) =>
      [asset.name, asset.symbol, asset.address ?? '', asset.description ?? ''].some((value) => value.toLowerCase().includes(query))
    );
  }, [swapAssetSearch, swappableAssets, pickerRecents, pickerAssetScope]);
  const filteredSwapOutputAssets = useMemo(() => {
    const query = swapAssetSearch.trim().toLowerCase();
    const matches = swapOutputCandidates.filter((asset) =>
      !query || [asset.name, asset.symbol, asset.address ?? '', asset.description ?? ''].some((value) => value.toLowerCase().includes(query))
    );
    return query ? matches : prioritizeRecent(matches, pickerRecents[pickerAssetScope] ?? [], (asset) => asset.id);
  }, [swapAssetSearch, swapOutputCandidates, pickerRecents, pickerAssetScope]);
  const popularSwapAssets = useMemo(
    () => MOBILE_POPULAR_SWAP_SYMBOLS
      .map((symbol) => swapSelectableAssets.find((asset) => asset.symbol.toUpperCase() === symbol))
      .filter((asset): asset is MobileAsset => Boolean(asset)),
    [swapSelectableAssets]
  );
  const rebalanceAssets = useMemo(
    () => swapSelectableAssets.filter((asset) =>
      Boolean(asset.address) &&
      ((asset.amountUi ?? 0) > 0 ||
        rebalanceSelectedMints.has(asset.address ?? '') ||
        (rebalanceAssetSearch.trim().length >= 2 && asset.id.startsWith('jupiter:')))
    ),
    [rebalanceAssetSearch, rebalanceSelectedMints, swapSelectableAssets]
  );
  const rebalanceStableAsset = useMemo(
    () => swapSelectableAssets.find((asset) => asset.address === MOBILE_REBALANCE_STABLE_MINT) ??
      mobileJupiterTokenToAsset({
        id: MOBILE_REBALANCE_STABLE_MINT,
        name: 'USD Coin',
        symbol: 'USDC',
        decimals: 6,
        isVerified: true
      }, 1),
    [swapSelectableAssets]
  );
  const rebalanceWeightTotal = useMemo(
    () => [MOBILE_REBALANCE_STABLE_MINT, ...rebalanceSelectedMints]
      .reduce((sum, mint) => sum + (Number(rebalanceWeights[mint]) || 0), 0),
    [rebalanceSelectedMints, rebalanceWeights]
  );
  const filteredRebalanceAssets = useMemo(() => {
    const query = rebalanceAssetSearch.trim().toLowerCase();
    return rebalanceAssets.filter((asset) =>
      asset.address !== MOBILE_REBALANCE_STABLE_MINT &&
      (!query || [asset.name, asset.symbol, asset.address ?? ''].some((value) => value.toLowerCase().includes(query)))
    );
  }, [rebalanceAssetSearch, rebalanceAssets]);
  const bridgeDestinationChains = useMemo(() => {
    if (!selectedWallet || selectedWallet.chain === 'sui') {
      return [] as MobileWalletState['selectedChain'][];
    }

    const destinations = getMobileSupportedBridgeDestinations(
      selectedWallet.chain as 'solana' | 'ethereum' | 'monad'
    ) as MobileWalletState['selectedChain'][];
    if (
      bridgeAsset === 'native' &&
      (selectedWallet.chain === 'solana' || selectedWallet.chain === 'ethereum') &&
      process.env.EXPO_PUBLIC_HOUDINI_API_URL?.trim()
    ) {
      destinations.push('zcash');
    }
    return destinations;
  }, [selectedWallet?.chain, walletState.wallets, bridgeAsset]);
  useEffect(() => { setBridgeAsset('native'); }, [selectedWallet?.id, walletState.selectedChain]);
  const bridgeDestinationWallets = useMemo(
    () => dedupeVisibleWallets(walletState.wallets.filter((wallet) => wallet.chain === bridgeToChain)),
    [bridgeToChain, walletState.wallets]
  );
  const selectedBridgeDestinationWallet = useMemo(() => {
    if (bridgeDestinationWalletId) {
      return bridgeDestinationWallets.find((wallet) => wallet.id === bridgeDestinationWalletId) ?? null;
    }

    return bridgeDestinationWallets[0] ?? null;
  }, [bridgeDestinationWalletId, bridgeDestinationWallets]);

  const bridgeUsesExternalAddress = bridgeDestinationWalletId === 'external' || bridgeDestinationWallets.length === 0;
  const bridgeRecipient = bridgeUsesExternalAddress ? bridgeExternalAddress.trim() : selectedBridgeDestinationWallet?.address ?? '';
  const bridgeRecipientValid = isValidBridgeRecipient(bridgeToChain, bridgeRecipient);
  useEffect(() => {
    bridgeRequestRef.current += 1;
    setBridgeQuote(null);
    setBridgeSelectedRouteId(null);
    setBridgeQuoteLoading(false);
    setBridgeZcashReview(false);
    setBridgeError(null);
  }, [bridgeRecipient, bridgeToChain, bridgeAmount, bridgeAsset]);

  useEffect(() => {
    swapRequestRef.current += 1;
    setSwapQuote(null); setSwapSelectedRouteId(null); setSwapQuoteLoading(false);
  }, [selectedWallet?.id, swapInputAssetId, swapOutputAssetId, swapAmount, swapScreenVisible]);
  useEffect(() => { sendRequestRef.current += 1; }, [selectedWallet?.id, sendAssetId, sendRecipient, sendAmount, sendScreenVisible]);

  function resetSwapDraft() {
    setSwapQuote(null);
    setSwapSelectedRouteId(null);
    setSwapError(null);
  }

  function handleSwapAmountChange(value: string) {
    setSwapAmount(sanitizeDecimalInput(value, getMobileAssetAmountDecimals(selectedSwapInputAsset)));
    resetSwapDraft();
  }

  function handleFlipSwapDirection() {
    if (!selectedSwapInputAsset || !selectedSwapOutputAsset) {
      return;
    }

    setSwapInputAssetId(selectedSwapOutputAsset.id);
    setSwapOutputAssetId(selectedSwapInputAsset.id);
    resetSwapDraft();
  }

  async function setSwapAmountByRatio(ratio: number) {
    if (!selectedWallet || !selectedSwapInputAsset || swapQuoteLoading || swapExecuteLoading) return;
    const requestId = ++swapRequestRef.current;
    setSwapQuoteLoading(true);
    setSwapError(null);
    try {
      const amount = await getSwapShortcutAmount({ ratio, native: selectedSwapInputAsset.tokenType === 'native', decimals: getMobileAssetAmountDecimals(selectedSwapInputAsset),
        readBalance: () => getWalletSwapBalance(selectedWallet, selectedSwapInputAsset),
        readMaximum: async () => {
          if (!selectedSwapOutputAsset) throw new Error('Choose an output asset before calculating Max after fees.');
          return (await getWalletSwapMaximum({ wallet: selectedWallet, inputAsset: selectedSwapInputAsset, outputAsset: selectedSwapOutputAsset, slippageBps: MOBILE_SWAP_SLIPPAGE_BPS })).amount;
        }
      });
      if (requestId !== swapRequestRef.current) return;
      setSwapAmount(amount);
      setSwapQuote(null);
      setSwapSelectedRouteId(null);
    } catch (cause) { if (requestId === swapRequestRef.current) setSwapError(cause instanceof Error ? cause.message : 'Unable to calculate route-aware amount.'); }
    finally { if (requestId === swapRequestRef.current) setSwapQuoteLoading(false); }
  }

  async function setBridgeMaximum() {
    if (!selectedWallet || !bridgeRecipientValid || bridgeQuoteLoading || bridgeExecuteLoading) return;
    const requestId = ++bridgeRequestRef.current;
    setBridgeQuoteLoading(true);
    setBridgeError(null);
    try {
      const result = await getWalletBridgeMaximum({ state: walletState, wallet: selectedWallet, asset: bridgeAsset, amount: '0', toChain: bridgeToChain, destinationAddress: bridgeRecipient });
      if (requestId !== bridgeRequestRef.current) return;
      setBridgeAmount(result.amount);
      // Amount changes invalidate routes; request a fresh route with this exact amount.
      setBridgeQuote(null);
      setBridgeSelectedRouteId(null);
    } catch (cause) { if (requestId === bridgeRequestRef.current) setBridgeError(cause instanceof Error ? cause.message : 'Unable to calculate route-aware Max.'); }
    finally { if (requestId === bridgeRequestRef.current) setBridgeQuoteLoading(false); }
  }

  useEffect(() => {
    const nextValue = sanitizeDecimalInput(swapAmount, getMobileAssetAmountDecimals(selectedSwapInputAsset));
    if (nextValue !== swapAmount) {
      setSwapAmount(nextValue);
    }
  }, [selectedSwapInputAsset, swapAmount]);

  useEffect(() => {
    if ((!swapScreenVisible && !rebalanceScreenVisible) || !selectedWallet || swapDiscoveredAssets.length > 0) return;
    let cancelled = false;
    setSwapDiscoveryLoading(true);
    if (selectedWallet.chain === 'ethereum' || selectedWallet.chain === 'monad') {
      void searchMobileLifiTokens(selectedWallet.chain, '').then((tokens) => {
        if (!cancelled) setSwapDiscoveredAssets(tokens.map((token) => ({ id: `lifi:${token.address}`, chain: selectedWallet.chain, name: token.name, symbol: token.symbol, amountLabel: `0 ${token.symbol}`, amountUi: 0, address: token.address, decimals: token.decimals, logoUri: token.logoURI, valueLabel: token.priceUSD ? `$${token.priceUSD}` : '', tokenType: 'erc20' as const })));
      }).finally(() => { if (!cancelled) setSwapDiscoveryLoading(false); });
      return () => { cancelled = true; };
    }
    if (selectedWallet.chain === 'sui') {
      setSwapDiscoveredAssets(assets.filter((asset) => asset.chain === 'sui'));
      setSwapDiscoveryLoading(false);
      return () => { cancelled = true; };
    }
    void Promise.all([
      fetchMobileJupiterStocks().catch(() => []),
      ...MOBILE_POPULAR_SWAP_SYMBOLS.map((symbol) => searchMobileJupiterTokens(symbol).catch(() => []))
    ])
      .then(async (groups) => {
        const tokens = groups.flat().filter((token, index, all) => all.findIndex((candidate) => candidate.id === token.id) === index);
        const prices: Awaited<ReturnType<typeof fetchMobileJupiterPrices>> =
          await fetchMobileJupiterPrices(tokens.map((token) => token.id)).catch(() => ({}));
        if (!cancelled) {
          setSwapDiscoveredAssets(tokens.map((token) => mobileJupiterTokenToAsset(token, prices[token.id]?.usdPrice ?? null)));
        }
      })
      .finally(() => {
        if (!cancelled) setSwapDiscoveryLoading(false);
      });
    return () => { cancelled = true; };
  }, [assets, rebalanceScreenVisible, selectedWallet, swapDiscoveredAssets.length, swapScreenVisible]);

  useEffect(() => {
    const query = (swapOutputPickerVisible ? swapAssetSearch : rebalanceAssetSearch).trim();
    if ((!swapOutputPickerVisible && !rebalanceScreenVisible) || query.length < 2) return;
    let cancelled = false;
    const timeout = setTimeout(() => {
      setSwapDiscoveryLoading(true);
      void (selectedWallet?.chain === 'ethereum' || selectedWallet?.chain === 'monad'
        ? searchMobileLifiTokens(selectedWallet.chain, query).then((tokens) => tokens.map((token) => ({ id: token.address, symbol: token.symbol, name: token.name, decimals: token.decimals, logoURI: token.logoURI, isVerified: true, tags: ['verified'] })))
        : searchMobileJupiterTokens(query))
        .then(async (tokens) => {
          const mintQuery = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query);
          const eligible = tokens.filter((token) =>
            mintQuery ||
            token.isVerified === true ||
            token.tags?.includes('verified') ||
            token.tags?.includes('moonshot-verified') ||
            token.tags?.includes('stocks') ||
            token.tags?.includes('xstocks')
          );
          const prices: Awaited<ReturnType<typeof fetchMobileJupiterPrices>> =
            await fetchMobileJupiterPrices(eligible.map((token) => token.id)).catch(() => ({}));
          if (cancelled) return;
          const next = selectedWallet?.chain === 'ethereum' || selectedWallet?.chain === 'monad'
            ? eligible.map((token) => ({ id: `lifi:${token.id}`, chain: selectedWallet.chain, name: token.name ?? token.symbol, symbol: token.symbol, amountLabel: `0 ${token.symbol}`, amountUi: 0, valueLabel: '', address: token.id, decimals: token.decimals, logoUri: 'logoURI' in token ? token.logoURI : undefined, tokenType: 'erc20' as const }))
            : eligible.map((token) => mobileJupiterTokenToAsset(token as MobileJupiterToken, prices[token.id]?.usdPrice ?? null));
          setSwapDiscoveredAssets((current) => [...current, ...next.filter((asset) => !current.some((entry) => entry.address === asset.address))]);
        })
        .finally(() => {
          if (!cancelled) setSwapDiscoveryLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [rebalanceAssetSearch, rebalanceScreenVisible, selectedWallet?.chain, swapAssetSearch, swapOutputPickerVisible]);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        if (mounted) {
          setLaunchStatus('Loading your encrypted wallet');
        }
        const [state, savedSolanaRpc] = await Promise.all([
          loadMobileWalletState(),
          getSecureItem(MOBILE_SOLANA_RPC_STORAGE_KEY)
        ]);
        if (!mounted) {
          return;
        }
        setMobileSolanaCustomRpcUrl(savedSolanaRpc);
        setSolanaRpcInput(savedSolanaRpc ?? '');
        setLaunchStatus('Preparing Grape');
        setWalletState(state);
        setScreen(state.setup === 'ready' ? 'locked' : 'setup');
      } catch (unknownError) {
        if (!mounted) {
          return;
        }
        setLaunchStatus('Preparing wallet setup');
        setError(unknownError instanceof Error ? unknownError.message : 'Unable to load mobile wallet state.');
        setScreen('setup');
      }
    }

    void bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function checkBiometricAvailability() {
      try {
        const [hasHardware, supported, enrolled, nativePasskeyStatus] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync(),
          LocalAuthentication.isEnrolledAsync(),
          getMobileDeterministicPasskeyWalletSupportStatus()
        ]);

        if (!mounted) {
          return;
        }

        setBiometricAvailable(hasHardware && enrolled && supported.length > 0);
        setPasskeyAvailable(nativePasskeyStatus.supported);
        setPasskeyUnavailableMessage(getMobileDeterministicPasskeyWalletUnavailableMessage(nativePasskeyStatus));
      } catch {
        if (mounted) {
          setBiometricAvailable(false);
          setPasskeyAvailable(false);
          setPasskeyUnavailableMessage('Unable to determine whether native passkey support is available on this device.');
        }
      }
    }

    void checkBiometricAvailability();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || screen !== 'setup' || !submitLoading) { launchHalo.setValue(0.28); return; }
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(launchHalo, { toValue: 0.62, duration: 1200, useNativeDriver: true }),
      Animated.timing(launchHalo, { toValue: 0.28, duration: 1200, useNativeDriver: true })
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [launchHalo, reduceMotion, screen, submitLoading]);

  useEffect(() => {
    if (screen === 'loading') {
      return;
    }

    if (reduceMotion) {
      screenEnterOpacity.setValue(1);
      screenEnterLift.setValue(0);
      screenEnterScale.setValue(1);
      return;
    }
    screenEnterOpacity.setValue(0);
    screenEnterLift.setValue(12);
    screenEnterScale.setValue(0.98);

    const transition = Animated.parallel([
      Animated.timing(screenEnterOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(screenEnterLift, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(screenEnterScale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]);
    transition.start();
    return () => transition.stop();
  }, [screen, reduceMotion, screenEnterLift, screenEnterOpacity, screenEnterScale]);

  useEffect(() => {
    if (!assetsLoading) {
      refreshSpin.stopAnimation();
      Animated.timing(refreshSpin, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }).start();
      return;
    }

    refreshSpin.setValue(0);
    const spinner = Animated.loop(
      Animated.timing(refreshSpin, {
        toValue: 1,
        duration: 880,
        easing: Easing.linear,
        useNativeDriver: true
      })
    );

    spinner.start();

    return () => {
      spinner.stop();
    };
  }, [assetsLoading, refreshSpin]);

  useEffect(() => {
    if (screen !== 'locked' || reduceMotion) {
      lockBreathScale.stopAnimation();
      lockHaloPulse.stopAnimation();
      lockBreathScale.setValue(1);
      lockHaloPulse.setValue(0.08);
      return;
    }

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(lockBreathScale, {
          toValue: 1.012,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(lockBreathScale, {
          toValue: 1.018,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(lockBreathScale, {
          toValue: 1.008,
          duration: 170,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(lockBreathScale, {
          toValue: 1,
          duration: 1750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(lockHaloPulse, {
          toValue: 0.065,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(lockHaloPulse, {
          toValue: 0.085,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(lockHaloPulse, {
          toValue: 0.055,
          duration: 170,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(lockHaloPulse, {
          toValue: 0.04,
          duration: 1750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    breathLoop.start();
    pulseLoop.start();

    return () => {
      breathLoop.stop();
      pulseLoop.stop();
    };
  }, [reduceMotion, lockBreathScale, lockHaloPulse, screen]);

  useEffect(() => {
    setGeneratedMnemonic(createWalletMnemonic(mnemonicLength));
    setConfirmBackedUp(false);
  }, [mnemonicLength]);

  useEffect(() => {
    let mounted = true;
    let fullAssetsApplied = false;

    async function refreshWalletData() {
      if (!unlocked || !selectedWallet) {
        setAssets([]);
        setRemoteActivity([]);
        return;
      }

      setAssetsLoading(true);
      setActivityLoading(true);
      if (selectedWallet.chain === 'solana') {
        void loadWalletAssetsFast(selectedWallet)
          .then((nextAssets) => {
            if (!mounted || fullAssetsApplied) {
              return;
            }
            setAssets(nextAssets);
            setAssetsWalletId(selectedWallet.id);
          })
          .catch(() => {});
      }
      try {
        const [nextAssets, nextActivity] = await Promise.all([
          loadWalletAssets(selectedWallet),
          loadWalletActivity(selectedWallet).catch(() => [])
        ]);
        if (!mounted) {
          return;
        }
        fullAssetsApplied = true;
        setAssets(nextAssets);
            setAssetsWalletId(selectedWallet.id);
        setRemoteActivity(nextActivity);
        setError(null);
      } catch (unknownError) {
        if (!mounted) {
          return;
        }
        setError(unknownError instanceof Error ? unknownError.message : 'Unable to load holdings.');
      } finally {
        if (mounted) {
          setAssetsLoading(false);
          setActivityLoading(false);
        }
      }
    }

    void refreshWalletData();
    return () => {
      mounted = false;
    };
  }, [selectedWallet, unlocked]);

  useEffect(() => {
    let mounted = true;

    async function refreshActivityForTab() {
      if (!unlocked || !selectedWallet || mainTab !== 'activity') {
        return;
      }

      setActivityLoading(true);
      setActivityRefreshFailed(false);
      try {
        const nextActivity = await loadWalletActivity(selectedWallet);
        if (mounted) setRemoteActivity(nextActivity);
      } catch {
        if (mounted) setActivityRefreshFailed(true);
      } finally {
        if (mounted) {
          setActivityLoading(false);
        }
      }
    }

    void refreshActivityForTab();
    return () => {
      mounted = false;
    };
  }, [mainTab, selectedWallet, unlocked, activityRefreshNonce]);

  useEffect(() => {
    let mounted = true;

    async function refreshWalletReputation() {
      if (!unlocked || !selectedWallet || selectedWallet.chain !== 'solana') {
        if (mounted) {
          setReputation({
            spaces: [],
            totalPoints: '0',
            totalEffectivePoints: '0',
            source: 'none',
            refreshedAt: Date.now()
          });
          setReputationError(null);
          setReputationLoading(false);
        }
        return;
      }

      if (walletState.trackedReputationSpaceIds.length === 0) {
        if (mounted) {
          setReputation({
            spaces: [],
            totalPoints: '0',
            totalEffectivePoints: '0',
            source: 'none',
            refreshedAt: Date.now()
          });
          setReputationError(null);
          setReputationLoading(false);
        }
        return;
      }

      setReputationLoading(true);
      try {
        const nextReputation = await loadWalletReputation(selectedWallet, walletState.trackedReputationSpaceIds);
        if (!mounted) {
          return;
        }
        setReputation(nextReputation);
        setReputationError(null);
      } catch (unknownError) {
        if (!mounted) {
          return;
        }
        setReputationError(unknownError instanceof Error ? unknownError.message : 'Unable to load reputation.');
      } finally {
        if (mounted) {
          setReputationLoading(false);
        }
      }
    }

    void refreshWalletReputation();
    return () => {
      mounted = false;
    };
  }, [selectedWallet, unlocked, walletState.trackedReputationSpaceIds]);

  useEffect(() => {
    let mounted = true;

    async function refreshWalletVerification() {
      if (!unlocked || !selectedWallet || selectedWallet.chain !== 'solana') {
        if (mounted) {
          setVerification({
            trackedSpaces: walletState.trackedVerificationSpaceIds,
            identities: [],
            totalVerified: 0,
            source: 'none',
            refreshedAt: Date.now()
          });
          setVerificationLoadError(null);
          setVerificationLoading(false);
        }
        return;
      }

      if (walletState.trackedVerificationSpaceIds.length === 0) {
        if (mounted) {
          setVerification({
            trackedSpaces: [],
            identities: [],
            totalVerified: 0,
            source: 'none',
            refreshedAt: Date.now()
          });
          setVerificationLoadError(null);
          setVerificationLoading(false);
        }
        return;
      }

      setVerificationLoading(true);
      try {
        const nextVerification = await loadWalletVerification(selectedWallet, walletState.trackedVerificationSpaceIds, verificationRefreshNonce > 0);
        if (!mounted) {
          return;
        }
        setVerification(nextVerification);
        setVerificationLoadError(null);
      } catch (unknownError) {
        if (!mounted) {
          return;
        }
        setVerification({
          trackedSpaces: walletState.trackedVerificationSpaceIds,
          identities: [],
          totalVerified: 0,
          source: 'none',
          refreshedAt: Date.now()
        });
        setVerificationLoadError(unknownError instanceof Error ? unknownError.message : 'Unable to load verification identities.');
      } finally {
        if (mounted) {
          setVerificationLoading(false);
        }
      }
    }

    void refreshWalletVerification();
    return () => {
      mounted = false;
    };
  }, [selectedWallet, unlocked, walletState.trackedVerificationSpaceIds, verificationRefreshNonce]);

  useEffect(() => {
    let mounted = true;

    async function refreshWalletGovernance() {
      if (!unlocked || !selectedWallet || selectedWallet.chain !== 'solana') {
        if (mounted) {
          setGovernance({
            trackedDaos: walletState.trackedGovernanceDaoIds,
            discoveredDaos: [],
            daos: [],
            memberDaos: 0,
            proposals: [],
            source: 'none',
            network: 'mainnet-beta',
            refreshedAt: Date.now()
          });
          setGovernanceError(null);
          setGovernanceLoading(false);
        }
        return;
      }

      setGovernanceLoading(true);
      try {
        const nextGovernance = await loadWalletGovernance(selectedWallet, walletState.trackedGovernanceDaoIds, governanceRefreshNonce > 0, selectedGovernanceDao ?? undefined);
        if (!mounted) {
          return;
        }
        setGovernance((current) => selectedGovernanceDao ? { ...current, proposals: nextGovernance.proposals, warnings: nextGovernance.warnings } : nextGovernance);
        setGovernanceError(null);
      } catch (unknownError) {
        if (!mounted) {
          return;
        }
        setGovernance({
          trackedDaos: walletState.trackedGovernanceDaoIds,
          discoveredDaos: [],
          daos: [],
          memberDaos: 0,
          proposals: [],
          source: 'none',
          network: 'mainnet-beta',
          refreshedAt: Date.now()
        });
        setGovernanceError(unknownError instanceof Error ? unknownError.message : 'Unable to load governance proposals.');
      } finally {
        if (mounted) {
          setGovernanceLoading(false);
        }
      }
    }

    void refreshWalletGovernance();
    return () => {
      mounted = false;
    };
  }, [selectedWallet, unlocked, walletState.trackedGovernanceDaoIds, governanceRefreshNonce, selectedGovernanceDao]);

  useEffect(() => {
    setSelectedAssetIdState(null);
  }, [selectedWallet?.id, walletState.selectedChain]);

  useEffect(() => {
    setAssetCleanupMode(null);
    setAssetBurnAmount('');
    setAssetBurnConfirmation('');
    setAssetCleanupError(null);
  }, [selectedAssetId]);

  useEffect(() => {
    setSendRecipient('');
    setSendAmount('');
    setSendAssetId(null);
    setSendAssetPickerVisible(false);
    setSendAssetSearch('');
  }, [selectedWallet?.id, walletState.selectedChain]);

  useEffect(() => {
    setSwapAmount('');
    setSwapQuote(null);
    setSwapSelectedRouteId(null);
    setSwapInputAssetId(null);
    setSwapOutputAssetId(null);
    setSwapAssetSearch('');
    setSwapInputPickerVisible(false);
    setSwapOutputPickerVisible(false);
    setSwapError(null);
  }, [selectedWallet?.id, walletState.selectedChain]);

  useEffect(() => {
    const nextToChain = defaultBridgeDestination(bridgeDestinationChains.map(id => ({ id })))?.id ?? 'ethereum';
    setBridgeAmount('');
    setBridgeToChain(nextToChain);
    setBridgeDestinationWalletId(null);
    setBridgeQuote(null);
    setBridgeSelectedRouteId(null);
    setBridgeError(null);
  }, [bridgeDestinationChains, selectedWallet?.id, walletState.selectedChain]);

  useEffect(() => {
    if (bridgeDestinationWalletId !== 'external' && !bridgeDestinationWallets.some((wallet) => wallet.id === bridgeDestinationWalletId)) {
      setBridgeDestinationWalletId(bridgeDestinationWallets[0]?.id ?? null);
    }
  }, [bridgeDestinationWalletId, bridgeDestinationWallets]);

  useEffect(() => {
    setExportPassword('');
    setExportLoading(false);
    setExportReveal(false);
    setExportedPrivateKey(null);
    setCopiedPrivateKey(false);
    setExportVerifiedWalletId(null);
    setDeviceLinkSession(null);
    setDiscoverConnectedOrigins([]);
    setDiscoverApproval(null);
    setGovernanceEligibility([]);
    setGovernanceEligibilityLoading(false);
    setGovernanceEligibilityError(null);
    setGovernanceEligibilityScanned(false);
  }, [selectedWallet?.id]);

  async function deriveCurrentPasskeyWalletPassword() {
    if (!walletState.passkeyWallet) {
      throw new Error('This mobile wallet set is not backed by a deterministic passkey.');
    }

    return getMobileDeterministicPasskeyWalletPassword(walletState.passkeyWallet);
  }

  async function saveState(nextState: MobileWalletState) {
    setWalletState(nextState);
    await persistMobileWalletState(nextState);
  }

  async function handleSaveSolanaRpc() {
    const candidate = solanaRpcInput.trim();
    if (!candidate) {
      setSolanaRpcStatus('Enter an HTTPS RPC endpoint or reset to the default.');
      return;
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('RPC endpoints must use HTTPS or HTTP.');
      }
      setSolanaRpcSaving(true);
      setSolanaRpcStatus('Testing endpoint…');
      const connection = new Connection(parsed.toString(), 'confirmed');
      await connection.getLatestBlockhash('confirmed');
      const normalized = parsed.toString();
      setMobileSolanaCustomRpcUrl(normalized);
      await setSecureItem(MOBILE_SOLANA_RPC_STORAGE_KEY, normalized);
      setSolanaRpcInput(normalized);
      setSolanaRpcStatus('Custom Solana RPC saved and active.');
      await handleRefreshAssets();
    } catch (unknownError) {
      setSolanaRpcStatus(unknownError instanceof Error ? redactRpcDetails(unknownError.message) : 'Unable to connect to this RPC endpoint.');
    } finally {
      setSolanaRpcSaving(false);
    }
  }

  async function handleResetSolanaRpc() {
    setMobileSolanaCustomRpcUrl(undefined);
    await deleteSecureItem(MOBILE_SOLANA_RPC_STORAGE_KEY);
    setSolanaRpcInput('');
    setSolanaRpcStatus('Using the default Solana RPC.');
    await handleRefreshAssets();
  }

  function sendDiscoverProviderResponse(response: {
    id: string;
    success: boolean;
    result?: unknown;
    error?: {
      code: string;
      message: string;
    };
  }) {
    const payload = JSON.stringify(response);
    discoverWebViewRef.current?.injectJavaScript(
      `window.__grapeDiscoverBridge && window.__grapeDiscoverBridge.handleNativeResponse(${payload}); true;`
    );
  }

  async function rememberTrustedDappOrigin(origin: string) {
    const normalizedOrigin = origin.trim().toLowerCase();
    if (!normalizedOrigin || trustedDappOrigins.has(normalizedOrigin)) {
      return;
    }

    await saveState({
      ...walletState,
      trustedDappOrigins: [...walletState.trustedDappOrigins, normalizedOrigin]
    });
  }

  async function forgetTrustedDappOrigin(origin: string) {
    const normalizedOrigin = origin.trim().toLowerCase();
    setDiscoverConnectedOrigins((currentValue) => currentValue.filter((entry) => entry !== normalizedOrigin));
    await saveState({
      ...walletState,
      trustedDappOrigins: walletState.trustedDappOrigins.filter((entry) => entry !== normalizedOrigin)
    });
  }

  function forgetAllTrustedDappOrigins() {
    Alert.alert(
      'Revoke all trusted apps?',
      'Every trusted app will need your approval before connecting again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke all',
          style: 'destructive',
          onPress: () => {
            setDiscoverConnectedOrigins([]);
            void saveState({
              ...walletState,
              trustedDappOrigins: []
            });
          }
        }
      ]
    );
  }

  async function handleSetDappApprovalMode(mode: MobileWalletState['dappApprovalMode']) {
    if (mode === walletState.dappApprovalMode) {
      return;
    }

    await saveState({
      ...walletState,
      dappApprovalMode: mode
    });
  }

  async function handleDiscoverOpenExternally() {
    Keyboard.dismiss();
    try {
      await openDiscoverExternally(discoverCurrentUrl, discoverUrl, (url) => Linking.openURL(url));
      setDiscoverMenuOpen(false);
      setDiscoverControlsExpanded(false);
    } catch {
      Alert.alert('Could not open browser', 'The device could not open this page externally. Try again or copy the page link.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Copy link', onPress: () => { void Clipboard.setStringAsync(discoverCurrentUrl || discoverUrl); } },
        { text: 'Try again', onPress: () => { void handleDiscoverOpenExternally(); } }
      ]);
    }
  }

  function handleDiscoverNavigate(rawInput?: string) {
    const normalized = normalizeDiscoverUrlInput(rawInput ?? discoverUrlInput);
    if (!normalized.url) {
      setDiscoverLoadError(normalized.error);
      return;
    }

    const nextUrl = normalized.url;
    discoverAddressEditing.current = false;
    if (nextUrl === discoverUrl) discoverWebViewRef.current?.reload();
    setDiscoverLoading(true);
    setDiscoverControlsExpanded(false);
    Keyboard.dismiss();
    setDiscoverUrlInput(nextUrl);
    setDiscoverUrl(nextUrl);
    setDiscoverCurrentUrl(nextUrl);
    setDiscoverTabs((tabs) => tabs.map((tab) => tab.id === activeDiscoverTabId ? { ...tab, url: nextUrl } : tab));
    setDiscoverLoadError(null);
    setMainTab('discover');
    setError(null);
  }

  function handleDiscoverNavigationStateChange(nextState: WebViewNavigation) {
    if (typeof nextState.url === 'string' && nextState.url.trim()) {
      if (nextState.url !== discoverCurrentUrl && !discoverAddressEditing.current) {
        setDiscoverControlsExpanded(false);
        Keyboard.dismiss();
      }
      setDiscoverCurrentUrl(nextState.url);
      setDiscoverSiteIconUrl('');
      if (!discoverAddressEditing.current) setDiscoverUrlInput(nextState.url);
      setDiscoverTabs((tabs) => tabs.map((tab) => tab.id === activeDiscoverTabId
        ? { ...tab, url: nextState.url, title: nextState.title?.trim() || tab.title }
        : tab));
    }
    setDiscoverCanGoBack(nextState.canGoBack);
    setDiscoverCanGoForward(nextState.canGoForward);
    setDiscoverLoading(nextState.loading);
    setDiscoverTitle(nextState.title?.trim() ? nextState.title : 'Grape Discover');
  }

  function handleSelectDiscoverTab(tab: DiscoverTab) {
    setDiscoverControlsExpanded(!tab.url);
    setDiscoverMenuOpen(false);
    setDiscoverCanGoBack(false);
    setDiscoverCanGoForward(false);
    setDiscoverLoading(false);
    setDiscoverSiteIconUrl('');
    Keyboard.dismiss();
    setActiveDiscoverTabId(tab.id);
    setDiscoverUrl(tab.url);
    setDiscoverCurrentUrl(tab.url);
    setDiscoverUrlInput(tab.url);
    setDiscoverTitle(tab.title);
    setDiscoverLoadError(null);
  }

  function handleAddDiscoverTab() {
    const tab = createDiscoverTab();
    setDiscoverTabs((tabs) => [...tabs, tab]);
    handleSelectDiscoverTab(tab);
  }

  function handleCloseDiscoverTab(tabId: string) {
    setDiscoverTabs((tabs) => {
      if (tabs.length === 1) {
        const replacement = createDiscoverTab();
        setTimeout(() => handleSelectDiscoverTab(replacement), 0);
        return [replacement];
      }
      const closingIndex = tabs.findIndex((tab) => tab.id === tabId);
      const nextTabs = tabs.filter((tab) => tab.id !== tabId);
      if (tabId === activeDiscoverTabId) {
        const replacement = nextTabs[Math.min(Math.max(closingIndex, 0), nextTabs.length - 1)];
        if (replacement) setTimeout(() => handleSelectDiscoverTab(replacement), 0);
      }
      return nextTabs;
    });
  }

  function handleToggleDiscoverBookmark() {
    const url = discoverCurrentUrl || discoverUrl;
    if (!url) return;
    const iconUrl = discoverSiteIconUrl || getDiscoverSiteIcon(url);
    if (iconUrl && !isSvgUri(iconUrl)) void Image.prefetch(iconUrl).catch(() => false);
    setDiscoverBookmarks((bookmarks) => {
      if (bookmarks.some((bookmark) => bookmark.url === url)) {
        return bookmarks.filter((bookmark) => bookmark.url !== url);
      }
      return [...bookmarks, {
        url,
        title: discoverTitle || formatDiscoverUrlDisplay(url),
        iconUrl
      }];
    });
  }

  function handleDiscoverShouldStart(requestUrl: string) {
    if (!requestUrl || typeof requestUrl !== 'string') {
      return false;
    }

    if (/^(https?:|about:blank|data:|blob:|javascript:)/i.test(requestUrl)) {
      return true;
    }

    if (/^[a-z][a-z0-9+.-]*:/i.test(requestUrl)) {
      void Linking.openURL(requestUrl).catch(() => undefined);
      return false;
    }

    return true;
  }

  function isDiscoverOriginAuthorized(origin: string) {
    return discoverConnectedOrigins.includes(origin) || (walletState.autoConnectEnabled && trustedDappOrigins.has(origin));
  }

  function rejectDiscoverProviderRequest(request: DiscoverProviderRequest, code: string, message: string) {
    sendDiscoverProviderResponse({
      id: request.id,
      success: false,
      error: { code, message }
    });
  }

  async function handleDiscoverProviderMessage(event: WebViewMessageEvent) {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        id?: string;
        method?: DiscoverProviderRequest['method'];
        params?: Record<string, unknown>;
        origin?: DiscoverProviderRequest['origin'];
        iconUrl?: string;
        title?: string;
        href?: string;
      };

      if (payload.type === 'grape-site-metadata') {
        if (typeof payload.iconUrl === 'string' && /^https?:\/\//i.test(payload.iconUrl)) {
          setDiscoverSiteIconUrl(payload.iconUrl);
        }
        if (typeof payload.title === 'string' && payload.title.trim()) {
          setDiscoverTitle(payload.title.trim());
        }
        return;
      }

      if (payload.type !== 'grape-provider-request' || !payload.id || !payload.method) {
        return;
      }

      const request: DiscoverProviderRequest = {
        id: payload.id,
        method: payload.method,
        params: payload.params,
        origin: payload.origin
      };
      const requestOrigin = parseOriginFromUrl(request.origin?.origin || request.origin?.href || discoverCurrentUrl);
      const originHost = requestOrigin ? new URL(requestOrigin).host : 'unknown';
      const isZcashRequest = request.method.startsWith('zcash_');
      const requestWallet = isZcashRequest ? discoverZcashWallet : discoverWallet;

      if (!requestOrigin) {
        rejectDiscoverProviderRequest(request, 'BAD_ORIGIN', 'This page does not have a valid origin.');
        return;
      }

      if (!requestWallet) {
        rejectDiscoverProviderRequest(request, 'NO_WALLET', `Add a ${isZcashRequest ? 'Zcash' : 'Solana'} wallet to use this dApp.`);
        return;
      }

      if (request.method === 'disconnect' || request.method === 'zcash_disconnect') {
        setDiscoverConnectedOrigins((currentValue) => currentValue.filter((entry) => entry !== requestOrigin));
        sendDiscoverProviderResponse({
          id: request.id,
          success: true,
          result: {}
        });
        return;
      }

      const zcashConnection = {
        transparent: requestWallet.address,
        shielded: '',
        accounts: [{
          id: requestWallet.id,
          label: requestWallet.name,
          walletId: requestWallet.id,
          accountId: requestWallet.id,
          addresses: { transparent: requestWallet.address, shielded: '' }
        }]
      };

      if (request.method === 'zcash_getAccounts') {
        sendDiscoverProviderResponse({
          id: request.id,
          success: true,
          result: isDiscoverOriginAuthorized(requestOrigin) ? zcashConnection : null
        });
        return;
      }

      if (request.method === 'zcash_getAddresses' || request.method === 'zcash_getBalance') {
        if (!isDiscoverOriginAuthorized(requestOrigin)) {
          rejectDiscoverProviderRequest(request, 'NOT_CONNECTED', 'Connect this site before requesting Zcash account data.');
          return;
        }
        if (request.method === 'zcash_getAddresses') {
          sendDiscoverProviderResponse({ id: request.id, success: true, result: zcashConnection });
          return;
        }
        const zecAsset = (await loadWalletAssets(requestWallet)).find((asset) => asset.id === 'zec' || asset.symbol === 'ZEC');
        const transparent = String(zecAsset?.amountUi ?? 0);
        sendDiscoverProviderResponse({
          id: request.id,
          success: true,
          result: { transparent, shielded: '0', total: transparent, available: transparent, synced: true }
        });
        return;
      }

      if (request.method === 'connect' || request.method === 'zcash_requestAccounts') {
        const silent = Boolean(request.params?.silent);
        const canAutoConnect = walletState.autoConnectEnabled && trustedDappOrigins.has(requestOrigin);
        if (silent && !canAutoConnect) {
          rejectDiscoverProviderRequest(
            request,
            trustedDappOrigins.has(requestOrigin) ? 'AUTO_CONNECT_DISABLED' : 'UNTRUSTED',
            trustedDappOrigins.has(requestOrigin)
              ? 'Auto-connect is disabled for trusted sites.'
              : 'This site is not trusted yet.'
          );
          return;
        }

        if (canAutoConnect) {
          setDiscoverConnectedOrigins((currentValue) => (currentValue.includes(requestOrigin) ? currentValue : [...currentValue, requestOrigin]));
          sendDiscoverProviderResponse({
            id: request.id,
            success: true,
            result: isZcashRequest ? zcashConnection : { publicKey: requestWallet.address }
          });
          return;
        }
      } else if (!isDiscoverOriginAuthorized(requestOrigin)) {
        rejectDiscoverProviderRequest(request, 'NOT_CONNECTED', 'Connect this site to Grape before requesting signatures.');
        return;
      }

      setDiscoverApproval({
        request,
        origin: requestOrigin,
        originHost,
        rememberOrigin: request.method === 'connect' || request.method === 'zcash_requestAccounts'
      });
      setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to handle Grape Discover request.');
    }
  }

  async function executeApprovedDiscoverRequest(approval: DiscoverApproval) {
    const { request, origin, rememberOrigin } = approval;
    const isZcashRequest = request.method.startsWith('zcash_');
    const requestWallet = isZcashRequest ? discoverZcashWallet : discoverWallet;
    if (!requestWallet) {
      throw new Error(`Add a ${isZcashRequest ? 'Zcash' : 'Solana'} wallet to use this dApp.`);
    }

    if (request.method === 'connect' || request.method === 'zcash_requestAccounts') {
      if (rememberOrigin) {
        await rememberTrustedDappOrigin(origin);
      }
      setDiscoverConnectedOrigins((currentValue) => (currentValue.includes(origin) ? currentValue : [...currentValue, origin]));
      sendDiscoverProviderResponse({
        id: request.id,
        success: true,
        result: isZcashRequest
          ? {
              transparent: requestWallet.address,
              shielded: '',
              accounts: [{
                id: requestWallet.id,
                label: requestWallet.name,
                walletId: requestWallet.id,
                accountId: requestWallet.id,
                addresses: { transparent: requestWallet.address, shielded: '' }
              }]
            }
          : { publicKey: requestWallet.address }
      });
      return;
    }

    if (request.method === 'zcash_sendTransaction') {
      const recipient = typeof request.params?.to === 'string' ? request.params.to.trim() : '';
      const amount = typeof request.params?.amount === 'string' ? request.params.amount.trim() : '';
      const fundingSource = typeof request.params?.fundingSource === 'string' ? request.params.fundingSource : 'transparent';
      if (fundingSource !== 'transparent') throw new Error('Shielded Zcash funds are not supported yet.');
      if (!recipient || !amount) throw new Error('The Zcash transfer requires a recipient and amount.');
      const txid = await sendWalletAsset({
        wallet: requestWallet,
        asset: {
          id: 'zec',
          name: 'Zcash',
          symbol: 'ZEC',
          amountLabel: '',
          valueLabel: '',
          chain: 'zcash',
          decimals: 8,
          metadataSource: 'native',
          tokenType: 'native'
        },
        recipient,
        amount
      });
      sendDiscoverProviderResponse({ id: request.id, success: true, result: txid });
      return;
    }

    if (request.method === 'signMessage') {
      const message = typeof request.params?.message === 'string' ? request.params.message : '';
      const result = await signMobileSolanaProviderMessage({
        state: walletState,
        wallet: requestWallet,
        message
      });
      sendDiscoverProviderResponse({ id: request.id, success: true, result });
      return;
    }

    if (request.method === 'signTransaction') {
      const transaction = typeof request.params?.transaction === 'string' ? request.params.transaction : '';
      const result = await signMobileSolanaProviderTransaction({
        state: walletState,
        wallet: requestWallet,
        transaction
      });
      sendDiscoverProviderResponse({ id: request.id, success: true, result });
      return;
    }

    if (request.method === 'signAllTransactions') {
      const transactions = Array.isArray(request.params?.transactions)
        ? request.params.transactions.filter((entry): entry is string => typeof entry === 'string')
        : [];
      const result = await signMobileSolanaProviderTransactions({
        state: walletState,
        wallet: requestWallet,
        transactions
      });
      sendDiscoverProviderResponse({ id: request.id, success: true, result });
      return;
    }

    if (request.method === 'signAndSendTransaction' || request.method === 'sendTransaction') {
      const transaction = typeof request.params?.transaction === 'string' ? request.params.transaction : '';
      const result = await signAndSendMobileSolanaProviderTransaction({
        state: walletState,
        wallet: requestWallet,
        transaction
      });
      sendDiscoverProviderResponse({
        id: request.id,
        success: true,
        result: request.method === 'sendTransaction' ? result.signature : result
      });
      return;
    }

    rejectDiscoverProviderRequest(request, 'UNSUPPORTED', `Unsupported request method: ${request.method}`);
  }

  function renderApprovalTransactionReview() {
    if (approvalTransactionLoading) {
      return (
        <View style={styles.approvalReviewLoading}>
          <ActivityIndicator size="small" color={activeTheme.grape} />
          <Text style={styles.sectionHint}>Simulating transaction and estimating fees…</Text>
        </View>
      );
    }
    if (!approvalTransactionSummary || !discoverWallet) return null;

    const walletAddress = discoverWallet.address.trim().toLowerCase();
    const changes = approvalTransactionSummary.balanceChanges.filter((change) => {
      if (change.account.trim().toLowerCase() === walletAddress || change.ownerAddress?.trim().toLowerCase() === walletAddress) {
        return true;
      }
      return deriveMobileAssociatedTokenAddresses(discoverWallet.address, change.assetAddress)
        .some((address) => address === change.account);
    });

    return (
      <View style={styles.approvalReviewCard}>
        <Text style={styles.approvalReviewKicker}>Estimated balance changes</Text>
        {changes.length ? (
          <View style={styles.approvalReviewList}>
            {changes.map((change, index) => (
              <View key={`${change.account}-${change.assetAddress ?? change.assetLabel}-${index}`} style={styles.approvalReviewRow}>
                <View style={styles.approvalReviewCopy}>
                  <Text style={styles.approvalReviewAsset}>{change.assetLabel}</Text>
                  <Text style={styles.approvalReviewCaption}>{change.direction === 'in' ? 'You receive' : 'You send'}</Text>
                </View>
                <View style={styles.approvalReviewValues}>
                  <Text style={change.direction === 'in' ? styles.approvalReviewIncoming : styles.approvalReviewOutgoing}>
                    {change.direction === 'in' ? '+' : '-'}{change.amount} {change.assetLabel}
                  </Text>
                  {change.valueUsd != null ? <Text style={styles.approvalReviewFiat}>{formatApprovalUsd(change.valueUsd)}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.approvalReviewWarning} accessibilityRole="alert"><MaterialCommunityIcons name="alert-outline" size={17} color="#ffb4ab" /><Text style={styles.approvalReviewWarningText}>{UNAVAILABLE_BALANCE_PREVIEW}</Text></View>
        )}
        {approvalTransactionSummary.estimatedFeeLamports != null ? (
          <View style={styles.approvalReviewFeeRow}>
            <Text style={styles.approvalReviewCaption}>Network fee</Text>
            <View style={styles.approvalReviewValues}>
              <Text style={styles.approvalReviewFeeSol}>{formatApprovalFeeSol(approvalTransactionSummary.estimatedFeeLamports)}</Text>
              {approvalTransactionSummary.feeUsd != null ? (
                <Text style={styles.approvalReviewFiat}>{formatApprovalUsd(approvalTransactionSummary.feeUsd)}</Text>
              ) : null}
            </View>
          </View>
        ) : null}
        {approvalTransactionSummary.warnings.map((warning) => (
          <View key={warning} style={styles.approvalReviewWarning} accessibilityRole="alert">
            <MaterialCommunityIcons name="alert-outline" size={17} color="#ffb4ab" />
            <Text style={styles.approvalReviewWarningText}>{approvalWarningCopy(redactRpcDetails(warning))}</Text>
          </View>
        ))}
      </View>
    );
  }

  function rejectMwaRequest() {
    if (!mwaRequest) return;
    switch (mwaRequest.__type) {
      case MWARequestType.AuthorizeDappRequest:
        resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.UserDeclined });
        break;
      case MWARequestType.ReauthorizeDappRequest:
        resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.AuthorizationNotValid });
        break;
      case MWARequestType.DeauthorizeDappRequest:
        resolveMWARequest(mwaRequest, {});
        break;
      case MWARequestType.SignMessagesRequest:
        resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.UserDeclined });
        break;
      case MWARequestType.SignTransactionsRequest:
        resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.UserDeclined });
        break;
      case MWARequestType.SignAndSendTransactionsRequest:
        resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.UserDeclined });
        break;
    }
    setMwaRequest(null);
    setMwaStatus('Request rejected. Returning to the dApp…');
  }

  async function approveMwaRequest() {
    if (!mwaRequest || !discoverWallet || !unlocked) return;
    setSubmitLoading(true);
    setMwaStatus(null);
    try {
      switch (mwaRequest.__type) {
        case MWARequestType.AuthorizeDappRequest: {
          const scope = Uint8Array.from(Buffer.from(`${discoverWallet.id}:${discoverWallet.address}`, 'utf8'));
          resolveMWARequest(mwaRequest, {
            accounts: [{
              publicKey: new PublicKey(discoverWallet.address).toBytes(),
              accountLabel: discoverWallet.name,
              chains: ['solana:mainnet', 'solana:devnet'],
              features: ['solana:signTransactions']
            }],
            authorizationScope: scope
          });
          break;
        }
        case MWARequestType.ReauthorizeDappRequest:
          resolveMWARequest(mwaRequest, { authorizationScope: mwaRequest.authorizationScope });
          break;
        case MWARequestType.DeauthorizeDappRequest:
          resolveMWARequest(mwaRequest, {});
          break;
        case MWARequestType.SignMessagesRequest: {
          const signedPayloads: Uint8Array[] = [];
          for (const payload of mwaRequest.payloads) {
            const message = Uint8Array.from(payload);
            const result = await signMobileSolanaProviderMessage({
              state: walletState,
              wallet: discoverWallet,
              message: Buffer.from(message).toString('base64')
            });
            signedPayloads.push(Uint8Array.from(Buffer.concat([Buffer.from(message), Buffer.from(result.signature, 'base64')])));
          }
          resolveMWARequest(mwaRequest, { signedPayloads });
          break;
        }
        case MWARequestType.SignTransactionsRequest: {
          const result = await signMobileSolanaProviderTransactions({
            state: walletState,
            wallet: discoverWallet,
            transactions: mwaRequest.payloads.map((payload) => Buffer.from(payload).toString('base64'))
          });
          resolveMWARequest(mwaRequest, {
            signedPayloads: result.transactions.map((transaction) => Uint8Array.from(Buffer.from(transaction, 'base64')))
          });
          break;
        }
        case MWARequestType.SignAndSendTransactionsRequest: {
          const signatures: Uint8Array[] = [];
          for (const payload of mwaRequest.payloads) {
            const result = await signAndSendMobileSolanaProviderTransaction({
              state: walletState,
              wallet: discoverWallet,
              transaction: Buffer.from(payload).toString('base64')
            });
            signatures.push(Uint8Array.from(bs58.decode(result.signature)));
          }
          resolveMWARequest(mwaRequest, { signedTransactions: signatures });
          break;
        }
      }
      setMwaRequest(null);
      setMwaStatus('Approved. Returning to the dApp…');
    } catch (unknownError) {
      switch (mwaRequest.__type) {
        case MWARequestType.AuthorizeDappRequest:
          resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.UserDeclined });
          break;
        case MWARequestType.ReauthorizeDappRequest:
          resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.AuthorizationNotValid });
          break;
        case MWARequestType.DeauthorizeDappRequest:
          resolveMWARequest(mwaRequest, {});
          break;
        case MWARequestType.SignMessagesRequest:
          resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.InvalidSignatures, valid: mwaRequest.payloads.map(() => false) });
          break;
        case MWARequestType.SignTransactionsRequest:
          resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.InvalidSignatures, valid: mwaRequest.payloads.map(() => false) });
          break;
        case MWARequestType.SignAndSendTransactionsRequest:
          resolveMWARequest(mwaRequest, { failReason: MWARequestFailReason.InvalidSignatures, valid: mwaRequest.payloads.map(() => false) });
          break;
      }
      setMwaRequest(null);
      setMwaStatus(unknownError instanceof Error ? unknownError.message : 'Unable to complete the Mobile Wallet Adapter request.');
    } finally {
      setSubmitLoading(false);
    }
  }

  async function handleApproveDiscoverRequest() {
    if (!discoverApproval || !discoverApprovalWallet) {
      return;
    }

    setSubmitLoading(true);
    setError(null);

    try {
      await executeApprovedDiscoverRequest(discoverApproval);
      setDiscoverApproval(null);
      setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
    } catch (unknownError) {
      rejectDiscoverProviderRequest(
        discoverApproval.request,
        'REQUEST_FAILED',
        unknownError instanceof Error ? unknownError.message : 'Unable to approve this request.'
      );
      setDiscoverApproval(null);
      setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
    } finally {
      setSubmitLoading(false);
    }
  }

  async function handleApproveDiscoverRequestWithPassword() {
    if (!discoverApproval || !discoverApprovalWallet || submitLoading || biometricLoading) {
      return;
    }

    const password = discoverApprovalPassword.trim();
    if (!password) {
      setError(`${walletCredentialTitle} is required to approve this dApp request.`);
      return;
    }

    setSubmitLoading(true);
    setError(null);

    try {
      const valid = await unlockMobileWalletState(walletState, password);
      if (!valid) {
        setError(`${walletCredentialTitle} is incorrect.`);
        return;
      }

      await executeApprovedDiscoverRequest(discoverApproval);
      setDiscoverApproval(null);
      setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
    } catch (unknownError) {
      rejectDiscoverProviderRequest(
        discoverApproval.request,
        'REQUEST_FAILED',
        unknownError instanceof Error ? unknownError.message : 'Unable to approve this request.'
      );
      setDiscoverApproval(null);
      setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
    } finally {
      setSubmitLoading(false);
    }
  }

  async function handleApproveDiscoverRequestWithPasskey() {
    if (!discoverApproval || !discoverApprovalWallet || !walletState.passkeyWallet || biometricLoading || submitLoading) {
      return;
    }

    setSubmitLoading(true);
    setBiometricLoading(true);
    setError(null);

    try {
      const password = await deriveCurrentPasskeyWalletPassword();
      const valid = await unlockMobileWalletState(walletState, password);
      if (!valid) {
        throw new Error('The passkey-derived wallet secret did not match this local wallet state.');
      }

      try {
        await executeApprovedDiscoverRequest(discoverApproval);
        setDiscoverApproval(null);
        setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
      } catch (unknownError) {
        rejectDiscoverProviderRequest(
          discoverApproval.request,
          'REQUEST_FAILED',
          unknownError instanceof Error ? unknownError.message : 'Unable to approve this request.'
        );
        setDiscoverApproval(null);
        setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
      }
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to approve this request with passkey.');
    } finally {
      setBiometricLoading(false);
      setSubmitLoading(false);
    }
  }

  async function handleApproveDiscoverRequestWithBiometric() {
    if (!discoverApproval || !discoverApprovalWallet || !walletState.biometricEnabled || !biometricAvailable || biometricLoading || submitLoading) {
      return;
    }

    setBiometricLoading(true);
    setError(null);

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify to approve dApp request',
        fallbackLabel: biometricFallbackLabel,
        disableDeviceFallback: false
      });

      if (!result.success) {
        setError('Biometric verification was cancelled.');
        return;
      }

      setSubmitLoading(true);
      try {
        await executeApprovedDiscoverRequest(discoverApproval);
        setDiscoverApproval(null);
        setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
      } catch (unknownError) {
        rejectDiscoverProviderRequest(
          discoverApproval.request,
          'REQUEST_FAILED',
          unknownError instanceof Error ? unknownError.message : 'Unable to approve this request.'
        );
        setDiscoverApproval(null);
        setDiscoverApprovalPassword('');
      setDiscoverPasswordFallback(false);
      }
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to approve this request with biometrics.');
    } finally {
      setBiometricLoading(false);
      setSubmitLoading(false);
    }
  }

  function handleRejectDiscoverRequest() {
    if (!discoverApproval || submitLoading || biometricLoading) {
      return;
    }

    rejectDiscoverProviderRequest(discoverApproval.request, 'USER_REJECTED', 'The request was rejected.');
    setDiscoverApproval(null);
    setDiscoverApprovalPassword('');
  }

  async function handleCreateWallet() {
    if (!confirmBackedUp) {
      setError('Confirm that you backed up the recovery phrase.');
      return;
    }
    if (!validateMobileWalletCredential(setupPassword, setupCredentialKind)) {
      setError(setupCredentialInvalidMessage);
      return;
    }
    if (setupPassword !== setupPasswordConfirm) {
      setError(`${setupCredentialTitle}s do not match.`);
      return;
    }

    setSubmitLoading(true);
    setSubmitStatus('Creating your wallet…');
    try {
      await waitForNextFrame();
      const nextState = await createWalletSet({
        mnemonic: generatedMnemonic,
        password: setupPassword,
        credentialKind: setupCredentialKind,
        source: 'created'
      });
      setWalletState(nextState);
      setUnlocked(true);
      setScreen('ready');
      setMainTab('home');
      setError(null);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to create wallet.');
    } finally {
      setSubmitStatus(null);
      setSubmitLoading(false);
    }
  }

  async function handleCreatePasskeyWallet() {
    if (!PASSKEY_WALLET_CREATION_ENABLED) {
      setError('Passkey wallet creation is temporarily hidden in this build.');
      return;
    }
    if (!passkeyAvailable) {
      setError(passkeyUnavailableMessage ?? 'Native passkey wallet support is not available on this device.');
      return;
    }
    if (passkeyRecoveryMode !== 'passkey-only') {
      setError('Deterministic passkey wallets currently support passkey-only recovery only.');
      return;
    }
    if (passkeyRecoveryMode === 'passkey-only' && !confirmPasskeyOnlyAccess) {
      setError('Confirm that you understand passkey-only access has no recovery fallback.');
      return;
    }

    setSubmitLoading(true);
    setBiometricLoading(true);
    setSubmitStatus('Creating your passkey wallet…');
    try {
      await waitForNextFrame();
      const passkeySetup = await createMobileDeterministicPasskeyWalletSetup();
      const nextState = await createWalletSet({
        mnemonic: entropyToWalletMnemonic(passkeySetup.mnemonicEntropy),
        password: passkeySetup.vaultPassword,
        source: 'created',
        passkeyWallet: passkeySetup.config
      });
      setWalletState(nextState);
      setUnlocked(true);
      setScreen('ready');
      setMainTab('home');
      setError(null);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to create passkey wallet.');
    } finally {
      setSubmitStatus(null);
      setBiometricLoading(false);
      setSubmitLoading(false);
    }
  }

  async function handleMnemonicAccountScan() {
    if (!isValidMnemonic(importMnemonic)) {
      setError('Enter a valid recovery phrase before scanning accounts.');
      return;
    }
    setMnemonicAccountScanLoading(true);
    setError(null);
    try {
      const accounts = await scanMobileMnemonicAccounts(importMnemonic.trim(), 10);
      setMnemonicAccountCandidates(accounts);
      setSelectedMnemonicAccountPaths(
        accounts.filter((account) => account.index === 0 || account.lamports > 0).map((account) => account.derivationPath)
      );
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : 'Unable to scan derived accounts.');
    } finally {
      setMnemonicAccountScanLoading(false);
    }
  }

  function handleImportMnemonicChange(value: string) {
    setImportMnemonic(value);
    setMnemonicAccountCandidates([]);
    setSelectedMnemonicAccountPaths([]);
  }

  function renderMnemonicAccountDiscovery() {
    if (!isValidMnemonic(importMnemonic)) return null;
    return (
      <View style={styles.mnemonicDiscovery}>
        <PaperButton
          mode="outlined"
          onPress={() => void handleMnemonicAccountScan()}
          loading={mnemonicAccountScanLoading}
          disabled={mnemonicAccountScanLoading}
          textColor={activeTheme.text}
        >
          Find derived accounts
        </PaperButton>
        {mnemonicAccountCandidates.length > 0 ? (
          <View style={styles.mnemonicAccountList}>
            <Text style={styles.sectionHint}>Choose the Solana accounts to import</Text>
            {mnemonicAccountCandidates.map((account) => {
              const selected = selectedMnemonicAccountPaths.includes(account.derivationPath);
              return (
                <Pressable
                  key={account.derivationPath}
                  style={selected ? styles.mnemonicAccountCardSelected : styles.mnemonicAccountCard}
                  onPress={() =>
                    setSelectedMnemonicAccountPaths((current) =>
                      selected
                        ? current.filter((path) => path !== account.derivationPath)
                        : [...current, account.derivationPath]
                    )
                  }
                >
                  <Checkbox status={selected ? 'checked' : 'unchecked'} color={activeTheme.mint} />
                  <View style={styles.mnemonicAccountCopy}>
                    <Text style={styles.mnemonicAccountTitle}>Account {account.index + 1} · {account.balanceLabel}</Text>
                    <Text style={styles.mnemonicAccountAddress}>{shortenAddress(account.address)}</Text>
                    <Text style={styles.mnemonicAccountPath}>{account.derivationPath}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }

  async function handleScanLedgerDevices() {
    ledgerScanStopRef.current?.();
    setLedgerDevices([]);
    setLedgerAccounts([]);
    setLedgerAccountScanCount(LEDGER_ACCOUNT_SCAN_BATCH_SIZE);
    setSelectedLedgerDeviceId(null);
    setLedgerScanLoading(true);
    setError(null);
    try {
      const { scanMobileLedgerDevices } = await import('./src/ledger');
      const stop = await scanMobileLedgerDevices((device) => {
        setLedgerDevices((current) => current.some((entry) => entry.id === device.id) ? current : [...current, device]);
      });
      ledgerScanStopRef.current = stop;
      setTimeout(() => {
        stop();
        if (ledgerScanStopRef.current === stop) ledgerScanStopRef.current = null;
        setLedgerScanLoading(false);
      }, 10_000);
    } catch (scanError) {
      setLedgerScanLoading(false);
      setError(scanError instanceof Error ? scanError.message : 'Unable to scan for Ledger devices.');
    }
  }

  async function handleSelectLedgerDevice(device: MobileLedgerDevice, scanCount = LEDGER_ACCOUNT_SCAN_BATCH_SIZE) {
    ledgerScanStopRef.current?.();
    ledgerScanStopRef.current = null;
    const extendingCurrentScan =
      selectedLedgerDeviceId === device.id && ledgerAccounts.length > 0 && scanCount > ledgerAccountScanCount;
    const previouslyScannedPaths = new Set(ledgerAccounts.map((account) => account.derivationPath));
    setLedgerScanLoading(true);
    setSelectedLedgerDeviceId(device.id);
    if (!extendingCurrentScan) {
      setLedgerAccounts([]);
      setSelectedLedgerAccountPaths([]);
    }
    setError(null);
    try {
      const { scanMobileLedgerAccounts } = await import('./src/ledger');
      const accounts = await scanMobileLedgerAccounts(device.id, scanCount);
      setLedgerAccounts(accounts);
      setLedgerAccountScanCount(scanCount);
      const fundedAccounts = accounts.filter((account) => account.lamports > 0);
      setSelectedLedgerAccountPaths((current) => {
        const availablePaths = new Set(accounts.map((account) => account.derivationPath));
        const preserved = current.filter((path) => availablePaths.has(path));
        const newlyFunded = fundedAccounts
          .map((account) => account.derivationPath)
          .filter((path) => !previouslyScannedPaths.has(path));
        if (extendingCurrentScan) return [...preserved, ...newlyFunded];
        return (fundedAccounts.length > 0 ? fundedAccounts : accounts.slice(0, 1)).map((account) => account.derivationPath);
      });
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : 'Unable to read Ledger accounts.');
    } finally {
      setLedgerScanLoading(false);
    }
  }

  function renderLedgerImport() {
    return (
      <View style={styles.mnemonicDiscovery}>
        <Text style={styles.sectionHint}>Unlock your Ledger, enable Bluetooth, and open the Solana app.</Text>
        <PaperButton
          mode="outlined"
          onPress={() => void handleScanLedgerDevices()}
          loading={ledgerScanLoading && ledgerDevices.length === 0}
          disabled={ledgerScanLoading && ledgerDevices.length === 0}
          textColor={activeTheme.text}
        >
          Scan for Ledger
        </PaperButton>
        {ledgerDevices.map((device) => (
          <Pressable
            key={device.id}
            style={selectedLedgerDeviceId === device.id ? styles.mnemonicAccountCardSelected : styles.mnemonicAccountCard}
            onPress={() => void handleSelectLedgerDevice(device)}
          >
            <MaterialCommunityIcons name="usb-flash-drive-outline" size={24} color={activeTheme.mint} />
            <View style={styles.mnemonicAccountCopy}>
              <Text style={styles.mnemonicAccountTitle}>{device.name}</Text>
              <Text style={styles.mnemonicAccountAddress}>Connect and scan Solana accounts</Text>
            </View>
          </Pressable>
        ))}
        {ledgerAccounts.map((account) => {
          const selected = selectedLedgerAccountPaths.includes(account.derivationPath);
          return (
            <Pressable
              key={account.derivationPath}
              style={selected ? styles.mnemonicAccountCardSelected : styles.mnemonicAccountCard}
              onPress={() => setSelectedLedgerAccountPaths((current) =>
                selected ? current.filter((path) => path !== account.derivationPath) : [...current, account.derivationPath]
              )}
            >
              <Checkbox status={selected ? 'checked' : 'unchecked'} color={activeTheme.mint} />
              <View style={styles.mnemonicAccountCopy}>
                <Text style={styles.mnemonicAccountTitle}>
                  {account.index < 0 ? 'Ledger root account' : `Ledger account ${account.index + 1}`} · {account.balanceLabel}
                </Text>
                <Text style={styles.mnemonicAccountAddress}>{shortenAddress(account.address)}</Text>
                <Text style={styles.mnemonicAccountPath}>
                  {account.derivationPath.startsWith('m/') ? account.derivationPath : `m/${account.derivationPath}`}
                </Text>
              </View>
            </Pressable>
          );
        })}
        {ledgerAccounts.length > 0 && selectedLedgerDeviceId ? (
          <View style={styles.ledgerScanMoreBlock}>
            <Text style={styles.sectionHint}>
              Scanned the root path plus account indices 0–{ledgerAccountScanCount - 1} across both common Solana Ledger derivation formats.
            </Text>
            <PaperButton
              mode="outlined"
              disabled={ledgerScanLoading}
              loading={ledgerScanLoading}
              textColor={activeTheme.text}
              onPress={() => {
                const device = ledgerDevices.find((entry) => entry.id === selectedLedgerDeviceId);
                if (device) void handleSelectLedgerDevice(device, ledgerAccountScanCount + LEDGER_ACCOUNT_SCAN_BATCH_SIZE);
              }}
            >
              Scan {LEDGER_ACCOUNT_SCAN_BATCH_SIZE} more
            </PaperButton>
          </View>
        ) : null}
      </View>
    );
  }

  async function handleImportWallet() {
    if (importKind === 'ledger' && (!selectedLedgerDeviceId || selectedLedgerAccountPaths.length === 0)) {
      setError('Connect a Ledger and choose at least one account.');
      return;
    }
    if (importKind === 'restore' && !restorePayload.trim()) {
      setError('Restore payload is required.');
      return;
    }
    if (importKind === 'restore' && !parsedRestorePayload) {
      setError('Scan or paste a valid Grape restore payload.');
      return;
    }
    if (importKind === 'restore' && !restorePairingCode.trim()) {
      setError('Pairing code is required.');
      return;
    }
    if (!validateMobileWalletCredential(setupPassword, setupCredentialKind)) {
      setError(setupCredentialInvalidMessage);
      return;
    }
    if (setupPassword !== setupPasswordConfirm) {
      setError(`${setupCredentialTitle}s do not match.`);
      return;
    }

    let completed = false;
    setSubmitLoading(true);
    setSubmitStatus(importKind === 'restore' ? 'Decrypting restore payload…' : 'Importing your wallet…');
    try {
      await waitForNextFrame();
      const nextState =
        importKind === 'ledger'
          ? await createMobileLedgerWalletState({
              deviceId: selectedLedgerDeviceId!,
              accounts: ledgerAccounts.filter((account) => selectedLedgerAccountPaths.includes(account.derivationPath)),
              password: setupPassword,
              credentialKind: setupCredentialKind
            })
          : importKind === 'restore'
          ? await importMobileDeviceLink({
              state: walletState,
              payload: restorePayload.trim(),
              pairingCode: restorePairingCode.trim(),
              password: setupPassword,
              credentialKind: setupCredentialKind
            })
          : importKind === 'mnemonic'
          ? await createWalletSet({
              mnemonic: importMnemonic.trim(),
              password: setupPassword,
              credentialKind: setupCredentialKind,
              source: 'imported-mnemonic',
              solanaAccounts: mnemonicAccountCandidates.filter((account) =>
                selectedMnemonicAccountPaths.includes(account.derivationPath)
              )
            })
          : await createPrivateKeyWallet({
              chain: importPrivateKeyChain,
              privateKey: importPrivateKey.trim(),
              password: setupPassword,
              credentialKind: setupCredentialKind
            });
      completed = true;
      setSubmitStatus(null);
      setSubmitLoading(false);
      startTransition(() => {
        setWalletState(nextState);
        setUnlocked(true);
        setScreen('ready');
        setMainTab('home');
        setRestorePayload('');
        setRestorePairingCode('');
        setError(null);
      });
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to import wallet.');
    } finally {
      if (!completed) {
        setSubmitStatus(null);
        setSubmitLoading(false);
      }
    }
  }

  async function handleAddWallet() {
    if (setupMode === 'create' && !confirmBackedUp) {
      setError('Confirm that you backed up the recovery phrase.');
      return;
    }

    if (setupMode === 'passkey' && !passkeyAvailable) {
      setError(passkeyUnavailableMessage ?? 'Native passkey wallet support is not available on this device.');
      return;
    }

    if (setupMode === 'passkey') {
      setError('Passkey wallet creation is temporarily hidden in this build.');
      return;
    }

    if (setupMode === 'import' && importKind === 'mnemonic' && !isValidMnemonic(importMnemonic)) {
      setError('Recovery phrase is invalid.');
      return;
    }

    if (setupMode === 'import' && importKind === 'restore' && !restorePayload.trim()) {
      setError('Restore payload is required.');
      return;
    }

    if (setupMode === 'import' && importKind === 'restore' && !parsedRestorePayload) {
      setError('Scan or paste a valid Grape restore payload.');
      return;
    }

    if (setupMode === 'import' && importKind === 'restore' && !restorePairingCode.trim()) {
      setError('Pairing code is required.');
      return;
    }

    if (setupMode === 'import' && importKind === 'private-key' && !importPrivateKey.trim()) {
      setError('Private key is required.');
      return;
    }

    if (setupMode === 'import' && importKind === 'ledger' && (!selectedLedgerDeviceId || selectedLedgerAccountPaths.length === 0)) {
      setError('Connect a Ledger and choose at least one account.');
      return;
    }

    let completed = false;
    setSubmitLoading(true);
    setSubmitStatus(setupMode === 'create'
      ? 'Creating your wallet…'
      : importKind === 'restore'
        ? 'Decrypting restore payload…'
        : 'Importing your wallet…');
    try {
      await waitForNextFrame();
      let nextState: MobileWalletState;
      if (setupMode === 'create') {
        nextState = await addWalletSet({
          state: walletState,
          mnemonic: generatedMnemonic,
          source: 'created'
        });
      } else if (importKind === 'ledger') {
        nextState = await addMobileLedgerWallets({
          state: walletState,
          deviceId: selectedLedgerDeviceId!,
          accounts: ledgerAccounts.filter((account) => selectedLedgerAccountPaths.includes(account.derivationPath))
        });
      } else if (importKind === 'restore') {
        nextState = await importMobileDeviceLink({
          state: walletState,
          payload: restorePayload.trim(),
          pairingCode: restorePairingCode.trim()
        });
      } else if (importKind === 'mnemonic') {
        nextState = await addWalletSet({
          state: walletState,
          mnemonic: importMnemonic.trim(),
          source: 'imported-mnemonic',
          solanaAccounts: mnemonicAccountCandidates.filter((account) =>
            selectedMnemonicAccountPaths.includes(account.derivationPath)
          )
        });
      } else {
        nextState = await addPrivateKeyWallet({
          state: walletState,
          chain: importPrivateKeyChain,
          privateKey: importPrivateKey.trim()
        });
      }

      completed = true;
      setSubmitStatus(null);
      setSubmitLoading(false);
      startTransition(() => {
        setWalletState(nextState);
        setWalletListExpanded(true);
        setWalletComposerVisible(false);
        setImportMnemonic('');
        setImportPrivateKey('');
        setRestorePayload('');
        setRestorePairingCode('');
        setConfirmBackedUp(false);
        setConfirmPasskeyOnlyAccess(false);
        setPasskeyRecoveryMode('passkey-only');
        setGeneratedMnemonic(createWalletMnemonic(mnemonicLength));
        setError(null);
      });
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to add wallet.');
    } finally {
      if (!completed) {
        setSubmitStatus(null);
        setSubmitLoading(false);
      }
    }
  }

  const walletResetInFlight = useRef(false);
  async function handleResetWallet() {
    if (screen !== 'locked' || submitLoading || biometricLoading || walletResetInFlight.current) return;
    walletResetInFlight.current = true;
    setSubmitLoading(true);
    setError(null);
    approvalEpoch.current += 1;
    try {
      const empty = await resetMobileWalletState(walletState);
      setUnlocked(false);
      setUnlockPassword('');
      setSetupPassword(''); setSetupPasswordConfirm('');
      setImportMnemonic(''); setImportPrivateKey('');
      setRestorePayload(''); setRestorePairingCode('');
      setConfirmBackedUp(false); setConfirmPasskeyOnlyAccess(false);
      setGeneratedMnemonic(createWalletMnemonic(mnemonicLength));
      setMnemonicAccountCandidates([]); setSelectedMnemonicAccountPaths([]);
      setExportPassword(''); setExportedPrivateKey(null); setExportReveal(false); setExportVerifiedWalletId(null);
      setDiscoverApprovalPassword('');
      setAssets([]); setRemoteActivity([]);
      setSelectedAssetId(null); setSendAssetId(null);
      setMobileSolanaCustomRpcUrl(undefined); setSolanaRpcInput('');
      setWalletState(empty);
      latestWalletState.current = empty;
      setSetupStep('choose'); setMainTab('home');
      setScreen('setup');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Reset could not finish. Please try again.');
    } finally { walletResetInFlight.current = false; setSubmitLoading(false); }
  }

  async function handleUnlock() {
    if (walletState.passkeyWallet) {
      await handlePasskeyUnlock();
      return;
    }

    if (!walletState.passwordHash) {
      setScreen('setup');
      return;
    }

    setSubmitLoading(true);
    try {
      const valid = await unlockMobileWalletState(walletState, unlockPassword);
      if (!valid) {
        setError(`${walletCredentialTitle} is incorrect.`);
        return;
      }

      setUnlocked(true);
      setScreen('ready');
      setUnlockPassword('');
      setError(null);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to unlock wallet.');
    } finally {
      setSubmitLoading(false);
    }
  }

  async function handlePasskeyUnlock() {
    if (!walletState.passkeyWallet || submitLoading || biometricLoading) {
      return;
    }

    setError(null);
    setBiometricLoading(true);

    try {
      const password = await deriveCurrentPasskeyWalletPassword();
      const valid = await unlockMobileWalletState(walletState, password);
      if (!valid) {
        throw new Error('The passkey-derived wallet secret did not match this local wallet state.');
      }

      setUnlocked(true);
      setUnlockPassword('');
      setScreen('ready');
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to unlock wallet with passkey.');
    } finally {
      setBiometricLoading(false);
    }
  }

  async function handleSelectChain(chain: MobileWalletState['selectedChain']) {
    const nextState = {
      ...walletState,
      selectedChain: chain
    };
    await saveState(nextState);
    setChainPickerVisible(false);
    setWalletListExpanded(false);
    setSendScreenVisible(false);
    setSwapScreenVisible(false);
    setBridgeScreenVisible(false);
    setMainTab('home');
  }

  async function handleSelectWallet(walletId: string, chain = walletState.selectedChain) {
    const nextState = {
      ...walletState,
      selectedChain: chain,
      selectedWalletIds: {
        ...walletState.selectedWalletIds,
        [chain]: walletId
      }
    };
    await saveState(nextState);
    setChainPickerVisible(false);
    setWalletListExpanded(false);
    setSendScreenVisible(false);
    setSwapScreenVisible(false);
    setBridgeScreenVisible(false);
  }

  async function handleSaveWalletLabel() {
    if (!labelWallet) return;
    try {
      const nextState = await updateMobileWalletLabel(walletState, labelWallet.id, walletLabelInput);
      setWalletState(nextState);
      setLabelWallet(null);
      setWalletLabelInput('');
      setError(null);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to update wallet label.');
    }
  }

  async function handleRefreshAssets(): Promise<boolean> {
    if (!selectedWallet) {
      return false;
    }

    setAssetsLoading(true);
    setActivityLoading(true);
    setGovernanceLoading(selectedWallet.chain === 'solana');
    let fullAssetsApplied = false;
    if (selectedWallet.chain === 'solana') {
      void loadWalletAssetsFast(selectedWallet)
        .then((nextAssets) => {
          if (fullAssetsApplied) {
            return;
          }
          setAssets(nextAssets);
        })
        .catch(() => {});
    }
    try {
      const [nextAssets, nextActivity, nextReputation, nextVerification, nextGovernance] = await Promise.all([
        loadWalletAssets(selectedWallet),
        loadWalletActivity(selectedWallet).catch(() => []),
        selectedWallet.chain === 'solana'
          ? loadWalletReputation(selectedWallet, walletState.trackedReputationSpaceIds).catch(() => ({
              spaces: [],
              totalPoints: '0',
              totalEffectivePoints: '0',
              source: 'none' as const,
              refreshedAt: Date.now()
            }))
          : Promise.resolve({
              spaces: [],
              totalPoints: '0',
              totalEffectivePoints: '0',
              source: 'none' as const,
              refreshedAt: Date.now()
            }),
        selectedWallet.chain === 'solana'
          ? loadWalletVerification(selectedWallet, walletState.trackedVerificationSpaceIds).catch(() => ({
              trackedSpaces: walletState.trackedVerificationSpaceIds,
              identities: [],
              totalVerified: 0,
              source: 'none' as const,
              refreshedAt: Date.now()
            }))
          : Promise.resolve({
              trackedSpaces: walletState.trackedVerificationSpaceIds,
              identities: [],
              totalVerified: 0,
              source: 'none' as const,
              refreshedAt: Date.now()
            }),
        selectedWallet.chain === 'solana'
          ? loadWalletGovernance(selectedWallet, walletState.trackedGovernanceDaoIds).catch(() => ({
              trackedDaos: walletState.trackedGovernanceDaoIds,
              discoveredDaos: [],
              daos: [],
              memberDaos: 0,
              proposals: [],
              source: 'none' as const,
              network: 'mainnet-beta' as const,
              refreshedAt: Date.now()
            }))
          : Promise.resolve({
              trackedDaos: walletState.trackedGovernanceDaoIds,
              discoveredDaos: [],
              daos: [],
              memberDaos: 0,
              proposals: [],
              source: 'none' as const,
              network: 'mainnet-beta' as const,
              refreshedAt: Date.now()
            })
      ]);
      fullAssetsApplied = true;
      setAssets(nextAssets);
      setRemoteActivity(nextActivity);
      setReputation(nextReputation);
      setVerification(nextVerification);
      setGovernance(nextGovernance);
      setReputationError(null);
      setVerificationLoadError(null);
      setGovernanceError(null);
      setError(null);
      return true;
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to refresh holdings.');
      return false;
    } finally {
      setAssetsLoading(false);
      setActivityLoading(false);
      setGovernanceLoading(false);
    }
  }

  async function handleManualAssetRefresh() {
    if (manualAssetRefreshStatus === 'refreshing') return;
    setManualAssetRefreshStatus('refreshing');
    const succeeded = await handleRefreshAssets();
    setManualAssetRefreshStatus(succeeded ? 'success' : 'error');
  }

  async function refreshAssetsAfterCleanup() {
    if (!selectedWallet) return;
    const [nextAssets, nextActivity] = await Promise.all([
      loadWalletAssets(selectedWallet),
      loadWalletActivity(selectedWallet).catch(() => remoteActivity)
    ]);
    setAssets(nextAssets);
    setRemoteActivity(nextActivity);
  }

  function confirmBurnSelectedAsset() {
    if (!selectedWallet || !selectedAsset) return;
    const amount = Number(assetBurnAmount);
    const available = selectedAsset.amountUi ?? 0;
    if (!Number.isFinite(amount) || amount <= 0 || amount > available) {
      setAssetCleanupError(`Enter an amount greater than zero and no more than ${available}.`);
      return;
    }
    const estimatedValue = typeof selectedAsset.priceUsd === 'number' ? amount * selectedAsset.priceUsd : null;
    const valueWarning = estimatedValue !== null && estimatedValue > 0
      ? `\n\nEstimated value permanently destroyed: $${estimatedValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}.`
      : '\n\nNo reliable market value is available, so verify this token carefully.';
    const phrase = `BURN ${selectedAsset.symbol.toUpperCase()}`;
    if (estimatedValue !== null && estimatedValue > 0 && assetBurnConfirmation.trim().toUpperCase() !== phrase) {
      setAssetCleanupError(`Type ${phrase} to confirm the loss of value.`);
      return;
    }

    Alert.alert(
      `Burn ${assetBurnAmount} ${selectedAsset.symbol}?`,
      `Burning is permanent and cannot be undone.${valueWarning}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Burn permanently',
          style: 'destructive',
          onPress: () => {
            setAssetCleanupLoading(true);
            setAssetCleanupError(null);
            void burnMobileSolanaToken({ wallet: selectedWallet, asset: selectedAsset, amount: assetBurnAmount })
              .then(async () => {
                await refreshAssetsAfterCleanup();
                setAssetBurnAmount('');
                setAssetBurnConfirmation('');
                setAssetCleanupMode(null);
              })
              .catch((cleanupError) => setAssetCleanupError(cleanupError instanceof Error ? cleanupError.message : 'Unable to burn this token.'))
              .finally(() => setAssetCleanupLoading(false));
          }
        }
      ]
    );
  }

  function confirmCloseSelectedTokenAccount() {
    if (!selectedWallet || !selectedAsset) return;
    Alert.alert(
      `Close ${selectedAsset.symbol} token account?`,
      'The empty token account will be removed and its SOL rent returned to this wallet. This cannot be undone, although a new account can be created later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close account',
          style: 'destructive',
          onPress: () => {
            setAssetCleanupLoading(true);
            setAssetCleanupError(null);
            void closeMobileSolanaTokenAccount({ wallet: selectedWallet, asset: selectedAsset })
              .then(async () => {
                await refreshAssetsAfterCleanup();
                setSelectedAssetId(null);
                setAssetCleanupMode(null);
              })
              .catch((cleanupError) => setAssetCleanupError(cleanupError instanceof Error ? cleanupError.message : 'Unable to close this token account.'))
              .finally(() => setAssetCleanupLoading(false));
          }
        }
      ]
    );
  }

  async function saveSubmittedActivity(activity: MobileActivity) {
    const current = latestWalletState.current;
    const nextState = { ...current, activities: [activity, ...current.activities].slice(0, 100) };
    latestWalletState.current = nextState;
    setWalletState(nextState);
    const saved = await recordSubmission(
      () => AsyncStorage.setItem(`grape:submission:${activity.walletId}:${activity.signature}`, JSON.stringify(activity)),
      () => persistMobileWalletState(latestWalletState.current)
    );
    return saved ? '' : ` Local history could not be saved. Keep this transaction ID and check it before retrying: ${activity.signature}`;
  }

  function showTransactionReview(title: string, items: TransactionReview['items'], execute: () => Promise<void>) {
    Keyboard.dismiss();
    const wallet = selectedWallet;
    if (!wallet || AppState.currentState !== 'active') return;
    const epoch = approvalEpoch.current;
    setTransactionReview({ title, items: [
      { label: 'From account', value: `${wallet.name} · ${wallet.address}` },
      { label: 'Network', value: `${wallet.chain} · mainnet` },
      ...items
    ], confirm: createReviewConfirmation(async () => {
      if (submissionBusy.current) return;
      if (approvalEpoch.current !== epoch || AppState.currentState !== 'active') throw new Error('Wallet session changed. Review again after unlocking.');
      if (getSelectedWallet(latestWalletState.current)?.id !== wallet.id) throw new Error('The selected account changed. Review the transaction again.');
      submissionBusy.current = true;
      setTransactionReview(null);
      try { await execute(); } finally { submissionBusy.current = false; }
    }) });
  }

  useEffect(() => { setFoxError(null); setFoxNotice(null); }, [selectedWallet?.id]);
  async function handleReviewFox(request: MobileFoxRequest) {
    const wallet = selectedWallet;
    if (!wallet || wallet.chain !== 'solana' || wallet.source === 'ledger' || stakingBusy || !unlocked || screen !== 'ready') return;
    const epoch = approvalEpoch.current, rpcUrl = getMobileSolanaRpcUrl('mainnet-beta');
    const authorize = () => { if (approvalEpoch.current !== epoch || AppState.currentState !== 'active' || getSelectedWallet(latestWalletState.current)?.id !== wallet.id || getMobileSolanaRpcUrl('mainnet-beta') !== rpcUrl) throw new Error('Wallet session or RPC changed. Review the Fox action again.'); };
    setStakingBusy(true); setFoxError(null); setFoxNotice(null);
    try {
      const prepared = await createMobileFoxService(rpcUrl).prepare(wallet, request);
      authorize();
      const title = request.action === 'stake' ? 'Stake Fox for FOXY' : request.action === 'unstake' ? 'Unstake Fox & claim FOXY' : request.action === 'claim-foxy' ? 'Claim FOXY rewards' : request.action === 'start-mission' ? 'Deploy Fox on mission' : 'Claim Fox mission';
      showTransactionReview(title, [
        { label: 'Fox mint', value: request.mint },
        { label: 'Action details', value: prepared.warning },
        ...(prepared.powerupName ? [{ label: 'Permanently burned', value: `1 × ${prepared.powerupName}` }] : []),
        { label: 'Estimated network fee', value: `${(prepared.networkFeeLamports / 1e9).toFixed(9)} SOL` },
        { label: 'Estimated wallet debit, including setup', value: `${(prepared.estimatedDebitLamports / 1e9).toFixed(9)} SOL` }
      ], async () => {
        setStakingBusy(true); setFoxError(null);
        try {
          const signature = await submitMobileFoxAction(wallet, prepared, () => { authorize(); if (Date.now() >= prepared.expiresAt) throw new Error('Fox approval expired. Review again.'); });
          const activity: MobileActivity = { id: signature, signature, chain: 'solana', walletId: wallet.id, type: request.action === 'stake' ? 'stake' : request.action === 'unstake' ? 'unstake' : 'fox-mission', title, subtitle: 'Famous Fox Federation', amountLabel: '1 Fox', timestamp: Date.now(), status: 'unknown', source: 'local', fromAddress: wallet.address };
          const warning = await saveSubmittedActivity(activity);
          setFoxNotice(`${title} submitted. Refresh Fox status to check confirmation.${warning}`);
          void handleRefreshAssets();
        } catch (cause) { setFoxError(redactRpcDetails(cause instanceof Error ? cause.message : 'Fox submission failed. Refresh its pending status before retrying.')); }
        finally { setStakingBusy(false); }
      });
    } catch (cause) { setFoxError(redactRpcDetails(cause instanceof Error ? cause.message : 'Unable to prepare Fox action.')); }
    finally { setStakingBusy(false); }
  }

  async function handleReviewStake(request: MobileStakeRequest) {
    const wallet = selectedWallet;
    if (!wallet || wallet.chain !== 'solana' || stakingBusy || !unlocked || screen !== 'ready') return;
    const epoch = approvalEpoch.current;
    setStakingBusy(true); setStakingError(null);
    try {
      const prepared = await createMobileStakingService(getMobileSolanaRpcUrl('mainnet-beta')).prepare(wallet, request);
      if (approvalEpoch.current !== epoch || getSelectedWallet(latestWalletState.current)?.id !== wallet.id || AppState.currentState !== 'active') return;
      const title = request.action === 'stake' ? 'Review stake' : request.action === 'deactivate' ? 'Review unstaking' : 'Review withdrawal';
      showTransactionReview(title, [
        { label: 'Action', value: request.action === 'stake' ? `Stake ${request.amount} SOL` : request.action === 'deactivate' ? 'Deactivate stake; withdraw when available' : `Withdraw ${request.amount} SOL to this wallet` },
        { label: request.action === 'stake' ? 'Validator vote account' : 'Stake account', value: request.action === 'stake' ? request.voteAccount : request.stakeAccount },
        { label: 'Estimated network fee', value: `${(prepared.feeLamports / 1e9).toFixed(9)} SOL` },
        ...(prepared.depositLamports ? [{ label: 'Refundable stake account deposit', value: `${(prepared.depositLamports / 1e9).toFixed(9)} SOL` }] : []),
        { label: 'Total wallet debit', value: `${((prepared.debitLamports + prepared.feeLamports) / 1e9).toFixed(9)} SOL` }
      ], async () => {
        setStakingBusy(true); setStakingError(null);
        try {
          const signature = await submitMobileStake(wallet, prepared, () => {
            if (approvalEpoch.current !== epoch || AppState.currentState !== 'active' || getSelectedWallet(latestWalletState.current)?.id !== wallet.id || getMobileSolanaRpcUrl('mainnet-beta') !== prepared.rpcUrl) throw new Error('Wallet session or RPC changed. Review staking again after unlocking.');
          });
          const title = request.action === 'stake' ? 'Stake submitted' : request.action === 'deactivate' ? 'Unstaking requested' : 'Withdrawal submitted';
          const activity: MobileActivity = { id: signature, signature, chain: 'solana', walletId: wallet.id, type: request.action === 'stake' ? 'stake' : request.action === 'deactivate' ? 'unstake' : 'withdraw-stake', title, subtitle: 'Solana staking', amountLabel: request.action === 'deactivate' ? 'Unstaking requested' : `${request.amount} SOL`, timestamp: Date.now(), status: 'unknown', source: 'local', fromAddress: wallet.address };
          setStakingNotice({ signature, title });
          const historyWarning = await saveSubmittedActivity(activity);
          setSubmissionNotice(`${title}. Check Activity for confirmation.${historyWarning}`);
          setStakingReloadToken(value => value + 1);
          void handleRefreshAssets();
        } catch (error) { setStakingError(redactRpcDetails(error instanceof Error ? error.message : 'Unable to submit staking transaction. Check Activity before retrying.')); }
        finally { setStakingBusy(false); }
      });
    } catch (error) { setStakingError(redactRpcDetails(error instanceof Error ? error.message : 'Unable to prepare staking transaction.')); }
    finally { setStakingBusy(false); }
  }

  function renderStakingTab() {
    if (!selectedWallet || selectedWallet.chain !== 'solana') return <Text style={styles.sectionHint}>Select a Solana wallet to manage staking.</Text>;
    const sol = assets.find(asset => asset.chain === 'solana' && asset.tokenType === 'native');
    const lamports = sol?.amountUi == null ? null : Math.floor(sol.amountUi * 1e9);
    return <StakingScreen key={`${selectedWallet.id}:${selectedWallet.address}`} owner={selectedWallet.address} rpcUrl={getMobileSolanaRpcUrl('mainnet-beta')} palette={activeTheme} active={nativeRoute === 'staking'} busy={stakingBusy} reviewOpen={!!transactionReview} balanceLamports={lamports != null && Number.isSafeInteger(lamports) ? lamports : null} solPrice={sol?.priceUsd ?? null} privacy={walletState.privacyMode} reduceMotion={reduceMotion} reloadToken={stakingReloadToken} notice={stakingNotice} error={stakingError} onBack={() => requestNavigation(() => navigationRef.goBack())} onReview={handleReviewStake} />;
  }

  async function handleSend(reviewed = false, approvedReserve?: string) {
    if (sendPrivate && !houdiniDeposit) {
      if (!process.env.EXPO_PUBLIC_HOUDINI_API_URL || !selectedSendAsset || selectedSendAsset.tokenType === 'nft' || (selectedSendAsset.chain === 'sui' && selectedSendAsset.tokenType !== 'native')) { setError('Private send is not available for this asset.'); return; }
      if (!sendRecipient.trim() || !(Number(sendAmount) > 0)) { setError('Enter a recipient and amount.'); return; }
      setPrivateSendReview(true); return;
    }
    if (!selectedWallet || !selectedSendAsset) {
      return;
    }
    if (!sendRecipient.trim() || !sendAmount.trim()) {
      setError('Enter a recipient and amount.');
      return;
    }

    if (!reviewed) {
      if (!(Number(sendAmount) > 0) || !Number.isFinite(Number(sendAmount))) { setError('Enter a valid amount.'); return; }
      const requestId = sendRequestRef.current;
      const epoch = approvalEpoch.current;
      setSendLoading(true);
      try {
        const estimate = await estimateWalletSend({ wallet: selectedWallet, asset: selectedSendAsset, recipient: sendRecipient.trim(), amount: sendAmount.trim() });
        if (requestId !== sendRequestRef.current || epoch !== approvalEpoch.current) return;
        showTransactionReview(houdiniDeposit ? 'Review deposit' : 'Review send', [
        { label: 'You send', value: `${sendAmount.trim()} ${selectedSendAsset.symbol}` },
        { label: 'Recipient', value: sendRecipient.trim() },
        { label: 'Estimated network fee', value: `${estimate.fee} ${estimate.symbol}` },
        { label: 'Fee and account reserve', value: `${estimate.reserve} ${estimate.symbol}` }
      ], () => handleSend(true, estimate.reserve));
      } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to estimate network fee.'); }
      finally { setSendLoading(false); }
      return;
    }
    let submittedSignature: string | null = null;
    setSendLoading(true);
    try {
      if (houdiniDeposit && (depositProblem(houdiniDeposit.entry) || sendRecipient !== houdiniDeposit.entry.order.depositAddress || sendAmount !== depositAmount(houdiniDeposit.entry) || selectedSendAsset.id !== houdiniDeposit.assetId || selectedWallet.address !== houdiniDeposit.owner)) throw new Error('Houdini deposit details changed or expired. Return to Houdini and refresh the order.');
      const signature = await sendWalletAsset({
        wallet: selectedWallet,
        asset: selectedSendAsset,
        recipient: sendRecipient.trim(),
        amount: sendAmount.trim(),
        approvedReserve
      });
      submittedSignature = signature;
      void clearSavedSendDraft(selectedWallet).catch(() => undefined);

      if (houdiniDeposit) {
        await recordHoudiniDeposit(AsyncStorage, process.env.EXPO_PUBLIC_HOUDINI_API_URL ?? '', houdiniDeposit.owner, houdiniDeposit.entry.order.houdiniId, signature).catch(() => {});
        setHoudiniDeposit(null);
      }
      const activity = createSendActivity({
        wallet: selectedWallet,
        asset: selectedSendAsset,
        recipient: sendRecipient.trim(),
        amountLabel: `${sendAmount.trim()} ${selectedSendAsset.symbol}`,
        signature
      });
      const persistenceWarning = await saveSubmittedActivity(activity);
      setSendRecipient('');
      setSendAmount('');
      setSendAssetId(null);
      setSendScreenVisible(false);
      setError(null);
      setSubmissionNotice('Transaction submitted. Network confirmation may take a moment.' + persistenceWarning);
      setMainTab('activity');
      // A refresh failure must not make a submitted transfer look like a failed send.
      void loadWalletAssets(selectedWallet).then(setAssets).catch(() => undefined);
    } catch (unknownError) {
      if (submittedSignature) {
        setSendScreenVisible(false); setSendAmount('');
        setMainTab('activity');
        setSubmissionNotice(`Transaction submitted, but local recording was interrupted. Do not resend before checking this transaction ID: ${submittedSignature}`);
      } else {
        setError(unknownError instanceof Error ? unknownError.message : 'Unable to send asset.');
      }
    } finally {
      setSendLoading(false);
    }
  }

  async function handleGetSwapQuote() {
    if (!selectedWallet || !selectedSwapInputAsset || !selectedSwapOutputAsset) {
      setSwapError('Choose both swap assets first.');
      return;
    }
    const normalizedSwapAmount = normalizeDecimalInputForSubmit(swapAmount, getMobileAssetAmountDecimals(selectedSwapInputAsset));
    if (!normalizedSwapAmount) {
      setSwapError('Enter an amount to swap.');
      return;
    }

    const requestId = ++swapRequestRef.current;
    setSwapQuoteLoading(true);
    setSwapError(null);
    try {
      const nextQuote = await getWalletSwapQuote({
        wallet: selectedWallet,
        inputAsset: selectedSwapInputAsset,
        outputAsset: selectedSwapOutputAsset,
        amount: normalizedSwapAmount,
        slippageBps: MOBILE_SWAP_SLIPPAGE_BPS
      });
      if (requestId !== swapRequestRef.current) return;
      setSwapQuote(nextQuote);
      setSwapSelectedRouteId(nextQuote.selectedRouteId);
    } catch (unknownError) {
      if (requestId !== swapRequestRef.current) return;
      setSwapQuote(null);
      setSwapSelectedRouteId(null);
      setSwapError(unknownError instanceof Error ? unknownError.message : 'Unable to fetch a swap quote.');
    } finally {
      if (requestId === swapRequestRef.current) setSwapQuoteLoading(false);
    }
  }

  async function handleExecuteSwap(reviewed = false, prepared?: PreparedMobileRoute) {
    if (!selectedWallet || !selectedSwapInputAsset || !selectedSwapOutputAsset || !swapQuote) {
      return;
    }

    const activeRoute = swapQuote.routes.find((route) => route.id === swapSelectedRouteId) ?? swapQuote.routes[0];
    if (!activeRoute) {
      setSwapError('Choose a route before swapping.');
      return;
    }

    if (!reviewed) {
      const requestId = swapRequestRef.current;
      const epoch = approvalEpoch.current;
      setSwapExecuteLoading(true);
      try {
        const prepared = await prepareWalletRoute({ wallet: selectedWallet, quoteResponse: activeRoute.quoteResponse, swap: true,
          nativeAmountRaw: selectedSwapInputAsset.tokenType === 'native' ? getRouteNativeAmount(swapQuote.inputAmountUi, selectedWallet.chain) : 0n });
        if (requestId !== swapRequestRef.current || epoch !== approvalEpoch.current) return;
        showTransactionReview('Review swap', [{ label: 'You send', value: `${swapQuote.inputAmountUi} ${selectedSwapInputAsset.symbol}` }, { label: 'Estimated receive', value: `${activeRoute.outputAmountUi} ${selectedSwapOutputAsset.symbol}` }, { label: 'Slippage', value: `${swapQuote.slippageBps} bps` }, { label: 'Route', value: activeRoute.label }, { label: 'Estimated network fee', value: `${prepared.fee} ${prepared.symbol}` }, { label: 'Fee and account reserve', value: `${prepared.reserve} ${prepared.symbol}` }], () => handleExecuteSwap(true, prepared));
      } catch (cause) { if (requestId === swapRequestRef.current) setSwapError(cause instanceof Error ? cause.message : 'Unable to prepare route fees.'); }
      finally { setSwapExecuteLoading(false); }
      return;
    }

    let submittedSignature: string | null = null;
    setSwapExecuteLoading(true);
    setSwapError(null);
    try {
      const result = await executeWalletSwap({
        wallet: selectedWallet,
        quoteResponse: activeRoute.quoteResponse,
        prepared
      });
      submittedSignature = result.signature;
      const activity = createSwapActivity({
        wallet: selectedWallet,
        inputAsset: selectedSwapInputAsset,
        outputAsset: selectedSwapOutputAsset,
        inputAmountLabel: `${result.inputAmountUi} ${selectedSwapInputAsset.symbol}`,
        outputAmountLabel: `${result.outputAmountUi} ${selectedSwapOutputAsset.symbol}`,
        signature: result.signature
      });
      const persistenceWarning = await saveSubmittedActivity(activity);
      setSwapAmount('');
      setSwapQuote(null);
      setSwapSelectedRouteId(null);
      setSwapScreenVisible(false);
      setSubmissionNotice('Swap submitted. Network confirmation may take a moment.' + persistenceWarning);
      setMainTab('activity');
      void loadWalletAssets(selectedWallet).then(setAssets).catch(() => undefined);
      void loadWalletActivity(selectedWallet).then(setRemoteActivity).catch(() => undefined);
    } catch (unknownError) {
      if (submittedSignature) {
        setSwapScreenVisible(false); setSwapQuote(null);
        setMainTab('activity');
        setSubmissionNotice(`Transaction submitted, but local recording was interrupted. Do not resend before checking this transaction ID: ${submittedSignature}`);
      } else {
        setSwapError(unknownError instanceof Error ? unknownError.message : 'Unable to execute the swap.');
      }
    } finally {
      setSwapExecuteLoading(false);
    }
  }

  async function handleGetBridgeQuote() {
    if (!selectedWallet || !bridgeRecipientValid) {
      setBridgeError('Enter a valid destination address.');
      return;
    }
    if (!bridgeAmount.trim()) {
      setBridgeError('Enter an amount to bridge.');
      return;
    }

    const requestId = ++bridgeRequestRef.current;
    setBridgeQuoteLoading(true);
    setBridgeError(null);
    try {
      const nextQuote = await getWalletBridgeQuote({
        state: walletState,
        wallet: selectedWallet,
        asset: bridgeAsset,
        amount: bridgeAmount.trim(),
        toChain: bridgeToChain,
        destinationAddress: bridgeRecipient
      });
      if (requestId !== bridgeRequestRef.current) return;
      validateBridgeQuoteSelection(nextQuote, selectedWallet.chain, bridgeToChain, bridgeAsset, selectedWallet.address);
      setBridgeQuote(nextQuote);
      setBridgeSelectedRouteId(nextQuote.selectedRouteId);
    } catch (unknownError) {
      if (requestId !== bridgeRequestRef.current) return;
      setBridgeQuote(null);
      setBridgeSelectedRouteId(null);
      if (requestId === bridgeRequestRef.current) setBridgeError(unknownError instanceof Error ? unknownError.message : 'Unable to fetch a bridge quote.');
    } finally {
      if (requestId === bridgeRequestRef.current) setBridgeQuoteLoading(false);
    }
  }

  async function handleExecuteBridge(reviewed = false, prepared?: PreparedMobileRoute) {
    if (!selectedWallet || !bridgeRecipientValid || !bridgeQuote) {
      return;
    }

    const activeRoute = bridgeQuote.routes.find((route) => route.id === bridgeSelectedRouteId) ?? bridgeQuote.routes[0];
    if (!activeRoute) {
      setBridgeError('Choose a route before bridging.');
      return;
    }

    try { validateBridgeQuoteSelection(bridgeQuote, selectedWallet.chain, bridgeToChain, bridgeAsset, selectedWallet.address); }
    catch (error) { setBridgeError(error instanceof Error ? error.message : 'Bridge asset changed.'); setBridgeQuote(null); return; }

    if (!reviewed) {
      const requestId = bridgeRequestRef.current;
      const epoch = approvalEpoch.current;
      setBridgeExecuteLoading(true);
      try {
        const prepared = await prepareWalletRoute({ wallet: selectedWallet, quoteResponse: activeRoute.quoteResponse,
          bridgeAsset, nativeAmountRaw: bridgeAsset === 'USDC' ? 0n : getRouteNativeAmount(activeRoute.fromAmountUi, selectedWallet.chain) });
        if (requestId !== bridgeRequestRef.current || epoch !== approvalEpoch.current) return;
        showTransactionReview('Review bridge', [{ label: 'You send', value: `${activeRoute.fromAmountUi} ${activeRoute.fromSymbol}` }, { label: 'Estimated receive', value: `${activeRoute.toAmountUi} ${activeRoute.toSymbol}` }, { label: 'Recipient', value: bridgeRecipient }, { label: 'Destination network', value: bridgeToChain }, { label: 'Route', value: activeRoute.label }, ...(bridgeAsset === 'USDC' && selectedWallet.chain !== 'solana' ? [{ label: 'USDC approval', value: 'If needed, approve only the quoted USDC amount before bridging. Fees include approval.' }] : []), { label: 'Provider fee estimate', value: activeRoute.feeUsd ? `$${activeRoute.feeUsd} (may include network costs)` : 'Not provided; check the quoted send/receive amounts' }, { label: 'Estimated source network fee', value: `${prepared.fee} ${prepared.symbol}` }, { label: 'Source fee and account reserve', value: `${prepared.reserve} ${prepared.symbol}` }], () => handleExecuteBridge(true, prepared));
      } catch (cause) { if (requestId === bridgeRequestRef.current) setBridgeError(cause instanceof Error ? cause.message : 'Unable to prepare route fees.'); }
      finally { setBridgeExecuteLoading(false); }
      return;
    }

    let submittedSignature: string | null = null;
    setBridgeExecuteLoading(true);
    setBridgeError(null);
    try {
      const result = await executeWalletBridge({
        state: walletState,
        wallet: selectedWallet,
        asset: bridgeAsset,
        quoteResponse: activeRoute.quoteResponse,
        toChain: bridgeToChain,
        destinationAddress: bridgeRecipient,
        prepared
      });
      submittedSignature = result.signature;
      const activity = createBridgeActivity({
        wallet: selectedWallet,
        destinationWallet: { chain: bridgeToChain, address: bridgeRecipient },
        fromAmountLabel: `${result.fromAmountUi} ${result.fromSymbol}`,
        toAmountLabel: `${result.toAmountUi} ${result.toSymbol}`,
        signature: result.signature
      });
      const persistenceWarning = await saveSubmittedActivity(activity);
      setBridgeAmount('');
      setBridgeQuote(null);
      setBridgeSelectedRouteId(null);
      setBridgeScreenVisible(false);
      setSubmissionNotice('Bridge submitted. Delivery on the destination network may take longer.' + persistenceWarning);
      setMainTab('activity');
      void loadWalletAssets(selectedWallet).then(setAssets).catch(() => undefined);
      void loadWalletActivity(selectedWallet).then(setRemoteActivity).catch(() => undefined);
    } catch (unknownError) {
      if (submittedSignature) {
        setBridgeScreenVisible(false); setBridgeQuote(null);
        setMainTab('activity');
        setSubmissionNotice(`Transaction submitted, but local recording was interrupted. Do not resend before checking this transaction ID: ${submittedSignature}`);
      } else {
        setBridgeError(unknownError instanceof Error ? unknownError.message : 'Unable to execute the bridge.');
      }
    } finally {
      setBridgeExecuteLoading(false);
    }
  }

  async function handleShareAddress() {
    if (!selectedWallet) {
      return;
    }

    try {
      await Share.share({
        title: `${selectedChainMeta.label} address`,
        message: `${selectedChainMeta.label} address\n${selectedWallet.address}`
      });
    } catch {
      setError('Unable to share the address. Try copying it instead.');
    }
  }

  async function handleCopyAddress() {
    if (!selectedWallet?.address) return;
    try {
      await Clipboard.setStringAsync(selectedWallet.address);
      setCopyReceipt({ address: selectedWallet.address });
    } catch {
      setError('Unable to copy the wallet address.');
    }
  }

  async function handleCopyPrivateKey() {
    if (!exportedPrivateKey || !exportReveal || exportVerifiedWalletId !== selectedWallet?.id) return;
    try {
      await Clipboard.setStringAsync(exportedPrivateKey);
      setCopiedPrivateKey(true);
      setTimeout(() => setCopiedPrivateKey(false), 1600);
    } catch {
      setError('Unable to copy the private key.');
    }
  }

  async function handleSetPrivacyMode(value: boolean) {
    await saveState({
      ...walletState,
      privacyMode: value
    });
  }

  async function handleSetHideZeroBalances(value: boolean) {
    await saveState({
      ...walletState,
      hideZeroBalances: value
    });
  }

  async function handleSetHideLowValueTokens(value: boolean) {
    await saveState({
      ...walletState,
      hideLowValueTokens: value
    });
  }

  async function handleSetRebalanceAddonEnabled(value: boolean) {
    await saveState({ ...walletState, rebalanceAddonEnabled: value });
    setRebalanceEnablePrompt(false);
    setRebalanceRiskAccepted(false);
    if (!value) {
      setRebalanceScreenVisible(false);
      setRebalancePlan([]);
      setRebalanceProgress(null);
    }
  }

  async function handleSetBiometricEnabled(value: boolean) {
    const nextState: MobileWalletState = {
      ...walletState,
      biometricEnabled: value
    };
    setWalletState(nextState);
    await persistMobileWalletState(nextState);
  }

  async function handleSetTheme(theme: GrapeTheme) {
    if (theme === walletState.selectedTheme) {
      return;
    }

    await saveState({
      ...walletState,
      selectedTheme: theme
    });
  }

  async function handleSetCustomThemeValue(key: keyof CustomThemeConfig, value: string) {
    await saveState({
      ...walletState,
      customTheme: {
        ...walletState.customTheme,
        [key]: value.trim()
      }
    });
  }

  async function handleResetCustomTheme() {
    await saveState({
      ...walletState,
      customTheme: DEFAULT_CUSTOM_THEME
    });
  }

  async function handleSetAutoConnectEnabled(enabled: boolean) {
    await saveState({
      ...walletState,
      autoConnectEnabled: enabled
    });
  }

  async function handleAddReputationSpace() {
    const daoId = reputationSpaceInput.trim();
    if (!daoId) {
      return;
    }

    setReputationSaving(true);
    try {
      const nextState = await updateTrackedReputationSpaces({
        state: walletState,
        daoIds: [...walletState.trackedReputationSpaceIds, daoId]
      });
      setWalletState(nextState);
      setReputationSpaceInput('');
      setReputationError(null);
    } catch (unknownError) {
      setReputationError(unknownError instanceof Error ? unknownError.message : 'Unable to add reputation space.');
    } finally {
      setReputationSaving(false);
    }
  }

  async function handleRemoveReputationSpace(daoId: string) {
    setReputationSaving(true);
    try {
      const nextState = await updateTrackedReputationSpaces({
        state: walletState,
        daoIds: walletState.trackedReputationSpaceIds.filter((entry) => entry !== daoId)
      });
      setWalletState(nextState);
      setReputationError(null);
    } catch (unknownError) {
      setReputationError(unknownError instanceof Error ? unknownError.message : 'Unable to remove reputation space.');
    } finally {
      setReputationSaving(false);
    }
  }

  async function handleAddVerificationSpace() {
    const daoId = verificationSpaceInput.trim();
    if (!daoId) {
      return;
    }
    if (walletState.trackedVerificationSpaceIds.includes(daoId)) {
      setVerificationError('That verification space is already tracked.');
      return;
    }

    setVerificationSaving(true);
    try {
      const nextState = await updateTrackedVerificationSpaces({
        state: walletState,
        daoIds: [...walletState.trackedVerificationSpaceIds, daoId]
      });
      setWalletState(nextState);
      setVerificationSpaceInput('');
      setVerificationError(null);
    } catch (unknownError) {
      setVerificationError(unknownError instanceof Error ? unknownError.message : 'Unable to add verification space.');
    } finally {
      setVerificationSaving(false);
    }
  }

  async function handleRemoveVerificationSpace(daoId: string) {
    setVerificationSaving(true);
    try {
      const nextState = await updateTrackedVerificationSpaces({
        state: walletState,
        daoIds: walletState.trackedVerificationSpaceIds.filter((entry) => entry !== daoId)
      });
      setWalletState(nextState);
      setVerificationError(null);
    } catch (unknownError) {
      setVerificationError(unknownError instanceof Error ? unknownError.message : 'Unable to remove verification space.');
    } finally {
      setVerificationSaving(false);
    }
  }

  async function handleScanGovernanceEligibility() {
    if (!selectedWallet || selectedWallet.chain !== 'solana') {
      setGovernanceEligibility([]);
      setGovernanceEligibilityError('DAO eligibility scanning is available for Solana wallets only.');
      return;
    }

    setGovernanceEligibilityLoading(true);
    setGovernanceEligibilityError(null);
    setGovernanceEligibilityScanned(true);
    try {
      const nextEligibility = await scanMobileGovernanceDaoEligibility(
        assets
          .filter((asset) => asset.chain === 'solana' && (asset.amountUi ?? 0) > 0)
          .map((asset) => ({
            mint: (asset.address ?? asset.id).trim(),
            amountUi: asset.amountUi ?? 0,
            amountLabel: asset.amountLabel,
            symbol: asset.symbol,
            name: asset.name,
            logoUri: asset.logoUri
          }))
      );
      setGovernanceEligibility(nextEligibility);
    } catch (unknownError) {
      setGovernanceEligibilityError(
        unknownError instanceof Error ? unknownError.message : 'Unable to scan this wallet for eligible governance DAOs.'
      );
    } finally {
      setGovernanceEligibilityLoading(false);
    }
  }

  async function handleTrackGovernanceDaoDirect(daoId: string) {
    if (walletState.trackedGovernanceDaoIds.includes(daoId) || governance.discoveredDaos.includes(daoId)) {
      return;
    }

    setGovernanceSaving(true);
    try {
      const nextState = await updateTrackedGovernanceDaos({
        state: walletState,
        daoIds: [...walletState.trackedGovernanceDaoIds, daoId]
      });
      setWalletState(nextState);
      setGovernanceError(null);
    } catch (unknownError) {
      setGovernanceError(unknownError instanceof Error ? unknownError.message : 'Unable to track governance DAO.');
    } finally {
      setGovernanceSaving(false);
    }
  }

  function openGovernanceDaoInDiscover(daoId: string) {
    setDiscoverControlsExpanded(false);
    handleDiscoverNavigate(`https://www.governance.so/dao/${daoId}`);
  }

  async function handleAddGovernanceDao() {
    const daoId = governanceDaoInput.trim();
    if (!daoId) {
      return;
    }
    if (walletState.trackedGovernanceDaoIds.includes(daoId)) {
      setGovernanceError('That governance DAO is already tracked.');
      return;
    }
    if (governance.discoveredDaos.includes(daoId)) {
      setGovernanceError('That governance DAO is already auto-detected for this wallet.');
      return;
    }

    setGovernanceSaving(true);
    try {
      const nextState = await updateTrackedGovernanceDaos({
        state: walletState,
        daoIds: [...walletState.trackedGovernanceDaoIds, daoId]
      });
      setWalletState(nextState);
      setGovernanceDaoInput('');
      setGovernanceError(null);
    } catch (unknownError) {
      setGovernanceError(unknownError instanceof Error ? unknownError.message : 'Unable to add governance DAO.');
    } finally {
      setGovernanceSaving(false);
    }
  }

  async function handleRemoveGovernanceDao(daoId: string) {
    setGovernanceSaving(true);
    try {
      const nextState = await updateTrackedGovernanceDaos({
        state: walletState,
        daoIds: walletState.trackedGovernanceDaoIds.filter((entry) => entry !== daoId)
      });
      setWalletState(nextState);
      setGovernanceError(null);
    } catch (unknownError) {
      setGovernanceError(unknownError instanceof Error ? unknownError.message : 'Unable to remove governance DAO.');
    } finally {
      setGovernanceSaving(false);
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
    voteSources?: MobileGovernanceResponse['proposals'][number]['voteSources'];
  }) {
    if (!selectedWallet) {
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
        const includeDelegates = await new Promise<boolean>((resolve) => {
          Alert.alert('Delegated voting power', delegatePrompt, [
            { text: 'Only mine', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Vote all', onPress: () => resolve(true) }
          ], {
            cancelable: true,
            onDismiss: () => resolve(false)
          });
        });
        if (includeDelegates) {
          selectedSources.push(...delegatedVoteSources);
        }
      }

      let result: MobileGovernanceVoteResponse | null = null;
      for (const source of selectedSources) {
        result = await castWalletGovernanceVote({
          state: walletState,
          wallet: selectedWallet,
          daoId: input.daoId,
          governanceProgramId: input.governanceProgramId,
          governanceId: input.governanceId,
          proposalId: input.proposalId,
          proposalOwnerRecordId: input.proposalOwnerRecordId,
          tokenOwnerRecordId: source.tokenOwnerRecordId,
          governingTokenMint: input.governingTokenMint,
          voteKind: input.voteKind,
          choiceRank: input.choiceRank
        });
      }
      if (!result) {
        throw new Error('No eligible votes were available for this proposal.');
      }
      setGovernanceVoteResult(result);
      const nextGovernance = await loadWalletGovernance(selectedWallet, walletState.trackedGovernanceDaoIds);
      setGovernance(nextGovernance);
      Alert.alert('Vote submitted', result.signature);
    } catch (unknownError) {
      setGovernanceVoteError(unknownError instanceof Error ? unknownError.message : 'Unable to submit governance vote.');
    } finally {
      setGovernanceVotingProposalId(null);
    }
  }

  function renderMobileGovernanceProposalCard(
    proposal: MobileGovernanceResponse['proposals'][number],
    nowUnixSeconds: number
  ) {
    const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
    const canVoteNow = proposal.canVote && timeMeta.votingWindowOpen;
    const proposalVoteSources = proposal.voteSources ?? [];
    const voteSourceSummary = summarizeGovernanceVoteSources(proposalVoteSources);
    const availableVoteSources = proposalVoteSources.filter((source) => !source.hasVoted);
    const detailsExpanded = expandedGovernanceProposal === proposal.proposalId;
    const results = [
      ...proposal.choices.map((choice) => ({ label: choice.label, weight: BigInt(choice.voteWeight) })),
      { label: 'Deny', weight: BigInt(proposal.denyVotes) + BigInt(proposal.noVotes) },
      { label: 'Abstain', weight: BigInt(proposal.abstainVotes) }
    ].filter((result, index) => index < proposal.choices.length || result.weight > 0n);
    const totalWeight = results.reduce((total, result) => total + result.weight, 0n);
    const directVote = proposal.recordedVotes?.find((vote) => !vote.isDelegate);
    const hasProposalVoteSources = proposalVoteSources.length > 0;
    const hasDelegatedProposalVoteSource = availableVoteSources.some((source) => source.isDelegate);
    const proposalUrl = buildGovernanceProposalUrl(proposal.daoId, proposal.proposalId);
    const voteActionNote = canVoteNow ? getGovernanceVoteActionNote(voteSourceSummary) : null;
    const inactiveVotingPowerMessage =
      !timeMeta.votingWindowOpen && timeMeta.noteText
        ? timeMeta.noteText
        : proposal.hasVoted && availableVoteSources.length === 0
          ? 'This wallet already voted on the active proposal.'
          : availableVoteSources.length > 0
            ? hasDelegatedProposalVoteSource
              ? 'This wallet has delegated voting power available for this proposal.'
              : 'This wallet has voting power available for this proposal.'
            : hasProposalVoteSources
              ? 'This wallet has a proposal voter record, but that voting power is not currently available.'
              : proposal.votingPowerType === 'unknown'
                ? 'This wallet has governance power in this DAO, but the proposal voting class could not be resolved yet.'
                : 'This wallet is tracking the DAO, but it does not currently have voting power for this proposal.';

    return (
      <View key={proposal.proposalId} style={styles.sectionCard}>
        <View style={styles.governanceProposalHeader}>
          <View style={styles.governanceProposalCopy}>
            <Text style={styles.governanceProposalTitle}>{proposal.proposalName}</Text>
            <View style={styles.governanceProposalBadges}>
              <View style={styles.governanceStatusPill}>
                <Text style={styles.governanceStatusPillText}>{formatGovernanceVotingPowerType(proposal.votingPowerType)}</Text>
              </View>
              <View
                style={[
                  styles.governanceStatusPill,
                  timeMeta.badgeSuccess ? styles.governanceStatusPillSuccess : null,
                  timeMeta.badgeWarning ? styles.governanceStatusPillWarning : null
                ]}
              >
                <Text
                  style={[
                    styles.governanceStatusPillText,
                    timeMeta.badgeSuccess ? styles.governanceStatusPillTextSuccess : null,
                    timeMeta.badgeWarning ? styles.governanceStatusPillTextWarning : null
                  ]}
                >
                  {timeMeta.badgeLabel}
                </Text>
              </View>
            </View>
            {timeMeta.metaText ? <Text style={styles.reputationMeta}>{timeMeta.metaText}</Text> : null}
          </View>
        </View>

        <View style={styles.governanceParticipation}>
          <Text style={styles.governanceMetricText}>
            {directVote ? `Your vote: ${directVote.choice}` : voteSourceSummary.directVoted > 0 ? 'Your vote is recorded' : voteSourceSummary.directAvailable > 0 ? 'Your vote is available' : 'Your participation'}
          </Text>
          {voteSourceSummary.delegatedVoted + voteSourceSummary.delegatedAvailable > 0 ? (
            <Text style={styles.reputationMeta}>
              Delegated votes: {voteSourceSummary.delegatedVoted} cast{voteSourceSummary.delegatedAvailable > 0 ? ` · ${voteSourceSummary.delegatedAvailable} available` : ''}
            </Text>
          ) : null}
          {!canVoteNow && (!proposal.hasVoted || !timeMeta.votingWindowOpen) ? <Text style={styles.reputationMeta}>{inactiveVotingPowerMessage}</Text> : null}
        </View>
        {totalWeight > 0n ? (
          <View style={styles.governanceResults}>
            <Text style={styles.reputationMeta}>Current results · share of cast vote weight</Text>
            {results.map((result, index) => {
              const percentage = Number((result.weight * 1000n + totalWeight / 2n) / totalWeight) / 10;
              return (
                <View key={index} style={styles.governanceResultRow}>
                  <View style={styles.governanceResultLabels}>
                    <Text style={[styles.governanceMetricText, { flex: 1 }]}>{result.label}</Text>
                    <Text style={styles.reputationMeta}>{percentage}%</Text>
                  </View>
                  <View style={styles.governanceResultTrack}>
                    <View style={[styles.governanceResultFill, { width: `${percentage}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : <Text style={styles.reputationMeta}>No votes cast yet</Text>}

        {canVoteNow ? (
          <>
            {voteActionNote ? <Text style={styles.sectionHint}>{voteActionNote}</Text> : null}
            <View style={styles.governanceVoteActions}>
              {proposal.choices.map((choice) => (
                <Pressable
                  key={`${proposal.proposalId}:${choice.rank}`}
                  style={styles.governanceVoteButton}
                  disabled={governanceVotingProposalId === proposal.proposalId}
                  onPress={() =>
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
                  <Text style={styles.governanceVoteButtonText}>
                    {governanceVotingProposalId === proposal.proposalId ? 'Submitting...' : choice.label}
                  </Text>
                </Pressable>
              ))}
              {proposal.hasDenyOption ? (
                <Pressable
                  style={styles.governanceVoteButtonSecondary}
                  disabled={governanceVotingProposalId === proposal.proposalId}
                  onPress={() =>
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
                  <Text style={styles.governanceVoteButtonSecondaryText}>
                    {governanceVotingProposalId === proposal.proposalId ? 'Submitting...' : 'Deny'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}
        <Pressable
          style={styles.governanceDetailsToggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: detailsExpanded }}
          accessibilityLabel={`${detailsExpanded ? 'Hide' : 'Show'} details for ${proposal.proposalName}`}
          onPress={() => setExpandedGovernanceProposal(detailsExpanded ? null : proposal.proposalId)}
        >
          <Text style={styles.governanceOpenButtonText}>{detailsExpanded ? 'Fewer details' : 'More details'}</Text>
          <Feather name={detailsExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={activeTheme.muted} />
        </Pressable>
        {detailsExpanded ? (
          <View style={styles.governanceResults}>
            <Text style={styles.reputationMeta}>{proposal.realmName} · {proposal.state}</Text>
            {proposal.votingEndsAt ? <Text style={styles.reputationMeta}>Voting deadline: {new Date(proposal.votingEndsAt * 1000).toLocaleString()}</Text> : null}
            {proposal.recordedVotes?.filter((vote) => vote.isDelegate).map((vote) => (
              <Text key={vote.governingTokenOwner} style={styles.reputationMeta}>Delegate {shortenAddress(vote.governingTokenOwner)}: {vote.choice}</Text>
            ))}
            <Text style={styles.governanceMetricText}>Exact vote weights (raw units)</Text>
            {results.map((result, index) => (
              <Text key={index} style={styles.reputationMeta}>{result.label}: {formatWholeNumberString(result.weight.toString())}</Text>
            ))}
            <Pressable accessibilityRole="link" accessibilityLabel={`Open proposal ${proposal.proposalName}`} style={styles.governanceOpenButton} onPress={() => void Linking.openURL(proposalUrl)}>
              <Text style={styles.governanceOpenButtonText}>Open full proposal</Text>
              <Feather name="external-link" size={16} color={activeTheme.text} />
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  }

  async function handleDeleteWallet(wallet: MobileWallet) {
    Alert.alert('Delete wallet', `Remove ${wallet.name} from Grape on this device?`, [
      {
        text: 'Cancel',
        style: 'cancel'
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              const nextState = await removeMobileWallet({
                state: walletState,
                walletId: wallet.id
              });
              setWalletState(nextState);
              setError(null);
              setSelectedAssetId(null);
              setSendAssetId(null);
              setSendScreenVisible(false);
              if (nextState.setup !== 'ready' || nextState.wallets.length === 0) {
                setUnlocked(false);
                setSetupStep('choose');
                setScreen('setup');
                setMainTab('home');
              }
            } catch (unknownError) {
              setError(unknownError instanceof Error ? unknownError.message : 'Unable to delete wallet.');
            }
          })();
        }
      }
    ]);
  }

  async function handleVerifyExportPassword() {
    if (!selectedWallet) {
      return;
    }
    if (walletState.passkeyWallet) {
      setError('This wallet set is backed by a deterministic passkey. Verify with the passkey instead.');
      return;
    }

    setExportLoading(true);
    setError(null);
    try {
      const exported = await exportMobileWalletPrivateKey({
        state: walletState,
        wallet: selectedWallet,
        password: exportPassword
      });
      setExportVerifiedWalletId(selectedWallet.id);
      setExportedPrivateKey(exported.privateKey);
      setExportReveal(true);
      setExportPassword('');
    } catch (unknownError) {
      setExportVerifiedWalletId(null);
      setExportedPrivateKey(null);
      setExportReveal(false);
      setError(unknownError instanceof Error ? unknownError.message : `Unable to verify ${walletCredentialLabel} for export.`);
    } finally {
      setExportLoading(false);
    }
  }

  async function handleVerifyExportWithPasskey() {
    if (!selectedWallet || !walletState.passkeyWallet || exportLoading || biometricLoading) {
      return;
    }

    setExportLoading(true);
    setError(null);
    setBiometricLoading(true);
    try {
      const password = await deriveCurrentPasskeyWalletPassword();
      const exported = await exportMobileWalletPrivateKey({
        state: walletState,
        wallet: selectedWallet,
        password
      });
      setExportVerifiedWalletId(selectedWallet.id);
      setExportedPrivateKey(exported.privateKey);
      setExportReveal(true);
      setExportPassword('');
    } catch (unknownError) {
      setExportVerifiedWalletId(null);
      setExportedPrivateKey(null);
      setExportReveal(false);
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to verify export with passkey.');
    } finally {
      setBiometricLoading(false);
      setExportLoading(false);
    }
  }

  async function handleBiometricVerifyExport() {
    if (!selectedWallet || !walletState.biometricEnabled || !biometricAvailable || exportLoading || biometricLoading) {
      return;
    }

    setError(null);
    setBiometricLoading(true);

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify to reveal export key',
        fallbackLabel: biometricFallbackLabel,
        disableDeviceFallback: false
      });

      if (!result.success) {
        setError('Biometric verification was cancelled.');
        return;
      }

      const exported = await exportMobileWalletPrivateKey({
        state: walletState,
        wallet: selectedWallet,
        allowUnlockedSession: unlocked
      });
      setExportVerifiedWalletId(selectedWallet.id);
      setExportedPrivateKey(exported.privateKey);
      setExportReveal(true);
      setExportPassword('');
    } catch (unknownError) {
      setExportVerifiedWalletId(null);
      setExportedPrivateKey(null);
      setExportReveal(false);
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to verify export with biometrics.');
    } finally {
      setBiometricLoading(false);
    }
  }

  async function handleCreateDeviceLinkWithPassword() {
    if (!selectedWallet || !exportPassword.trim()) {
      return;
    }
    if (walletState.passkeyWallet) {
      setError('This wallet set is backed by a deterministic passkey. Verify with the passkey instead.');
      return;
    }

    setDeviceLinkLoading(true);
    setError(null);
    try {
      const session = await createMobileDeviceLinkSession({
        state: walletState,
        wallet: selectedWallet,
        password: exportPassword
      });
      setDeviceLinkSession(session);
      setExportPassword('');
    } catch (unknownError) {
      setDeviceLinkSession(null);
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to create device link.');
    } finally {
      setDeviceLinkLoading(false);
    }
  }

  async function handleCreateDeviceLinkWithPasskey() {
    if (!selectedWallet || !walletState.passkeyWallet || deviceLinkLoading || biometricLoading) {
      return;
    }

    setDeviceLinkLoading(true);
    setError(null);
    setBiometricLoading(true);
    try {
      const password = await deriveCurrentPasskeyWalletPassword();
      const session = await createMobileDeviceLinkSession({
        state: walletState,
        wallet: selectedWallet,
        password
      });
      setDeviceLinkSession(session);
      setExportPassword('');
    } catch (unknownError) {
      setDeviceLinkSession(null);
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to create device link.');
    } finally {
      setBiometricLoading(false);
      setDeviceLinkLoading(false);
    }
  }

  async function handleCreateDeviceLinkWithBiometric() {
    if (!selectedWallet || !walletState.biometricEnabled || !biometricAvailable || deviceLinkLoading || biometricLoading) {
      return;
    }

    setError(null);
    setBiometricLoading(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify to link a new device',
        fallbackLabel: biometricFallbackLabel,
        disableDeviceFallback: false
      });

      if (!result.success) {
        setError('Biometric verification was cancelled.');
        return;
      }

      const session = await createMobileDeviceLinkSession({
        state: walletState,
        wallet: selectedWallet,
        allowUnlockedSession: unlocked
      });
      setDeviceLinkSession(session);
    } catch (unknownError) {
      setDeviceLinkSession(null);
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to create device link.');
    } finally {
      setBiometricLoading(false);
    }
  }

  async function handleShareDeviceLink() {
    if (!deviceLinkSession) {
      return;
    }

    try {
      await Share.share({
        message: deviceLinkSession.qrPayload
      });
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Unable to share restore payload.');
    }
  }

  async function handleOpenQrScanner(target: 'restore' | 'send') {
    setError(null);
    if (!cameraPermission?.granted) {
      const nextPermission = cameraPermission?.canAskAgain === false ? cameraPermission : await requestCameraPermission();
      if (!nextPermission?.granted) {
        setError(target === 'send' ? 'Camera access is required to scan a recipient QR.' : 'Camera access is required to scan a restore QR.');
        return;
      }
    }
    setQrScannerTarget(target);
    setQrScannerVisible(true);
  }

  function handleQrScanned(value: string) {
    if (qrScannerTarget === 'restore') {
      const normalizedPayload = normalizeScannedRestorePayloadInput(value);
      try {
        parseDeviceLinkPayloadText(normalizedPayload);
        setRestorePayload(normalizedPayload);
        setError(null);
      } catch {
        setError('The scanned QR is not a valid Grape restore payload.');
        return;
      }
    } else if (qrScannerTarget === 'send') {
      const recipient = normalizeScannedRecipientInput(value);
      if (recipient) {
        setSendRecipient(recipient);
        setError(null);
      }
    }
    setQrScannerVisible(false);
    setQrScannerTarget(null);
  }

  async function handleBiometricUnlock(options?: { silentCancellation?: boolean }) {
    if (!walletState.biometricEnabled || !biometricAvailable || submitLoading || biometricLoading) {
      return;
    }

    setError(null);
    setBiometricLoading(true);

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Grape',
        fallbackLabel: biometricFallbackLabel,
        disableDeviceFallback: false
      });

      if (!result.success) {
        if (!options?.silentCancellation) {
          setError('Biometric unlock was cancelled.');
        }
        return;
      }

      setUnlocked(true);
      setUnlockPassword('');
      setScreen('ready');
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : 'Biometric unlock failed.');
    } finally {
      setBiometricLoading(false);
    }
  }

  function handleLock() {
    setUnlocked(false);
    setMainTab('home');
    setSendScreenVisible(false);
    setScreen('locked');
  }

  function openSendScreen(assetId?: string | null) {
    setLoadedDraftKey(null);
    setSavedSendDraft(null);
    setSendPrivate(false); setPrivateSendReview(false);
    setHoudiniDeposit(null);
    setSwapScreenVisible(false);
    setRebalanceScreenVisible(false);
    setBridgeScreenVisible(false);
    setSendAssetId(assetId ?? null);
    setSendRecipient('');
    setSendAmount('');
    setSendAssetSearch('');
    setSendAssetPickerVisible(false);
    setError(null);
    setSendScreenVisible(true);
  }

  function openSwapScreen(inputAssetId?: string | null, outputAssetId?: string | null) {
    setSendScreenVisible(false);
    setBridgeScreenVisible(false);
    setRebalanceScreenVisible(false);
    setSwapInputAssetId(inputAssetId ?? null);
    setSwapOutputAssetId(outputAssetId ?? null);
    setSwapAmount('');
    setSwapQuote(null);
    setSwapSelectedRouteId(null);
    setSwapInputPickerVisible(false);
    setSwapOutputPickerVisible(false);
    setSwapAssetSearch('');
    setSwapError(null);
    setSwapScreenVisible(true);
  }

  function makeEqualRebalanceWeights(mints: Iterable<string>) {
    const keys = [MOBILE_REBALANCE_STABLE_MINT, ...Array.from(mints).filter((mint) => mint !== MOBILE_REBALANCE_STABLE_MINT)];
    const base = Math.floor((100 / keys.length) * 100) / 100;
    return Object.fromEntries(keys.map((mint, index) => [
      mint,
      (index === keys.length - 1 ? 100 - base * (keys.length - 1) : base).toFixed(2)
    ]));
  }

  function applyMobileRebalanceSelection(mints: Iterable<string>) {
    const next = new Set(Array.from(mints).filter((mint) => mint !== MOBILE_REBALANCE_STABLE_MINT));
    setRebalanceSelectedMints(next);
    setRebalanceWeights(makeEqualRebalanceWeights(next));
    setRebalancePlan([]);
    setRebalanceError(null);
  }

  function openRebalanceScreen() {
    if (!walletState.rebalanceAddonEnabled) return;
    enterRebalanceScreen();
  }

  function enterRebalanceScreen() {
    setSendScreenVisible(false);
    setSwapScreenVisible(false);
    setBridgeScreenVisible(false);
    const initial = assets
      .filter((asset) => asset.chain === 'solana' && asset.address !== MOBILE_REBALANCE_STABLE_MINT && (asset.amountUi ?? 0) > 0)
      .slice(0, 3)
      .map((asset) => asset.address!)
      .filter(Boolean);
    if (rebalanceSelectedMints.size === 0) applyMobileRebalanceSelection(initial);
    setRebalanceAssetSearch('');
    setRebalancePlan([]);
    setRebalanceError(null);
    setRebalanceProgress(null);
    setRebalanceScreenVisible(true);
  }

  function buildMobileRebalancePlan() {
    if (Math.abs(rebalanceWeightTotal - 100) > 0.01) {
      setRebalanceError(`Target allocations must total 100%. They currently total ${rebalanceWeightTotal.toFixed(2)}%.`);
      return;
    }
    const selected = Array.from(rebalanceSelectedMints)
      .map((mint) => swapSelectableAssets.find((asset) => asset.address === mint))
      .filter((asset): asset is MobileAsset => Boolean(asset));
    if (selected.length === 0) {
      setRebalanceError('Select at least one asset alongside USDC.');
      return;
    }
    const stableValue = (rebalanceStableAsset.amountUi ?? 0) * getMobileAssetPriceUsd(rebalanceStableAsset);
    const totalValue = stableValue + selected.reduce((sum, asset) => sum + ((asset.amountUi ?? 0) * getMobileAssetPriceUsd(asset)), 0);
    if (!(totalValue > 0)) {
      setRebalanceError('No priced portfolio value is available to rebalance.');
      return;
    }
    const sells: MobileRebalanceLeg[] = [];
    const buys: MobileRebalanceLeg[] = [];
    for (const asset of selected) {
      const price = getMobileAssetPriceUsd(asset);
      if (!(price > 0)) continue;
      const currentValueUsd = (asset.amountUi ?? 0) * price;
      const targetWeightPct = Number(rebalanceWeights[asset.address ?? '']) || 0;
      const targetValueUsd = totalValue * targetWeightPct / 100;
      const delta = currentValueUsd - targetValueUsd;
      if (Math.abs(delta) < 1) continue;
      if (delta > 0) {
        const maxAmount = asset.tokenType === 'native' ? Math.max(0, (asset.amountUi ?? 0) - 0.01) : asset.amountUi ?? 0;
        const amount = Math.min(delta / price, maxAmount);
        if (!(amount > 0)) continue;
        sells.push({
          id: `sell:${asset.address}`,
          side: 'sell',
          asset,
          inputAsset: asset,
          outputAsset: rebalanceStableAsset,
          amount: formatSwapAmountInput(amount, getMobileAssetAmountDecimals(asset)),
          valueUsd: amount * price,
          currentValueUsd,
          targetValueUsd,
          targetWeightPct,
          reason: `${asset.symbol} is $${delta.toFixed(2)} above its ${targetWeightPct.toFixed(2)}% target.`
        });
      } else {
        const valueUsd = -delta * 0.99;
        buys.push({
          id: `buy:${asset.address}`,
          side: 'buy',
          asset,
          inputAsset: rebalanceStableAsset,
          outputAsset: asset,
          amount: valueUsd.toFixed(6),
          valueUsd,
          currentValueUsd,
          targetValueUsd,
          targetWeightPct,
          reason: `${asset.symbol} is $${(-delta).toFixed(2)} below its ${targetWeightPct.toFixed(2)}% target.`
        });
      }
    }
    const next = [...sells, ...buys];
    const availableUsdc = stableValue + sells.reduce((sum, leg) => sum + leg.valueUsd, 0);
    const requiredUsdc = buys.reduce((sum, leg) => sum + leg.valueUsd, 0);
    if (requiredUsdc > availableUsdc + 0.01) {
      setRebalancePlan([]);
      setRebalanceError('This plan needs more USDC than the wallet and planned sales can provide. Add USDC or reduce underweight targets.');
      return;
    }
    setRebalancePlan(next);
    setRebalanceError(next.length > 0 ? null : 'This basket is already within the $1 rebalance threshold.');
  }

  async function executeMobileRebalance() {
    if (!selectedWallet || rebalancePlan.length === 0) return;
    setRebalanceExecuting(true);
    setRebalanceError(null);
    const epoch = approvalEpoch.current;
    const activities: MobileActivity[] = [];
    try {
      for (let index = 0; index < rebalancePlan.length; index += 1) {
        if (approvalEpoch.current !== epoch || AppState.currentState !== 'active') throw new Error('Rebalance stopped after the wallet session changed.');
        const leg = rebalancePlan[index];
        setRebalanceProgress(`Executing swap ${index + 1} of ${rebalancePlan.length}: ${leg.side} ${leg.asset.symbol}`);
        const quote = await getWalletSwapQuote({
          wallet: selectedWallet,
          inputAsset: leg.inputAsset,
          outputAsset: leg.outputAsset,
          amount: leg.amount,
          slippageBps: MOBILE_SWAP_SLIPPAGE_BPS
        });
        const route = quote.routes[0];
        if (!route) throw new Error(`No Jupiter route is available for ${leg.asset.symbol}.`);
        const prepared = await prepareWalletRoute({ wallet: selectedWallet, quoteResponse: route.quoteResponse, swap: true, nativeAmountRaw: leg.inputAsset.tokenType === 'native' ? getRouteNativeAmount(leg.amount, selectedWallet.chain) : 0n });
        if (approvalEpoch.current !== epoch || AppState.currentState !== 'active') throw new Error('Rebalance stopped after the wallet session changed.');
        const approved = await new Promise<boolean>(resolve => Alert.alert('Review rebalance swap', `${leg.amount} ${leg.inputAsset.symbol} → ${route.outputAmountUi} ${leg.outputAsset.symbol}\nEstimated network fee: ${prepared.fee} ${prepared.symbol}\nFee/account reserve: ${prepared.reserve} ${prepared.symbol}`, [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Confirm swap', onPress: () => resolve(true) }], { cancelable: false }));
        if (!approved || approvalEpoch.current !== epoch || AppState.currentState !== 'active') throw new Error('Rebalance stopped. Previously submitted swaps remain in Activity.');
        const result = await executeWalletSwap({ wallet: selectedWallet, quoteResponse: route.quoteResponse, prepared });
        const activity = createSwapActivity({
          wallet: selectedWallet,
          inputAsset: leg.inputAsset,
          outputAsset: leg.outputAsset,
          inputAmountLabel: `${result.inputAmountUi} ${leg.inputAsset.symbol}`,
          outputAmountLabel: `${result.outputAmountUi} ${leg.outputAsset.symbol}`,
          signature: result.signature
        });
        activities.push(activity);
        const warning = await saveSubmittedActivity(activity);
        setRebalancePlan(current => current.filter(item => item.id !== leg.id));
        if (warning) throw new Error(warning);
      }
      setRebalanceProgress(`Rebalance submitted · ${activities.length} swaps pending confirmation`);
      setRebalancePlan([]);
      const [nextAssets, nextActivity] = await Promise.all([
        loadWalletAssets(selectedWallet).catch(() => null),
        loadWalletActivity(selectedWallet).catch(() => null)
      ]);
      if (nextAssets) setAssets(nextAssets);
      if (nextActivity) setRemoteActivity(nextActivity);
    } catch (unknownError) {
      setRebalanceError(unknownError instanceof Error ? unknownError.message : 'Rebalance execution stopped.');
    } finally {
      setRebalanceExecuting(false);
    }
  }

  function openBridgeScreen() {
    setSendScreenVisible(false);
    setSwapScreenVisible(false);
    setRebalanceScreenVisible(false);
    setBridgeAmount('');
    setBridgeQuote(null);
    setBridgeSelectedRouteId(null);
    setBridgeError(null);
    setBridgeScreenVisible(true);
  }

  function renderBrandWordmark() {
    return (
      <Svg width={152} height={34} viewBox="0 0 152 34">
        <Defs>
          <SvgLinearGradient id="grapeWordmark" x1="0%" y1="50%" x2="100%" y2="50%">
            <Stop offset="0%" stopColor={activeTheme.brandGradient[0]} />
            <Stop offset="52%" stopColor={activeTheme.brandGradient[1]} />
            <Stop offset="100%" stopColor={activeTheme.brandGradient[2]} />
          </SvgLinearGradient>
        </Defs>
        <SvgText
          x="0"
          y="26"
          fill="url(#grapeWordmark)"
          fontSize="28"
          fontWeight="900"
          letterSpacing="0.8"
        >
          Grape
        </SvgText>
      </Svg>
    );
  }

  function renderBrandLogo(size = 42) {
    return <Image source={require('./assets/grape_logo_white.png')} style={{ width: size, height: size, resizeMode: 'contain' }} />;
  }

  function renderAssetGlyph(asset: MobileAsset, size: number, textStyle: object, imageStyle: object) {
    if (asset.logoUri) {
      if (isSvgUri(asset.logoUri)) {
        return <SvgUri uri={asset.logoUri} width={size} height={size} />;
      }

      return (
        <Image
          source={{ uri: asset.logoUri }}
          style={imageStyle}
          resizeMode="cover"
        />
      );
    }

    return <Text style={textStyle}>{asset.symbol.slice(0, 1)}</Text>;
  }

  function renderMnemonicPills(mnemonic: string) {
    const words = mnemonic.trim().split(/\s+/).filter(Boolean);

    return (
      <View style={styles.mnemonicWordGrid}>
        {words.map((word, index) => (
          <View key={`${word}-${index}`} style={styles.mnemonicWordPill}>
            <Text style={styles.mnemonicWordIndex}>{index + 1}</Text>
            <Text style={styles.mnemonicWordText}>{word}</Text>
          </View>
        ))}
      </View>
    );
  }

  function renderSetupProgress(label: string) {
    return (
      <View style={styles.setupProgressShell}>
        <View style={styles.setupProgressHeader}>
          <ActivityIndicator color={activeTheme.grape} />
          <Text style={styles.setupProgressLabel}>{label}</Text>
        </View>
        <View style={styles.setupProgressTrack}>
          <Animated.View
            style={[
              styles.setupProgressFill,
              {
                backgroundColor: activeTheme.primaryButton,
                transform: [
                  {
                    translateX: launchHalo.interpolate({
                      inputRange: [0.28, 0.62],
                      outputRange: [-48, 48]
                    })
                  }
                ]
              }
            ]}
          />
        </View>
      </View>
    );
  }

  useEffect(() => {
    if (nativeRoute !== 'settings' || !pendingManageSection.current) return;
    const frame = requestAnimationFrame(() => {
      const section = pendingManageSection.current;
      const target = section ? settingsSectionRefs.current[section] : null;
      const content = mainScreenContentRef.current;
      if (!target || !content) return;
      target.measureLayout(content, (_x, y) => {
        if (pendingManageSection.current !== section) return;
        mainScrollRef.current?.scrollTo({ y: Math.max(0, y), animated: false });
        pendingManageSection.current = null;
      }, () => {});
    });
    return () => cancelAnimationFrame(frame);
  }, [nativeRoute, expandedSettingsSections, activeSettingsCategory]);

  function openCommunitySettings(section: string) {
    pendingManageSection.current = section;
    setActiveSettingsCategory(settingsCategoryForSection(section));
    setExpandedSettingsSections(new Set([section]));
    setMainTab('settings');
  }

  function renderCommunityReputation() {
    return (
      <View style={styles.communityDetailCard}>
        <View style={styles.communityDetailRow}>
          <View style={styles.reputationCopy}>
            <Text style={styles.reputationSummaryLabel}>OG Reputation</Text>
            <Text style={styles.communityScore}>{reputationLoading ? '…' : totalEffectiveReputationPoints}<Text style={styles.reputationMeta}> pts</Text></Text>
            <Text style={styles.reputationMeta}>Effective points</Text>
          </View>
          <View style={styles.reputationPoints}>
            <Text style={styles.reputationPointsValue}>{reputationLoading ? '…' : totalLatestSeasonReputationPoints}</Text>
            <Text style={styles.reputationMeta}>Latest season</Text>
          </View>
        </View>
        {reputationLoading ? <ActivityIndicator accessibilityLabel="Loading reputation" color={activeTheme.grape} /> : null}
        {reputationError ? <Text accessibilityRole="alert" style={styles.errorText}>{redactRpcDetails(reputationError)}</Text> : null}
        {reputation.spaces.map((space) => (
          <Pressable key={space.daoId} accessibilityRole="button" accessibilityLabel={'Open ' + (space.name ?? 'reputation space')} style={styles.communityDetailRow} onPress={() => void openOgReputationSpace(space.daoId)}>
            <View style={styles.reputationAvatar}>
              {space.imageUri ? <Image source={{ uri: space.imageUri }} style={styles.reputationAvatarImage} /> : <Feather name="award" size={22} color={activeTheme.text} />}
            </View>
            <View style={styles.reputationCopy}>
              <Text style={styles.reputationName}>{space.name ?? shortenAddress(space.daoId)}</Text>
              <Text style={styles.reputationMeta}>Season {space.latestSeasonWithPoints} · {formatWholeNumberString(space.latestSeasonPoints)} pts</Text>
            </View>
            {reputation.spaces.length > 1 ? <Text style={styles.reputationPointsValue}>{formatWholeNumberString(space.effectivePoints)}</Text> : null}
            <Feather name="external-link" size={16} color={activeTheme.text} />
          </Pressable>
        ))}
        {!reputationLoading && !reputationError && reputation.spaces.length === 0 ? <PaperButton compact onPress={() => openCommunitySettings('reputation')}>Add a reputation space</PaperButton> : null}
      </View>
    );
  }

  function renderCommunityIdentities() {
    const daoIds = [...new Set(verification.identities.map((identity) => identity.daoId))];
    return (
      <View style={styles.communityDetailCard}>
        <View style={styles.communityDetailRow}>
          <View style={styles.reputationCopy}>
            <Text style={styles.reputationName}>Verification</Text>
            <Text style={styles.reputationMeta}>{verifiedIdentityCount} of {verification.identities.length} identities verified</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Refresh verification" disabled={verificationLoading} style={styles.communityIconButton} onPress={() => setVerificationRefreshNonce((value) => value + 1)}>
            {verificationLoading ? <ActivityIndicator color={activeTheme.grape} /> : <Feather name="refresh-cw" size={18} color={activeTheme.text} />}
          </Pressable>
        </View>
        {verificationLoadError ? <Text accessibilityRole="alert" style={styles.errorText}>{redactRpcDetails(verificationLoadError)}</Text> : null}
        {daoIds.map((daoId) => (
          <View key={daoId} style={styles.communityIdentityGroup}>
            <Pressable accessibilityRole="button" accessibilityLabel="Manage community identities" style={styles.communityDetailRow} onPress={() => void openVerificationSpace(daoId)}>
              <Text style={[styles.reputationName, styles.reputationCopy]}>{reputation.spaces.find((space) => space.daoId === daoId)?.name ?? governance.daos.find((dao) => dao.daoId === daoId)?.realmName ?? shortenAddress(daoId)}</Text>
              <Feather name="external-link" size={16} color={activeTheme.text} />
            </Pressable>
            {verification.identities.filter((identity) => identity.daoId === daoId).map((identity) => (
              <View key={identity.linkId} style={styles.communityDetailRow}>
                <Feather name="shield" size={18} color={activeTheme.text} />
                <Text style={[styles.reputationMeta, styles.reputationCopy]}>{formatVerificationPlatformLabel(identity.platform)}</Text>
                <Feather name={identity.verified ? 'check-circle' : 'clock'} size={14} color={activeTheme.text} />
                <Text style={styles.reputationMeta}>{identity.verified ? 'Verified' : 'Unverified'}</Text>
              </View>
            ))}
          </View>
        ))}
        {!verificationLoading && !verificationLoadError && !daoIds.length ? <Text style={styles.reputationMeta}>No linked identities yet.</Text> : null}
        <PaperButton compact onPress={() => openCommunitySettings('verification')}>Manage verification</PaperButton>
      </View>
    );
  }

  function renderSolanaCommunityShortcuts() {
    if (selectedWallet?.chain !== 'solana') return null;
    const activeProposals = visibleGovernanceProposals.filter((proposal) => proposal.stateCode === 2 && getGovernanceProposalTimeMeta(proposal, Math.floor(Date.now() / 1000)).votingWindowOpen);
    return (
      <View style={styles.communityShortcutStack}>
        <View style={styles.communityDetailRow}>
          <View style={styles.reputationCopy}>
            <Text style={styles.reputationName}>Community</Text>
            <Text style={styles.reputationMeta}>Your reputation & identities</Text>
          </View>
          <PaperButton compact onPress={() => openCommunitySettings('reputation')}>Manage</PaperButton>
        </View>
        {renderCommunityReputation()}
        {renderCommunityIdentities()}
        <Pressable accessibilityRole="button" style={styles.communityDetailCard} onPress={() => setMainTab('governance')}>
          <View style={styles.communityDetailRow}>
            <Feather name="users" size={20} color={activeTheme.text} />
            <View style={styles.reputationCopy}>
              <Text style={styles.reputationName}>Governance</Text>
              <Text style={styles.reputationMeta}>{governanceLoading ? 'Loading DAOs…' : totalGovernanceDaoCount + ' DAOs · Tap to explore proposals'}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeTheme.text} />
          </View>
        </Pressable>
        {activeProposals.slice(0, 3).map((proposal) => (
          <Pressable key={proposal.proposalId} accessibilityRole="button" accessibilityLabel={'View proposal: ' + proposal.proposalName} style={styles.communityDetailCard} onPress={() => setMainTab('governance')}>
            <Text style={styles.reputationMeta}>{proposal.realmName} · {getGovernanceProposalTimeMeta(proposal, Math.floor(Date.now() / 1000)).metaText}</Text>
            <Text style={styles.reputationName}>{proposal.proposalName}</Text>
            {proposal.recordedVotes?.map((vote) => <Text key={vote.governingTokenOwner} style={styles.reputationMeta}>{vote.isDelegate ? 'Delegated vote (' + shortenAddress(vote.governingTokenOwner) + ')' : 'You voted'}: {vote.choice}</Text>)}
            <Text style={styles.reputationMeta}>{proposal.canVote ? (proposal.hasVoted ? 'More voting power available' : 'Needs your vote') : proposal.hasVoted ? 'Vote recorded' : 'View proposal'}</Text>
          </Pressable>
        ))}
        {activeProposals.length > 3 ? <PaperButton compact onPress={() => setMainTab('governance')}>View all {activeProposals.length} active proposals</PaperButton> : null}
      </View>
    );
  }

  function renderPasskeyRecoveryChoices() {
    return (
      <View style={styles.setupOptionStack}>
        <Pressable
          style={[
            styles.setupOptionCard,
            passkeyRecoveryMode === 'passkey-only' ? styles.setupOptionCardActive : null
          ]}
          onPress={() => {
            setPasskeyRecoveryMode('passkey-only');
            setConfirmBackedUp(false);
            setConfirmPasskeyOnlyAccess(false);
            setError(null);
          }}
        >
          <Text
            style={[
              styles.setupOptionTitle,
              passkeyRecoveryMode === 'passkey-only' ? styles.setupOptionTitleActive : null
            ]}
          >
            Passkey only
          </Text>
          <Text style={styles.setupOptionMeta}>The same passkey deterministically recreates the same wallet. If the passkey is lost and not synced elsewhere, the wallet can be lost.</Text>
        </Pressable>
        <Text style={styles.sectionHint}>Recovery phrase and trusted recovery are disabled for deterministic passkey wallets until a separate recovery design ships.</Text>
      </View>
    );
  }

  function renderSetupModeChoices() {
    const options = [
      { id: 'restore', icon: 'smartphone', title: 'Move from another device', hint: 'Use a QR code and pairing code from Grape.' },
      { id: 'create', icon: 'plus-circle', title: 'Create a new wallet', hint: 'Generate a new recovery phrase.' },
      { id: 'import', icon: 'download', title: 'Import an existing wallet', hint: 'Use a recovery phrase, private key or Ledger.' }
    ] as const;
    return (
      <View style={styles.setupOptionStack}>
        {options.map(option => (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            style={({ pressed }) => [styles.setupOptionCard, styles.setupOptionHeader, pressed && styles.setupOptionCardActive]}
            onPress={() => {
              if (option.id === 'create') {
                setGeneratedMnemonic(createWalletMnemonic(mnemonicLength));
              } else {
                setImportKind(option.id === 'restore' ? 'restore' : 'mnemonic');
              }
              setSetupMode(option.id === 'create' ? 'create' : 'import');
              setSetupStep('details');
              setConfirmBackedUp(false);
              setConfirmPasskeyOnlyAccess(false);
              setError(null);
            }}
          >
            <Feather name={option.icon} size={21} color={activeTheme.grape} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.setupOptionTitle}>{option.title}</Text>
              <Text style={styles.setupOptionMeta}>{option.hint}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeTheme.muted} />
          </Pressable>
        ))}
      </View>
    );
  }

  function renderSetupScreen() {
    return (
      <KeyboardAvoidingView
        style={styles.screenFlex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: screenPadding
            }
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <Animated.View
            style={[
              styles.screenShell,
              {
                maxWidth: isWide ? 680 : contentMaxWidth,
                opacity: screenEnterOpacity,
                transform: [{ translateY: screenEnterLift }, { scale: screenEnterScale }]
              }
            ]}
          >
            {setupStep === 'choose' ? (
              <>
                <View style={styles.heroBlock}>
                  <GrapeStartupMark size={96} reduceMotion={reduceMotion}>{renderBrandLogo(60)}</GrapeStartupMark>
                  <Text style={styles.brand}>GRAPE</Text>
                  <Text style={[styles.heroTitle, isCompact ? styles.heroTitleCompact : null]}>Set up your wallet</Text>
                </View>
                {renderSetupModeChoices()}
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={submitLoading || biometricLoading}
                style={styles.detailBackRow}
                onPress={returnToSetupChoices}
              >
                <Feather name="chevron-left" size={18} color={activeTheme.text} />
                <Text style={styles.detailBackText}>Back to wallet options</Text>
              </Pressable>
            )}

            {setupStep === 'details' ? <View style={[styles.sectionCard, styles.formCard]}>
              {setupMode === 'create' ? (
                <>
                  <Text style={styles.sectionTitle}>Recovery phrase</Text>
                  <Text style={styles.sectionHint}>Back up this 12-word or 24-word phrase before continuing.</Text>
                  <SegmentedButtons
                    value={String(mnemonicLength)}
                    onValueChange={(value) => setMnemonicLength(Number(value) as WalletMnemonicLength)}
                    buttons={[
                      { value: '12', label: '12 words' },
                      { value: '24', label: '24 words' }
                    ]}
                    style={styles.paperSegments}
                    density="small"
                  />
                  <View style={[styles.mnemonicCard, styles.formMnemonicCard]}>{renderMnemonicPills(generatedMnemonic)}</View>
                  <PaperButton mode="outlined" style={styles.paperSecondaryButton} onPress={() => setGeneratedMnemonic(createWalletMnemonic(mnemonicLength))}>
                    Generate a new phrase
                  </PaperButton>
                  <Pressable style={styles.checkboxRow} onPress={() => setConfirmBackedUp((value) => !value)}>
                    <Checkbox status={confirmBackedUp ? 'checked' : 'unchecked'} color={activeTheme.grape} />
                    <Text style={styles.checkboxLabel}>I backed up this recovery phrase.</Text>
                  </Pressable>
                </>
              ) : setupMode === 'passkey' ? (
                <>
                  <Text style={styles.sectionTitle}>Create with passkey</Text>
                  <Text style={styles.sectionHint}>
                    Derive this wallet directly from a native passkey. The same passkey recreates the same wallet from scratch.
                  </Text>
                  {!passkeyAvailable && passkeyUnavailableMessage ? <Text style={styles.errorText}>{passkeyUnavailableMessage}</Text> : null}
                  {renderPasskeyRecoveryChoices()}
                  {passkeyRecoveryMode === 'passkey-only' ? (
                    <>
                      <Text style={styles.sectionHint}>No separate recovery phrase or user-entered app passcode is created in this mode.</Text>
                      <Pressable style={styles.checkboxRow} onPress={() => setConfirmPasskeyOnlyAccess((value) => !value)}>
                        <Checkbox status={confirmPasskeyOnlyAccess ? 'checked' : 'unchecked'} color={activeTheme.grape} />
                        <Text style={styles.checkboxLabel}>I understand that losing this passkey may permanently lock me out of this wallet.</Text>
                      </Pressable>
                    </>
                  ) : (
                    <Text style={styles.sectionHint}>Choose passkey only to continue.</Text>
                  )}
                  <Text style={styles.sectionHint}>Biometric-only unlock remains a separate local convenience mode you can enable later in settings.</Text>
                </>
              ) : (
                <>
                  <Text style={styles.sectionTitle}>Import wallet</Text>
                  <View style={styles.formChoiceRow}>
                    <Text style={styles.formChoiceLabel}>Import with</Text>
                    <SegmentedButtons
                      value={importKind}
                      onValueChange={(value) => setImportKind(value as ImportKind)}
                      buttons={[
                        { value: 'mnemonic', label: 'Phrase' },
                        { value: 'private-key', label: 'Key' },
                        { value: 'restore', label: 'Grape' },
                        { value: 'ledger', label: 'Ledger' }
                      ]}
                      style={styles.paperSegments}
                      density="small"
                    />
                  </View>
                  {importKind === 'mnemonic' ? (
                    <>
                    <PaperTextInput
                      value={importMnemonic}
                      onChangeText={handleImportMnemonicChange}
                      placeholder="Enter your 12-word or 24-word recovery phrase"
                      mode="outlined"
                      multiline
                      style={styles.paperInput}
                      contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                      outlineStyle={styles.paperOutline}
                      textColor={activeTheme.text}
                    />
                    {renderMnemonicAccountDiscovery()}
                    </>
                  ) : importKind === 'private-key' ? (
                    <>
                      <SegmentedButtons
                        value={importPrivateKeyChain}
                        onValueChange={(value) => setImportPrivateKeyChain(value as MobileWalletState['selectedChain'])}
                        buttons={chains.map((item) => ({ value: item.id, label: item.short }))}
                        style={styles.paperSegments}
                        density="small"
                      />
                      <PaperTextInput
                        value={importPrivateKey}
                        onChangeText={setImportPrivateKey}
                        placeholder={`Enter your ${chainMeta(importPrivateKeyChain).label} private key`}
                        mode="outlined"
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                    </>
                  ) : importKind === 'restore' ? (
                    <>
                      <Text style={styles.sectionHint}>Scan the QR from another Grape device or paste the restore payload manually.</Text>
                      <View style={styles.walletToolsRow}>
                        <PaperButton
                          mode="outlined"
                          style={[styles.paperSecondaryButton, styles.walletToolButton]}
                          onPress={() => void handleOpenQrScanner('restore')}
                        >
                          Scan QR
                        </PaperButton>
                      </View>
                      <PaperTextInput
                        value={restorePayload}
                        onChangeText={(value) => setRestorePayload(normalizeScannedRestorePayloadInput(value))}
                        placeholder="Paste restore payload"
                        mode="outlined"
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                      {parsedRestorePayload ? (
                        <View style={styles.exportSecretCard}>
                          <Text style={styles.exportSecretLabel}>{parsedRestorePayload.walletName}</Text>
                          <Text style={styles.sectionHint}>
                            {chainMeta(parsedRestorePayload.chain).label} · {formatShortAddress(parsedRestorePayload.publicKey)}
                          </Text>
                          <Text style={styles.sectionHint}>Expires {new Date(parsedRestorePayload.expiresAt).toLocaleString()}</Text>
                        </View>
                      ) : restorePayload.trim() ? (
                        <Text style={styles.sectionHint}>The restore payload could not be parsed yet. Scan again or copy it again from the existing Grape device.</Text>
                      ) : null}
                      <PaperTextInput
                        value={restorePairingCode}
                        onChangeText={setRestorePairingCode}
                        placeholder="Pairing code"
                        mode="outlined"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={styles.paperInputContent}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                    </>
                  ) : renderLedgerImport()}
                </>
              )}

              {setupMode !== 'passkey' ? (
                <>
                  <PaperTextInput
                    value={setupPassword}
                    onChangeText={setSetupPassword}
                    placeholder={setupCredentialTitle}
                    secureTextEntry
                    mode="outlined"
                    style={styles.paperInput}
                    contentStyle={styles.paperInputContent}
                    outlineStyle={styles.paperOutline}
                    textColor={activeTheme.text}
                    keyboardType="default"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <PaperTextInput
                    value={setupPasswordConfirm}
                    onChangeText={setSetupPasswordConfirm}
                    placeholder={`Confirm ${setupCredentialLabel}`}
                    secureTextEntry
                    mode="outlined"
                    style={styles.paperInput}
                    contentStyle={styles.paperInputContent}
                    outlineStyle={styles.paperOutline}
                    textColor={activeTheme.text}
                    keyboardType="default"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </>
              ) : null}

              {submitLoading
                ? renderSetupProgress(submitStatus ?? 'Working…')
                : null}

              {error ? <Text style={styles.errorText}>{redactRpcDetails(error)}</Text> : null}

              <PaperButton
                mode="contained"
                style={styles.paperPrimaryButton}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                disabled={submitLoading}
                onPress={() => void (setupMode === 'create' ? handleCreateWallet() : setupMode === 'passkey' ? handleCreatePasskeyWallet() : handleImportWallet())}
              >
                {submitLoading ? 'Please wait…' : setupMode === 'create' ? 'Create wallet' : setupMode === 'passkey' ? 'Create with passkey' : 'Import wallet'}
              </PaperButton>
            </View> : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  function renderLockedScreen() {
    const lockHaloScale = lockHaloPulse.interpolate({
      inputRange: [0.08, 0.14],
      outputRange: [1, 1.06]
    });
    const lockLogoOpacity = lockHaloPulse.interpolate({
      inputRange: [0.08, 0.14],
      outputRange: [0.94, 0.98]
    });

    return (
      <KeyboardAvoidingView
        style={styles.screenFlex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.lockedScrollContent,
            {
              paddingHorizontal: screenPadding
            }
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <Animated.View
            style={[
              styles.lockedCard,
              {
                maxWidth: isWide ? 680 : contentMaxWidth,
                opacity: screenEnterOpacity,
                transform: [{ translateY: screenEnterLift }, { scale: screenEnterScale }]
              }
            ]}
          >
            <Animated.View
              style={[
                styles.lockLogoCluster,
                {
                  opacity: lockLogoOpacity,
                  transform: [{ scale: lockBreathScale }]
                }
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.lockLogoHalo,
                  {
                    opacity: lockHaloPulse.interpolate({
                      inputRange: [0.04, 0.085],
                      outputRange: [0.03, 0.08]
                    }),
                    transform: [{ scale: lockHaloScale }]
                  }
                ]}
              />
              <GrapeStartupMark size={96} reduceMotion={reduceMotion}>{renderBrandLogo(60)}</GrapeStartupMark>
            </Animated.View>
            <Text style={styles.brand}>GRAPE</Text>
            <Text style={[styles.lockedTitle, isCompact ? styles.lockedTitleCompact : null]}>Unlock your wallet</Text>
            <Text style={styles.sectionHint}>
              {walletState.passkeyWallet
                ? 'Unlock once per session with the same passkey that deterministically recreates this wallet.'
                : `Unlock once per session to use your multi-chain wallet on mobile with your ${walletCredentialLabel} or device biometric.`}
            </Text>
            {walletState.passkeyWallet ? (
              <>
                {!passkeyAvailable && passkeyUnavailableMessage ? <Text style={styles.errorText}>{passkeyUnavailableMessage}</Text> : null}
                <PaperButton
                  mode="contained"
                  style={styles.paperPrimaryButton}
                  buttonColor={activeTheme.primaryButton}
                  textColor={activeTheme.primaryButtonText}
                  disabled={biometricLoading || submitLoading || !passkeyAvailable}
                  onPress={() => void handlePasskeyUnlock()}
                >
                  {biometricLoading ? 'Checking passkey...' : 'Unlock with passkey'}
                </PaperButton>
              </>
            ) : (
              <PaperTextInput
                value={unlockPassword}
                onChangeText={setUnlockPassword}
                placeholder={walletCredentialTitle}
                secureTextEntry
                mode="outlined"
                style={styles.paperInput}
                contentStyle={styles.paperInputContent}
                outlineStyle={styles.paperOutline}
                textColor={activeTheme.text}
                keyboardType={walletState.credentialKind === 'passcode' ? 'number-pad' : 'default'}
                maxLength={walletState.credentialKind === 'passcode' ? MOBILE_WALLET_PASSCODE_LENGTH : undefined}
                right={
                  walletState.biometricEnabled && biometricAvailable ? (
                    <PaperTextInput.Icon
                      icon="fingerprint"
                      onPress={() => void handleBiometricUnlock()}
                      disabled={biometricLoading || submitLoading}
                      forceTextInputFocus={false}
                    />
                  ) : undefined
                }
              />
            )}
            {error ? <Text style={styles.errorText}>{redactRpcDetails(error)}</Text> : null}
            {!walletState.passkeyWallet ? (
              <PaperButton
                mode="contained"
                style={styles.paperPrimaryButton}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                disabled={submitLoading}
                onPress={() => void handleUnlock()}
              >
                {submitLoading ? walletResetInFlight.current ? 'Resetting...' : 'Unlocking...' : 'Unlock'}
              </PaperButton>
            ) : null}
            <WalletResetLink label={walletState.passkeyWallet ? 'Can’t unlock?' : `Forgot your ${walletCredentialLabel}?`} muted={activeTheme.muted} disabled={submitLoading || biometricLoading} onReset={handleResetWallet} />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  function renderDiscoverTab() {
    return (
      <View style={[styles.discoverScreen, { paddingBottom: footerClearance }]}>
        <View
          style={styles.discoverBrowserBar}
        >
          {!discoverControlsExpanded ? (
            <View style={styles.discoverNavigationBar}>
              <Pressable
                style={[styles.discoverControlButton, !discoverCanGoBack ? styles.discoverControlButtonDisabled : null]}
                disabled={!discoverCanGoBack}
                onPress={() => discoverWebViewRef.current?.goBack()}
                accessibilityLabel="Go back"
              >
                <Feather name="chevron-left" size={18} color={discoverCanGoBack ? activeTheme.text : activeTheme.muted} />
              </Pressable>
              <Pressable
                style={styles.discoverCompactAddress}
                onPress={() => setDiscoverControlsExpanded(true)}
                accessibilityRole="button"
                accessibilityLabel={`Current URL: ${discoverCurrentUrl || discoverUrl}. Show browser controls`}
              >
                {discoverLoading ? <ActivityIndicator size="small" color={activeTheme.grape} /> : <Feather name="globe" size={14} color={activeTheme.muted} />}
                <Text style={styles.discoverCompactAddressText} numberOfLines={1} ellipsizeMode="tail">
                  {discoverCurrentUrl || discoverUrl || 'Enter address'}
                </Text>
                <Feather name="chevron-down" size={14} color={activeTheme.muted} />
              </Pressable>
              <Pressable style={styles.discoverControlButton} onPress={() => setDiscoverControlsExpanded(true)} accessibilityRole="button" accessibilityLabel={`${discoverTabs.length} open tabs. Show tabs`}>
                <Text style={styles.discoverTabCount}>{discoverTabs.length}</Text>
              </Pressable>
              <Pressable style={styles.discoverControlButton} onPress={() => { setDiscoverControlsExpanded(true); setDiscoverMenuOpen(true); }} accessibilityLabel="Show browser menu">
                <Feather name="more-vertical" size={18} color={activeTheme.text} />
              </Pressable>
            </View>
          ) : <>
          <View style={styles.discoverTabsBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.discoverTabRow}>
              {discoverTabs.map((tab) => (
                <Pressable
                  key={tab.id}
                  style={[styles.discoverTabChip, tab.id === activeDiscoverTabId ? styles.discoverTabChipActive : null]}
                  onPress={() => handleSelectDiscoverTab(tab)}
                >
                  <Text style={styles.discoverTabTitle} numberOfLines={1}>{tab.title || formatDiscoverUrlDisplay(tab.url)}</Text>
                  <Pressable onPress={() => handleCloseDiscoverTab(tab.id)} hitSlop={8} accessibilityLabel={`Close ${tab.title || 'tab'}`}>
                    <Feather name="x" size={13} color={activeTheme.muted} />
                  </Pressable>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={styles.discoverNewTabButton} onPress={handleAddDiscoverTab} accessibilityLabel="Open a new tab">
              <Feather name="plus" size={17} color={activeTheme.text} />
            </Pressable>
          </View>

          <View style={styles.discoverNavigationBar}>
                <Pressable
                  style={[styles.discoverControlButton, !discoverCanGoBack ? styles.discoverControlButtonDisabled : null]}
                  disabled={!discoverCanGoBack}
                  onPress={() => discoverWebViewRef.current?.goBack()}
                >
                  <Feather name="chevron-left" size={18} color={discoverCanGoBack ? activeTheme.text : activeTheme.muted} />
                </Pressable>
                <Pressable
                  style={[styles.discoverControlButton, !discoverCanGoForward ? styles.discoverControlButtonDisabled : null]}
                  disabled={!discoverCanGoForward}
                  onPress={() => discoverWebViewRef.current?.goForward()}
                >
                  <Feather name="chevron-right" size={18} color={discoverCanGoForward ? activeTheme.text : activeTheme.muted} />
                </Pressable>
                <Pressable style={styles.discoverControlButton} onPress={() => discoverWebViewRef.current?.reload()}>
                  <MaterialCommunityIcons name="refresh" size={18} color={activeTheme.text} />
                </Pressable>
                <View style={styles.discoverAddressBar}>
                  <Feather name="sliders" size={14} color={activeTheme.muted} />
                  <TextInput
                    ref={discoverAddressRef}
                    value={discoverUrlInput}
                    onChangeText={setDiscoverUrlInput}
                    onFocus={() => { discoverAddressEditing.current = true; }}
                    onBlur={() => { discoverAddressEditing.current = false; }}
                    accessibilityLabel="Search the web or enter a website address"
                    placeholder="Search Brave or enter address"
                    placeholderTextColor={activeTheme.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="go"
                    selectTextOnFocus
                    style={styles.discoverAddressTextInput}
                    onSubmitEditing={event => handleDiscoverNavigate(event.nativeEvent.text)}
                  />
                  <Pressable accessibilityRole="button" accessibilityLabel="Go to address or search" disabled={!discoverUrlInput.trim()} onPress={() => handleDiscoverNavigate()} style={styles.discoverControlButton}>
                    <Feather name="arrow-right" size={19} color={discoverUrlInput.trim() ? activeTheme.text : activeTheme.muted} />
                  </Pressable>
                  <Pressable disabled={!discoverUrl} onPress={handleToggleDiscoverBookmark} hitSlop={8} accessibilityLabel={discoverIsBookmarked ? 'Remove bookmark' : 'Bookmark this page'}>
                    <Feather name={discoverIsBookmarked ? 'star' : 'bookmark'} size={16} color={discoverIsBookmarked ? activeTheme.grape : activeTheme.muted} />
                  </Pressable>
                </View>
                <Pressable style={styles.discoverControlButton} onPress={() => { setDiscoverControlsExpanded((value) => !value); setDiscoverMenuOpen(false); }} accessibilityRole="button" accessibilityLabel={`${discoverTabs.length} open tabs. Toggle tabs`}>
                  <Text style={styles.discoverTabCount}>{discoverTabs.length}</Text>
                </Pressable>
                <Pressable
                  style={styles.discoverControlButton}
                  onPress={() => setDiscoverMenuOpen((value) => !value)}
                  accessibilityLabel={discoverMenuOpen ? 'Hide browser menu' : 'Show browser menu'}
                >
                  <Feather name="more-vertical" size={18} color={activeTheme.text} />
                </Pressable>
          </View>

          </>}

          {discoverControlsExpanded && discoverMenuOpen ? (
            <>
              <View style={styles.discoverMenuActions}>
                <Pressable disabled={!discoverCurrentUrl && !discoverUrl} accessibilityRole="button" accessibilityLabel="Open current page externally" style={styles.discoverMenuAction} onPress={() => void handleDiscoverOpenExternally()}>
                  <Feather name="external-link" size={16} color={activeTheme.text} />
                  <Text style={styles.discoverMenuActionText}>Open externally</Text>
                </Pressable>
              </View>
              {!discoverWallet ? (
                <View style={styles.discoverEmptyCard}>
                  <Text style={styles.discoverEmptyTitle}>Add a Solana wallet to connect to apps.</Text>
                  <Text style={styles.sectionHint}>
                    You can still browse normally. Connecting and signing currently require a Solana wallet.
                  </Text>
                </View>
              ) : null}
              {discoverBookmarks.length > 0 ? (
                <>
                  <Text style={styles.swapPickerSectionLabel}>BOOKMARKS</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.discoverFavoriteRow}>
                    {discoverBookmarks.map((bookmark) => (
                      <Pressable key={bookmark.url} style={styles.discoverFavoriteCard} onPress={() => handleDiscoverNavigate(bookmark.url)}>
                        <View style={styles.discoverFavoriteHeader}>
                          <DiscoverSiteIcon uri={bookmark.iconUrl} style={styles.discoverFavoriteIcon} fallbackColor={activeTheme.grape} />
                          <Text style={styles.discoverFavoriteTitle} numberOfLines={1}>{bookmark.title}</Text>
                        </View>
                        <Text style={styles.discoverFavoriteSubtitle} numberOfLines={1}>{formatDiscoverUrlDisplay(bookmark.url)}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}
              {walletState.selectedChain === 'solana' ? (
                <>
                  <Text style={styles.swapPickerSectionLabel}>GRAPE TOOLS</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.discoverFavoriteRow}>
                    {GRAPE_DISCOVER_FAVORITES.map((favorite) => (
                      <Pressable
                        key={favorite.url}
                        style={styles.discoverFavoriteCard}
                        onPress={() => handleDiscoverNavigate(favorite.url)}
                      >
                        <View style={styles.discoverFavoriteHeader}>
                          <DiscoverSiteIcon uri={getDiscoverSiteIcon(favorite.url)} style={styles.discoverFavoriteIcon} fallbackColor={activeTheme.grape} />
                          <Text style={styles.discoverFavoriteTitle}>{favorite.label}</Text>
                        </View>
                        <Text style={styles.discoverFavoriteSubtitle}>{favorite.subtitle}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}
              <Text style={styles.swapPickerSectionLabel}>{walletState.selectedChain === 'zcash' ? 'ZCASH APPS & TOOLS' : `POPULAR ${selectedChainMeta.label.toUpperCase()} APPS`}</Text>
              {walletState.selectedChain === 'zcash' ? <Text style={styles.sectionHint}>{ZCASH_DISCOVER_NOTE}</Text> : null}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.discoverFavoriteRow}>
                {selectedDiscoverFavorites.map((favorite) => (
                  <Pressable
                    key={favorite.url}
                    style={styles.discoverFavoriteCard}
                    onPress={() => handleDiscoverNavigate(favorite.url)}
                  >
                    <View style={styles.discoverFavoriteHeader}>
                      <DiscoverSiteIcon uri={getDiscoverSiteIcon(favorite.url)} style={styles.discoverFavoriteIcon} fallbackColor={activeTheme.grape} />
                      <Text style={styles.discoverFavoriteTitle}>{favorite.label}</Text>
                    </View>
                    <Text style={styles.discoverFavoriteSubtitle}>{favorite.subtitle}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : null}
        </View>

        <View style={styles.discoverWebviewShell}>
          {discoverLoadError ? (
            <View style={styles.discoverInlineError}>
              <Text accessibilityRole="alert" style={styles.errorText}>{redactRpcDetails(discoverLoadError)}</Text>
              <View style={styles.walletToolsRow}><PaperButton onPress={() => handleDiscoverNavigate(discoverCurrentUrl || discoverUrl)}>Try again</PaperButton><PaperButton onPress={() => void handleDiscoverOpenExternally()}>Open in browser</PaperButton></View>
            </View>
          ) : null}
          <View style={styles.discoverWebviewFrame}>
            {discoverUrl ? <WebView
              key={activeDiscoverTab?.id ?? 'discover-default'}
              ref={discoverWebViewRef}
              source={{ uri: discoverUrl }}
              originWhitelist={['http://*', 'https://*']}
              injectedJavaScriptBeforeContentLoaded={GRAPE_DISCOVER_INJECTED_JS}
              injectedJavaScript={GRAPE_DISCOVER_INJECTED_JS}
              onMessage={handleDiscoverProviderMessage}
              onNavigationStateChange={handleDiscoverNavigationStateChange}
              onShouldStartLoadWithRequest={(request) => handleDiscoverShouldStart(request.url)}
              onError={(event) => {
                const failingUrl = event.nativeEvent.url || discoverUrlInput || discoverUrl;
                const description = event.nativeEvent.description || 'Unable to load the page.';
                setDiscoverLoading(false);
                setDiscoverControlsExpanded(true);
                setDiscoverLoadError(`${description} (${failingUrl})`);
              }}
              onHttpError={(event) => {
                const failingUrl = event.nativeEvent.url || discoverUrlInput || discoverUrl;
                setDiscoverLoading(false);
                setDiscoverControlsExpanded(true);
                setDiscoverLoadError(`HTTP ${event.nativeEvent.statusCode} while loading ${failingUrl}`);
              }}
              onLoadStart={() => {
                if (!discoverAddressEditing.current) {
                  setDiscoverControlsExpanded(false);
                  Keyboard.dismiss();
                }
                setDiscoverLoadError(null);
                setDiscoverLoading(true);
              }}
              onLoadEnd={() => setDiscoverLoading(false)}
              setSupportMultipleWindows={false}
              allowsBackForwardNavigationGestures={Platform.OS === 'ios'}
              renderError={() => (
                <View style={[styles.sectionCard, { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }]}>
                  <Feather name="wifi-off" size={32} color={activeTheme.muted} />
                  <Text style={styles.sectionTitle}>Could not load this page</Text>
                  <Text style={styles.sectionHint}>Check your connection or try opening the page in your browser.</Text>
                  <PaperButton mode="contained" onPress={() => discoverWebViewRef.current?.reload()}>Try again</PaperButton>
                  <PaperButton onPress={() => void handleDiscoverOpenExternally()}>Open externally</PaperButton>
                  <PaperButton onPress={() => { setDiscoverControlsExpanded(true); requestAnimationFrame(() => discoverAddressRef.current?.focus()); }}>Edit address or search</PaperButton>
                </View>
              )}
              javaScriptEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              style={styles.discoverWebview}
            /> : null}
            {discoverLoading ? (
              <View style={styles.discoverLoadingOverlay} pointerEvents="none">
                <View style={styles.discoverLoadingCard}>
                  <ActivityIndicator size="large" color={activeTheme.grape} />
                  <Text style={styles.discoverLoadingTitle}>Loading page…</Text>
                  <Text style={styles.discoverLoadingUrl} numberOfLines={1}>{formatDiscoverUrlDisplay(discoverCurrentUrl || discoverUrl)}</Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  function renderHomeTab(mode: 'home' | 'asset' | 'assetActivity' = 'home', section: PortfolioSection = 'home') {
    const refreshRotation = refreshSpin.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg']
    });

    if (selectedAsset && mode !== 'home') {
      const selectedAssetAddress = selectedAsset.address ?? '--';
      const canSwapSelectedAsset = swappableAssets.some((asset) => asset.id === selectedAsset.id);
      const isManageableSolanaToken =
        selectedAsset.chain === 'solana' &&
        selectedAsset.tokenType === 'spl' &&
        Boolean(selectedAsset.address && selectedAsset.accountAddress && selectedAsset.programId);
      const selectedAssetHasBalance = (selectedAsset.amountUi ?? 0) > 0;
      const selectedAssetEstimatedValue = parseMobileUsdLabel(selectedAsset.valueLabel);
      const selectedAssetBurnPhrase = `BURN ${selectedAsset.symbol.toUpperCase()}`;
      const visiblePriceHistory = assetPriceHistory.slice(-assetPriceRange);
      const chartWidth = Math.max(260, Math.min(width - 64, 520));
      const chartHeight = 140;
      const chartPadding = 6;
      const chartPrices = visiblePriceHistory.map((point) => point.priceUsd);
      const chartMinimum = chartPrices.length > 0 ? Math.min(...chartPrices) : 0;
      const chartMaximum = chartPrices.length > 0 ? Math.max(...chartPrices) : 0;
      const chartSpread = chartMaximum - chartMinimum || Math.max(chartMaximum * 0.02, 0.000001);
      const chartPoints = visiblePriceHistory
        .map((point, index) => {
          const x =
            chartPadding +
            (index / Math.max(visiblePriceHistory.length - 1, 1)) * (chartWidth - chartPadding * 2);
          const y =
            chartPadding +
            ((chartMaximum - point.priceUsd) / chartSpread) * (chartHeight - chartPadding * 2);
          return `${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(' ');
      const firstChartPrice = visiblePriceHistory[0]?.priceUsd ?? null;
      const lastChartPrice = visiblePriceHistory[visiblePriceHistory.length - 1]?.priceUsd ?? null;
      const chartChange =
        firstChartPrice && lastChartPrice !== null
          ? ((lastChartPrice - firstChartPrice) / firstChartPrice) * 100
          : null;
      const chartPositive = chartChange === null || chartChange >= 0;
      const liveAssetPrice = getMobileAssetPriceUsd(selectedAsset) || lastChartPrice;
      const formattedAssetPrice =
        liveAssetPrice && Number.isFinite(liveAssetPrice)
          ? liveAssetPrice.toLocaleString(undefined, {
              style: 'currency',
              currency: 'USD',
              minimumFractionDigits: liveAssetPrice >= 1 ? 2 : 0,
              maximumFractionDigits: liveAssetPrice >= 1 ? 2 : liveAssetPrice >= 0.01 ? 4 : 6
            })
          : 'Unavailable';
      const metadataSourceLabel =
        selectedAsset.metadataSource === 'shyft'
          ? 'Shyft'
          : selectedAsset.metadataSource === 'rpc'
            ? 'RPC'
            : 'Native';
      const tokenActivity = assetTokenActivity;

      if (selectedAssetActivity && mode === 'assetActivity') {
        const activityDirection = selectedAssetActivity.type.toLowerCase().includes('receive')
          ? 'Received'
          : selectedAssetActivity.type.toLowerCase().includes('send') ||
              selectedAssetActivity.type.toLowerCase().includes('transfer')
            ? 'Sent'
            : selectedAssetActivity.title;
        return (
          <View style={styles.stack}>
            <View style={[styles.sectionCard, styles.assetActivityDetailCard]}>
              <Pressable style={styles.detailBackRow} onPress={() => setSelectedAssetActivity(null)}>
                <Feather name="chevron-left" size={18} color={activeTheme.text} />
                <Text style={styles.detailBackText}>Back to {selectedAsset.symbol}</Text>
              </Pressable>
              <Text style={styles.assetActivityDetailTitle}>{activityDirection}</Text>
              <View style={styles.assetActivityDetailSection}>
                <Text style={styles.assetDetailLabel}>Date</Text>
                <Text style={styles.assetActivityDetailValue}>
                  {new Date(selectedAssetActivity.timestamp).toLocaleString()}
                </Text>
              </View>
              <View style={styles.assetActivityDetailSection}>
                <Text style={styles.assetDetailLabel}>Transaction result</Text>
                <Text style={styles.assetActivityAmount}>{selectedAssetActivity.amountLabel}</Text>
                <Text style={styles.assetDetailSectionHint}>{selectedAssetActivity.subtitle}</Text>
              </View>
              {selectedAssetActivity.fromAddress || selectedAssetActivity.toAddress ? (
                <View style={styles.assetActivityDetailSection}>
                  <Text style={styles.assetDetailLabel}>Details</Text>
                  {selectedAssetActivity.fromAddress ? (
                    <Text style={styles.assetDetailMetaMono}>From {selectedAssetActivity.fromAddress}</Text>
                  ) : null}
                  {selectedAssetActivity.toAddress ? (
                    <Text style={styles.assetDetailMetaMono}>To {selectedAssetActivity.toAddress}</Text>
                  ) : null}
                </View>
              ) : null}
              <View style={styles.assetActivityDetailSection}>
                <Text style={styles.assetDetailLabel}>Network fee</Text>
                <Text style={styles.assetActivityDetailValue}>{selectedAssetActivity.feeLabel ?? 'Unavailable'}</Text>
              </View>
              <View style={styles.assetActivityDetailSection}>
                <Text style={styles.assetDetailLabel}>Transaction ID</Text>
                <Text style={styles.assetDetailMetaMono}>{selectedAssetActivity.signature}</Text>
              </View>
              <Pressable
                style={styles.assetActivityExplorerButton}
                onPress={() =>
                  void Linking.openURL(
                    `https://explorer.solana.com/tx/${encodeURIComponent(selectedAssetActivity.signature)}`
                  )
                }
              >
                <Feather name="external-link" size={17} color={activeTheme.text} />
                <Text style={styles.assetDetailActionLabel}>View on Explorer</Text>
              </Pressable>
            </View>
          </View>
        );
      }

      return (
        <View style={styles.stack}>
          <View style={[styles.sectionCard, styles.assetDetailHeroCard]}>
            <Pressable style={styles.detailBackRow} onPress={() => setSelectedAssetId(null)}>
              <Feather name="chevron-left" size={18} color={activeTheme.text} />
              <Text style={styles.detailBackText}>Back to holdings</Text>
            </Pressable>

            <View style={styles.assetDetailHeader}>
              <View style={styles.assetDetailGlyph}>
                {renderAssetGlyph(selectedAsset, 68, styles.assetDetailGlyphText, styles.assetDetailGlyphImage)}
              </View>
              <View style={styles.assetDetailCopy}>
                <Text style={styles.assetDetailName}>{selectedAsset.name}</Text>
                <Text style={styles.assetDetailSymbol}>{selectedAsset.symbol}</Text>
              </View>
            </View>

            <View style={styles.assetDetailBalanceBlock}>
              <Text style={styles.assetDetailLabel}>Your balance</Text>
              <Text style={styles.assetDetailBalance}>{maskValue(formatMobileTokenQuantity(selectedAsset), walletState.privacyMode)}</Text>
              {selectedAsset.valueLabel ? (
                <Text style={styles.assetDetailBalanceMeta}>
                  Estimated value {maskValue(selectedAsset.valueLabel, walletState.privacyMode)}
                </Text>
              ) : null}
            </View>

            <View style={styles.assetDetailActionsRow}>
              <Pressable style={styles.assetDetailActionButton} onPress={() => openSendScreen(selectedAsset.id)} accessibilityRole="button" accessibilityLabel={`Send ${selectedAsset.symbol}`}>
                <View style={styles.assetDetailActionIcon}>
                  <MaterialCommunityIcons name="send-outline" size={21} color={activeTheme.grape} />
                </View>
                <Text style={styles.assetDetailActionLabel}>Send</Text>
              </Pressable>
              <Pressable
                style={canSwapSelectedAsset ? styles.assetDetailActionButton : styles.assetDetailActionButtonDisabled}
                onPress={canSwapSelectedAsset ? () => openSwapScreen(selectedAsset.id) : undefined}
                accessibilityRole="button"
                accessibilityLabel={`Swap ${selectedAsset.symbol}`}
              >
                <View style={canSwapSelectedAsset ? styles.assetDetailActionIcon : styles.assetDetailActionIconDisabled}>
                  <MaterialCommunityIcons
                    name="swap-horizontal"
                    size={21}
                    color={canSwapSelectedAsset ? activeTheme.grape : activeTheme.muted}
                  />
                </View>
                <Text style={canSwapSelectedAsset ? styles.assetDetailActionLabel : styles.assetDetailActionLabelMuted}>Swap</Text>
              </Pressable>
              {selectedAsset.tokenType === 'spl' && selectedAsset.chain === 'solana' ? (
                <Pressable
                  style={isManageableSolanaToken ? [styles.assetDetailActionButton, styles.assetDetailDangerActionButton] : styles.assetDetailActionButtonDisabled}
                  disabled={!isManageableSolanaToken}
                  accessibilityRole="button"
                  accessibilityLabel={`${selectedAssetHasBalance ? 'Burn' : 'Close'} ${selectedAsset.symbol}`}
                  onPress={() => {
                    setAssetCleanupError(null);
                    setAssetBurnAmount('');
                    setAssetBurnConfirmation('');
                    setAssetCleanupMode(selectedAssetHasBalance ? 'burn' : 'close');
                  }}
                >
                  <View style={isManageableSolanaToken ? [styles.assetDetailActionIcon, styles.assetDetailDangerActionIcon] : styles.assetDetailActionIconDisabled}>
                    <MaterialCommunityIcons
                      name={selectedAssetHasBalance ? 'fire' : 'delete-outline'}
                      size={21}
                      color={isManageableSolanaToken ? activeTheme.danger : activeTheme.muted}
                    />
                  </View>
                  <Text style={isManageableSolanaToken ? styles.assetDetailActionLabel : styles.assetDetailActionLabelMuted}>
                    {selectedAssetHasBalance ? 'Burn' : 'Close'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {selectedAsset.chain === 'solana' && selectedAsset.tokenType === 'native' ? <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={() => setMainTab('staking')}><Text style={styles.secondaryButtonText}>Stake SOL</Text></Pressable> : null}

            {isManageableSolanaToken ? (
              <View style={styles.assetCleanupNotice}>
                <MaterialCommunityIcons name="alert-outline" size={20} color={activeTheme.danger} />
                <Text style={styles.assetCleanupNoticeText}>
                  {selectedAssetHasBalance
                    ? `Burn permanently destroys ${selectedAsset.symbol}. Use this only when you are certain the tokens are unwanted.`
                    : 'This token account is empty. Closing it removes the account and returns its SOL rent to your wallet.'}
                </Text>
              </View>
            ) : null}

            {assetCleanupMode === 'burn' && isManageableSolanaToken ? (
              <View style={styles.assetCleanupPanel}>
                <Text style={styles.assetCleanupTitle}>Permanently burn tokens</Text>
                <Text style={styles.assetCleanupWarning}>
                  This cannot be reversed. Burned tokens cannot be transferred, swapped, restored, or refunded.
                </Text>
                <PaperTextInput
                  value={assetBurnAmount}
                  onChangeText={(value) => { setAssetBurnAmount(value); setAssetCleanupError(null); }}
                  label={`Amount (${selectedAsset.symbol})`}
                  keyboardType="decimal-pad"
                  mode="outlined"
                  style={styles.paperInput}
                  contentStyle={styles.paperInputContent}
                  outlineStyle={styles.paperOutline}
                  textColor={activeTheme.text}
                  right={<PaperTextInput.Affix text={`Max ${selectedAsset.amountUi ?? 0}`} />}
                />
                {selectedAssetEstimatedValue > 0 ? (
                  <>
                    <Text style={styles.assetCleanupWarning}>
                      This balance is worth approximately {selectedAsset.valueLabel}. Type {selectedAssetBurnPhrase} before continuing.
                    </Text>
                    <PaperTextInput
                      value={assetBurnConfirmation}
                      onChangeText={(value) => { setAssetBurnConfirmation(value); setAssetCleanupError(null); }}
                      label={selectedAssetBurnPhrase}
                      autoCapitalize="characters"
                      mode="outlined"
                      style={styles.paperInput}
                      contentStyle={styles.paperInputContent}
                      outlineStyle={styles.paperOutline}
                      textColor={activeTheme.text}
                    />
                  </>
                ) : null}
                {assetCleanupError ? <Text style={styles.errorText}>{redactRpcDetails(assetCleanupError)}</Text> : null}
                <View style={styles.assetCleanupButtons}>
                  <PaperButton mode="outlined" disabled={assetCleanupLoading} onPress={() => setAssetCleanupMode(null)}>Cancel</PaperButton>
                  <PaperButton mode="contained" buttonColor={activeTheme.danger} loading={assetCleanupLoading} disabled={assetCleanupLoading} onPress={confirmBurnSelectedAsset}>
                    Burn permanently
                  </PaperButton>
                </View>
              </View>
            ) : null}

            {assetCleanupMode === 'close' && isManageableSolanaToken ? (
              <View style={styles.assetCleanupPanel}>
                <Text style={styles.assetCleanupTitle}>Close empty token account</Text>
                <Text style={styles.assetCleanupWarning}>Grape will verify the account is empty when the transaction is submitted. Closing cannot be undone.</Text>
                {assetCleanupError ? <Text style={styles.errorText}>{redactRpcDetails(assetCleanupError)}</Text> : null}
                <View style={styles.assetCleanupButtons}>
                  <PaperButton mode="outlined" disabled={assetCleanupLoading} onPress={() => setAssetCleanupMode(null)}>Cancel</PaperButton>
                  <PaperButton mode="contained" buttonColor={activeTheme.danger} loading={assetCleanupLoading} disabled={assetCleanupLoading} onPress={confirmCloseSelectedTokenAccount}>
                    Close account
                  </PaperButton>
                </View>
              </View>
            ) : null}
          </View>

          {selectedAsset.chain === 'solana' ? (
            <View style={[styles.sectionCard, styles.assetPriceCard]}>
              <View style={styles.assetPriceHeader}>
                <View style={styles.assetPriceSummary}>
                  <Text style={styles.assetDetailLabel}>Price activity</Text>
                  <Text style={styles.assetPriceValue}>{formattedAssetPrice}</Text>
                  {chartChange !== null ? (
                    <Text style={chartPositive ? styles.assetPriceChangePositive : styles.assetPriceChangeNegative}>
                      {chartChange >= 0 ? '+' : ''}
                      {chartChange.toFixed(2)}% · {assetPriceRange}D
                    </Text>
                  ) : null}
                </View>
                <View style={styles.assetPriceRanges}>
                  {([7, 30, 90] as const).map((range) => (
                    <Pressable
                      key={range}
                      style={assetPriceRange === range ? styles.assetPriceRangeActive : styles.assetPriceRange}
                      onPress={() => setAssetPriceRange(range)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: assetPriceRange === range }}
                    >
                      <Text style={assetPriceRange === range ? styles.assetPriceRangeTextActive : styles.assetPriceRangeText}>
                        {range}D
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {assetPriceHistoryLoading ? (
                <View style={styles.assetPriceEmpty}>
                  <ActivityIndicator color={activeTheme.mint} />
                  <Text style={styles.assetPriceEmptyText}>Loading price history…</Text>
                </View>
              ) : visiblePriceHistory.length >= 2 ? (
                <>
                  <Svg
                    width="100%"
                    height={chartHeight}
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    accessibilityLabel={`${selectedAsset.symbol} price over the last ${assetPriceRange} days`}
                  >
                    <Defs>
                      <SvgLinearGradient id="mobileTokenPriceFill" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={chartPositive ? activeTheme.mint : '#ff9c9c'} stopOpacity="0.3" />
                        <Stop offset="1" stopColor={chartPositive ? activeTheme.mint : '#ff9c9c'} stopOpacity="0" />
                      </SvgLinearGradient>
                    </Defs>
                    <Polygon
                      points={`${chartPadding},${chartHeight} ${chartPoints} ${chartWidth - chartPadding},${chartHeight}`}
                      fill="url(#mobileTokenPriceFill)"
                    />
                    <Polyline
                      points={chartPoints}
                      fill="none"
                      stroke={chartPositive ? activeTheme.mint : '#ff9c9c'}
                      strokeWidth={2.5}
                    />
                  </Svg>
                  <View style={styles.assetPriceDates}>
                    <Text style={styles.assetPriceDate}>
                      {new Date(visiblePriceHistory[0].timestamp * 1000).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </Text>
                    <Text style={styles.assetPriceDate}>
                      {new Date(visiblePriceHistory[visiblePriceHistory.length - 1].timestamp * 1000).toLocaleDateString(
                        undefined,
                        { month: 'short', day: 'numeric' }
                      )}
                    </Text>
                  </View>
                </>
              ) : (
                <View style={styles.assetPriceEmpty}>
                  <Text style={styles.assetPriceEmptyText}>Historical pricing isn’t available for this token yet.</Text>
                </View>
              )}
              {assetMarketData ? (
                <View style={styles.assetMarketGrid}>
                  <View style={styles.assetMarketItem}>
                    <Text style={styles.assetMarketLabel}>Market cap</Text>
                    <Text style={styles.assetMarketValue}>{formatMobileCompactUsd(assetMarketData.marketCapUsd)}</Text>
                  </View>
                  <View style={styles.assetMarketItem}>
                    <Text style={styles.assetMarketLabel}>24h volume</Text>
                    <Text style={styles.assetMarketValue}>{formatMobileCompactUsd(assetMarketData.volume24hUsd)}</Text>
                  </View>
                  <View style={styles.assetMarketItem}>
                    <Text style={styles.assetMarketLabel}>Liquidity</Text>
                    <Text style={styles.assetMarketValue}>{formatMobileCompactUsd(assetMarketData.liquidityUsd)}</Text>
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.sectionCard}>
            <Pressable
              style={styles.assetDetailDisclosure}
              onPress={() => setAssetDetailsExpanded((expanded) => !expanded)}
              accessibilityRole="button"
              accessibilityState={{ expanded: assetDetailsExpanded }}
            >
              <View style={styles.assetDetailSectionHeader}>
                <Text style={styles.assetDetailDisclosureTitle}>Advanced token details</Text>
                <Text style={styles.assetDetailSectionHint}>Addresses, chain, and metadata</Text>
              </View>
              <Feather name={assetDetailsExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={activeTheme.muted} />
            </Pressable>

            {assetDetailsExpanded ? <View style={styles.assetDetailStats}>
              <View style={styles.assetDetailStat}>
                <Text style={styles.assetDetailLabel}>Token address</Text>
                <Text style={styles.assetDetailMetaMono}>{selectedAssetAddress}</Text>
              </View>
              <View style={styles.assetDetailMetaRow}>
                <Text style={styles.assetDetailLabel}>Chain</Text>
                <Text style={styles.assetDetailMeta}>{selectedChainMeta.label}</Text>
              </View>
              <View style={styles.assetDetailMetaRow}>
                <Text style={styles.assetDetailLabel}>Wallet</Text>
                <Text style={styles.assetDetailMeta}>{selectedWallet?.name ?? '--'}</Text>
              </View>
              <View style={styles.assetDetailMetaRow}>
                <Text style={styles.assetDetailLabel}>Symbol</Text>
                <Text style={styles.assetDetailMeta}>{selectedAsset.symbol}</Text>
              </View>
              <View style={styles.assetDetailMetaRow}>
                <Text style={styles.assetDetailLabel}>Metadata source</Text>
                <Text style={styles.assetDetailMeta}>{metadataSourceLabel}</Text>
              </View>
              {selectedAsset.tokenType ? (
                <View style={styles.assetDetailMetaRow}>
                  <Text style={styles.assetDetailLabel}>Token type</Text>
                  <Text style={styles.assetDetailMeta}>{selectedAsset.tokenType}</Text>
                </View>
              ) : null}
              {typeof selectedAsset.decimals === 'number' ? (
                <View style={styles.assetDetailMetaRow}>
                  <Text style={styles.assetDetailLabel}>Decimals</Text>
                  <Text style={styles.assetDetailMeta}>{selectedAsset.decimals}</Text>
                </View>
              ) : null}
              {selectedAsset.accountAddress ? (
                <View style={styles.assetDetailStat}>
                  <Text style={styles.assetDetailLabel}>Account address</Text>
                  <Text style={styles.assetDetailMetaMono}>{selectedAsset.accountAddress}</Text>
                </View>
              ) : null}
              {selectedAsset.programId ? (
                <View style={styles.assetDetailStat}>
                  <Text style={styles.assetDetailLabel}>Program ID</Text>
                  <Text style={styles.assetDetailMetaMono}>{selectedAsset.programId}</Text>
                </View>
              ) : null}
              {selectedAsset.description ? (
                <View style={styles.assetDetailStat}>
                  <Text style={styles.assetDetailLabel}>Details</Text>
                  <Text style={styles.assetDetailMeta}>{selectedAsset.description}</Text>
                </View>
              ) : null}
            </View> : null}
          </View>

          {assetTokenActivityLoading || tokenActivity.length > 0 ? (
          <View style={[styles.sectionCard, styles.assetActivityCard]}>
            <View style={styles.assetActivityHeader}>
              <Text style={styles.sectionTitle}>Activity</Text>
              <Text style={styles.assetDetailSectionHint}>For this token and wallet</Text>
            </View>
            {assetTokenActivityLoading ? <ActivityIndicator color={activeTheme.mint} /> : null}
            {!assetTokenActivityLoading
              ? tokenActivity.slice(0, 5).map((item) => (
                  <Pressable key={item.id} onPress={() => setSelectedAssetActivity(item)}>
                    {renderActivityRow(item)}
                  </Pressable>
                ))
              : null}
          </View>
          ) : null}
        </View>
      );
    }

    return (
      <>
        <View style={[styles.heroCard, styles.homeHeroCard]}>
          {backgroundAsset && !isWide ? (
            <Image
              source={backgroundAsset}
              style={[styles.homeHeroArtwork, { opacity: Math.min(activeTheme.backgroundImageOpacity, 0.72) }]}
              blurRadius={activeTheme.backgroundImageBlur}
              resizeMode="cover"
            />
          ) : null}
          <View
            style={[styles.homeHeroThemeGlow, { backgroundColor: activeTheme.brandGradient[1] }]}
            pointerEvents="none"
          />
          <View style={styles.homeHeroScrim} pointerEvents="none" />
          <Svg
            style={styles.homeHeroFlare}
            width="100%"
            height="100%"
            viewBox="0 0 400 320"
            preserveAspectRatio="none"
            pointerEvents="none"
          >
            <Defs>
              <SvgLinearGradient id="homeFlareBeam" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={activeTheme.brandGradient[0]} stopOpacity="0" />
                <Stop offset="0.62" stopColor={activeTheme.brandGradient[1]} stopOpacity="0.1" />
                <Stop offset="0.78" stopColor="#ffffff" stopOpacity="0.62" />
                <Stop offset="0.86" stopColor={activeTheme.brandGradient[2]} stopOpacity="0.22" />
                <Stop offset="1" stopColor={activeTheme.brandGradient[2]} stopOpacity="0" />
              </SvgLinearGradient>
              <SvgRadialGradient id="homeFlareSource" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0" stopColor="#ffffff" stopOpacity="0.96" />
                <Stop offset="0.12" stopColor={activeTheme.brandGradient[1]} stopOpacity="0.72" />
                <Stop offset="0.42" stopColor={activeTheme.brandGradient[2]} stopOpacity="0.2" />
                <Stop offset="1" stopColor={activeTheme.brandGradient[2]} stopOpacity="0" />
              </SvgRadialGradient>
            </Defs>
            <Polygon points="-20,91 420,39 420,43 -20,96" fill="url(#homeFlareBeam)" />
            <Circle cx="324" cy="51" r="44" fill="url(#homeFlareSource)" />
            <Circle cx="238" cy="83" r="6" fill={activeTheme.brandGradient[1]} opacity="0.13" />
            <Circle cx="180" cy="105" r="10" fill={activeTheme.brandGradient[2]} opacity="0.09" />
            <Circle cx="117" cy="129" r="15" fill={activeTheme.brandGradient[0]} opacity="0.06" />
          </Svg>
          <View style={styles.cardTopRow}>
            <View style={styles.walletIdentity}>
              <Pressable
                style={[styles.walletAvatar, styles.walletAvatarButton, { borderColor: `${selectedChainMeta.accent}55`, backgroundColor: `${selectedChainMeta.accent}1f` }]}
                testID="home-network-picker" accessibilityRole="button" accessibilityLabel={`Switch network. Current network: ${selectedChainMeta.label}`} hitSlop={8} ref={(node) => { pickerTriggers.current.chain = node; }} onPress={() => openSelectionPicker('chain')}
              >
                <Text style={[styles.walletAvatarText, { color: selectedChainMeta.accent }]}>{selectedChainMeta.short}</Text>
                <View style={styles.walletAvatarSwitchBadge}>
                  <Feather name="repeat" size={11} color={activeTheme.text} />
                </View>
              </Pressable>
              <View style={styles.walletIdentityCopy}>
                <Text style={styles.cardName}>{selectedWallet?.name ?? '--'}</Text>
                <Text style={styles.walletIdentityMeta}>
                  {selectedChainMeta.label}{selectedWallet ? ` · ${shortenAddress(selectedWallet.address)}` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.homeHeaderActions}>
              {chainWallets.length > 1 ? (
                <Pressable
                  style={styles.refreshChip}
                  testID="home-wallet-picker" hitSlop={8} ref={(node) => { pickerTriggers.current.wallet = node; }} onPress={() => openSelectionPicker('wallet')}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch wallet. ${chainWallets.length} wallets on ${selectedChainMeta.label}`}
                >
                  <MaterialCommunityIcons name="wallet-outline" size={21} color={activeTheme.text} />
                </Pressable>
              ) : null}
              <Pressable
                style={styles.refreshChip}
                disabled={manualAssetRefreshStatus === 'refreshing'}
                onPress={() => void handleManualAssetRefresh()}
                accessibilityLabel={manualAssetRefreshStatus === 'refreshing' ? 'Refreshing assets' : manualAssetRefreshStatus === 'success' ? 'Assets updated' : manualAssetRefreshStatus === 'error' ? 'Refresh failed, try again' : 'Refresh assets'}
              >
                <Animated.View style={[styles.refreshGlyphWrap, { transform: [{ rotate: refreshRotation }] }]}>
                  {manualAssetRefreshStatus === 'refreshing'
                    ? <Feather name="loader" size={20} color={activeTheme.text} />
                    : manualAssetRefreshStatus === 'success'
                      ? <Feather name="check" size={21} color={activeTheme.mint} />
                      : <MaterialCommunityIcons name="refresh" size={22} color={activeTheme.text} />}
                </Animated.View>
              </Pressable>
            </View>
          </View>

          <PortfolioHeaderLayout horizontal={layout.horizontalHero} balance={
          <View style={styles.balanceBlock}>
            <View style={styles.balanceHeaderRow}>
              <Text style={styles.cardLabel}>{pricedPortfolio.count > 0 ? 'Portfolio value' : 'Holdings'}</Text>
              <Pressable
                style={[styles.privacyToggleButton, walletState.privacyMode ? styles.privacyToggleButtonActive : null]}
                onPress={() => void handleSetPrivacyMode(!walletState.privacyMode)}
                accessibilityRole="button"
                accessibilityLabel={walletState.privacyMode ? 'Show balances' : 'Hide balances'}
              >
                <Feather name={walletState.privacyMode ? 'eye-off' : 'eye'} size={16} color={activeTheme.text} />
              </Pressable>
            </View>
            <Pressable
              disabled={!canShowSolBalance}
              onPress={() => setBalanceUnit((unit) => unit === 'USD' ? 'SOL' : 'USD')}
              accessibilityRole="button"
              accessibilityLabel={canShowSolBalance ? `Show balance in ${balanceUnit === 'USD' ? 'SOL' : 'US dollars'}` : 'Portfolio balance'}
            >
              <Text style={styles.cardBalance}>{maskValue(holdingsSummary, walletState.privacyMode)}</Text>
            </Pressable>
            <Text style={styles.cardSubtle}>
              {pricedPortfolio.count > 0
                ? `${canShowSolBalance ? 'Tap balance to switch $ / SOL · ' : ''}${pricedPortfolio.count} priced asset${pricedPortfolio.count === 1 ? '' : 's'}`
                : `${portfolioAssets.length} asset${portfolioAssets.length === 1 ? '' : 's'} in this wallet`}
            </Text>
          </View>

          } actions={
          <View style={styles.quickActionsRow}>
            <Pressable style={styles.quickActionButton} onPress={() => openSendScreen()}>
              <View style={styles.quickActionIcon}>
                <MaterialCommunityIcons name="send-outline" size={21} color={activeTheme.text} />
              </View>
              <Text style={styles.quickActionLabel}>Send</Text>
            </Pressable>
            <Pressable
              style={selectedWallet ? styles.quickActionButton : styles.quickActionButtonDisabled}
              onPress={selectedWallet ? () => openSwapScreen() : undefined}
            >
              <View style={styles.quickActionIcon}>
                <MaterialCommunityIcons name="swap-horizontal" size={21} color={selectedWallet ? activeTheme.text : activeTheme.muted} />
              </View>
              <Text style={selectedWallet ? styles.quickActionLabel : styles.quickActionLabelMuted}>Swap</Text>
            </Pressable>
            <Pressable
              style={selectedWallet && bridgeDestinationChains.length > 0 ? styles.quickActionButton : styles.quickActionButtonDisabled}
              onPress={selectedWallet && bridgeDestinationChains.length > 0 ? () => openBridgeScreen() : undefined}
            >
              <View style={styles.quickActionIcon}>
                <MaterialCommunityIcons
                  name="transit-connection-variant"
                  size={21}
                  color={selectedWallet && bridgeDestinationChains.length > 0 ? activeTheme.text : activeTheme.muted}
                />
              </View>
              <Text style={selectedWallet && bridgeDestinationChains.length > 0 ? styles.quickActionLabel : styles.quickActionLabelMuted}>Bridge</Text>
            </Pressable>
            <Pressable style={styles.quickActionButton} onPress={() => setMainTab('receive')}>
              <View style={styles.quickActionIcon}>
                <MaterialCommunityIcons name="qrcode" size={21} color={activeTheme.text} />
              </View>
              <Text style={styles.quickActionLabel}>Receive</Text>
            </Pressable>
          </View>
          } />
          {mode === 'home' && section === 'home' && nativeRoute === 'home' && selectedWallet?.chain === 'solana' && selectedWallet.source !== 'ledger' && walletState.privateBalanceAddonEnabled && !walletState.hiddenPrivateBalances?.includes(privateWalletKey(selectedWallet)) && unlocked && screen === 'ready' && appVisibility === 'active' ? (() => {
            const wallet = selectedWallet;
            const endpoint = getMobilePrivacyRpcUrl() ?? '';
            const authorize = () => {
              const current = latestWalletState.current;
              if (AppState.currentState !== 'active' || getSelectedWallet(current)?.id !== wallet.id || !current.privateBalanceAddonEnabled || current.hiddenPrivateBalances?.includes(privateWalletKey(wallet)) || (getMobilePrivacyRpcUrl() ?? '') !== endpoint) throw new Error('Wallet session changed. Reopen Private balances after unlocking.');
              return approvalEpoch.current;
            };
            return <MobilePrivateBalance key={`${wallet.id}:${endpoint}`} wallet={wallet} state={walletState} palette={activeTheme} reduceMotion={reduceMotion} endpoint={endpoint} authorize={authorize} publicValue={publicHoldingsSummary} solPrice={solPriceUsd} onValue={onPrivateValue} onBusy={setPrivacyBusy} onReview={showTransactionReview}
              onHide={() => { void saveState({ ...latestWalletState.current, hiddenPrivateBalances: [...new Set([...(latestWalletState.current.hiddenPrivateBalances ?? []), privateWalletKey(wallet)])] }); }}
              onSubmitted={async (signature, action, uncertain) => {
                const title = action.action === 'register' ? 'Private balance setup' : action.action === 'deposit' ? 'Private balance deposit' : action.action === 'transfer' ? 'Private payment' : 'Private balance withdrawal';
                const historyWarning = await saveSubmittedActivity({ id: signature, signature, chain: 'solana', walletId: wallet.id, type: `privacy-${action.action}`, title, subtitle: 'Solana Private balances', amountLabel: 'Private balance transaction', timestamp: Date.now(), status: 'unknown', source: 'local', fromAddress: wallet.address });
                setSubmissionNotice(`${title} ${uncertain ? 'status is uncertain. Check the transaction before retrying' : 'submitted. Check Activity for confirmation'}.${historyWarning}`);
                void handleRefreshAssets();
              }} />;
          })() : null}
          {selectedWallet?.chain === 'solana' && walletState.rebalanceAddonEnabled ? (
            <Pressable
              style={styles.rebalanceShortcut}
              onPress={openRebalanceScreen}
              accessibilityRole="button"
              accessibilityLabel="Open Solana portfolio rebalancer"
            >
              <MaterialCommunityIcons name="chart-donut-variant" size={21} color={activeTheme.mint} />
              <View style={styles.rebalanceShortcutCopy}>
                <Text style={styles.rebalanceShortcutTitle}>Rebalance portfolio</Text>
                <Text style={styles.rebalanceShortcutHint}>Set target weights and execute through Jupiter</Text>
              </View>
              <Feather name="chevron-right" size={18} color={activeTheme.muted} />
            </Pressable>
          ) : null}
        </View>

        <View style={dashboardColumns ? tabletLayoutStyles.dashboard : styles.stack}>
        <View style={[styles.section, styles.homeSection, isWide && styles.tabletAssetsCard, dashboardColumns && tabletLayoutStyles.assets]}>
          <PortfolioSectionTabs selected={section} onSelect={openPortfolioSection} palette={activeTheme} disabled={stackRemovalBlocked} stakingAvailable={portfolioStakingAvailable} nftsAvailable={portfolioNftsAvailable} />
          {section === 'nfts' ? selectedWallet ? <NftsScreen foxBusy={stakingBusy} foxError={foxError} foxNotice={foxNotice} onReviewFox={handleReviewFox} knownAssets={assetsWalletId === selectedWallet?.id ? assets : undefined} key={`${selectedWallet.id}:${selectedWallet.address}`} wallet={selectedWallet} palette={activeTheme} active={nativeRoute === 'nfts'} reduceMotion={reduceMotion} onBack={() => openPortfolioSection('home')} /> : null : section === 'staking' ? renderStakingTab() : <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHint}>
              {assetsLoading
                ? 'Refreshing'
                : `${visibleSortedAssets.length} asset${visibleSortedAssets.length === 1 ? '' : 's'}${visibleSortedAssets.length !== portfolioAssets.length ? ` · ${portfolioAssets.length - visibleSortedAssets.length} hidden` : ''}`}
            </Text>
          </View>
          {layout.marketColumns ? <View style={styles.tabletAssetHeading}>
            <Text style={[styles.sectionHint, { flex: 1 }]}>Asset</Text>
            <Text style={[styles.sectionHint, styles.tabletMarketColumn]}>Price / 24h</Text>
            <Text style={[styles.sectionHint, styles.tabletHoldingsColumn]}>Holdings</Text>
          </View> : null}
          <View style={styles.homeAssetList}>
            {assetsLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={activeTheme.grape} />
                <Text style={styles.sectionHint}>Loading holdings...</Text>
              </View>
            ) : visibleSortedAssets.length === 0 ? (
              <Text style={styles.sectionHint}>
                {(walletState.hideZeroBalances || walletState.hideLowValueTokens) && portfolioAssets.length > 0
                  ? 'All assets are hidden by your balance filters.'
                  : 'No assets found for this wallet.'}
              </Text>
            ) : (
              visibleSortedAssets.map((asset) => (
                (() => {
                  const assetSubtitle = getAssetSubtitle(asset, selectedChainMeta.label, selectedChainMeta.short);
                  const assetPriceChange = formatMobilePriceChange(asset.priceChange24h);
                  return (
                    <Pressable key={asset.id} style={[styles.assetRow, styles.homeAssetRow]} onPress={() => setSelectedAssetId(asset.id)}>
                      <View style={styles.assetGlyph}>
                        {renderAssetGlyph(asset, 42, styles.assetGlyphText, styles.assetGlyphImage)}
                      </View>
                      <View style={styles.assetCopy}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.assetName}>{asset.name}</Text>
                        {layout.marketColumns ? <Text style={styles.assetMeta}>{asset.symbol}</Text> : assetSubtitle || assetPriceChange ? (
                          <View style={styles.assetMetaRow}>
                            {assetSubtitle ? <Text style={styles.assetMeta}>{assetSubtitle}</Text> : null}
                            {assetPriceChange ? (
                              <Text style={asset.priceChange24h != null && asset.priceChange24h >= 0 ? styles.assetMetaPositive : styles.assetMetaNegative}>
                                {assetPriceChange}
                              </Text>
                            ) : null}
                          </View>
                        ) : null}
                      </View>
                      {layout.marketColumns ? <View style={styles.tabletMarketColumn}>
                        <Text style={styles.assetMeta}>{formatMobileUnitPrice(asset.priceUsd) || '—'}</Text>
                        {assetPriceChange ? <Text style={asset.priceChange24h != null && asset.priceChange24h >= 0 ? styles.assetMetaPositive : styles.assetMetaNegative}>{assetPriceChange}</Text> : null}
                      </View> : null}
                      <View style={[styles.assetValueStack, layout.marketColumns && styles.tabletHoldingsColumn]}>
                        {asset.valueLabel ? (
                          <Text numberOfLines={isWide ? 1 : undefined} adjustsFontSizeToFit={isWide} minimumFontScale={0.65} style={styles.assetValue}>{maskValue(asset.valueLabel, walletState.privacyMode)}</Text>
                        ) : null}
                        <Text numberOfLines={isWide ? 1 : undefined} adjustsFontSizeToFit={isWide} minimumFontScale={0.75} style={styles.assetValueMeta}>{maskValue(formatMobileTokenQuantity(asset), walletState.privacyMode)}</Text>
                      </View>
                    </Pressable>
                  );
                })()
              ))
            )}
          </View>
          </>}
        </View>

        {isWide ? <View style={dashboardColumns ? tabletLayoutStyles.secondary : styles.stack}>
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Recent activity</Text>
              <Pressable accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => handleMainTabPress('activity')}><Text style={styles.sectionHint}>View all</Text></Pressable>
            </View>
            {filteredActivity.length ? filteredActivity.slice(0, 4).map(renderActivityRow) : <Text style={styles.sectionHint}>{activityLoading ? 'Loading recent activity...' : 'No activity yet'}</Text>}
          </View>
          {renderSolanaCommunityShortcuts()}
        </View> : renderSolanaCommunityShortcuts()}
        </View>
      </>
    );
  }

  function renderReceiveTab() {
    return (
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Receive</Text>
        <Text style={styles.sectionHint}>Use this QR code or address to receive assets on {selectedChainMeta.label}.</Text>
        <View style={styles.qrCard}>
          {selectedWallet?.address ? (
            <View style={styles.qrSurface}>
              <QRCode
                value={selectedWallet.address}
                size={Math.max(120, Math.min(220, width - 144))}
                color="#11131a"
                backgroundColor="#ffffff"
              />
            </View>
          ) : (
            <View style={styles.qrPlaceholder}>
              <Text style={styles.qrPlaceholderText}>Preparing QR</Text>
            </View>
          )}
        </View>
        <View style={styles.receiveAddressCard}>
          <Text style={styles.receiveAddressLabel}>{selectedWallet?.name ?? 'Wallet'}</Text>
          <Text selectable style={styles.receiveAddressValue}>{selectedWallet?.address ?? '--'}</Text>
        </View>
        <View style={styles.receiveActionsRow}>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.receiveActionButton, pressed && { opacity: 0.65 }]} onPress={() => void handleCopyAddress()} disabled={!selectedWallet?.address}>
            <Feather name={copiedReceiveAddress ? 'check' : 'copy'} size={16} color={activeTheme.text} />
            <Text style={styles.receiveActionText}>{copiedReceiveAddress ? 'Copied' : 'Copy address'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.receiveActionButton, pressed && { opacity: 0.65 }]} onPress={() => void handleShareAddress()} disabled={!selectedWallet?.address}>
            <Feather name="share-2" size={16} color={activeTheme.text} />
            <Text style={styles.receiveActionText}>Share address</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  function renderGovernanceTab() {
    if (selectedWallet?.chain !== 'solana') {
      return (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Governance</Text>
          <Text style={styles.sectionHint}>Governance proposal tracking and voting are currently available for Solana wallets only.</Text>
        </View>
      );
    }

    return (
      <View style={styles.stack}>
        <View style={styles.governanceHubCard}>
          <View style={styles.governanceHubHeader}>
            <View style={styles.reputationCopy}>
              <Text style={styles.sectionTitle}>Governance</Text>
              <Text style={styles.reputationMeta}>
                {selectedGovernanceDao
                  ? `${visibleGovernanceDaos.find((dao) => dao.daoId === selectedGovernanceDao)?.realmName ?? 'DAO'} proposals`
                  : `${totalGovernanceDaoCount} participating DAO${totalGovernanceDaoCount === 1 ? '' : 's'} · highest power first`}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh governance"
              disabled={governanceLoading}
              style={styles.communityIconButton}
              onPress={() => setGovernanceRefreshNonce((value) => value + 1)}
            >
              {governanceLoading ? <ActivityIndicator size="small" color={activeTheme.grape} /> : <Feather name="refresh-cw" size={18} color={activeTheme.text} />}
            </Pressable>
            <Pressable style={styles.communityIconButton} accessibilityRole="button" accessibilityLabel="Manage participating DAOs" onPress={() => openCommunitySettings('governance')}>
              <Feather name="settings" size={18} color={activeTheme.text} />
            </Pressable>
          </View>
          {governanceLoading && visibleGovernanceDaos.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={activeTheme.grape} />
              <Text style={styles.sectionHint}>Loading DAO memberships...</Text>
            </View>
          ) : visibleGovernanceDaos.length > 0 ? (
            <View style={styles.governanceDaoList}>
              {visibleGovernanceDaos.filter((dao) => !selectedGovernanceDao || dao.daoId === selectedGovernanceDao).map((dao) => {
                const positivePower = (dao.votingPower ?? []).filter((power) => hasPositiveGovernancePower(power.amount));
                const isSelected = selectedGovernanceDao === dao.daoId;
                return (
                  <Pressable
                    key={`member-dao:${dao.daoId}`}
                    accessibilityRole="button"
                    accessibilityLabel={isSelected ? `Back to all DAOs from ${dao.realmName}` : `View proposals for ${dao.realmName}`}
                    style={({ pressed }) => [styles.governanceDaoRow, pressed || isSelected ? styles.governanceDaoRowActive : null]}
                    onPress={() => setSelectedGovernanceDao((current) => current === dao.daoId ? null : dao.daoId)}
                  >
                    <View style={styles.governanceDaoIcon}>
                      <Feather name={isSelected ? 'arrow-left' : 'users'} size={17} color={activeTheme.text} />
                    </View>
                    <View style={styles.reputationCopy}>
                      <Text numberOfLines={1} style={styles.reputationName}>{dao.realmName}</Text>
                      <View style={styles.governanceDaoPowerList}>
                        {positivePower.map((power) => (
                          <Text key={power.mint + ':' + power.delegated} accessibilityLabel={`${power.amount} ${power.delegated ? 'delegated ' : ''}${power.kind}`} style={styles.governanceDaoPowerText}>
                            <Text style={styles.governanceDaoPowerValue}>{formatGovernanceAmount(power.amount)}</Text>{' '}{power.delegated ? 'delegated ' : ''}{power.kind.toLowerCase()}
                          </Text>
                        ))}
                      </View>
                    </View>
                    {isSelected ? <Text style={styles.governanceDaoBackText}>All DAOs</Text> : <Feather name="chevron-right" size={17} color={activeTheme.muted} />}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.governanceEmptyState}>
              <Feather name="users" size={22} color={activeTheme.muted} />
              <Text style={styles.reputationName}>No voting power found</Text>
              <Text style={styles.reputationMeta}>This wallet has no deposited or delegated community or council voting power.</Text>
            </View>
          )}
        </View>

        {!selectedGovernanceDao ? <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.settingsCopy}>
              <Text style={styles.sectionTitle}>Scan wallet holdings</Text>
              <Text style={styles.sectionHint}>
                Find DAOs where this wallet already holds the community or council token, then jump straight to deposit.
              </Text>
            </View>
            <PaperButton
              mode="contained"
              style={styles.paperPrimaryButton}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={assetsLoading || governanceEligibilityLoading}
              onPress={() => void handleScanGovernanceEligibility()}
            >
              {governanceEligibilityLoading ? 'Scanning...' : 'Scan'}
            </PaperButton>
          </View>

          {assetsLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={activeTheme.grape} />
              <Text style={styles.sectionHint}>Load wallet holdings before scanning DAO eligibility.</Text>
            </View>
          ) : null}

          {!assetsLoading && governanceEligibilityError ? (
            <Text style={styles.errorText}>{redactRpcDetails(governanceEligibilityError)}</Text>
          ) : null}

          {!assetsLoading && !governanceEligibilityLoading && governanceEligibility.length > 0 ? (
            <View style={styles.stack}>
              {governanceEligibility.map((dao) => {
                const isParticipating = participatingGovernanceDaoIds.has(dao.daoId);
                return (
                  <View key={dao.daoId} style={styles.governanceEligibilityCard}>
                    <View style={styles.governanceProposalCopy}>
                      <Text style={styles.governanceProposalTitle}>{dao.realmName}</Text>
                      <View style={styles.governanceProposalBadges}>
                        {dao.communityHolding ? (
                          <View style={styles.governanceStatusPill}>
                            <Text style={styles.governanceStatusPillText}>Community</Text>
                          </View>
                        ) : null}
                        {dao.councilHolding ? (
                          <View style={styles.governanceStatusPill}>
                            <Text style={styles.governanceStatusPillText}>Council</Text>
                          </View>
                        ) : null}
                        {isParticipating ? (
                          <View style={[styles.governanceStatusPill, styles.governanceStatusPillSuccess]}>
                            <Text style={[styles.governanceStatusPillText, styles.governanceStatusPillTextSuccess]}>
                              Participating
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.sectionHint}>
                        {dao.communityHolding ? `Community: ${formatGovernanceAmount(dao.communityHolding.amountUi)}` : null}
                        {dao.communityHolding && dao.councilHolding ? ' • ' : ''}
                        {dao.councilHolding ? `Council: ${formatGovernanceAmount(dao.councilHolding.amountUi)}` : null}
                      </Text>
                    </View>
                    <View style={styles.governanceEligibilityActions}>
                      {!isParticipating ? (
                        <PaperButton
                          mode="outlined"
                          style={styles.paperSecondaryButton}
                          disabled={governanceSaving}
                          onPress={() => void handleTrackGovernanceDaoDirect(dao.daoId)}
                        >
                          Track
                        </PaperButton>
                      ) : null}
                      <PaperButton
                        mode="contained"
                        style={styles.paperPrimaryButton}
                        buttonColor={activeTheme.primaryButton}
                        textColor={activeTheme.primaryButtonText}
                        onPress={() => openGovernanceDaoInDiscover(dao.daoId)}
                      >
                        Deposit
                      </PaperButton>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}

          {!assetsLoading && !governanceEligibilityLoading && governanceEligibility.length === 0 && !governanceEligibilityError ? (
            <Text style={styles.sectionHint}>
              {governanceEligibilityScanned
                ? 'No supported DAOs were found for the current community or council tokens in this wallet.'
                : 'Scan this wallet to find DAOs whose community or council token is already in your holdings.'}
            </Text>
          ) : null}
        </View> : null}

        {governanceVoteResult ? (
          <View style={styles.successBox}>
            <Text style={styles.successBoxText}>Vote submitted. Signature {shortenAddress(governanceVoteResult.signature)}</Text>
          </View>
        ) : null}
        {governanceVoteError ? <Text style={styles.errorText}>{redactRpcDetails(governanceVoteError)}</Text> : null}
        {governance.warnings?.map((warning, index) => <Text key={index} style={styles.errorText}>{redactRpcDetails(warning)}</Text>)}
        {!selectedGovernanceDao && governance.discoveryWarnings?.length ? <Text style={styles.sectionHint}>Additional DAO discovery is limited. The DAOs shown were found, but some other programs could not be checked.</Text> : null}
        {governanceLoading ? (
          <View style={styles.sectionCard}>
            <View style={styles.loadingRow}>
              <ActivityIndicator color={activeTheme.grape} />
              <Text style={styles.sectionHint}>Loading governance proposals...</Text>
            </View>
          </View>
        ) : null}
        {!governanceLoading && governanceError ? (
          <View style={styles.sectionCard}>
            <Text style={styles.errorText}>{redactRpcDetails(governanceError)}</Text>
          </View>
        ) : null}
        {selectedGovernanceDao && !governanceLoading && !governanceError && !governance.warnings?.length && visibleGovernanceProposals.length === 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>No active governance proposals</Text>
            <Text style={styles.sectionHint}>
              {totalGovernanceDaoCount > 0
                ? 'This wallet is part of tracked or discovered DAOs, but none currently have active proposals.'
                : 'No governance DAOs have been detected for this wallet yet.'}
            </Text>
          </View>
        ) : null}

        {selectedGovernanceDao && !governanceLoading && !governanceError ? (() => {
          const nowUnixSeconds = Math.floor(Date.now() / 1000);
          const activeProposals = visibleGovernanceProposals.filter((proposal) => {
            const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
            return proposal.stateCode === 2 && timeMeta.votingWindowOpen;
          });
          const finalizingProposals = visibleGovernanceProposals.filter((proposal) => {
            const timeMeta = getGovernanceProposalTimeMeta(proposal, nowUnixSeconds);
            return proposal.stateCode === 2 && !timeMeta.votingWindowOpen;
          });
          const recentProposals = visibleGovernanceProposals
            .filter((proposal) => proposal.stateCode !== 2)
            .sort((left, right) => (right.votingEndsAt ?? right.votingAt ?? right.draftAt ?? 0) - (left.votingEndsAt ?? left.votingAt ?? left.draftAt ?? 0))
            .slice(0, 5);

          return (
            <>
              {[
                { title: 'Needs your vote', proposals: activeProposals.filter((proposal) => proposal.canVote) },
                { title: 'You voted', proposals: activeProposals.filter((proposal) => !proposal.canVote && proposal.hasVoted) },
                { title: 'Other active proposals', proposals: activeProposals.filter((proposal) => !proposal.canVote && !proposal.hasVoted) }
              ].map((group) => group.proposals.length ? (
                <View key={group.title} style={styles.stack}>
                  <Text style={styles.sectionTitle}>{group.title} · {group.proposals.length}</Text>
                  {group.proposals.map((proposal) => renderMobileGovernanceProposalCard(proposal, nowUnixSeconds))}
                </View>
              ) : null)}
              {finalizingProposals.length > 0 ? (
                <View style={styles.sectionCard}>
                  <Pressable
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                    onPress={() => setGovernanceShowFinalizing((current) => !current)}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.sectionTitle}>Needs finalization</Text>
                      <Text style={styles.sectionHint}>
                        Voting has ended on {finalizingProposals.length} proposal{finalizingProposals.length === 1 ? '' : 's'}.
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={styles.governanceStatusPill}>
                        <Text style={styles.governanceStatusPillText}>{finalizingProposals.length}</Text>
                      </View>
                      <Feather name={governanceShowFinalizing ? 'chevron-down' : 'chevron-right'} size={18} color={activeTheme.muted} />
                    </View>
                  </Pressable>
                  {governanceShowFinalizing ? (
                    <View style={{ marginTop: 12, gap: 12 }}>
                      {finalizingProposals.map((proposal) => renderMobileGovernanceProposalCard(proposal, nowUnixSeconds))}
                    </View>
                  ) : null}
                </View>
              ) : null}
              {recentProposals.length > 0 ? (
                <View style={styles.governanceRecentSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.reputationName}>Recent proposals</Text>
                    <Text style={styles.reputationMeta}>{recentProposals.length}</Text>
                  </View>
                  <View style={styles.governanceRecentList}>
                    {recentProposals.map((proposal) => {
                      const proposalTimestamp = proposal.votingEndsAt ?? proposal.votingAt ?? proposal.draftAt;
                      const recordedVote = proposal.recordedVotes?.map((vote) => `${vote.isDelegate ? 'Delegate' : 'You'}: ${vote.choice}`).join(' · ');
                      return (
                        <Pressable
                          key={proposal.proposalId}
                          accessibilityRole="link"
                          accessibilityLabel={`Open recent proposal ${proposal.proposalName}`}
                          style={({ pressed }) => [styles.governanceRecentRow, pressed ? styles.governanceDaoRowActive : null]}
                          onPress={() => void Linking.openURL(buildGovernanceProposalUrl(proposal.daoId, proposal.proposalId))}
                        >
                          <View style={styles.reputationCopy}>
                            <Text numberOfLines={1} style={styles.governanceRecentTitle}>{proposal.proposalName}</Text>
                            <Text style={styles.governanceRecentMeta}>{proposal.state}{proposalTimestamp ? ` · ${new Date(proposalTimestamp * 1000).toLocaleDateString()}` : ''}</Text>
                          </View>
                          {recordedVote ? <Text numberOfLines={2} style={styles.governanceRecentVote}>{recordedVote}</Text> : null}
                          <Feather name="external-link" size={14} color={activeTheme.muted} />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </>
          );
        })() : null}
      </View>
    );
  }

  function renderSendTab() {
    const privateSendAvailable = !!process.env.EXPO_PUBLIC_HOUDINI_API_URL && !!selectedSendAsset && selectedSendAsset.tokenType !== 'nft' && !(selectedSendAsset.chain === 'sui' && selectedSendAsset.tokenType !== 'native');
    if (privateSendReview && privateSendAvailable && selectedWallet && selectedSendAsset) {
      const source = { id: selectedSendAsset.id, chain: selectedSendAsset.chain, symbol: selectedSendAsset.symbol, address: selectedSendAsset.address, native: selectedSendAsset.tokenType === 'native' };
      return <HoudiniSwapPanel key={selectedWallet.address + source.id + sendAmount + sendRecipient} endpoint={process.env.EXPO_PUBLIC_HOUDINI_API_URL!.trim()} owner={selectedWallet.address} assets={[source]} color={activeTheme.text} muted={activeTheme.muted} border={activeTheme.panelBorder} privateSend={{ asset: source, amount: sendAmount, recipient: sendRecipient.trim() }} onBack={() => setPrivateSendReview(false)} onUsePublic={() => { setSendPrivate(false); setPrivateSendReview(false); }} onFund={(asset, entry) => { openSendScreen(asset.id); setSendRecipient(entry.order.depositAddress); setSendAmount(depositAmount(entry)); setHoudiniDeposit({ entry, assetId: asset.id, owner: selectedWallet.address }); }} />;
    }
    const selectedSendAssetSubtitle = selectedSendAsset
      ? getAssetSubtitle(selectedSendAsset, selectedChainMeta.label, selectedChainMeta.short)
      : null;

    return (
      <View style={styles.stack}>
        <View style={styles.sectionCard}>
          <Pressable testID="send-back" hitSlop={10} disabled={sendLoading} accessibilityRole="button" accessibilityLabel="Back to wallet" style={styles.detailBackRow} onPress={() => setSendScreenVisible(false)}>
            <Feather name="chevron-left" size={18} color={activeTheme.text} />
            <Text style={styles.detailBackText}>Back to wallet</Text>
          </Pressable>

          <Text style={styles.sectionTitle}>Send asset</Text>
          <Text style={styles.sectionHint}>
            Choose what to send from {selectedWallet?.name ?? 'this wallet'}, then confirm the destination and amount.
          </Text>
        </View>

        <View style={[styles.sectionCard, styles.formCard]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Asset</Text>
            <Text style={styles.sectionHint}>{assets.length} available</Text>
          </View>
          <Pressable style={styles.sendAssetSelectButton} testID="send-asset-picker" ref={(node) => { pickerTriggers.current.send = node; }} onPress={() => openSelectionPicker('send')}>
            {selectedSendAsset ? (
              <>
                <View style={styles.sendSelectedAssetGlyph}>
                  {renderAssetGlyph(selectedSendAsset, 44, styles.assetGlyphText, styles.assetGlyphImage)}
                </View>
                <View style={styles.sendSelectedAssetCopy}>
                  <Text style={styles.sendSelectedAssetName}>{selectedSendAsset.name}</Text>
                  <Text style={styles.sendSelectedAssetMeta}>
                    {selectedSendAssetSubtitle ?? selectedSendAsset.symbol}
                  </Text>
                </View>
                <View style={styles.assetValueStack}>
                  <Text style={styles.assetValue}>{maskValue(formatMobileTokenQuantity(selectedSendAsset), walletState.privacyMode)}</Text>
                  <Text style={styles.assetValueMeta}>Tap to switch</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.sendSelectedAssetGlyph}>
                  <MaterialCommunityIcons name="swap-horizontal-circle-outline" size={26} color={activeTheme.text} />
                </View>
                <View style={styles.sendSelectedAssetCopy}>
                  <Text style={styles.sendSelectedAssetName}>Choose asset</Text>
                  <Text style={styles.sendSelectedAssetMeta}>Select what you want to send</Text>
                </View>
              </>
            )}
            <Feather name="chevron-down" size={18} color={activeTheme.muted} style={styles.rowChevronIcon} />
          </Pressable>
        </View>

        <View style={[styles.sectionCard, styles.formCard]}>
          <Text style={styles.sectionTitle}>Transfer details</Text>
          {savedSendDraft && !houdiniDeposit ? (
            <View style={styles.sectionCard}>
              <Text style={styles.settingsTitle}>Resume unfinished send?</Text>
              <Text style={styles.sectionHint}>{savedSendDraft.amount || 'Amount not entered'} {savedSendDraft.symbol} · Saved on this device for up to 24 hours.</Text>
              <Text style={styles.sectionHint}>Resume or discard this draft to save a new one. Check the recipient, amount and current balance before confirming.</Text>
              <PaperButton onPress={resumeSavedSendDraft}>Resume draft</PaperButton>
              <PaperButton onPress={() => { if (selectedWallet) void clearSavedSendDraft(selectedWallet).then(() => setLoadedDraftKey(sendDraftKey(selectedWallet.id, selectedWallet.chain))).catch(() => setDraftSaveFailed(true)); }}>Discard draft</PaperButton>
            </View>
          ) : null}
          {draftSaveFailed && !houdiniDeposit ? <Text style={styles.sectionHint}>Draft recovery is unavailable on this device right now.</Text> : null}

          {selectedWallet?.chain === 'monad' ? (
            <>
              <PaperTextInput
                value={monadTokenAddress}
                onChangeText={setMonadTokenAddress}
                placeholder="Optional Monad token contract"
                autoCapitalize="none"
                autoCorrect={false}
                mode="outlined"
                style={styles.paperInput}
                contentStyle={styles.paperInputContent}
                outlineStyle={styles.paperOutline}
                textColor={activeTheme.text}
                right={monadTokenLoading ? <PaperTextInput.Icon icon="loading" /> : undefined}
              />
              {monadTokenError ? <Text style={styles.errorText}>{redactRpcDetails(monadTokenError)}</Text> : null}
              {monadTokenAsset ? <Text style={styles.sectionHint}>Loaded {monadTokenAsset.symbol}; it is selected for this transfer.</Text> : null}
            </>
          ) : null}
          {selectedSendAsset ? (
            <View style={styles.sendSelectedAssetCard}>
              <View style={styles.sendSelectedAssetGlyph}>
                {renderAssetGlyph(selectedSendAsset, 44, styles.assetGlyphText, styles.assetGlyphImage)}
              </View>
              <View style={styles.sendSelectedAssetCopy}>
                <Text style={styles.sendSelectedAssetName}>{selectedSendAsset.name}</Text>
                <Text style={styles.sendSelectedAssetMeta}>
                  {selectedSendAssetSubtitle ?? selectedSendAsset.symbol}
                </Text>
              </View>
              <Text style={styles.sendSelectedAssetBalance}>
                {maskValue(formatMobileTokenQuantity(selectedSendAsset), walletState.privacyMode)}
              </Text>
            </View>
          ) : null}
          <PaperTextInput
            value={sendRecipient}
            onChangeText={setSendRecipient}
            placeholder={selectedWallet?.chain === 'solana' ? 'Address or .sol/.skr domain' : `${selectedChainMeta.label} wallet address`}
            autoCapitalize="none"
            autoCorrect={false}
            mode="outlined"
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
            right={
              <PaperTextInput.Icon
                icon="qrcode-scan"
                forceTextInputFocus={false}
                onPress={() => void handleOpenQrScanner('send')}
              />
            }
          />
          {selectedWallet?.chain !== 'solana' ? (
            <Text style={styles.sectionHint}>Enter a valid {selectedChainMeta.label} address. Solana domains are not supported on this network.</Text>
          ) : null}
          <PaperTextInput
            value={sendAmount}
            onChangeText={value => setSendAmount(normalizeDecimalSeparator(value))}
            placeholder={selectedSendAsset ? `Amount in ${selectedSendAsset.symbol}` : 'Amount'}
            keyboardType="decimal-pad"
            mode="outlined"
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
          />
          {selectedSendAsset && selectedSendAsset.tokenType !== 'nft' && !houdiniDeposit ? (
            <View style={styles.swapQuickRatios}>
              {([0.25, 0.5, 0.75, 1] as const).map((ratio) => {
                const disabled = sendLoading || !(Number(selectedSendAsset.amountUi) > 0);
                return (
                  <Pressable
                    key={ratio}
                    accessibilityRole="button"
                    accessibilityLabel={ratio === 1 ? 'Use maximum send amount' : `Use ${ratio * 100}% of balance`}
                    style={[styles.swapRatioChip, disabled ? styles.swapRatioChipDisabled : null]}
                    disabled={disabled}
                    onPress={() => {
                      if (!selectedWallet) return;
                      const requestId = sendRequestRef.current;
                      setSendLoading(true);
                      void estimateWalletSend({ wallet: selectedWallet, asset: selectedSendAsset, recipient: sendRecipient.trim(), amount: '0', maximum: true })
                        .then(estimate => { if (requestId !== sendRequestRef.current) return; setSendAmount(getExactSendRatio(estimate.amount, selectedSendAsset.decimals ?? (selectedSendAsset.chain === 'ethereum' || selectedSendAsset.chain === 'monad' ? 18 : selectedSendAsset.chain === 'zcash' ? 8 : 9), ratio * 100 as 25 | 50 | 75 | 100)); })
                        .catch(cause => setError(cause instanceof Error ? cause.message : 'Unable to calculate Max.'))
                        .finally(() => setSendLoading(false));
                    }}
                  >
                    <Text style={[styles.swapRatioChipText, disabled ? styles.swapRatioChipTextDisabled : null]}>
                      {ratio === 1 ? 'Max' : `${ratio * 100}%`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {selectedSendAsset?.tokenType === 'native' && selectedSendAsset.chain !== 'solana' ? (
            <Text style={styles.sectionHint}>Max reserves the estimated network fee. Enter a recipient before using amount shortcuts.</Text>
          ) : null}
          {selectedWallet?.chain === 'sui' ? (
            <Text style={styles.sectionHint}>Sui sends are not available in this build.</Text>
          ) : null}
          {houdiniDeposit ? <View style={styles.communityDetailCard}><Text style={styles.settingsTitle}>Confirm Houdini deposit</Text><Text style={styles.sectionHint}>You are about to deposit exactly {depositAmount(houdiniDeposit.entry)} {houdiniDeposit.entry.from.symbol}. This signed transfer starts the private send.</Text><Text selectable style={styles.sectionHint}>Houdini deposit: {houdiniDeposit.entry.order.depositAddress}</Text><Text selectable style={styles.sectionHint}>Final recipient: {houdiniDeposit.entry.recipient}</Text><Text style={styles.sectionHint}>Expected delivery: {houdiniDeposit.entry.order.outAmount} {houdiniDeposit.entry.to.symbol}. Only approve this deposit once.</Text></View> : privateSendAvailable ? <SendPrivacyPicker value={sendPrivate} onChange={setSendPrivate} theme={activeTheme} /> : null}
          {error ? <Text style={styles.errorText}>{redactRpcDetails(error)}</Text> : null}
          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={sendLoading || !selectedWallet || !selectedSendAsset}
            onPress={() => void handleSend()}
          >
            {sendLoading ? 'Preparing send...' : sendPrivate && !houdiniDeposit ? 'Review private send' : houdiniDeposit ? `Deposit ${depositAmount(houdiniDeposit.entry)} ${houdiniDeposit.entry.from.symbol}` : `Review send ${selectedSendAsset?.symbol ?? selectedChainMeta.short}`}
          </PaperButton>
        </View>
      </View>
    );
  }

  function renderRoutePicker(options: Array<{ id: string; label: string; meta: string; helper?: string }>, selectedId: string | null, onSelect: (id: string) => void) {
    return (
      <View style={styles.routePicker}>
        {options.map((option) => (
          <Pressable
            key={option.id}
            style={[styles.routeOption, selectedId === option.id ? styles.routeOptionActive : null]}
            onPress={() => onSelect(option.id)}
          >
            <Text style={styles.routeOptionLabel}>{option.label}</Text>
            <Text style={styles.routeOptionValue}>{option.meta}</Text>
            {option.helper ? <Text style={styles.routeOptionHelper}>{option.helper}</Text> : null}
          </Pressable>
        ))}
      </View>
    );
  }

  function renderSwapTab() {
    const selectedInputSubtitle = selectedSwapInputAsset
      ? getAssetSubtitle(selectedSwapInputAsset, selectedChainMeta.label, selectedChainMeta.short)
      : null;
    const selectedOutputSubtitle = selectedSwapOutputAsset
      ? getAssetSubtitle(selectedSwapOutputAsset, selectedChainMeta.label, selectedChainMeta.short)
      : null;
    const activeSwapRoute = swapQuote?.routes.find((route) => route.id === (swapSelectedRouteId ?? swapQuote.selectedRouteId)) ?? swapQuote?.routes[0] ?? null;
    const quoteOutputValue = activeSwapRoute ? `${activeSwapRoute.outputAmountUi} ${selectedSwapOutputAsset?.symbol ?? ''}`.trim() : '0';
    const availableInputAmount = selectedSwapInputAsset?.amountUi ?? 0;
    const swapRatioOptions = [0.25, 0.5, 0.75, 1] as const;
    const selectedSwapInputDecimals = getMobileAssetAmountDecimals(selectedSwapInputAsset);
    const swapPrecisionHint = selectedSwapInputAsset
      ? `${selectedSwapInputAsset.symbol} supports up to ${selectedSwapInputDecimals} decimal place${selectedSwapInputDecimals === 1 ? '' : 's'}.`
      : 'Swap precision depends on the selected asset.';

    return (
      <View style={styles.stack}>
        <View style={styles.swapHeaderCard}>
          <Pressable testID="swap-back" hitSlop={8} style={styles.swapHeaderBackButton} onPress={() => setSwapScreenVisible(false)} accessibilityLabel="Back to wallet">
            <Feather name="arrow-left" size={24} color={activeTheme.text} />
          </Pressable>
          <Text style={styles.sectionTitle}>Swap</Text>
          <View style={styles.swapHeaderSettingsIcon}>
            <Feather name="sliders" size={22} color={activeTheme.muted} />
          </View>
        </View>

        <View style={[styles.sectionCard, styles.swapFlowCard]}>
          <View style={styles.swapFlowShell}>
            <View style={styles.swapLeg}>
              <View style={styles.swapLegHeader}>
                <Text style={styles.swapLegLabel}>Sell</Text>
              </View>

              <View style={styles.swapLegMain}>
                <Pressable style={[styles.sendAssetSelectButton, styles.swapSelectShell]} testID="swap-input-picker" ref={(node) => { pickerTriggers.current.swapInput = node; }} onPress={() => openSelectionPicker('swapInput')}>
                  {selectedSwapInputAsset ? (
                    <>
                      <View style={styles.sendSelectedAssetGlyph}>
                        {renderAssetGlyph(selectedSwapInputAsset, 44, styles.assetGlyphText, styles.assetGlyphImage)}
                      </View>
                      <View style={styles.sendSelectedAssetCopy}>
                        <Text style={styles.sendSelectedAssetName}>{selectedSwapInputAsset.name}</Text>
                        <Text style={styles.sendSelectedAssetMeta}>{selectedInputSubtitle ?? selectedSwapInputAsset.symbol}</Text>
                      </View>
                      <View style={styles.assetValueStack}>
                        <Text style={styles.assetValue}>{maskValue(formatMobileTokenQuantity(selectedSwapInputAsset), walletState.privacyMode)}</Text>
                        <Text style={styles.assetValueMeta}>Tap to switch</Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.sendSelectedAssetCopy}>
                      <Text style={styles.sendSelectedAssetName}>Choose input asset</Text>
                      <Text style={styles.sendSelectedAssetMeta}>Select what you want to sell</Text>
                    </View>
                  )}
                  <Feather name="chevron-down" size={18} color={activeTheme.muted} style={styles.rowChevronIcon} />
                </Pressable>

                <View style={styles.swapLegValueRow}>
                  <TextInput
                    value={swapAmount}
                    onChangeText={handleSwapAmountChange}
                    placeholder="0"
                    placeholderTextColor={activeTheme.muted}
                    keyboardType="decimal-pad"
                    style={styles.swapLegAmountInput}
                  />
                </View>
                <Text style={styles.swapPrecisionHint}>{swapPrecisionHint}</Text>
              </View>
            </View>

            <Pressable style={styles.swapFlipButton} onPress={handleFlipSwapDirection} disabled={!selectedSwapInputAsset || !selectedSwapOutputAsset}>
              <MaterialCommunityIcons name="swap-vertical" size={18} color={activeTheme.text} />
            </Pressable>

            <View style={styles.swapLeg}>
              <View style={styles.swapLegHeader}>
                <Text style={styles.swapLegLabel}>Buy</Text>
              </View>

              <View style={styles.swapLegMain}>
                <Pressable style={[styles.sendAssetSelectButton, styles.swapSelectShell]} testID="swap-output-picker" ref={(node) => { pickerTriggers.current.swapOutput = node; }} onPress={() => openSelectionPicker('swapOutput')}>
                  {selectedSwapOutputAsset ? (
                    <>
                      <View style={styles.sendSelectedAssetGlyph}>
                        {renderAssetGlyph(selectedSwapOutputAsset, 44, styles.assetGlyphText, styles.assetGlyphImage)}
                      </View>
                      <View style={styles.sendSelectedAssetCopy}>
                        <Text style={styles.sendSelectedAssetName}>{selectedSwapOutputAsset.name}</Text>
                        <Text style={styles.sendSelectedAssetMeta}>{selectedOutputSubtitle ?? selectedSwapOutputAsset.symbol}</Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.sendSelectedAssetCopy}>
                      <Text style={styles.sendSelectedAssetName}>Choose output asset</Text>
                      <Text style={styles.sendSelectedAssetMeta}>Select what you want to receive</Text>
                    </View>
                  )}
                  <Feather name="chevron-down" size={18} color={activeTheme.muted} style={styles.rowChevronIcon} />
                </Pressable>

                <View style={styles.swapLegValueRow}>
                  <Text style={[styles.swapLegQuote, !swapQuote ? styles.swapLegQuotePending : null]}>
                    {swapQuote ? quoteOutputValue : selectedSwapOutputAsset?.symbol ? `0 ${selectedSwapOutputAsset.symbol}` : '0'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.swapQuickRatios}>
            {swapRatioOptions.map((ratio) => {
              const disabled = availableInputAmount <= 0 || swapQuoteLoading || swapExecuteLoading;
              return (
                <Pressable
                  key={ratio}
                  style={[styles.swapRatioChip, disabled ? styles.swapRatioChipDisabled : null]}
                  disabled={disabled}
                  accessibilityRole="button" accessibilityLabel={ratio === 1 ? 'Use maximum swap amount after fees' : `Use ${Math.round(ratio * 100)}% of balance`} onPress={() => void setSwapAmountByRatio(ratio)}
                >
                  <Text style={[styles.swapRatioChipText, disabled ? styles.swapRatioChipTextDisabled : null]}>
                    {ratio === 1 ? 'Max' : `${Math.round(ratio * 100)}%`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.swapSettingsRow}>
            <View style={styles.swapSlippageChip}>
              <Text style={styles.swapSlippageLabel}>Slippage</Text>
              <Text style={styles.swapSlippageValue}>{swapQuote?.slippageBps ?? MOBILE_SWAP_SLIPPAGE_BPS} bps</Text>
            </View>
          </View>

          {swapError ? (
            <View style={styles.inlineErrorCard}>
              <Text style={styles.errorText}>{redactRpcDetails(swapError)}</Text>
            </View>
          ) : null}

          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={swapQuoteLoading || swapExecuteLoading || !selectedSwapInputAsset || !selectedSwapOutputAsset}
            onPress={() => void handleGetSwapQuote()}
          >
            {swapQuoteLoading ? 'Fetching routes...' : 'Get routes'}
          </PaperButton>
        </View>

        {swapQuote ? (
          <View style={[styles.sectionCard, styles.formCard]}>
            <Text style={styles.sectionTitle}>Quote</Text>
            <Text style={styles.sectionHint}>Pick the route you want Grape to execute.</Text>
            {swapQuote.routes.length > 1 ? (
              <View style={styles.swapRoutePicker}>
                {swapQuote.routes.map((route) => {
                  const active = route.id === (swapSelectedRouteId ?? swapQuote.selectedRouteId);
                  return (
                    <Pressable
                      key={route.id}
                      style={[styles.swapRouteOption, active ? styles.swapRouteOptionActive : null]}
                      onPress={() => setSwapSelectedRouteId(route.id)}
                    >
                      <View style={styles.swapRouteOptionCopy}>
                        <Text style={styles.swapRouteOptionTitle}>{route.label}</Text>
                        <Text style={styles.swapRouteOptionSubtitle}>
                          {route.routeLabels.length > 0 ? route.routeLabels.join(' -> ') : 'Jupiter route'}
                        </Text>
                      </View>
                      <View style={styles.swapRouteOptionMeta}>
                        <Text style={styles.swapRouteOptionValue}>{route.outputAmountUi}</Text>
                        <Text style={styles.swapRouteOptionImpact}>{route.priceImpactPct ?? 'Impact n/a'}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <View style={styles.swapSummaryCard}>
              <View style={styles.swapSummaryRow}>
                <Text style={styles.swapSummaryLabel}>Estimated output</Text>
                <Text style={styles.swapSummaryValue}>{quoteOutputValue}</Text>
              </View>
              <View style={styles.swapSummaryRow}>
                <Text style={styles.swapSummaryLabel}>Slippage</Text>
                <Text style={styles.swapSummaryValue}>{swapQuote.slippageBps} bps</Text>
              </View>
              <View style={styles.swapSummaryRow}>
                <Text style={styles.swapSummaryLabel}>Price impact</Text>
                <Text style={styles.swapSummaryValue}>{activeSwapRoute?.priceImpactPct ?? 'Unavailable'}</Text>
              </View>
              <View style={styles.swapSummaryRow}>
                <Text style={styles.swapSummaryLabel}>Route</Text>
                <Text style={styles.swapSummaryValue}>
                  {activeSwapRoute?.routeLabels.length ? activeSwapRoute.routeLabels.join(' -> ') : 'Jupiter route'}
                </Text>
              </View>
            </View>
            <PaperButton
              mode="contained"
              style={styles.paperPrimaryButton}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={swapExecuteLoading}
              onPress={() => void handleExecuteSwap()}
            >
              {swapExecuteLoading ? 'Submitting swap...' : `Review swap ${selectedSwapInputAsset?.symbol ?? ''}`}
            </PaperButton>
          </View>
        ) : null}
      </View>
    );
  }

  function renderRebalanceTab() {
    const stableCurrentValue = (rebalanceStableAsset.amountUi ?? 0) * getMobileAssetPriceUsd(rebalanceStableAsset);
    return (
      <View style={styles.stack}>
        <View style={styles.sectionCard}>
          <Pressable style={styles.detailBackRow} onPress={() => setRebalanceScreenVisible(false)}>
            <Feather name="chevron-left" size={18} color={activeTheme.text} />
            <Text style={styles.detailBackText}>Back to wallet</Text>
          </Pressable>
          <View style={styles.rebalanceMobileTitleRow}>
            <Text style={styles.sectionTitle}>Portfolio rebalancer</Text>
            <Text style={styles.rebalanceExperimentalBadge}>EXPERIMENTAL</Text>
          </View>
          <Text style={styles.sectionHint}>Set a target percentage for each asset. Overweight positions are sold through USDC before underweight positions are purchased.</Text>
        </View>

        <View style={[styles.sectionCard, styles.formCard]}>
          <View style={styles.rebalanceMobileSummary}>
            <View>
              <Text style={styles.swapSummaryLabel}>USDC settlement</Text>
              <Text style={styles.rebalanceMobileValue}>${stableCurrentValue.toFixed(2)}</Text>
            </View>
            <View style={styles.rebalanceMobileTotal}>
              <Text style={styles.swapSummaryLabel}>Target total</Text>
              <Text style={[styles.rebalanceMobileValue, Math.abs(rebalanceWeightTotal - 100) > 0.01 ? styles.rebalanceMobileWarning : null]}>
                {rebalanceWeightTotal.toFixed(2)}%
              </Text>
            </View>
          </View>
          <PaperTextInput
            value={rebalanceAssetSearch}
            onChangeText={setRebalanceAssetSearch}
            placeholder={swapDiscoveryLoading ? 'Searching Jupiter...' : 'Search token, stock, or paste mint'}
            mode="outlined"
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={styles.rebalanceMobileActions}>
            <Text style={styles.sectionHint}>{rebalanceSelectedMints.size + 1} assets including USDC</Text>
            <PaperButton
              mode="outlined"
              textColor={activeTheme.text}
              disabled={rebalanceExecuting}
              onPress={() => setRebalanceWeights(makeEqualRebalanceWeights(rebalanceSelectedMints))}
            >
              Equalize
            </PaperButton>
          </View>

          <View style={[styles.rebalanceMobileAssetRow, styles.rebalanceMobileAssetRowActive]}>
            <Feather name="check" size={18} color={activeTheme.mint} />
            <View style={styles.rebalanceMobileAssetCopy}>
              <Text style={styles.assetName}>USDC</Text>
              <Text style={styles.assetMeta}>Settlement · ${stableCurrentValue.toFixed(2)} current</Text>
            </View>
            <View style={styles.rebalanceMobileWeightField}>
              <TextInput
                value={rebalanceWeights[MOBILE_REBALANCE_STABLE_MINT] ?? ''}
                onChangeText={(value) => {
                  setRebalanceWeights((current) => ({ ...current, [MOBILE_REBALANCE_STABLE_MINT]: value.replace(/[^0-9.]/g, '').slice(0, 6) }));
                  setRebalancePlan([]);
                }}
                keyboardType="decimal-pad"
                style={styles.rebalanceMobileWeightInput}
              />
              <Text style={styles.rebalanceMobilePercent}>%</Text>
            </View>
          </View>

          {filteredRebalanceAssets.slice(0, 30).map((asset) => {
            const mint = asset.address!;
            const selected = rebalanceSelectedMints.has(mint);
            const currentValue = (asset.amountUi ?? 0) * getMobileAssetPriceUsd(asset);
            return (
              <View key={mint} style={[styles.rebalanceMobileAssetRow, selected ? styles.rebalanceMobileAssetRowActive : null]}>
                <Pressable
                  style={[styles.rebalanceMobileCheck, selected ? styles.rebalanceMobileCheckActive : null]}
                  disabled={rebalanceExecuting}
                  onPress={() => {
                    const next = new Set(rebalanceSelectedMints);
                    if (selected) next.delete(mint); else next.add(mint);
                    applyMobileRebalanceSelection(next);
                  }}
                >
                  {selected ? <Feather name="check" size={15} color={activeTheme.primaryButtonText} /> : null}
                </Pressable>
                <View style={styles.rebalanceMobileAssetCopy}>
                  <Text style={styles.assetName}>{asset.symbol}</Text>
                  <Text style={styles.assetMeta}>
                    {asset.assetClass === 'stock' ? 'Tokenized stock' : 'Crypto'} · ${currentValue.toFixed(2)} current
                  </Text>
                </View>
                {selected ? (
                  <View style={styles.rebalanceMobileWeightField}>
                    <TextInput
                      value={rebalanceWeights[mint] ?? ''}
                      onChangeText={(value) => {
                        setRebalanceWeights((current) => ({ ...current, [mint]: value.replace(/[^0-9.]/g, '').slice(0, 6) }));
                        setRebalancePlan([]);
                      }}
                      keyboardType="decimal-pad"
                      style={styles.rebalanceMobileWeightInput}
                    />
                    <Text style={styles.rebalanceMobilePercent}>%</Text>
                  </View>
                ) : <Text style={styles.rebalanceMobileAdd}>Add</Text>}
              </View>
            );
          })}

          <Text style={styles.swapStockDisclosure}>Tokenized stocks provide economic exposure without shareholder voting rights. Eligibility varies by jurisdiction.</Text>
          {rebalanceError ? <View style={styles.inlineErrorCard}><Text style={styles.errorText}>{redactRpcDetails(rebalanceError)}</Text></View> : null}
          {rebalanceProgress ? <Text style={styles.sectionHint}>{rebalanceProgress}</Text> : null}
          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={rebalanceExecuting || Math.abs(rebalanceWeightTotal - 100) > 0.01}
            onPress={buildMobileRebalancePlan}
          >
            Preview rebalance
          </PaperButton>
        </View>

        {rebalancePlan.length > 0 ? (
          <View style={[styles.sectionCard, styles.formCard]}>
            <Text style={styles.sectionTitle}>Proposed swaps · {rebalancePlan.length}</Text>
            <Text style={styles.sectionHint}>Each swap is a separate on-chain transaction. Execution stops if a quote or signature fails.</Text>
            {rebalancePlan.map((leg, index) => (
              <View key={leg.id} style={styles.rebalanceMobileLeg}>
                <View style={styles.rebalanceMobileLegIndex}><Text style={styles.rebalanceMobileLegIndexText}>{index + 1}</Text></View>
                <View style={styles.rebalanceMobileAssetCopy}>
                  <Text style={styles.assetName}>{leg.side === 'sell' ? 'Sell' : 'Buy'} {leg.asset.symbol}</Text>
                  <Text style={styles.assetMeta}>{leg.amount} {leg.inputAsset.symbol} · about ${leg.valueUsd.toFixed(2)}</Text>
                  <Text style={styles.rebalanceMobileReason}>{leg.reason}</Text>
                </View>
              </View>
            ))}
            <PaperButton
              mode="contained"
              style={styles.paperPrimaryButton}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={rebalanceExecuting}
              onPress={() => void executeMobileRebalance()}
            >
              {rebalanceExecuting ? 'Rebalancing...' : `Execute ${rebalancePlan.length} swaps`}
            </PaperButton>
          </View>
        ) : null}
      </View>
    );
  }

  function renderBridgeTab() {
    const bridgeNativeAsset = assets.find((asset) => asset.tokenType === 'native' && asset.chain === selectedWallet?.chain) ?? null;
    const bridgeUsdcAsset = selectedWallet ? assets.find(asset => asset.chain === selectedWallet.chain && (selectedWallet.chain === 'solana' ? asset.address === BRIDGE_USDC_ADDRESS.solana : asset.address?.toLowerCase() === BRIDGE_USDC_ADDRESS[selectedWallet.chain]?.toLowerCase())) : undefined;
    if (
      bridgeToChain === 'zcash' &&
      bridgeZcashReview &&
      selectedWallet &&
      bridgeRecipientValid &&
      bridgeNativeAsset &&
      process.env.EXPO_PUBLIC_HOUDINI_API_URL?.trim()
    ) {
      const source = {
        id: bridgeNativeAsset.id,
        chain: bridgeNativeAsset.chain,
        symbol: bridgeNativeAsset.symbol,
        address: bridgeNativeAsset.address,
        native: true
      };
      return (
        <View style={styles.sectionCard}>
          <HoudiniSwapPanel
            endpoint={process.env.EXPO_PUBLIC_HOUDINI_API_URL.trim()}
            owner={selectedWallet.address}
            assets={[source]}
            color={activeTheme.text}
            muted={activeTheme.muted}
            border={activeTheme.panelBorder}
            bridge={{ asset: source, recipient: bridgeRecipient, toSymbol: 'ZEC', toChain: 'zcash' }}
            onBack={() => {
              setBridgeZcashReview(false);
            }}
            onFund={(asset, entry) => {
              openSendScreen(asset.id);
              setSendRecipient(entry.order.depositAddress);
              setSendAmount(depositAmount(entry));
              setHoudiniDeposit({ entry, assetId: asset.id, owner: selectedWallet.address });
            }}
          />
        </View>
      );
    }
    const routeOptions = (bridgeQuote?.routes ?? []).map((route) => ({
      id: route.id,
      label: route.label,
      meta: `${route.toAmountUi} ${route.toSymbol}`.trim(),
      helper: route.routeLabels.length > 0 ? route.routeLabels.join(' · ') : route.feeUsd ? `${route.feeUsd} fee` : undefined
    }));

    return (
      <View style={styles.stack}>
        <View style={styles.sectionCard}>
          <Pressable style={styles.detailBackRow} onPress={() => setBridgeScreenVisible(false)}>
            <Feather name="chevron-left" size={18} color={activeTheme.text} />
            <Text style={styles.detailBackText}>Back to wallet</Text>
          </Pressable>
          <Text style={styles.sectionTitle}>Bridge</Text>
          <Text style={styles.sectionHint}>Bridge to your own wallet or any recipient on another supported chain.</Text>
          {selectedWallet && BRIDGE_USDC_ADDRESS[selectedWallet.chain] ? <SegmentedButtons value={bridgeAsset} onValueChange={value => { bridgeRequestRef.current += 1; setBridgeAsset(value as BridgeAsset); setBridgeAmount(''); setBridgeQuote(null); }} buttons={[{ value: 'native', label: bridgeToken(selectedWallet.chain).symbol }, { value: 'USDC', label: 'USDC → USDC' }]} style={styles.paperSegments} /> : null}
          {bridgeAsset === 'USDC' ? <Text style={styles.sectionHint}>Available: {walletState.privacyMode ? '•••• USDC' : bridgeUsdcAsset?.amountLabel ?? '0 USDC'}. Receive Circle-issued USDC on the destination chain. Keep {selectedWallet ? bridgeToken(selectedWallet.chain).symbol : 'native coins'} for network fees.</Text> : null}
        </View>

        <View style={[styles.sectionCard, styles.formCard]}>
          <Text style={styles.sectionTitle}>Destination chain</Text>
          <SegmentedButtons
            value={bridgeToChain}
            onValueChange={(value) => {
              setBridgeToChain(value as MobileWalletState['selectedChain']);
              setBridgeQuote(null);
              setBridgeSelectedRouteId(null);
              setBridgeError(null);
            }}
            buttons={bridgeDestinationChains.map((chain) => ({ value: chain, label: chainMeta(chain).short }))}
            style={styles.paperSegments}
            density="small"
          />

          <Text style={styles.sectionTitle}>Destination wallet</Text>
          <PaperButton onPress={() => { setBridgeDestinationWalletId('external'); setBridgeQuote(null); }}>Use another wallet address</PaperButton>
          {bridgeUsesExternalAddress ? <PaperTextInput label="Recipient address" value={bridgeExternalAddress} onChangeText={(value) => { bridgeRequestRef.current += 1; setBridgeExternalAddress(value); setBridgeQuote(null); }} autoCapitalize="none" autoCorrect={false} mode="outlined" style={styles.paperInput} textColor={activeTheme.text} error={Boolean(bridgeExternalAddress.trim()) && !bridgeRecipientValid} /> : null}
          <View style={styles.stack}>
            {bridgeDestinationWallets.length === 0 ? (
              <Text style={styles.sectionHint}>Paste the recipient’s {chainMeta(bridgeToChain).label} address above.</Text>
            ) : (
              bridgeDestinationWallets.map((wallet) => {
                const active = wallet.id === selectedBridgeDestinationWallet?.id;
                return (
                  <Pressable
                    key={wallet.id}
                    style={[styles.walletRow, active ? styles.walletRowActive : null]}
                    onPress={() => {
                      setBridgeDestinationWalletId(wallet.id);
                      setBridgeQuote(null);
                      setBridgeSelectedRouteId(null);
                    }}
                  >
                    <View style={styles.walletCopy}>
                      <Text style={styles.walletName}>{wallet.name}</Text>
                      <Text style={styles.walletMeta}>{shortenAddress(wallet.address)}</Text>
                    </View>
                    {active ? <Feather name="check" size={18} color={activeTheme.text} style={styles.rowCheckIcon} /> : null}
                  </Pressable>
                );
              })
            )}
          </View>

          <PaperTextInput
            value={bridgeAmount}
            onChangeText={value => setBridgeAmount(normalizeDecimalSeparator(value))}
            placeholder={selectedWallet ? `Amount in ${bridgeToken(selectedWallet.chain, bridgeAsset).symbol}` : 'Amount'}
            keyboardType="decimal-pad"
            mode="outlined"
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
          />
          {bridgeToChain !== 'zcash' ? <PaperButton accessibilityLabel="Use maximum bridge amount after fees" disabled={bridgeQuoteLoading || bridgeExecuteLoading || !bridgeRecipientValid} onPress={() => void setBridgeMaximum()}>{bridgeAsset === 'USDC' ? 'Max USDC' : 'Max after fees'}</PaperButton> : null}
          {bridgeError ? <Text style={styles.errorText}>{redactRpcDetails(bridgeError)}</Text> : null}
          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={bridgeQuoteLoading || bridgeExecuteLoading || !bridgeRecipientValid}
            onPress={() => bridgeToChain === 'zcash' ? setBridgeZcashReview(true) : void handleGetBridgeQuote()}
          >
            {bridgeQuoteLoading ? 'Fetching routes...' : bridgeToChain === 'zcash' ? 'Continue to Zcash quotes' : 'Get routes'}
          </PaperButton>
        </View>

        {bridgeQuote ? (
          <View style={[styles.sectionCard, styles.formCard]}>
            <Text style={styles.sectionTitle}>Routes</Text>
            <Text style={styles.sectionHint}>Pick the bridge route you want Grape to use.</Text>
            {renderRoutePicker(routeOptions, bridgeSelectedRouteId, setBridgeSelectedRouteId)}
            <PaperButton
              mode="contained"
              style={styles.paperPrimaryButton}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={bridgeExecuteLoading}
              onPress={() => void handleExecuteBridge()}
            >
              {bridgeExecuteLoading ? 'Submitting bridge...' : 'Review bridge'}
            </PaperButton>
          </View>
        ) : null}
      </View>
    );
  }

  function renderActivityRow(activity: MobileActivity) {
    const compact = isWide && nativeRoute === 'home';
    const statusLabel = activityStatusLabel(activity.status, activity.type);
    const glyphName =
      activity.type.includes('send') || activity.type.includes('transfer')
        ? 'arrow-top-right'
        : activity.type.includes('swap')
          ? 'swap-horizontal'
          : activity.type.includes('stake')
            ? 'archive-arrow-up'
            : 'clock-outline';

    return (
      <Pressable key={activity.id} style={[styles.activityRow, compact && styles.tabletActivityRow]} accessibilityRole="button" accessibilityLabel={`${activity.title}, ${statusLabel}. View transaction details`} onPress={() => { setCopiedActivityId(false); setActivityDetailId(activity.signature || activity.id); }}>
        <View style={[styles.activityGlyph, compact && { width: 32, height: 32, borderRadius: 16 }]}>
          <MaterialCommunityIcons name={glyphName as never} size={20} color={activeTheme.text} />
        </View>
        <View style={[styles.activityCopy, { minWidth: 0 }]}>
          <Text numberOfLines={compact ? 1 : undefined} style={[styles.activityName, compact && { fontSize: 14 }]}>{activity.title}</Text>
          <Text style={styles.activityMeta}>{maskValue(activity.amountLabel, walletState.privacyMode)} · {activity.subtitle}</Text>
          <Text style={styles.activityMeta}>{formatActivityTime(activity.timestamp)}</Text>
        </View>
        <View style={[styles.activityStatus, compact && { paddingHorizontal: 6 }]}>
          <Text style={[styles.activityStatusText, compact && { fontSize: 10 }]}>{statusLabel}</Text>
        </View>
      </Pressable>
    );
  }

  function renderActivityTab() {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Activity</Text>
          <Text style={styles.sectionHint}>{filteredActivity.length} item{filteredActivity.length === 1 ? '' : 's'}</Text>
        </View>
        {submissionNotice ? (
          <View style={styles.sectionCard} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <Text style={styles.sectionTitle}>Transaction submitted</Text>
            <Text style={styles.sectionHint}>{submissionNotice}</Text>
            <PaperButton compact onPress={() => setSubmissionNotice(null)}>Dismiss</PaperButton>
          </View>
        ) : null}
        <View style={styles.stack}>
          {activityRefreshFailed ? (
            <View style={styles.sectionCard}>
              <Text accessibilityRole="alert" style={styles.sectionHint}>Couldn’t update activity. Recent transactions may be missing.</Text>
              <PaperButton onPress={() => setActivityRefreshNonce(value => value + 1)}>Try again</PaperButton>
            </View>
          ) : null}
          {filteredActivity.length === 0 && !activityRefreshFailed ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{activityLoading ? 'Updating activity' : 'No activity yet'}</Text>
              <Text style={styles.sectionHint}>
                {activityLoading
                  ? 'Loading recent activity...'
                  : 'Recent wallet activity will appear here once the chain index catches up.'}
              </Text>
            </View>
          ) : (
            filteredActivity.map(renderActivityRow)
          )}
        </View>
      </View>
    );
  }

  function renderSettingsTab() {
    const selectedThemeLabel = mobileThemes.find((theme) => theme.id === walletState.selectedTheme)?.label ?? 'Theme';
    const verificationTrackedCount = walletState.trackedVerificationSpaceIds.length;
    const reputationTrackedCount = walletState.trackedReputationSpaceIds.length;
    const governanceTrackedCount = walletState.trackedGovernanceDaoIds.length;
    const trustedAppsCount = walletState.trustedDappOrigins.length;
    const participatingDaoCount = totalGovernanceDaoCount;
    const toggleSettingsSection = (section: string) => {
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

    const renderSettingsSection = (key: string, title: string, summary: string, children: any) => {
      if (settingsCategoryForSection(key) !== activeSettingsCategory) return null;

      return (
        <View key={key} collapsable={false}
          ref={(node) => { settingsSectionRefs.current[key] = node; }}
          onLayout={() => {
            if (pendingManageSection.current !== key) return;
            requestAnimationFrame(() => {
              const target = settingsSectionRefs.current[key];
              const content = mainScreenContentRef.current;
              if (!target || !content || pendingManageSection.current !== key) return;
              target.measureLayout(content, (_x, y) => {
                if (pendingManageSection.current !== key) return;
                mainScrollRef.current?.scrollTo({ y: Math.max(0, y), animated: false });
                pendingManageSection.current = null;
              }, () => {});
            });
          }}>
          <MobileSettingsPanel title={title} summary={summary}>{children}</MobileSettingsPanel>
        </View>
      );
    };

    return (
      <NativeSettingsWorkspace active={activeSettingsCategory} onSelect={category => {
        pendingManageSection.current = null;
        setActiveSettingsCategory(category);
        if (category !== 'recovery') { setExportReveal(false); setExportPassword(''); }
        mainScrollRef.current?.scrollTo({ y: 0, animated: false });
      }} palette={activeTheme} version={APP_VERSION} reduceMotion={reduceMotion} activeScreen={nativeRoute === 'settings'} disabled={stackRemovalBlocked || exportLoading || deviceLinkLoading || solanaRpcSaving}>
      <SettingsPanelGrid>

        {renderSettingsSection(
          'appearance',
          'Theme & colors',
          selectedThemeLabel,
          <>
            <Text style={styles.sectionHint}>Match the same visual families and background graphics as the extension.</Text>
            <View style={styles.themeGrid}>
              {mobileThemes.map((theme) => {
                const selected = walletState.selectedTheme === theme.id;
                return (
                  <Pressable
                    key={theme.id}
                    style={[styles.themeChip, selected ? styles.themeChipActive : null]}
                    onPress={() => void handleSetTheme(theme.id)}
                  >
                    <Text style={[styles.themeChipText, selected ? styles.themeChipTextActive : null]}>{theme.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {walletState.selectedTheme === 'custom' ? (
              <View style={styles.customThemeEditor}>
                {CUSTOM_THEME_FIELDS.map((field) => {
                  const value = walletState.customTheme[field.key];
                  return (
                    <View key={field.key} style={styles.customThemeField}>
                      <View style={[styles.customThemeSwatch, { backgroundColor: isHexColor(value) ? value : 'transparent' }]} />
                      <PaperTextInput
                        value={value}
                        onChangeText={(nextValue) => void handleSetCustomThemeValue(field.key, nextValue)}
                        label={field.label}
                        mode="outlined"
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={7}
                        style={[styles.paperInput, styles.customThemeInput]}
                        contentStyle={styles.paperInputContent}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                    </View>
                  );
                })}
                <PaperButton mode="outlined" style={styles.paperSecondaryButton} onPress={() => void handleResetCustomTheme()}>
                  Reset custom theme
                </PaperButton>
              </View>
            ) : null}
          </>
        )}

        {renderSettingsSection(
          'network',
          'Network & RPC',
          solanaRpcInput.trim() ? 'Custom Solana RPC' : 'Default Solana RPC',
          <View style={styles.stack}>
            <Text style={styles.sectionHint}>
              Set the Solana mainnet endpoint used for balances, activity, transaction simulation, and submissions. Only use an RPC provider you trust.
            </Text>
            <PaperTextInput
              value={solanaRpcInput}
              onChangeText={(value) => {
                setSolanaRpcInput(value);
                setSolanaRpcStatus(null);
              }}
              label="Solana mainnet RPC URL"
              placeholder="Enter your custom RPC endpoint"
              secureTextEntry
              autoComplete="off"
              mode="outlined"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.paperInput}
              contentStyle={styles.paperInputContent}
              outlineStyle={styles.paperOutline}
              textColor={activeTheme.text}
            />
            {solanaRpcStatus ? <Text style={styles.sectionHint}>{redactRpcDetails(solanaRpcStatus)}</Text> : null}
            <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
              <PaperButton
                mode="contained"
                style={[styles.paperPrimaryButton, styles.walletToolButton]}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                loading={solanaRpcSaving}
                disabled={solanaRpcSaving || !solanaRpcInput.trim()}
                onPress={() => void handleSaveSolanaRpc()}
              >
                Test & save
              </PaperButton>
              <PaperButton
                mode="outlined"
                style={[styles.paperSecondaryButton, styles.walletToolButton]}
                disabled={solanaRpcSaving || !solanaRpcInput.trim()}
                onPress={() => void handleResetSolanaRpc()}
              >
                Use default
              </PaperButton>
            </View>
          </View>
        )}

        {renderSettingsSection(
          'privacy',
          'Balance visibility',
          'Control what appears in your portfolio.',
          <>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>Privacy mode</Text>
                <Text style={styles.sectionHint}>Hide balances and wallet values on screen.</Text>
              </View>
              <Switch
                value={walletState.privacyMode}
                onValueChange={(value) => void handleSetPrivacyMode(value)}
                trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
                thumbColor={walletState.privacyMode ? '#f7f2ff' : '#d0c0df'}
              />
            </View>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>Hide zero balances</Text>
                <Text style={styles.sectionHint}>Remove empty token accounts from the holdings list.</Text>
              </View>
              <Switch
                value={walletState.hideZeroBalances}
                onValueChange={(value) => void handleSetHideZeroBalances(value)}
                trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
                thumbColor={walletState.hideZeroBalances ? '#f7f2ff' : '#d0c0df'}
              />
            </View>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>Hide low-value tokens</Text>
                <Text style={styles.sectionHint}>Hide tokens worth less than 0.10 USDC, including tokens without reliable pricing. Native assets remain visible.</Text>
              </View>
              <Switch
                value={walletState.hideLowValueTokens}
                onValueChange={(value) => void handleSetHideLowValueTokens(value)}
                trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
                thumbColor={walletState.hideLowValueTokens ? '#f7f2ff' : '#d0c0df'}
              />
            </View>
          </>
        )}

        {renderSettingsSection(
          'haptics',
          'Feedback',
          'Touch and motion preferences.',
          <>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}><Text style={styles.settingsTitle}>Haptic feedback</Text><Text style={styles.sectionHint}>Subtle feedback when selecting wallets, networks and assets.</Text></View>
              <Switch accessibilityLabel="Haptic feedback" value={walletState.hapticsEnabled !== false} onValueChange={(value) => { void saveState({ ...latestWalletState.current, hapticsEnabled: value }).catch(() => setError('Unable to save haptic preference.')); }} trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }} />
            </View>
            <View style={styles.settingsRow}><View style={styles.settingsCopy}><Text style={styles.settingsTitle}>Reduce motion</Text><Text style={styles.sectionHint}>Grape follows your device accessibility setting.</Text></View><Text style={styles.settingsMono}>{reduceMotion ? 'On' : 'Off'}</Text></View>
          </>
        )}

        {selectedWallet?.chain === 'solana' && selectedWallet.source !== 'ledger' ? renderSettingsSection(
          'private-balances',
          'Private balances',
          'Encrypted SOL balances through Helius Privacy Rings.',
          <>
            <View style={styles.stack}>
              <View style={styles.settingsRow}><View style={styles.settingsCopy}><Text style={styles.settingsTitle}>Private balances</Text><Text style={styles.sectionHint}>Hold and send SOL with Helius Privacy Rings. Opt in for this installation.</Text></View><Switch accessibilityLabel="Enable private balances" value={walletState.privateBalanceAddonEnabled === true} onValueChange={value => { void saveState({ ...latestWalletState.current, privateBalanceAddonEnabled: value }); }} trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }} /></View>
              <NativePrivateBalanceGuide palette={activeTheme} />
              {walletState.privateBalanceAddonEnabled ? <View style={styles.settingsRow}><View style={styles.settingsCopy}><Text style={styles.settingsTitle}>Show for this wallet</Text><Text style={styles.sectionHint}>Hiding does not move funds, close setup, or refund rent.</Text></View><Switch accessibilityLabel="Show private balance for this wallet" value={!walletState.hiddenPrivateBalances?.includes(privateWalletKey(selectedWallet))} onValueChange={visible => {
                const hidden = new Set(latestWalletState.current.hiddenPrivateBalances ?? []); const key = privateWalletKey(selectedWallet); if (visible) hidden.delete(key); else hidden.add(key);
                void saveState({ ...latestWalletState.current, hiddenPrivateBalances: [...hidden] });
              }} trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }} /></View> : null}
            </View>
          </>
        ) : null}

        {selectedWallet?.chain === 'solana' ? renderSettingsSection(
          'rebalancer',
          'Experimental rebalancer',
          'Optional portfolio tools through Jupiter.',
          <>
            {selectedWallet?.chain === 'solana' ? (
              <View style={styles.stack}>
                <View style={styles.settingsRow}>
                  <View style={styles.settingsCopy}>
                    <Text style={styles.settingsTitle}>Experimental rebalancer</Text>
                    <Text style={styles.sectionHint}>Opt in to multi-transaction portfolio rebalancing through Jupiter.</Text>
                  </View>
                  <Switch
                    value={walletState.rebalanceAddonEnabled}
                    onValueChange={(value) => {
                      if (value) {
                        setRebalanceRiskAccepted(false);
                        setRebalanceEnablePrompt(true);
                      } else {
                        void handleSetRebalanceAddonEnabled(false);
                      }
                    }}
                    trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
                    thumbColor={walletState.rebalanceAddonEnabled ? '#f7f2ff' : '#d0c0df'}
                  />
                </View>
                {rebalanceEnablePrompt && !walletState.rebalanceAddonEnabled ? (
                  <View style={styles.inlineErrorCard}>
                    <Text style={styles.settingsTitle}>Understand the risks before enabling</Text>
                    <Text style={styles.sectionHint}>• Each swap is an independent on-chain transaction.</Text>
                    <Text style={styles.sectionHint}>• Earlier swaps remain final if a later quote, signature, or transaction fails.</Text>
                    <Text style={styles.sectionHint}>• Prices, routes, slippage, fees, and liquidity can change during execution.</Text>
                    <Text style={styles.sectionHint}>• Tokenized assets may have issuer, custody, transfer, and jurisdiction restrictions.</Text>
                    <View style={styles.settingsRow}>
                      <Checkbox
                        status={rebalanceRiskAccepted ? 'checked' : 'unchecked'}
                        onPress={() => setRebalanceRiskAccepted((accepted) => !accepted)}
                        color={activeTheme.primaryButton}
                      />
                      <Pressable
                        style={styles.settingsCopy}
                        onPress={() => setRebalanceRiskAccepted((accepted) => !accepted)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: rebalanceRiskAccepted }}
                      >
                        <Text style={styles.sectionHint}>I understand that execution is non-atomic and may stop after partial completion.</Text>
                      </Pressable>
                    </View>
                    <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
                      <PaperButton
                        mode="contained"
                        disabled={!rebalanceRiskAccepted}
                        style={[styles.paperPrimaryButton, styles.walletToolButton]}
                        buttonColor={activeTheme.primaryButton}
                        textColor={activeTheme.primaryButtonText}
                        onPress={() => void handleSetRebalanceAddonEnabled(true)}
                      >
                        Enable rebalancer
                      </PaperButton>
                      <PaperButton
                        mode="outlined"
                        style={[styles.paperSecondaryButton, styles.walletToolButton]}
                        onPress={() => {
                          setRebalanceEnablePrompt(false);
                          setRebalanceRiskAccepted(false);
                        }}
                      >
                        Cancel
                      </PaperButton>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {selectedWallet?.chain !== 'solana' ? renderSettingsSection(
          'addons-unavailable',
          'Solana add-ons',
          'Choose a Solana wallet to manage optional tools.',
          <>
            <Text style={styles.sectionHint}>Private balances and the rebalancer are available for supported Solana wallets.</Text>
          </>
        ) : null}

        {renderSettingsSection(
          'unlock',
          'Biometric unlock',
          'Use your device to unlock the wallet.',
          <>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>Biometric unlock</Text>
                <Text style={styles.sectionHint}>
                  {biometricAvailable
                    ? `Unlock the wallet with your device biometric instead of entering your ${walletCredentialLabel}.`
                    : 'Biometric unlock is not available on this device.'}
                </Text>
              </View>
              <Switch
                value={walletState.biometricEnabled}
                onValueChange={(value) => void handleSetBiometricEnabled(value)}
                disabled={!biometricAvailable}
                trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
                thumbColor={walletState.biometricEnabled ? '#f7f2ff' : '#d0c0df'}
              />
            </View>
          </>
        )}

        {renderSettingsSection(
          'signing',
          'App approvals',
          'Choose how Discover requests signatures.',
          <>
            <View style={styles.stack}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>dApp signing mode</Text>
                <Text style={styles.sectionHint}>
                  Strict mode re-verifies each Discover signature or transaction. Non-strict mode uses the unlocked session until you lock the app again.
                </Text>
              </View>
              <View style={[styles.dappModeGrid, fontScale > 1.3 && { flexDirection: 'column' }]}>
                {[
                  {
                    id: 'strict' as const,
                    title: 'Strict',
                    detail: 'Verify each dApp signature or transaction.'
                  },
                  {
                    id: 'non-strict' as const,
                    title: 'Non-strict',
                    detail: 'Keep signing from the unlocked session.'
                  }
                ].map((mode) => {
                  const active = walletState.dappApprovalMode === mode.id;
                  return (
                    <Pressable
                      key={mode.id}
                      style={[styles.dappModeCard, active ? styles.dappModeCardActive : null]}
                      onPress={() => void handleSetDappApprovalMode(mode.id)}
                    >
                      <Text style={[styles.dappModeTitle, active ? styles.dappModeTitleActive : null]}>{mode.title}</Text>
                      <Text style={[styles.dappModeDetail, active ? styles.dappModeDetailActive : null]}>{mode.detail}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        )}

        {renderSettingsSection(
          'adapter',
          'Mobile Wallet Adapter',
          'Native Android dApp connections.',
          <>
            <View style={styles.settingsRow}>
              <View style={styles.settingsCopy}>
                <Text style={styles.settingsTitle}>Solana Mobile Wallet Adapter</Text>
                <Text style={styles.sectionHint}>Native Saga, Seeker, and compatible Android dApps can open Grape for connection and signing approvals.</Text>
              </View>
              <Text style={styles.settingsMono}>{Platform.OS === 'android' ? 'Enabled' : 'Android only'}</Text>
            </View>
          </>
        )}

        {renderSettingsSection(
          'current-wallet',
          'Current wallet',
          `${selectedWallet?.name ?? '--'} • ${selectedChainMeta.label}`,
          <View style={styles.settingsRow}><Text numberOfLines={1} style={[styles.settingsTitle, { flex: 1, minWidth: 0 }]}>{selectedWallet?.name ?? '--'}</Text><Text selectable style={styles.settingsMono}>{selectedWallet ? shortenAddress(selectedWallet.address) : '--'}</Text></View>
        )}


        {renderSettingsSection(
          'backup',
          'Backup & export',
          exportedPrivateKey && exportVerifiedWalletId === selectedWallet?.id ? 'Verified for export' : 'Private key export',
          <>
            <Text style={styles.sectionHint}>
              Export the current wallet private key only if you have a secure destination. A successful passkey, {walletCredentialLabel}, or biometric check reveals it immediately.
            </Text>
          {walletState.passkeyWallet ? (
            <Text style={styles.sectionHint}>This wallet set uses a deterministic passkey instead of a user-entered app secret on this device.</Text>
          ) : (
            <PaperTextInput
              value={exportPassword}
              onChangeText={setExportPassword}
              placeholder={walletCredentialTitle}
              secureTextEntry
              mode="outlined"
              style={styles.paperInput}
              contentStyle={styles.paperInputContent}
              outlineStyle={styles.paperOutline}
              textColor={activeTheme.text}
              keyboardType={walletState.credentialKind === 'passcode' ? 'number-pad' : 'default'}
              maxLength={walletState.credentialKind === 'passcode' ? MOBILE_WALLET_PASSCODE_LENGTH : undefined}
              right={
                walletState.biometricEnabled && biometricAvailable ? (
                  <PaperTextInput.Icon
                    icon="fingerprint"
                    onPress={() => void handleBiometricVerifyExport()}
                    disabled={exportLoading || biometricLoading || !selectedWallet}
                    forceTextInputFocus={false}
                  />
                ) : undefined
              }
            />
          )}
          <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
            <PaperButton
              mode="contained"
              style={[styles.paperPrimaryButton, styles.walletToolButton]}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={exportLoading || !selectedWallet || (walletState.passkeyWallet ? !passkeyAvailable : !exportPassword.trim())}
              onPress={() => void (walletState.passkeyWallet ? handleVerifyExportWithPasskey() : handleVerifyExportPassword())}
            >
              {exportLoading ? 'Checking...' : walletState.passkeyWallet ? 'Reveal with passkey' : `Reveal with ${walletCredentialLabel}`}
            </PaperButton>
            {walletState.passkeyWallet && walletState.biometricEnabled && biometricAvailable ? (
              <PaperButton
                mode="outlined"
                style={[styles.paperSecondaryButton, styles.walletToolButton]}
                disabled={exportLoading || biometricLoading || !selectedWallet}
                onPress={() => void handleBiometricVerifyExport()}
              >
                Verify with device
              </PaperButton>
            ) : null}
            <PaperButton
              mode="outlined"
              style={[styles.paperSecondaryButton, styles.walletToolButton]}
              disabled={!exportedPrivateKey || exportVerifiedWalletId !== selectedWallet?.id}
              onPress={() => {
                setExportReveal((value) => !value);
                setCopiedPrivateKey(false);
              }}
            >
              {exportReveal ? 'Hide key' : 'Show key'}
            </PaperButton>
            <PaperButton
              mode="outlined"
              style={[styles.paperSecondaryButton, styles.walletToolButton]}
              disabled={!exportedPrivateKey || !exportReveal || exportVerifiedWalletId !== selectedWallet?.id}
              icon={copiedPrivateKey ? 'check' : 'content-copy'}
              onPress={() => void handleCopyPrivateKey()}
            >
              {copiedPrivateKey ? 'Copied' : 'Copy key'}
            </PaperButton>
          </View>
          <View style={styles.exportSecretCard}>
            <Text style={styles.exportSecretLabel}>Private key</Text>
            <Text style={styles.settingsMono}>
              {exportedPrivateKey && exportReveal && exportVerifiedWalletId === selectedWallet?.id
                ? exportedPrivateKey
                : '••••••••••••••••••••••••••••••••'}
            </Text>
          </View>
          </>
        )}

        {renderSettingsSection(
          'link-device',
          'Link new device',
          deviceLinkSession ? `Active link • expires ${new Date(deviceLinkSession.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'No active device link',
          <>
            <Text style={styles.sectionHint}>
              Create a short-lived restore QR for another Grape device. The QR payload is encrypted, and the pairing code is required to unlock it.
            </Text>
          <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
            <PaperButton
              mode="contained"
              style={[styles.paperPrimaryButton, styles.walletToolButton]}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
              disabled={deviceLinkLoading || !selectedWallet || (walletState.passkeyWallet ? !passkeyAvailable : !exportPassword.trim())}
              onPress={() => void (walletState.passkeyWallet ? handleCreateDeviceLinkWithPasskey() : handleCreateDeviceLinkWithPassword())}
            >
              {deviceLinkLoading ? 'Creating...' : walletState.passkeyWallet ? 'Link with passkey' : `Link with ${walletCredentialLabel}`}
            </PaperButton>
            {walletState.biometricEnabled && biometricAvailable ? (
              <PaperButton
                mode="outlined"
                style={[styles.paperSecondaryButton, styles.walletToolButton]}
                disabled={deviceLinkLoading || biometricLoading || !selectedWallet}
                onPress={() => void handleCreateDeviceLinkWithBiometric()}
              >
                Verify with device
              </PaperButton>
            ) : null}
          </View>
          {deviceLinkSession ? (
            <View style={styles.stack}>
              <SettingsQrFrame>{size => <QRCode value={deviceLinkSession.qrPayload} size={size} color="#101114" backgroundColor="#ffffff" />}</SettingsQrFrame>
              <View style={styles.exportSecretCard}>
                <Text style={styles.exportSecretLabel}>Pairing code</Text>
                <Text style={styles.settingsMono}>{deviceLinkSession.pairingCode}</Text>
              </View>
              <Text style={styles.sectionHint}>Expires {new Date(deviceLinkSession.expiresAt).toLocaleString()}</Text>
              <PaperButton
                mode="outlined"
                style={styles.paperSecondaryButton}
                onPress={() => void handleShareDeviceLink()}
              >
                Share restore payload
              </PaperButton>
            </View>
          ) : null}
          </>
        )}

        {renderSettingsSection(
          'trusted-apps',
          'Trusted apps',
          `${walletState.autoConnectEnabled ? 'Auto-connect on' : 'Auto-connect off'} • ${
            trustedAppsCount > 0 ? `${trustedAppsCount} trusted` : 'No trusted apps'
          }`,
          <>
            <Text style={styles.sectionHint}>
              Grape Discover remembers sites you approved for connection. Remove any site to force a new connect prompt.
            </Text>
          <View style={styles.settingsRow}>
            <View style={styles.settingsCopy}>
              <Text style={styles.settingsTitle}>Auto-connect trusted apps</Text>
              <Text style={styles.sectionHint}>Reconnect approved sites automatically during future Discover sessions.</Text>
            </View>
            <Switch
              value={walletState.autoConnectEnabled}
              onValueChange={(value) => void handleSetAutoConnectEnabled(value)}
              trackColor={{ true: activeTheme.primaryButton, false: 'rgba(255,255,255,0.16)' }}
              thumbColor={walletState.autoConnectEnabled ? '#f7f2ff' : '#d0c0df'}
            />
          </View>
          {walletState.trustedDappOrigins.length === 0 ? (
            <Text style={styles.sectionHint}>No trusted apps yet.</Text>
          ) : (
            <View style={styles.stack}>
              <PaperButton
                mode="outlined"
                textColor={activeTheme.danger}
                style={styles.paperDangerButton}
                onPress={forgetAllTrustedDappOrigins}
              >
                Revoke all trusted apps
              </PaperButton>
              {walletState.trustedDappOrigins.map((origin) => (
                <View key={origin} style={styles.discoverTrustedOriginRow}>
                  <Text style={styles.discoverTrustedOriginText}>{origin}</Text>
                  <PaperButton
                    mode="outlined"
                    style={styles.paperSecondaryButton}
                    onPress={() => void forgetTrustedDappOrigin(origin)}
                  >
                    Remove
                  </PaperButton>
                </View>
              ))}
            </View>
          )}
          </>
        )}


        {renderSettingsSection(
          'verification',
          'Verification Spaces',
          verificationLoading
            ? 'Loading verification...'
            : verifiedIdentityCount > 0
              ? `${verifiedIdentityCount} verified`
              : verificationTrackedCount > 0
                ? `${verificationTrackedCount} tracked`
                : 'No spaces tracked',
          <>
            {renderCommunityIdentities()}
          <PaperTextInput
            value={verificationSpaceInput}
            onChangeText={setVerificationSpaceInput}
            placeholder="Add Solana verification DAO id"
            mode="outlined"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
          />
          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={verificationSaving || !verificationSpaceInput.trim()}
            onPress={() => void handleAddVerificationSpace()}
          >
            {verificationSaving ? 'Saving...' : 'Add verification space'}
          </PaperButton>
          {verificationError ? <Text style={styles.errorText}>{redactRpcDetails(verificationError)}</Text> : null}
          {walletState.trackedVerificationSpaceIds.length === 0 ? (
            <Text style={styles.sectionHint}>No verification spaces tracked yet.</Text>
          ) : (
            <View style={styles.stack}>
              {walletState.trackedVerificationSpaceIds.map((daoId) => (
                <View key={daoId} style={styles.reputationSpaceRow}>
                  <View style={styles.reputationSpaceCopy}>
                    <Text style={styles.reputationSpaceTitle}>{shortenAddress(daoId)}</Text>
                    <Text style={styles.reputationSpaceMono}>{daoId}</Text>
                  </View>
                  <View style={styles.reputationSpaceActions}>
                    <Pressable
                      style={styles.reputationOpenButton}
                      onPress={() => void openVerificationSpace(daoId)}
                    >
                      <Feather name="external-link" size={16} color={activeTheme.text} />
                    </Pressable>
                    <Pressable
                      style={styles.reputationRemoveButton}
                      onPress={() => void handleRemoveVerificationSpace(daoId)}
                    >
                      <Feather name="trash-2" size={16} color={activeTheme.danger} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
          </>
        )}

        {renderSettingsSection(
          'governance',
          'Governance DAOs',
          participatingDaoCount > 0 ? `${participatingDaoCount} participating • ${governanceTrackedCount} tracked` : governanceTrackedCount > 0 ? `${governanceTrackedCount} tracked` : 'No DAOs tracked',
          <>
            <Text style={styles.sectionHint}>
              Grape auto-detects the Solana DAOs this wallet participates in from governance membership records. You can also track extra realm ids here.
            </Text>
          {selectedWallet?.chain !== 'solana' ? (
            <Text style={styles.sectionHint}>Governance proposal tracking is currently supported for Solana wallets.</Text>
          ) : (
            <>
              <Text style={styles.settingsTitle}>Auto-detected</Text>
              {governance.discoveredDaos.length > 0 ? (
                <View style={styles.stack}>
                  {governance.discoveredDaos.map((daoId) => (
                    <View key={daoId} style={styles.reputationSpaceRow}>
                      <View style={styles.reputationSpaceCopy}>
                        <Text style={styles.reputationSpaceTitle}>{shortenAddress(daoId)}</Text>
                        <Text style={styles.reputationSpaceMono}>{daoId}</Text>
                      </View>
                      <View style={styles.activePill}>
                        <Text style={styles.activePillText}>Detected</Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.sectionHint}>No governance DAOs have been auto-detected for this wallet yet.</Text>
              )}

              <PaperTextInput
                value={governanceDaoInput}
                onChangeText={setGovernanceDaoInput}
                placeholder="Track an extra governance DAO realm id"
                mode="outlined"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.paperInput}
                contentStyle={styles.paperInputContent}
                outlineStyle={styles.paperOutline}
                textColor={activeTheme.text}
              />
              <PaperButton
                mode="contained"
                style={styles.paperPrimaryButton}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                disabled={governanceSaving || !governanceDaoInput.trim()}
                onPress={() => void handleAddGovernanceDao()}
              >
                {governanceSaving ? 'Saving...' : 'Add tracked DAO'}
              </PaperButton>
              {walletState.trackedGovernanceDaoIds.length > 0 ? (
                <View style={styles.stack}>
                  {walletState.trackedGovernanceDaoIds.map((daoId) => (
                    <View key={daoId} style={styles.reputationSpaceRow}>
                      <View style={styles.reputationSpaceCopy}>
                        <Text style={styles.reputationSpaceTitle}>{shortenAddress(daoId)}</Text>
                        <Text style={styles.reputationSpaceMono}>{daoId}</Text>
                      </View>
                      <Pressable
                        style={styles.reputationRemoveButton}
                        onPress={() => void handleRemoveGovernanceDao(daoId)}
                      >
                        <Feather name="trash-2" size={16} color={activeTheme.danger} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.sectionHint}>No extra governance DAOs are being tracked.</Text>
              )}
              {governanceError ? <Text style={styles.errorText}>{redactRpcDetails(governanceError)}</Text> : null}
            </>
          )}
          </>
        )}

        {renderSettingsSection(
          'reputation',
          'OG Reputation Spaces',
          reputation.spaces.length > 0
            ? `${totalLatestSeasonReputationPoints} latest season`
            : reputationTrackedCount > 0
              ? `${reputationTrackedCount} tracked`
              : 'No spaces tracked',
          <>
            <Text style={styles.sectionHint}>
              Track Solana OG reputation by adding DAO space ids here. Home will then show the current wallet’s effective and latest-season points per tracked space.
            </Text>
          <PaperButton
            mode="outlined"
            style={styles.paperSecondaryButton}
            textColor={activeTheme.text}
            onPress={() => void Linking.openURL(OG_REPUTATION_DISCOVERY_URL)}
          >
            Discover communities
          </PaperButton>
          {renderCommunityReputation()}
          <PaperTextInput
            value={reputationSpaceInput}
            onChangeText={setReputationSpaceInput}
            placeholder="Add Solana DAO space id"
            mode="outlined"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.paperInput}
            contentStyle={styles.paperInputContent}
            outlineStyle={styles.paperOutline}
            textColor={activeTheme.text}
          />
          <PaperButton
            mode="contained"
            style={styles.paperPrimaryButton}
            buttonColor={activeTheme.primaryButton}
            textColor={activeTheme.primaryButtonText}
            disabled={reputationSaving || !reputationSpaceInput.trim()}
            onPress={() => void handleAddReputationSpace()}
          >
            {reputationSaving ? 'Saving...' : 'Add reputation space'}
          </PaperButton>
          {reputationError ? <Text style={styles.errorText}>{redactRpcDetails(reputationError)}</Text> : null}
          {walletState.trackedReputationSpaceIds.length === 0 ? (
            <Text style={styles.sectionHint}>No tracked spaces yet.</Text>
          ) : (
            <View style={styles.stack}>
              {walletState.trackedReputationSpaceIds.map((daoId) => (
                <View key={daoId} style={styles.reputationSpaceRow}>
                  <View style={styles.reputationSpaceCopy}>
                    <Text style={styles.reputationSpaceTitle}>{shortenAddress(daoId)}</Text>
                    <Text style={styles.reputationSpaceMono}>{daoId}</Text>
                  </View>
                  <View style={styles.reputationSpaceActions}>
                    <Pressable
                      style={styles.reputationOpenButton}
                      onPress={() => void openOgReputationSpace(daoId)}
                    >
                      <Feather name="external-link" size={16} color={activeTheme.text} />
                    </Pressable>
                    <Pressable
                      style={styles.reputationRemoveButton}
                      onPress={() => void handleRemoveReputationSpace(daoId)}
                    >
                      <Feather name="trash-2" size={16} color={activeTheme.danger} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
          </>
        )}


        {renderSettingsSection(
          'all-wallets',
          'All wallets',
          `${walletState.wallets.length} wallet${walletState.wallets.length === 1 ? '' : 's'}`,
          <>
          <Pressable style={styles.sectionHeader} onPress={() => setWalletListExpanded((value) => !value)}>
            <Text style={styles.settingsTitle}>Wallet manager</Text>
            <Text style={styles.sectionHint}>{walletListExpanded ? 'Hide' : 'Show'}</Text>
          </Pressable>

          <View style={[styles.setupOptionStack, styles.formWalletToolsStack]}>
            <Pressable
              style={[styles.setupOptionCard, setupMode === 'create' && walletComposerVisible ? styles.setupOptionCardActive : null]}
              onPress={() => {
                setSetupMode('create');
                setConfirmBackedUp(false);
                setConfirmPasskeyOnlyAccess(false);
                setWalletComposerVisible((value) => !value || setupMode !== 'create');
              }}
            >
              <Text style={[styles.setupOptionTitle, setupMode === 'create' && walletComposerVisible ? styles.setupOptionTitleActive : null]}>
                Create wallet
              </Text>
              <Text style={styles.setupOptionMeta}>Generate a fresh recovery phrase for a new wallet set.</Text>
            </Pressable>
            <Pressable
              style={[styles.setupOptionCard, setupMode === 'import' && walletComposerVisible ? styles.setupOptionCardActive : null]}
              onPress={() => {
                setSetupMode('import');
                setConfirmBackedUp(false);
                setConfirmPasskeyOnlyAccess(false);
                setWalletComposerVisible((value) => !value || setupMode !== 'import');
              }}
            >
              <Text style={[styles.setupOptionTitle, setupMode === 'import' && walletComposerVisible ? styles.setupOptionTitleActive : null]}>
                Import wallet
              </Text>
              <Text style={styles.setupOptionMeta}>Add an existing phrase, private key, or Restore from Grape handoff.</Text>
            </Pressable>
          </View>

          {walletComposerVisible ? (
            <View style={[styles.sectionCard, styles.formCard]}>
              <Text style={styles.sectionTitle}>
                {setupMode === 'create' ? 'Create wallet' : setupMode === 'passkey' ? 'Create with passkey' : 'Import wallet'}
              </Text>
              <Text style={styles.sectionHint}>
                {setupMode === 'create'
                  ? 'Create another wallet set from a fresh 12-word or 24-word recovery phrase.'
                  : setupMode === 'passkey'
                    ? 'Deterministic passkey wallet creation is only available when starting a fresh wallet set.'
                  : 'Add another wallet using a recovery phrase or private key.'}
              </Text>

              {setupMode === 'create' ? (
                <>
                  <SegmentedButtons
                    value={String(mnemonicLength)}
                    onValueChange={(value) => setMnemonicLength(Number(value) as WalletMnemonicLength)}
                    buttons={[
                      { value: '12', label: '12 words' },
                      { value: '24', label: '24 words' }
                    ]}
                    style={styles.paperSegments}
                    density="small"
                  />
                  <View style={[styles.mnemonicCard, styles.formMnemonicCard]}>{renderMnemonicPills(generatedMnemonic)}</View>
                  <Pressable style={styles.checkboxRow} onPress={() => setConfirmBackedUp((value) => !value)}>
                    <Checkbox status={confirmBackedUp ? 'checked' : 'unchecked'} color={activeTheme.grape} />
                    <Text style={styles.checkboxLabel}>I saved this phrase securely.</Text>
                  </Pressable>
                </>
              ) : setupMode === 'passkey' ? (
                <>
                  <Text style={styles.sectionHint}>
                    Deterministic passkey wallet creation is only available when starting a fresh wallet set.
                  </Text>
                  {!passkeyAvailable && passkeyUnavailableMessage ? <Text style={styles.errorText}>{passkeyUnavailableMessage}</Text> : null}
                  {renderPasskeyRecoveryChoices()}
                  {passkeyRecoveryMode === 'passkey-only' ? (
                    <Pressable style={styles.checkboxRow} onPress={() => setConfirmPasskeyOnlyAccess((value) => !value)}>
                      <Checkbox status={confirmPasskeyOnlyAccess ? 'checked' : 'unchecked'} color={activeTheme.grape} />
                      <Text style={styles.checkboxLabel}>I understand that losing this passkey may permanently lock me out of this wallet.</Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.sectionHint}>Choose passkey only to continue.</Text>
                  )}
                </>
              ) : (
                <>
                  <View style={styles.formChoiceRow}>
                    <Text style={styles.formChoiceLabel}>Import with</Text>
                    <SegmentedButtons
                      value={importKind}
                      onValueChange={(value) => setImportKind(value as ImportKind)}
                      buttons={[
                        { value: 'mnemonic', label: 'Phrase' },
                        { value: 'private-key', label: 'Key' },
                        { value: 'restore', label: 'Grape' },
                        { value: 'ledger', label: 'Ledger' }
                      ]}
                      style={styles.paperSegments}
                      density="small"
                    />
                  </View>
                  {importKind === 'mnemonic' ? (
                    <>
                    <PaperTextInput
                      value={importMnemonic}
                      onChangeText={handleImportMnemonicChange}
                      placeholder="Paste 12 or 24-word recovery phrase"
                      mode="outlined"
                      multiline
                      style={styles.paperInput}
                      contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                      outlineStyle={styles.paperOutline}
                      textColor={activeTheme.text}
                    />
                    {renderMnemonicAccountDiscovery()}
                    </>
                  ) : importKind === 'private-key' ? (
                    <>
                      <SegmentedButtons
                        value={importPrivateKeyChain}
                        onValueChange={(value) => setImportPrivateKeyChain(value as MobileWalletState['selectedChain'])}
                        buttons={chains.map((item) => ({ value: item.id, label: item.short }))}
                        style={styles.paperSegments}
                        density="small"
                      />
                      <PaperTextInput
                        value={importPrivateKey}
                        onChangeText={setImportPrivateKey}
                        placeholder={`Paste ${chainMeta(importPrivateKeyChain).label} private key`}
                        mode="outlined"
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                    </>
                  ) : importKind === 'restore' ? (
                    <>
                      <Text style={styles.sectionHint}>Scan the QR from another Grape device or paste the restore payload manually.</Text>
                      <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
                        <PaperButton
                          mode="outlined"
                          style={[styles.paperSecondaryButton, styles.walletToolButton]}
                          onPress={() => void handleOpenQrScanner('restore')}
                        >
                          Scan QR
                        </PaperButton>
                      </View>
                      <PaperTextInput
                        value={restorePayload}
                        onChangeText={(value) => setRestorePayload(normalizeScannedRestorePayloadInput(value))}
                        placeholder="Paste restore payload"
                        mode="outlined"
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={[styles.paperInputContent, styles.paperTextAreaContent]}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                      {parsedRestorePayload ? (
                        <View style={styles.exportSecretCard}>
                          <Text style={styles.exportSecretLabel}>{parsedRestorePayload.walletName}</Text>
                          <Text style={styles.sectionHint}>
                            {chainMeta(parsedRestorePayload.chain).label} · {formatShortAddress(parsedRestorePayload.publicKey)}
                          </Text>
                          <Text style={styles.sectionHint}>Expires {new Date(parsedRestorePayload.expiresAt).toLocaleString()}</Text>
                        </View>
                      ) : restorePayload.trim() ? (
                        <Text style={styles.sectionHint}>The restore payload could not be parsed yet. Scan again or copy it again from the existing Grape device.</Text>
                      ) : null}
                      <PaperTextInput
                        value={restorePairingCode}
                        onChangeText={setRestorePairingCode}
                        placeholder="Pairing code"
                        mode="outlined"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        style={styles.paperInput}
                        contentStyle={styles.paperInputContent}
                        outlineStyle={styles.paperOutline}
                        textColor={activeTheme.text}
                      />
                    </>
                  ) : renderLedgerImport()}
                </>
              )}

              {setupMode !== 'passkey' ? (
                <>
                  <PaperTextInput
                    value={setupPassword}
                    onChangeText={setSetupPassword}
                    placeholder={setupCredentialTitle}
                    secureTextEntry
                    mode="outlined"
                    style={styles.paperInput}
                    contentStyle={styles.paperInputContent}
                    outlineStyle={styles.paperOutline}
                    textColor={activeTheme.text}
                    keyboardType="number-pad"
                    maxLength={MOBILE_WALLET_PASSCODE_LENGTH}
                  />
                  <PaperTextInput
                    value={setupPasswordConfirm}
                    onChangeText={setSetupPasswordConfirm}
                    placeholder={`Confirm ${setupCredentialLabel}`}
                    secureTextEntry
                    mode="outlined"
                    style={styles.paperInput}
                    contentStyle={styles.paperInputContent}
                    outlineStyle={styles.paperOutline}
                    textColor={activeTheme.text}
                    keyboardType="number-pad"
                    maxLength={MOBILE_WALLET_PASSCODE_LENGTH}
                  />
                </>
              ) : null}

              {submitLoading ? renderSetupProgress(submitStatus ?? 'Working…') : null}

              {error ? <Text style={styles.errorText}>{redactRpcDetails(error)}</Text> : null}

              <PaperButton
                mode="contained"
                style={styles.paperPrimaryButton}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                disabled={submitLoading}
                onPress={() => void handleAddWallet()}
              >
                {submitLoading ? 'Working...' : setupMode === 'create' ? 'Create wallet' : setupMode === 'passkey' ? 'Create with passkey' : 'Import wallet'}
              </PaperButton>
            </View>
          ) : null}

          {walletListExpanded ? (
            <View style={styles.stack}>
              <View style={styles.walletValueSummary}>
                <View>
                  <Text style={styles.walletValueSummaryLabel}>Total cached value</Text>
                  <Text style={styles.walletValueSummaryMeta}>
                    {cachedWalletValues.length} of {walletState.wallets.length} wallets valued
                  </Text>
                </View>
                <Text style={styles.walletValueSummaryAmount}>
                  {maskValue(
                    cachedWalletValues.length > 0 ? formatCachedWalletValue(cachedWalletTotal) : 'Loading…',
                    walletState.privacyMode
                  )}
                </Text>
              </View>
              {walletGroups.map(({ source, label, wallets }) => {
                return (
                  <View key={source} style={styles.walletGroupSection}>
                    <Text style={styles.walletGroupTitle}>{label}</Text>
                    <View style={styles.stack}>
                      {wallets.map((wallet) => {
                        const active = wallet.id === walletState.selectedWalletIds[wallet.chain];
                        const meta = chainMeta(wallet.chain);
                        return (
                          <Pressable
                            key={wallet.id}
                            onPress={() => void handleSelectWallet(wallet.id, wallet.chain)}
                            style={[styles.walletRow, active ? styles.walletRowActive : null]}
                          >
                            <View style={[styles.walletGlyph, { borderColor: `${meta.accent}55`, backgroundColor: `${meta.accent}18` }]}>
                              <Text style={[styles.walletGlyphText, { color: meta.accent }]}>{meta.short}</Text>
                            </View>
                            <View style={styles.walletCopy}>
                              <Text style={styles.walletName}>{wallet.name}</Text>
                              <Text style={styles.walletMeta}>{formatWalletSource(wallet)}</Text>
                              <Text style={styles.walletMeta}>{shortenAddress(wallet.address)}</Text>
                            </View>
                            <View style={styles.walletRowActions}>
                              <Text style={styles.walletCachedValue}>
                                {maskValue(
                                  walletValueCache[wallet.id]
                                    ? formatCachedWalletValue(walletValueCache[wallet.id].valueUsd)
                                    : 'Loading…',
                                  walletState.privacyMode
                                )}
                              </Text>
                              {active ? (
                                <View style={styles.activePill}>
                                  <Text style={styles.activePillText}>Active</Text>
                                </View>
                              ) : null}
                              <Pressable
                                style={styles.walletDeleteButton}
                                accessibilityLabel={`Edit label for ${wallet.name}`}
                                onPress={(event) => {
                                  event.stopPropagation();
                                  setLabelWallet(wallet);
                                  setWalletLabelInput(wallet.name);
                                }}
                              >
                                <Feather name="edit-2" size={16} color={activeTheme.text} />
                              </Pressable>
                              <Pressable
                                style={styles.walletDeleteButton}
                                onPress={(event) => {
                                  event.stopPropagation();
                                  void handleDeleteWallet(wallet);
                                }}
                              >
                                <Feather name="trash-2" size={16} color={activeTheme.danger} />
                              </Pressable>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
          </>
        )}

        {renderSettingsSection(
          'help',
          'Get help',
          'FAQ, docs, and community support',
          <>
            <Text style={styles.sectionHint}>Quick answers about networks, wallet tools, protocols, approvals, and security.</Text>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsTitle}>App version</Text>
              <Text style={styles.settingsMono}>{APP_VERSION}</Text>
            </View>
            <View style={styles.faqList}>
              {WALLET_FAQ.map((item, index) => {
                const faqKey = `faq-${index}`;
                const expanded = expandedSettingsSections.has(faqKey);
                return (
                  <View key={item.question} style={styles.faqItem}>
                    <Pressable
                      style={styles.faqToggle}
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      onPress={() => toggleSettingsSection(faqKey)}
                    >
                      <Text style={[styles.faqQuestion, { color: activeTheme.text }]}>{item.question}</Text>
                      <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={activeTheme.muted} />
                    </Pressable>
                    {expanded ? <Text style={[styles.faqAnswer, { color: activeTheme.muted }]}>{item.answer}</Text> : null}
                  </View>
                );
              })}
            </View>
            <View style={[styles.walletToolsRow, { flexWrap: 'wrap' }]}>
              <PaperButton
                mode="outlined"
                icon="book-open-outline"
                style={[styles.paperSecondaryButton, styles.walletToolButton]}
                onPress={() => void Linking.openURL('https://docs.grapes.network')}
              >
                Help docs
              </PaperButton>
              <PaperButton
                mode="contained"
                icon="message-outline"
                style={[styles.paperPrimaryButton, styles.walletToolButton]}
                buttonColor={activeTheme.primaryButton}
                textColor={activeTheme.primaryButtonText}
                onPress={() => void Linking.openURL('https://discord.gg/grapedao')}
              >
                Ask on Discord
              </PaperButton>
            </View>
          </>
        )}

        {renderSettingsSection(
          'session',
          'Session',
          unlocked ? 'Unlocked' : 'Locked',
          <>
            <Text style={styles.sectionHint}>Lock the app and require {walletCredentialLabel} unlock again.</Text>
            <Pressable style={styles.secondaryButton} onPress={handleLock}>
              <Text style={styles.secondaryButtonText}>Lock wallet</Text>
            </Pressable>
          </>
        )}
      </SettingsPanelGrid>
      </NativeSettingsWorkspace>
    );
  }

  function openPortfolioSection(section: PortfolioSection) {
    if ((section === 'staking' && !portfolioStakingAvailable) || (section === 'nfts' && !portfolioNftsAvailable)) return;
    if (stackRemovalBlocked) return;
    requestNavigation(() => {
      if (navigationRef.canGoBack()) navigationRef.dispatch(StackActions.popToTop());
      if (section === 'home') navigationRef.navigate('tabs', { screen: 'home' });
      else navigationRef.navigate(section);
    });
  }

  function renderNativeScene(route: WalletRoute) {
    const discover = route === 'discover';
    const attachMainRef = route === nativeRoute;
    const content = route === 'home' || route === 'nfts' || route === 'staking' ? renderHomeTab('home', route) : route === 'asset' ? renderHomeTab('asset')
      : route === 'assetActivity' ? renderHomeTab('assetActivity') : route === 'send' ? renderSendTab()
      : route === 'swap' ? renderSwapTab() : route === 'bridge' ? renderBridgeTab()
      : route === 'rebalance' ? renderRebalanceTab() : route === 'receive' ? renderReceiveTab()
      : route === 'governance' ? renderGovernanceTab() : route === 'activity' ? renderActivityTab()
      : discover ? renderDiscoverTab() : renderSettingsTab();
    return <KeyboardAvoidingView style={styles.screenFlex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
      <ScrollView
        refreshControl={(route === 'home' || route === 'activity') && attachMainRef ? (
          <RefreshControl
            refreshing={route === 'activity' ? activityLoading : manualAssetRefreshStatus === 'refreshing'}
            onRefresh={() => route === 'activity' ? setActivityRefreshNonce(value => value + 1) : void handleManualAssetRefresh()}
            tintColor={activeTheme.grape}
            colors={[activeTheme.grape]}
            progressViewOffset={safeAreaInsets.top}
          />
        ) : undefined}
        ref={attachMainRef ? mainScrollRef : undefined} contentContainerStyle={[styles.mainContent, { paddingLeft: discover ? 0 : screenPadding + (isWide ? 0 : safeAreaInsets.left), paddingRight: discover ? 0 : screenPadding + safeAreaInsets.right, paddingTop: (route === 'receive' || route === 'governance' ? 0 : safeAreaInsets.top) + 18, paddingBottom: discover ? 0 : isWalletTab(route) && !isWide ? 140 : 32 + safeAreaInsets.bottom, flexGrow: discover ? 1 : undefined }]} scrollEnabled={!discover} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <View ref={attachMainRef ? mainScreenContentRef : undefined} collapsable={false} style={[styles.screenShell, { maxWidth: isWide && !['home', 'discover', 'staking', 'nfts', 'settings'].includes(route) ? 760 : contentMaxWidth, flex: discover ? 1 : undefined }]}>
          {error && attachMainRef ? <View style={styles.inlineErrorCard}><Text style={styles.errorText}>{redactRpcDetails(error)}</Text></View> : null}
          {content}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>;
  }

  function renderNativeTabBar() {
    return (
        <View style={[styles.footerShell, { left: 0, right: 0, bottom: 0, paddingBottom: footerSafeInset + 6 }]}>
          <Pressable
            style={[styles.footerButton, mainTab === 'home' ? styles.footerButtonActive : null]}
            accessibilityRole="tab"
            accessibilityLabel="Home"
            accessibilityState={{ selected: mainTab === 'home' }}
            onPress={() => handleMainTabPress('home')}
          >
            <MaterialCommunityIcons name="home-variant-outline" size={24} color={mainTab === 'home' ? activeTheme.grape : activeTheme.muted} />
            <Text style={[styles.footerLabel, mainTab === 'home' ? styles.footerLabelActive : null]}>Home</Text>
          </Pressable>
          <Pressable
            style={[styles.footerButton, mainTab === 'activity' ? styles.footerButtonActive : null]}
            accessibilityRole="tab"
            accessibilityLabel="Activity"
            accessibilityState={{ selected: mainTab === 'activity' }}
            onPress={() => handleMainTabPress('activity')}
          >
            <MaterialCommunityIcons name="history" size={24} color={mainTab === 'activity' ? activeTheme.grape : activeTheme.muted} />
            <Text style={[styles.footerLabel, mainTab === 'activity' ? styles.footerLabelActive : null]}>Activity</Text>
          </Pressable>
          <Pressable
            style={[styles.footerButton, mainTab === 'discover' ? styles.footerButtonActive : null]}
            accessibilityRole="tab"
            accessibilityLabel="Discover"
            accessibilityState={{ selected: mainTab === 'discover' }}
            onPress={() => handleMainTabPress('discover')}
          >
            <MaterialCommunityIcons name="compass-outline" size={24} color={mainTab === 'discover' ? activeTheme.grape : activeTheme.muted} />
            <Text style={[styles.footerLabel, mainTab === 'discover' ? styles.footerLabelActive : null]}>Discover</Text>
          </Pressable>
          <Pressable
            style={[styles.footerButton, mainTab === 'settings' ? styles.footerButtonActive : null]}
            accessibilityRole="tab"
            accessibilityLabel="Settings"
            accessibilityState={{ selected: mainTab === 'settings' }}
            onPress={() => handleMainTabPress('settings')}
          >
            <MaterialCommunityIcons name="cog-outline" size={24} color={mainTab === 'settings' ? activeTheme.grape : activeTheme.muted} />
            <Text style={[styles.footerLabel, mainTab === 'settings' ? styles.footerLabelActive : null]}>Settings</Text>
          </Pressable>
        </View>
    );
  }

  function renderReadyScreen() {
    const visibleWalletGroups = chainWalletGroups.map((group) => ({ ...group, wallets: prioritizeRecent(group.wallets.filter((wallet) => `${wallet.name} ${wallet.address}`.toLowerCase().includes(walletPickerSearch.trim().toLowerCase())), pickerRecents.wallets ?? [], (wallet) => wallet.id) })).filter((group) => group.wallets.length);
    const visibleChains = prioritizeRecent(availableChains.filter((chain) => `${chain.id} ${chainMeta(chain.id).label}`.toLowerCase().includes(chainPickerSearch.trim().toLowerCase())), pickerRecents.chains ?? [], (chain) => chain.id);
    return (
      <>
        <NativeWalletNavigation navigationRef={navigationRef} render={renderNativeScene} footer={renderNativeTabBar} sidebar={isWide ? <TabletWalletSidebar stakingAvailable={portfolioStakingAvailable} nftsAvailable={portfolioNftsAvailable} palette={activeTheme} width={layout.sidebarWidth + safeAreaInsets.left} top={safeAreaInsets.top} bottom={safeAreaInsets.bottom} selected={nativeRoute === 'nfts' || nativeRoute === 'staking' ? nativeRoute : isWalletTab(mainTab) ? mainTab : 'home'} onSelect={tab => { if (tab === 'home' || tab === 'nfts' || tab === 'staking') openPortfolioSection(tab); else handleMainTabPress(tab); }} logo={renderBrandLogo(30)} disabled={stackRemovalBlocked} /> : undefined} blocked={stackRemovalBlocked} background={activeTheme.bg} reduceMotion={reduceMotion} onRouteChange={handleNativeRouteChange} onSceneClosed={handleNativeSceneClosed} />
        <Portal>
          <PaperModal style={{ justifyContent: isWide ? 'center' : 'flex-end' }} visible={!!activityDetail} onDismiss={() => setActivityDetailId(null)} contentContainerStyle={[styles.sendAssetPickerModal, { marginBottom: footerSafeInset + 12 }]}>
            <ScrollView contentContainerStyle={{ gap: 14 }}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Transaction details</Text>
              <Text style={styles.settingsTitle}>{activityDetail?.title}</Text>
              <Text style={styles.sectionHint}>{activityDetail ? activityStatusLabel(activityDetail.status, activityDetail.type) : ''} · {activityDetail?.chain}</Text>
              <Text selectable style={styles.settingsTitle}>{activityDetail?.amountLabel}</Text>
              <Text selectable style={styles.sectionHint}>{activityDetail?.subtitle}</Text>
              {activityDetail?.fromAddress ? <Text selectable style={styles.sectionHint}>From: {activityDetail.fromAddress}</Text> : null}
              {activityDetail?.toAddress ? <Text selectable style={styles.sectionHint}>To: {activityDetail.toAddress}</Text> : null}
              <Text style={styles.sectionHint}>{activityDetail ? new Date(activityDetail.timestamp).toLocaleString() : ''}</Text>
              <Text style={styles.settingsTitle}>Transaction ID</Text>
              <Text selectable style={styles.sectionHint}>{activityDetail?.signature || 'Not available'}</Text>
              {activityDetail?.type === 'bridge' ? <Text style={styles.sectionHint}>Source confirmation does not confirm delivery on the destination network.</Text> : null}
              {activityDetail?.status === 'unknown' ? <Text style={styles.sectionHint}>Confirmation is pending or unavailable. Check this transaction before sending again.</Text> : null}
              <PaperButton disabled={!activityDetail?.signature} onPress={() => { if (activityDetail?.signature) void Clipboard.setStringAsync(activityDetail.signature).then(() => setCopiedActivityId(true)).catch(() => Alert.alert('Could not copy', 'Select the transaction ID above to copy it.')); }}>{copiedActivityId ? 'Copied' : 'Copy transaction ID'}</PaperButton>
              <PaperButton onPress={() => setActivityDetailId(null)}>Done</PaperButton>
            </ScrollView>
          </PaperModal>
          <PaperModal style={{ justifyContent: isWide ? 'center' : 'flex-end' }} visible={!!transactionReview} onDismiss={() => setTransactionReview(null)} contentContainerStyle={[styles.sendAssetPickerModal, { marginBottom: footerSafeInset + 12 }]}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16 }}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{transactionReview?.title}</Text>
              {transactionReview?.items.map((item) => <View key={item.label} style={{ gap: 4 }}><Text style={styles.sectionHint}>{item.label}</Text><Text selectable style={styles.settingsTitle}>{item.value}</Text></View>)}
              <Text style={styles.sectionHint}>Confirming authorizes this transaction. Estimated output may change within the quoted limits.</Text>
              <PaperButton mode="contained" onPress={() => { void transactionReview?.confirm().catch((error) => { setTransactionReview(null); Alert.alert('Review again', error instanceof Error ? error.message : 'Unable to confirm transaction.'); }); }}>Confirm transaction</PaperButton>
              <PaperButton onPress={() => setTransactionReview(null)}>Back to edit</PaperButton>
            </ScrollView>
          </PaperModal>
          <SelectionSheet horizontalMargin={isWide ? Math.max(24, (width - 560) / 2) : undefined}
            visible={homeWalletMenuExpanded}
            onDismiss={() => setHomeWalletMenuExpanded(false)}
            background={isWide ? activeTheme.bg : activeTheme.panel} color={activeTheme.text} muted={activeTheme.muted} reduceMotion={reduceMotion} onClosed={restorePickerFocus}
          >
            <View style={styles.modalSheetHeader}>
              <View style={styles.modalSheetHeaderCopy}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Switch wallet</Text>
                <Text style={styles.sectionHint}>{chainWallets.length} wallets on {selectedChainMeta.label}</Text>
              </View>
            </View>
            <SheetSearchInput value={walletPickerSearch} onChangeText={setWalletPickerSearch} placeholder="Search wallets" color={activeTheme.text} borderColor={activeTheme.panelBorder} placeholderTextColor={activeTheme.muted} />
            <Text style={styles.sectionHint}>Recent selections appear first within each group.</Text>
            <BottomSheetScrollView keyboardShouldPersistTaps="handled" style={styles.modalSheetScroll} contentContainerStyle={styles.homeWalletMenu} showsVerticalScrollIndicator={false}>
              <View style={styles.walletValueSummary}>
                <View>
                  <Text style={styles.walletValueSummaryLabel}>All wallets</Text>
                  <Text style={styles.walletValueSummaryMeta}>
                    {cachedWalletValues.length} of {walletState.wallets.length} wallets valued
                  </Text>
                </View>
                <Text style={styles.walletValueSummaryAmount}>
                  {maskValue(
                    cachedWalletValues.length > 0 ? formatCachedWalletValue(cachedWalletTotal) : 'Loading…',
                    walletState.privacyMode
                  )}
                </Text>
              </View>
              {visibleWalletGroups.length === 0 ? <Text style={styles.sectionHint}>No wallets match your search.</Text> : null}
              {visibleWalletGroups.map((group) => (
                <View key={group.source} style={styles.walletGroupSection}>
                  <Text style={styles.walletGroupTitle}>{group.label}</Text>
                  {group.wallets.map((wallet) => {
                    const active = wallet.id === selectedWallet?.id;
                    return (
                      <Pressable
                        accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${wallet.name}, ${shortenAddress(wallet.address)}`}
                        key={wallet.id}
                        style={[styles.homeWalletMenuItem, active ? styles.homeWalletMenuItemActive : null]}
                        onPress={() => {
                          rememberSelection('wallets', wallet.id);
                          setHomeWalletMenuExpanded(false);
                          void handleSelectWallet(wallet.id, wallet.chain);
                        }}
                      >
                        <View style={styles.homeWalletSwitcherIcon}>
                          <MaterialCommunityIcons name="wallet-outline" size={17} color={active ? activeTheme.grape : activeTheme.text} />
                        </View>
                        <View style={styles.homeWalletMenuItemCopy}>
                          <Text style={[styles.walletSwitchChipTitle, active ? styles.walletSwitchChipTitleActive : null]}>{wallet.name}</Text>
                          <Text style={styles.walletSwitchChipAddress}>{shortenAddress(wallet.address)}</Text>
                        </View>
                        <View style={styles.homeWalletMenuItemValue}>
                          <Text style={styles.walletCachedValue}>
                            {maskValue(
                              walletValueCache[wallet.id]
                                ? formatCachedWalletValue(walletValueCache[wallet.id].valueUsd)
                                : 'Loading…',
                              walletState.privacyMode
                            )}
                          </Text>
                          {active ? <Feather name="check" size={18} color={activeTheme.grape} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </BottomSheetScrollView>
          </SelectionSheet>
          <PaperModal
            visible={Boolean(labelWallet)}
            onDismiss={() => setLabelWallet(null)}
            contentContainerStyle={[styles.sendAssetPickerModal, styles.walletLabelModal]}
          >
            <View style={styles.modalSheetHeader}>
              <View style={styles.modalSheetHeaderCopy}>
                <Text style={styles.sectionTitle}>Wallet label</Text>
                <Text style={styles.sectionHint}>{labelWallet ? shortenAddress(labelWallet.address) : ''}</Text>
              </View>
              <Pressable style={styles.modalSheetClose} onPress={() => setLabelWallet(null)} accessibilityLabel="Close label editor">
                <Feather name="x" size={20} color={activeTheme.text} />
              </Pressable>
            </View>
            <PaperTextInput
              value={walletLabelInput}
              onChangeText={setWalletLabelInput}
              placeholder="Wallet label"
              mode="outlined"
              maxLength={64}
              autoFocus
              style={styles.paperInput}
              contentStyle={styles.paperInputContent}
              outlineStyle={styles.paperOutline}
              textColor={activeTheme.text}
            />
            <PaperButton
              mode="contained"
              disabled={!walletLabelInput.trim()}
              onPress={() => void handleSaveWalletLabel()}
              buttonColor={activeTheme.primaryButton}
              textColor={activeTheme.primaryButtonText}
            >
              Save label
            </PaperButton>
          </PaperModal>
          <SelectionSheet horizontalMargin={isWide ? Math.max(24, (width - 560) / 2) : undefined}
            visible={chainPickerVisible}
            onDismiss={() => setChainPickerVisible(false)}
            background={isWide ? activeTheme.bg : activeTheme.panel} color={activeTheme.text} muted={activeTheme.muted} reduceMotion={reduceMotion} onClosed={restorePickerFocus}
          >
            <View style={styles.modalSheetHeader}>
              <View style={styles.modalSheetHeaderCopy}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Switch chain</Text>
                <Text style={styles.sectionHint}>Choose which chain wallet to open.</Text>
              </View>
            </View>
            <SheetSearchInput value={chainPickerSearch} onChangeText={setChainPickerSearch} placeholder="Search networks" color={activeTheme.text} borderColor={activeTheme.panelBorder} placeholderTextColor={activeTheme.muted} />
            <BottomSheetScrollView keyboardShouldPersistTaps="handled" style={styles.modalSheetScroll} contentContainerStyle={styles.modalSheetList} showsVerticalScrollIndicator={false}>
              {visibleChains.length === 0 ? <Text style={styles.sectionHint}>No networks match your search.</Text> : null}
              {visibleChains.map((chain) => {
                const meta = chainMeta(chain.id);
                const chainOptionWallets = dedupeVisibleWallets(walletState.wallets.filter((wallet) => wallet.chain === chain.id));
                const activeWallet = getSelectedWallet(walletState, chain.id);
                const active = walletState.selectedChain === chain.id;

                return (
                  <Pressable
                    accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={meta.label}
                    key={chain.id}
                    style={[styles.chainPickerOption, active ? styles.chainPickerOptionActive : null]}
                    onPress={() => { rememberSelection('chains', chain.id); void handleSelectChain(chain.id); }}
                  >
                    <View style={[styles.chainPickerGlyph, { borderColor: `${meta.accent}55`, backgroundColor: `${meta.accent}18` }]}>
                      <Text style={[styles.chainPickerGlyphText, { color: meta.accent }]}>{meta.short}</Text>
                    </View>
                    <View style={styles.chainPickerCopy}>
                      <View style={styles.chainPickerTitleRow}>
                        <Text style={styles.chainPickerTitle}>{meta.label}</Text>
                        <Text style={styles.chainPickerMeta}>
                          {chainOptionWallets.length} wallet{chainOptionWallets.length === 1 ? '' : 's'}
                        </Text>
                      </View>
                      <Text style={styles.chainPickerAddress}>
                        {activeWallet ? `${activeWallet.name} · ${shortenAddress(activeWallet.address)}` : 'No wallet selected'}
                      </Text>
                    </View>
                    {active ? <Feather name="check" size={18} color={activeTheme.text} style={styles.rowCheckIcon} /> : null}
                  </Pressable>
                );
              })}
            </BottomSheetScrollView>
          </SelectionSheet>
          <PaperModal
            visible={Boolean(mwaRequest) && unlocked}
            onDismiss={rejectMwaRequest}
            contentContainerStyle={[styles.sendAssetPickerModal, styles.discoverApprovalModal]}
          >
            {mwaRequest ? (
              <>
                <ScrollView
                  style={styles.discoverApprovalScroll}
                  contentContainerStyle={styles.discoverApprovalContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.sendAssetPickerHeader}>
                    <Text style={styles.sectionTitle}>Solana Mobile request</Text>
                    <Text style={styles.sectionHint}>
                      A Saga or Seeker-compatible dApp wants to {
                        mwaRequest.__type === MWARequestType.AuthorizeDappRequest || mwaRequest.__type === MWARequestType.ReauthorizeDappRequest
                          ? 'connect to Grape'
                          : mwaRequest.__type === MWARequestType.SignMessagesRequest
                            ? `sign ${mwaRequest.payloads.length} message${mwaRequest.payloads.length === 1 ? '' : 's'}`
                            : mwaRequest.__type === MWARequestType.SignTransactionsRequest
                              ? `sign ${mwaRequest.payloads.length} transaction${mwaRequest.payloads.length === 1 ? '' : 's'}`
                              : mwaRequest.__type === MWARequestType.SignAndSendTransactionsRequest
                                ? `sign and send ${mwaRequest.payloads.length} transaction${mwaRequest.payloads.length === 1 ? '' : 's'}`
                                : 'disconnect'
                      }.
                    </Text>
                  </View>
                  <View style={styles.stack}>
                    <View style={styles.exportSecretCard}>
                      <Text style={styles.exportSecretLabel}>dApp</Text>
                      <Text style={styles.settingsTitle}>{mwaRequest.appIdentity?.identityName ?? 'Unknown Solana dApp'}</Text>
                      {mwaRequest.appIdentity?.identityUri ? <Text style={styles.settingsMono}>{mwaRequest.appIdentity.identityUri}</Text> : null}
                    </View>
                    <View style={styles.exportSecretCard}>
                      <Text style={styles.exportSecretLabel}>Network</Text>
                      <Text style={styles.settingsTitle}>{'chain' in mwaRequest ? mwaRequest.chain : 'Solana'}</Text>
                    </View>
                    <View style={styles.exportSecretCard}>
                      <Text style={styles.exportSecretLabel}>Wallet</Text>
                      <Text style={styles.settingsMono}>{discoverWallet ? `${discoverWallet.name} • ${discoverWallet.address}` : 'No Solana wallet available'}</Text>
                    </View>
                    {renderApprovalTransactionReview()}
                    {mwaRequest.__type !== MWARequestType.AuthorizeDappRequest && mwaRequest.__type !== MWARequestType.ReauthorizeDappRequest ? (
                      <View style={styles.exportSecretCard}>
                        <Text style={styles.exportSecretLabel}>Review carefully</Text>
                        <Text style={styles.sectionHint}>Only approve if you initiated this request and recognize the dApp. On-chain transactions cannot be reversed.</Text>
                      </View>
                    ) : null}
                  </View>
                </ScrollView>
                <View style={[styles.walletToolsRow, styles.discoverApprovalActions]}>
                  <PaperButton mode="outlined" style={[styles.paperSecondaryButton, styles.walletToolButton]} onPress={rejectMwaRequest} disabled={submitLoading}>
                    Reject
                  </PaperButton>
                  <PaperButton
                    mode="contained"
                    style={[styles.paperPrimaryButton, styles.walletToolButton]}
                    buttonColor={activeTheme.primaryButton}
                    textColor={activeTheme.primaryButtonText}
                    onPress={() => void approveMwaRequest()}
                    disabled={submitLoading || !discoverWallet}
                  >
                    {submitLoading ? 'Approving…' : mwaRequest.__type === MWARequestType.AuthorizeDappRequest || mwaRequest.__type === MWARequestType.ReauthorizeDappRequest ? 'Connect' : 'Approve'}
                  </PaperButton>
                </View>
              </>
            ) : null}
          </PaperModal>
          <PaperModal
            visible={!!discoverApproval}
            onDismiss={handleRejectDiscoverRequest}
            contentContainerStyle={[styles.sendAssetPickerModal, styles.discoverApprovalModal]}
          >
            {discoverApproval ? (
              <>
                <ScrollView
                  style={styles.discoverApprovalScroll}
                  contentContainerStyle={styles.discoverApprovalContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.sendAssetPickerHeader}>
                    <Text style={styles.sectionTitle}>Approve in Grape Discover</Text>
                    <Text style={styles.sectionHint}>
                      {`${discoverApproval.originHost} wants to ${['connect', 'zcash_requestAccounts'].includes(discoverApproval.request.method)
                        ? 'connect to your wallet'
                        : discoverApproval.request.method === 'signMessage'
                          ? 'sign a message'
                          : discoverApproval.request.method === 'signTransaction' || discoverApproval.request.method === 'signAllTransactions'
                            ? 'sign a transaction'
                            : 'send a transaction'}`}
                    </Text>
                  </View>
                  <View style={styles.stack}>
                    <View style={styles.exportSecretCard}>
                      <Text style={styles.exportSecretLabel}>Origin</Text>
                      <Text style={styles.settingsMono}>{discoverApproval.origin}</Text>
                    </View>
                    <View style={styles.exportSecretCard}>
                      <Text style={styles.exportSecretLabel}>Wallet</Text>
                      <Text style={styles.settingsMono}>{discoverApprovalWallet ? `${discoverApprovalWallet.name} • ${discoverApprovalWallet.address}` : 'No wallet selected'}</Text>
                    </View>
                    {discoverApproval.request.method === 'zcash_sendTransaction' ? (
                      <View style={styles.exportSecretCard}>
                        <Text style={styles.exportSecretLabel}>Transparent Zcash transfer</Text>
                        <Text style={styles.sectionHint}>Send {String(discoverApproval.request.params?.amount ?? '')} ZEC</Text>
                        <Text style={styles.settingsMono}>To: {String(discoverApproval.request.params?.to ?? '')}</Text>
                        <Text style={styles.sectionHint}>The sender, recipient, and amount will be visible on-chain.</Text>
                      </View>
                    ) : null}
                    {renderApprovalTransactionReview()}
                    {discoverApprovalRequiresReauth ? (
                  <View style={styles.exportSecretCard}>
                    <Text style={styles.exportSecretLabel}>Signing mode</Text>
                    <Text style={styles.sectionHint}>
                      Your approval is required before Grape signs this request. Check the site, amounts and warnings, then choose Approve to verify your identity.
                    </Text>
                  </View>
                ) : null}
                {['connect', 'zcash_requestAccounts'].includes(discoverApproval.request.method) ? (
                  <Pressable
                    style={styles.checkboxRow}
                    onPress={() =>
                      setDiscoverApproval((currentValue) =>
                        currentValue ? { ...currentValue, rememberOrigin: !currentValue.rememberOrigin } : currentValue
                      )
                    }
                  >
                    <Checkbox status={discoverApproval.rememberOrigin ? 'checked' : 'unchecked'} color={activeTheme.grape} />
                    <Text style={styles.checkboxLabel}>Trust this site for future connects</Text>
                  </Pressable>
                ) : null}
                {discoverAuthMethod === 'password' ? (
                  <PaperTextInput
                    value={discoverApprovalPassword}
                    onChangeText={setDiscoverApprovalPassword}
                    placeholder={`Enter wallet ${walletCredentialLabel}`}
                    mode="outlined"
                    style={styles.paperInput}
                    contentStyle={styles.paperInputContent}
                    outlineStyle={styles.paperOutline}
                    textColor={activeTheme.text}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType={walletState.credentialKind === 'passcode' ? 'number-pad' : 'default'}
                    maxLength={walletState.credentialKind === 'passcode' ? MOBILE_WALLET_PASSCODE_LENGTH : undefined}
                    onSubmitEditing={() => void handleApproveDiscoverRequestWithPassword()}
                  />
                ) : null}
                {error ? <Text accessibilityRole="alert" style={styles.errorText}>{redactRpcDetails(error)}</Text> : null}
                {discoverApprovalRequiresReauth && !walletState.passkeyWallet && walletState.biometricEnabled && biometricAvailable ? <PaperButton icon={discoverPasswordFallback ? 'fingerprint' : 'key-outline'} disabled={submitLoading || biometricLoading} onPress={() => { setDiscoverPasswordFallback(value => !value); setDiscoverApprovalPassword(''); }}>{discoverPasswordFallback ? 'Use biometrics instead' : `Use ${walletCredentialLabel} instead`}</PaperButton> : null}
                {discoverApprovalRequiresReauth ? <Text style={styles.sectionHint}>{discoverAuthMethod === 'device' ? 'Approve uses your device’s biometric verification.' : discoverAuthMethod === 'passkey' ? 'Approve uses your passkey.' : `Enter your wallet ${walletCredentialLabel}, then tap Approve.`}</Text> : null}
                {discoverApprovalRequiresReauth && walletState.passkeyWallet && !passkeyAvailable && passkeyUnavailableMessage ? (
                  <Text style={styles.sectionHint}>{passkeyUnavailableMessage}</Text>
                    ) : null}
                  </View>
                </ScrollView>
                <View style={[styles.walletToolsRow, styles.discoverApprovalActions]}>
                  <PaperButton
                    mode="outlined"
                    style={[styles.paperSecondaryButton, styles.walletToolButton, styles.discoverApprovalButton]}
                    disabled={submitLoading || biometricLoading}
                    onPress={handleRejectDiscoverRequest}
                  >
                    Reject
                  </PaperButton>
                  {discoverApprovalRequiresReauth ? (
                      <PaperButton mode="contained" style={[styles.paperPrimaryButton, styles.walletToolButton, styles.discoverApprovalButton]} contentStyle={{ minHeight: 48 }} buttonColor={activeTheme.primaryButton} textColor={activeTheme.primaryButtonText}
                        disabled={submitLoading || biometricLoading || (discoverAuthMethod === 'passkey' ? !passkeyAvailable : discoverAuthMethod === 'password' && !discoverApprovalPassword.trim())}
                        onPress={() => void (discoverAuthMethod === 'passkey' ? handleApproveDiscoverRequestWithPasskey() : discoverAuthMethod === 'device' ? handleApproveDiscoverRequestWithBiometric() : handleApproveDiscoverRequestWithPassword())}>
                        {submitLoading || biometricLoading ? 'Approving…' : 'Approve'}
                      </PaperButton>

                  ) : (
                    <PaperButton
                      mode="contained"
                      style={[styles.paperPrimaryButton, styles.walletToolButton, styles.discoverApprovalButton]}
                      buttonColor={activeTheme.primaryButton}
                      textColor={activeTheme.primaryButtonText}
                      disabled={submitLoading}
                    onPress={() => void handleApproveDiscoverRequest()}
                  >
                      {submitLoading
                        ? discoverApproval.request.method === 'connect' ? 'Connecting...' : 'Approving...'
                        : discoverApproval.request.method === 'connect' ? 'Connect' : 'Approve'}
                    </PaperButton>
                  )}
                </View>
              </>
            ) : null}
          </PaperModal>
          <PaperModal
            visible={qrScannerVisible}
            onDismiss={() => {
              setQrScannerVisible(false);
              setQrScannerTarget(null);
            }}
            contentContainerStyle={styles.sendAssetPickerModal}
          >
            <View style={styles.sendAssetPickerHeader}>
              <Text style={styles.sectionTitle}>{qrScannerTarget === 'send' ? 'Scan recipient QR' : 'Scan restore QR'}</Text>
              <Text style={styles.sectionHint}>
                {qrScannerTarget === 'send'
                  ? 'Point the camera at the recipient wallet QR to fill the send address.'
                  : 'Point the camera at the Grape restore QR.'}
              </Text>
            </View>
            <View style={styles.qrScannerCard}>
              {cameraPermission?.granted ? (
                <CameraView
                  style={styles.qrScannerCamera}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={({ data }) => {
                    if (typeof data === 'string' && data.trim()) {
                      handleQrScanned(data.trim());
                    }
                  }}
                />
              ) : (
                <View style={styles.qrScannerEmpty}>
                  <Text style={styles.sectionHint}>
                    {qrScannerTarget === 'send'
                      ? 'Camera permission is required to scan a recipient QR.'
                      : 'Camera permission is required to scan the restore QR.'}
                  </Text>
                </View>
              )}
            </View>
            <PaperButton
              mode="outlined"
              style={styles.paperSecondaryButton}
              onPress={() => {
                setQrScannerVisible(false);
                setQrScannerTarget(null);
              }}
            >
              Close scanner
            </PaperButton>
          </PaperModal>
          <SelectionSheet horizontalMargin={isWide ? Math.max(24, (width - 560) / 2) : undefined}
            visible={sendAssetPickerVisible}
            onDismiss={() => setSendAssetPickerVisible(false)}
            background={isWide ? activeTheme.bg : activeTheme.panel} color={activeTheme.text} muted={activeTheme.muted} reduceMotion={reduceMotion} onClosed={restorePickerFocus}
          >
            <View style={styles.sendAssetPickerHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Select asset</Text>
              <Text style={styles.sectionHint}>{assets.length} available in this wallet</Text>
            </View>
            <SheetSearchInput
              value={sendAssetSearch}
              onChangeText={setSendAssetSearch}
              placeholder="Search by name, symbol, or address"
              color={activeTheme.text} borderColor={activeTheme.panelBorder} placeholderTextColor={activeTheme.muted}
            />
            <BottomSheetScrollView style={[styles.sendAssetPickerList, { flex: 1, minHeight: 0 }]} keyboardShouldPersistTaps="handled">
              <View style={styles.stack}>
                {filteredSendAssets.length === 0 ? (
                  <Text style={styles.sectionHint}>No assets match your search.</Text>
                ) : (
                  filteredSendAssets.map((asset) => {
                    const active = asset.id === selectedSendAsset?.id;
                    const assetSubtitle = getAssetSubtitle(asset, selectedChainMeta.label, selectedChainMeta.short);
                    return (
                      <Pressable
                        accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${asset.name}, ${asset.symbol}`}
                        key={asset.id}
                        style={[styles.assetRow, styles.pickerAssetRow, active ? styles.assetRowActive : null, active ? styles.pickerAssetRowActive : null]}
                        onPress={() => {
                          rememberSelection(pickerAssetScope, asset.id);
                          setSendAssetId(asset.id);
                          setSendAssetPickerVisible(false);
                          setSendAssetSearch('');
                        }}
                      >
                        <View style={styles.assetGlyph}>
                          {renderAssetGlyph(asset, 52, styles.assetGlyphText, styles.assetGlyphImage)}
                        </View>
                        <View style={styles.assetCopy}>
                          <Text style={styles.assetName}>{asset.name}</Text>
                          {assetSubtitle ? <Text style={styles.assetMeta}>{assetSubtitle}</Text> : null}
                        </View>
                        <View style={styles.assetValueStack}>
                          <Text style={styles.assetValue}>{maskValue(formatMobileTokenQuantity(asset), walletState.privacyMode)}</Text>
                          {asset.valueLabel ? (
                            <Text style={styles.assetValueMeta}>{maskValue(asset.valueLabel, walletState.privacyMode)}</Text>
                          ) : null}
                        </View>
                        {active ? <Feather name="check" size={18} color={activeTheme.text} style={styles.rowCheckIcon} /> : null}
                      </Pressable>
                    );
                  })
                )}
              </View>
            </BottomSheetScrollView>
          </SelectionSheet>
          <SelectionSheet horizontalMargin={isWide ? Math.max(24, (width - 560) / 2) : undefined}
            visible={swapInputPickerVisible}
            onDismiss={() => setSwapInputPickerVisible(false)}
            background={isWide ? activeTheme.bg : activeTheme.panel} color={activeTheme.text} muted={activeTheme.muted} reduceMotion={reduceMotion} onClosed={restorePickerFocus}
          >
            <View style={styles.sendAssetPickerHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Swap from</Text>
              <Text style={styles.sectionHint}>{swappableAssets.length} available in this wallet</Text>
            </View>
            <SheetSearchInput
              value={swapAssetSearch}
              onChangeText={setSwapAssetSearch}
              placeholder="Search by name, symbol, or address"
              color={activeTheme.text} borderColor={activeTheme.panelBorder} placeholderTextColor={activeTheme.muted}
            />
            <BottomSheetScrollView style={[styles.sendAssetPickerList, { flex: 1, minHeight: 0 }]} keyboardShouldPersistTaps="handled">
              <View style={styles.stack}>
                {filteredSwapAssets.length === 0 ? (
                  <Text style={styles.sectionHint}>No assets match your search.</Text>
                ) : (
                  filteredSwapAssets.map((asset) => {
                    const active = asset.id === selectedSwapInputAsset?.id;
                    const assetSubtitle = getAssetSubtitle(asset, selectedChainMeta.label, selectedChainMeta.short);
                    return (
                      <Pressable
                        accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${asset.name}, ${asset.symbol}`}
                        key={asset.id}
                        style={[styles.assetRow, styles.pickerAssetRow, active ? styles.assetRowActive : null, active ? styles.pickerAssetRowActive : null]}
                        onPress={() => {
                          rememberSelection(pickerAssetScope, asset.id);
                          setSwapInputAssetId(asset.id);
                          if (swapOutputAssetId === asset.id) {
                            setSwapOutputAssetId(null);
                          }
                          setSwapQuote(null);
                          setSwapSelectedRouteId(null);
                          setSwapInputPickerVisible(false);
                          setSwapAssetSearch('');
                        }}
                      >
                        <View style={styles.assetGlyph}>
                          {renderAssetGlyph(asset, 52, styles.assetGlyphText, styles.assetGlyphImage)}
                        </View>
                        <View style={styles.assetCopy}>
                          <Text style={styles.assetName}>{asset.name}</Text>
                          {assetSubtitle ? <Text style={styles.assetMeta}>{assetSubtitle}</Text> : null}
                        </View>
                        <View style={styles.assetValueStack}>
                          <Text style={styles.assetValue}>{maskValue(formatMobileTokenQuantity(asset), walletState.privacyMode)}</Text>
                          {asset.valueLabel ? <Text style={styles.assetValueMeta}>{maskValue(asset.valueLabel, walletState.privacyMode)}</Text> : null}
                        </View>
                        {active ? <Feather name="check" size={18} color={activeTheme.text} style={styles.rowCheckIcon} /> : null}
                      </Pressable>
                    );
                  })
                )}
              </View>
            </BottomSheetScrollView>
          </SelectionSheet>
          <SelectionSheet horizontalMargin={isWide ? Math.max(24, (width - 560) / 2) : undefined}
            visible={swapOutputPickerVisible}
            onDismiss={() => setSwapOutputPickerVisible(false)}
            background={isWide ? activeTheme.bg : activeTheme.panel} color={activeTheme.text} muted={activeTheme.muted} reduceMotion={reduceMotion} onClosed={restorePickerFocus}
          >
            <View style={styles.sendAssetPickerHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Swap to</Text>
              <Text style={styles.sectionHint}>Search Jupiter tokens, stocks, ETFs, or paste a mint</Text>
            </View>
            <SheetSearchInput
              value={swapAssetSearch}
              onChangeText={setSwapAssetSearch}
              placeholder={swapDiscoveryLoading ? 'Searching Jupiter...' : 'Search by name or paste address'}
              color={activeTheme.text} borderColor={activeTheme.panelBorder} placeholderTextColor={activeTheme.muted}
            />
            <GestureScrollView
              horizontal
              style={styles.swapPopularScroller}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.swapPopularPills}
            >
              {popularSwapAssets.map((asset) => (
                <Pressable
                  accessibilityRole="button" accessibilityState={{ selected: selectedSwapOutputAsset?.address === asset.address }} accessibilityLabel={asset.symbol}
                  key={asset.address ?? asset.id}
                  style={[styles.swapPopularPill, selectedSwapOutputAsset?.address === asset.address ? styles.swapPopularPillActive : null]}
                  onPress={() => {
                    rememberSelection(pickerAssetScope, asset.id);
                          setSwapOutputAssetId(asset.id);
                    setSwapQuote(null);
                    setSwapSelectedRouteId(null);
                    setSwapOutputPickerVisible(false);
                    setSwapAssetSearch('');
                  }}
                >
                  {asset.logoUri ? <Image source={{ uri: asset.logoUri }} style={styles.swapPopularPillImage} /> : null}
                  <Text style={styles.swapPopularPillText}>{asset.symbol}</Text>
                </Pressable>
              ))}
            </GestureScrollView>
            <Text style={styles.swapPickerSectionLabel}>{swapAssetSearch.trim() ? 'SEARCH RESULTS' : 'POPULAR ASSETS'}</Text>
            <BottomSheetScrollView style={[styles.sendAssetPickerList, { flex: 1, minHeight: 0 }]} keyboardShouldPersistTaps="handled">
              <View style={styles.stack}>
                {filteredSwapOutputAssets.length === 0 ? (
                  <Text style={styles.sectionHint}>{swapDiscoveryLoading ? 'Searching Jupiter...' : 'No output assets match your search.'}</Text>
                ) : (
                  filteredSwapOutputAssets
                    .slice(0, 30)
                    .map((asset) => {
                      const active = asset.id === selectedSwapOutputAsset?.id;
                      const assetSubtitle = getAssetSubtitle(asset, selectedChainMeta.label, selectedChainMeta.short);
                      return (
                        <Pressable
                          accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${asset.name}, ${asset.symbol}`}
                        key={asset.id}
                          style={[styles.assetRow, styles.pickerAssetRow, active ? styles.assetRowActive : null, active ? styles.pickerAssetRowActive : null]}
                          onPress={() => {
                            rememberSelection(pickerAssetScope, asset.id);
                          setSwapOutputAssetId(asset.id);
                            setSwapQuote(null);
                            setSwapSelectedRouteId(null);
                            setSwapOutputPickerVisible(false);
                            setSwapAssetSearch('');
                          }}
                        >
                          <View style={styles.assetGlyph}>
                            {renderAssetGlyph(asset, 52, styles.assetGlyphText, styles.assetGlyphImage)}
                          </View>
                          <View style={styles.assetCopy}>
                            <Text style={styles.assetName}>{asset.name}</Text>
                            {assetSubtitle ? <Text style={styles.assetMeta}>{assetSubtitle}</Text> : null}
                          </View>
                          <View style={styles.assetValueStack}>
                            <Text style={styles.assetValue}>{maskValue(formatMobileTokenQuantity(asset), walletState.privacyMode)}</Text>
                            {asset.valueLabel ? <Text style={styles.assetValueMeta}>{maskValue(asset.valueLabel, walletState.privacyMode)}</Text> : null}
                          </View>
                          {active ? <Feather name="check" size={18} color={activeTheme.text} style={styles.rowCheckIcon} /> : null}
                        </Pressable>
                      );
                    })
                )}
                <Text style={styles.swapStockDisclosure}>Tokenized stocks provide economic exposure without shareholder voting rights. Availability and eligibility vary by jurisdiction.</Text>
              </View>
            </BottomSheetScrollView>
          </SelectionSheet>
        </Portal>
      </>
    );
  }

  return (
    <PaperProvider theme={paperTheme}>
    <SafeAreaView style={styles.safe} edges={screen === 'ready' ? [] : ['top', 'right', 'bottom', 'left']}>
      <StatusBar style={activeTheme.id === 'champagne' ? 'dark' : 'light'} />
      {activeTheme.id === 'grape' && !(isWide && screen === 'ready') ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Svg width="100%" height="100%" viewBox="0 0 400 850" preserveAspectRatio="none">
            <Defs>
              <SvgLinearGradient id="grapeAmbientBase" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#130e20" />
                <Stop offset="52%" stopColor="#0d0c18" />
                <Stop offset="100%" stopColor="#100d1b" />
              </SvgLinearGradient>
              <SvgRadialGradient id="grapeAmbientViolet" cx="0%" cy="0%" rx="95%" ry="64%">
                <Stop offset="0%" stopColor="#7935a9" stopOpacity={0.32} />
                <Stop offset="100%" stopColor="#7935a9" stopOpacity={0} />
              </SvgRadialGradient>
              <SvgRadialGradient id="grapeAmbientBlue" cx="100%" cy="44%" rx="95%" ry="60%">
                <Stop offset="0%" stopColor="#384a97" stopOpacity={0.22} />
                <Stop offset="100%" stopColor="#384a97" stopOpacity={0} />
              </SvgRadialGradient>
              <SvgRadialGradient id="grapeAmbientPlum" cx="12%" cy="100%" rx="90%" ry="54%">
                <Stop offset="0%" stopColor="#7e2a6f" stopOpacity={0.19} />
                <Stop offset="100%" stopColor="#7e2a6f" stopOpacity={0} />
              </SvgRadialGradient>
            </Defs>
            <Rect width="400" height="850" fill="url(#grapeAmbientBase)" />
            <Rect width="400" height="850" fill="url(#grapeAmbientViolet)" />
            <Rect width="400" height="850" fill="url(#grapeAmbientBlue)" />
            <Rect width="400" height="850" fill="url(#grapeAmbientPlum)" />
          </Svg>
        </View>
      ) : null}
      {backgroundAsset && activeTheme.id !== 'grape' && screen !== 'ready' ? (
        <Image
          source={backgroundAsset}
          style={[styles.backgroundImage, { opacity: Math.min(activeTheme.backgroundImageOpacity, 0.12) }]}
          blurRadius={Math.max(activeTheme.backgroundImageBlur, 2)}
        />
      ) : null}
      {activeTheme.backgroundTint && screen !== 'ready' ? <View style={[styles.backgroundTint, { backgroundColor: activeTheme.backgroundTint }]} pointerEvents="none" /> : null}
      {activeTheme.id !== 'grape' && screen !== 'ready' ? <View style={styles.bgGlowTop} pointerEvents="none" /> : null}
      {screen !== 'ready' ? <View style={styles.bgGlowBottom} pointerEvents="none" /> : null}

      {screen === 'loading' ? (
        <View style={styles.centered} accessibilityLiveRegion="polite">
          <GrapeStartupMark size={156} reduceMotion={reduceMotion}>{renderBrandLogo(100)}</GrapeStartupMark>
          <View style={{ marginTop: 22 }}>{renderBrandWordmark()}</View>
          <Text style={[styles.launchBadge, { marginTop: 12 }]}>YOUR WALLET. YOUR WORLD.</Text>
          <Text style={[styles.sectionHint, { marginTop: 28, textAlign: 'center' }]}>{launchStatus}</Text>
        </View>
      ) : null}

      {screen === 'setup' ? renderSetupScreen() : null}
      {screen === 'locked' ? renderLockedScreen() : null}
      {screen === 'ready' ? renderReadyScreen() : null}
    </SafeAreaView>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider><GrapeApp /></BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function createStyles(palette: MobileThemePalette, tablet = false) {
  const isAndroid = Platform.OS === 'android';
  const pickerModalBackground =
    tablet ? palette.bg : isAndroid
      ? palette.id === 'apple'
        ? 'rgba(20, 24, 32, 0.98)'
        : palette.id === 'champagne'
          ? 'rgba(255, 248, 240, 0.99)'
          : 'rgba(12, 8, 20, 0.98)'
      : palette.panel;
  const pickerRowBackground =
    isAndroid
      ? palette.id === 'apple'
        ? 'rgba(255,255,255,0.14)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.9)'
          : 'rgba(255,255,255,0.1)'
      : undefined;
  const pickerRowActiveBackground =
    isAndroid
      ? palette.id === 'apple'
        ? 'rgba(255,255,255,0.18)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.96)'
          : 'rgba(255,255,255,0.15)'
      : undefined;
  return StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject
  },
  backgroundTint: {
    ...StyleSheet.absoluteFillObject
  },
  screenFlex: {
    flex: 1
  },
  content: {
    flexGrow: 1,
    paddingVertical: 14,
    paddingBottom: 40,
    gap: 16
  },
  screenShell: {
    width: '100%',
    alignSelf: 'center',
    gap: 16
  },
  lockedScrollContent: {
    flexGrow: 1,
    paddingVertical: 28,
    justifyContent: 'center'
  },
  mainContent: {
    paddingTop: 14,
    paddingBottom: 110,
    gap: 16
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28
  },
  launchShell: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
    borderRadius: 34,
    backgroundColor: palette.id === 'apple' ? 'rgba(28, 36, 46, 0.48)' : 'rgba(19, 12, 30, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 18 },
    elevation: 10
  },
  launchHalo: {
    position: 'absolute',
    top: -84,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: 'rgba(181, 123, 255, 0.28)'
  },
  launchBadgeRow: {
    marginBottom: 14
  },
  launchBadge: {
    color: palette.subtle,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3.2
  },
  launchWordmark: {
    marginTop: 18
  },
  launchTitle: {
    marginTop: 14,
    color: palette.text,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
    textAlign: 'center'
  },
  launchCopy: {
    marginTop: 10,
    color: palette.muted,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center'
  },
  launchStatusPill: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  launchStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: palette.grape
  },
  launchProgressTrack: {
    width: '100%',
    marginTop: 16,
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  launchProgressFill: {
    width: '62%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: palette.grape
  },
  bgGlowTop: {
    position: 'absolute',
    top: -140,
    right: -90,
    width: 320,
    height: 320,
    borderRadius: 999,
    opacity: 0.18,
    backgroundColor: palette.bgGlowTop
  },
  bgGlowBottom: {
    position: 'absolute',
    bottom: -150,
    left: -100,
    width: 340,
    height: 340,
    borderRadius: 999,
    opacity: 0.14,
    backgroundColor: palette.bgGlowBottom
  },
  logoOrb: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8, 4, 18, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8
  },
  loadingText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '600'
  },
  heroBlock: {
    paddingTop: 20,
    gap: 8
  },
  brand: {
    color: palette.grape,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 4,
    alignSelf: 'flex-start',
    textAlign: 'left',
    marginTop: -4
  },
  heroTitle: {
    color: palette.text,
    fontSize: 38,
    fontWeight: '800'
  },
  heroTitleCompact: {
    fontSize: 32
  },
  heroCopy: {
    color: palette.muted,
    fontSize: 16,
    lineHeight: 25
  },
  formChoiceRow: {
    gap: 10
  },
  formChoiceLabel: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase'
  },
  section: {
    gap: 12
  },
  homeSection: {
    gap: 8
  },
  sectionCard: {
    backgroundColor: palette.panel,
    borderColor: palette.panelBorder,
    borderWidth: 1,
    borderRadius: 30,
    padding: 20,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 0.24,
    shadowRadius: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 26,
    shadowOffset: { width: 0, height: 16 },
    elevation: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 10
  },
  formCard: {
    padding: 18,
    gap: 18
  },
  setupProgressShell: {
    gap: 10,
    marginTop: -2
  },
  setupProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  setupProgressLabel: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700'
  },
  setupProgressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: palette.softPanel,
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  setupProgressFill: {
    width: '58%',
    height: '100%',
    borderRadius: 999,
    opacity: 0.96
  },
  inlineErrorCard: {
    backgroundColor: 'rgba(255, 94, 122, 0.12)',
    borderColor: 'rgba(255, 142, 161, 0.25)',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  settingsGroupHeading: {
    gap: 4,
    paddingHorizontal: 2,
    paddingTop: 6
  },
  settingsGroupEyebrow: {
    color: palette.primaryButton,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  settingsSectionToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12
  },
  settingsSectionToggleCopy: {
    flex: 1,
    gap: 4
  },
  settingsSectionSummary: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20
  },
  faqList: {
    gap: 10
  },
  faqItem: {
    gap: 6,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.035)'
  },
  faqToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  faqQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700'
  },
  faqAnswer: {
    fontSize: 13,
    lineHeight: 19
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '800'
  },
  sectionHint: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left'
  },
  walletToolsRow: {
    flexDirection: 'row',
    gap: 10
  },
  formWalletToolsRow: {
    gap: 12,
    flexWrap: 'wrap'
  },
  formWalletToolsStack: {
    gap: 12
  },
  walletToolButton: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 96
  },
  mnemonicCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  formMnemonicCard: {
    padding: 18
  },
  mnemonicWordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  mnemonicWordPill: {
    minWidth: '30%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 4
  },
  mnemonicWordIndex: {
    color: palette.grape,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4
  },
  mnemonicWordText: {
    color: palette.text,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700'
  },
  input: {
    minHeight: 56,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 16,
    color: palette.text,
    fontSize: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 }
  },
  formInput: {
    minHeight: 58,
    fontSize: 17
  },
  textarea: {
    minHeight: 132,
    textAlignVertical: 'top',
    paddingTop: 16
  },
  errorText: {
    color: palette.danger,
    fontSize: 14,
    lineHeight: 20
  },
  primaryButton: {
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: palette.primaryButton,
    shadowColor: palette.primaryButton,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8
  },
  buttonDisabled: {
    opacity: 0.55
  },
  primaryButtonText: {
    color: palette.primaryButtonText,
    fontSize: 16,
    fontWeight: '800'
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: palette.id === 'apple' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'
  },
  secondaryButtonText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700'
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  checkboxLabel: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
    lineHeight: 20
  },
  lockedCard: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 420,
    backgroundColor: palette.panel,
    borderColor: palette.panelBorder,
    borderWidth: 1,
    borderRadius: 32,
    paddingTop: 18,
    paddingRight: 24,
    paddingBottom: 24,
    paddingLeft: 24,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 0.28,
    shadowRadius: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 28,
    shadowOffset: { width: 0, height: 18 },
    elevation: palette.id === 'apple' || palette.id === 'champagne' ? 0 : 12
  },
  lockLogoCluster: {
    position: 'relative',
    alignSelf: 'flex-start',
    marginTop: -2,
    marginBottom: -2,
    marginLeft: -2,
    width: 134,
    height: 134,
    alignItems: 'center',
    justifyContent: 'center'
  },
  lockLogoHalo: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: palette.grape,
    opacity: 0.08
  },
  lockedTitle: {
    color: palette.text,
    fontSize: 34,
    fontWeight: '800',
    alignSelf: 'flex-start',
    textAlign: 'left'
  },
  lockedTitleCompact: {
    fontSize: 30
  },
  mobileAppBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 4,
    paddingTop: 4
  },
  mobileAppBarCopy: {
    flex: 1,
    gap: 2,
    marginTop: 5
  },
  heroCard: {
    backgroundColor: palette.panel,
    borderColor: palette.panelBorder,
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    gap: 20,
    shadowColor: '#000',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0
  },
  homeHeroCard: {
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: tablet ? 24 : 18,
    paddingTop: tablet ? 24 : Platform.OS === 'android' ? 18 : 16,
    paddingBottom: tablet ? 24 : 18,
    gap: 18,
    borderWidth: 1,
    borderRadius: 24,
    borderColor: palette.panelBorder,
    backgroundColor: tablet ? palette.panel : '#0b0c10'
  },
  homeHeroArtwork: {
    ...StyleSheet.absoluteFillObject,
    width: undefined,
    height: undefined
  },
  homeHeroThemeGlow: {
    position: 'absolute',
    top: -110,
    right: -70,
    width: 250,
    height: 250,
    borderRadius: 125,
    opacity: tablet ? 0.06 : 0.2
  },
  homeHeroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: tablet ? 'transparent' : 'rgba(5, 6, 10, 0.4)'
  },
  homeHeroFlare: {
    ...StyleSheet.absoluteFillObject,
    opacity: tablet ? 0 : 0.7
  },
  walletIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  walletAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1
  },
  walletAvatarButton: {
    position: 'relative'
  },
  walletAvatarSwitchBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.panel,
    backgroundColor: palette.bg
  },
  walletAvatarText: {
    fontSize: 17,
    fontWeight: '900'
  },
  walletIdentityCopy: {
    gap: 2,
    flex: 1
  },
  walletIdentityMeta: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '600'
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  refreshChip: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'transparent',
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center'
  },
  refreshGlyphWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center'
  },
  refreshChipText: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 22,
    textAlign: 'center',
    includeFontPadding: false
  },
  cardLabel: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase'
  },
  cardName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  cardAddress: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
    flex: 1
  },
  balanceBlock: {
    gap: 5,
    minHeight: tablet ? 96 : 126,
    paddingTop: tablet ? 0 : 22,
    paddingBottom: tablet ? 0 : 10,
    justifyContent: 'center',
    alignItems: 'flex-start'
  },
  balanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 8
  },
  cardBalance: {
    color: palette.text,
    fontSize: tablet ? 42 : 52,
    fontWeight: '800',
    letterSpacing: -1.8,
    lineHeight: tablet ? 50 : 57,
    textAlign: 'left'
  },
  cardSubtle: {
    color: palette.muted,
    fontSize: 12,
    flexShrink: 1,
    textAlign: 'left'
  },
  privacyToggleButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    backgroundColor: 'transparent'
  },
  privacyToggleButtonActive: {
    borderColor: palette.primaryButton,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.14)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.88)'
          : 'rgba(255,255,255,0.12)'
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'nowrap'
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'column',
    flexWrap: 'nowrap',
    paddingHorizontal: tablet ? 8 : 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tablet ? 6 : 7,
    minHeight: tablet ? 68 : 88,
    borderRadius: tablet ? 14 : 20,
    paddingVertical: 10,
    backgroundColor: tablet ? palette.frost : 'rgba(22,24,30,0.82)',
    borderWidth: 0
  },
  quickActionButtonDisabled: {
    flex: 1,
    flexDirection: 'column',
    flexWrap: 'nowrap',
    paddingHorizontal: tablet ? 8 : 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tablet ? 6 : 7,
    minHeight: tablet ? 68 : 88,
    borderRadius: tablet ? 14 : 20,
    paddingVertical: 10,
    backgroundColor: tablet ? palette.frost : 'rgba(22,24,30,0.72)',
    borderWidth: 0,
    opacity: 0.5
  },
  quickActionIcon: {
    width: tablet ? 24 : 44,
    height: tablet ? 24 : 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tablet ? 'transparent' : palette.frost,
    borderWidth: tablet ? 0 : 1,
    borderColor: palette.primaryButton
  },
  quickActionGlyph: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '800'
  },
  quickActionLabel: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  quickActionLabelMuted: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700'
  },
  rebalanceShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  rebalanceShortcutCopy: {
    flex: 1,
    gap: 2
  },
  rebalanceShortcutTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  rebalanceShortcutHint: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 15
  },
  discoverScreen: {
    flex: 1,
    gap: 6,
    minHeight: 0,
    paddingTop: 0
  },
  discoverBrowserBar: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.06)',
    gap: 5
  },
  discoverCompactAddress: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 8
  },
  discoverCompactAddressText: {
    flex: 1,
    minWidth: 0,
    color: palette.text,
    fontSize: 13
  },
  discoverBrowserBarPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  discoverBrowserBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  discoverHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12
  },
  discoverHeaderCopy: {
    flex: 1,
    gap: 2
  },
  discoverBrowserTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  discoverBetaPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(139,247,198,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(139,247,198,0.14)'
  },
  discoverBetaPillText: {
    color: palette.mint,
    fontSize: 11,
    fontWeight: '800'
  },
  discoverEmptyCard: {
    gap: 6,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 190, 92, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 190, 92, 0.12)',
    marginBottom: 12
  },
  discoverEmptyTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  discoverToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  discoverAddressInput: {
    flex: 1,
    marginBottom: 0
  },
  discoverGoButton: {
    borderRadius: 16
  },
  discoverControls: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10
  },
  discoverControlButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  discoverCompactControlButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  discoverControlButtonDisabled: {
    opacity: 0.48
  },
  discoverFavoriteRow: {
    gap: 10,
    paddingTop: 14,
    paddingBottom: 2
  },
  discoverFavoriteCard: {
    width: 164,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    gap: 4
  },
  discoverFavoriteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  discoverFavoriteIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  discoverFavoriteTitle: {
    flex: 1,
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  discoverFavoriteSubtitle: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18
  },
  discoverWebviewShell: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.04)'
  },
  discoverWebviewMeta: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 14
  },
  discoverInlineError: {
    paddingHorizontal: 16,
    paddingTop: 12
  },
  discoverWebviewFrame: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#05060a'
  },
  discoverWebview: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#05060a'
  },
  discoverLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5,6,10,0.82)',
    zIndex: 10
  },
  discoverLoadingCard: {
    maxWidth: 260,
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: palette.panel
  },
  discoverLoadingTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  discoverLoadingUrl: {
    color: palette.muted,
    fontSize: 11,
    maxWidth: 220
  },
  discoverSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  discoverAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.05)'
  },
  discoverAddButtonText: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '800'
  },
  discoverTabRow: {
    gap: 5,
    paddingRight: 4
  },
  discoverTabChip: {
    width: 132,
    height: 31,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  discoverTabChipActive: {
    borderColor: palette.grape,
    backgroundColor: 'rgba(139,92,246,0.14)'
  },
  discoverTabTitle: {
    flex: 1,
    color: palette.text,
    fontSize: 11,
    fontWeight: '700'
  },
  discoverTabCount: {
    borderWidth: 1.5,
    borderColor: palette.text,
    color: palette.text,
    borderRadius: 5,
    minWidth: 22,
    height: 24,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 21,
    paddingHorizontal: 3
  },
  discoverTabsBar: {
    minHeight: 31,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  discoverNewTabButton: {
    width: 31,
    height: 31,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  discoverNavigationBar: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  discoverAddressBar: {
    flex: 1,
    height: 34,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(0,0,0,0.2)'
  },
  discoverAddressTextInput: {
    flex: 1,
    minWidth: 0,
    height: 34,
    paddingVertical: 0,
    color: palette.text,
    fontSize: 12
  },
  discoverMenuActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  discoverMenuAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  discoverMenuActionText: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '700'
  },
  discoverTrustedOriginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    justifyContent: 'space-between'
  },
  discoverTrustedOriginText: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
    fontWeight: '700'
  },
  homeHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  walletLabelModal: {
    gap: 16,
    padding: 20
  },
  homeWalletSwitcherIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  homeWalletMenu: {
    gap: 7
  },
  homeWalletMenuItem: {
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  homeWalletMenuItemActive: {
    backgroundColor: 'rgba(255,255,255,0.07)'
  },
  homeWalletMenuItemCopy: {
    flex: 1,
    gap: 2
  },
  homeWalletMenuItemValue: {
    alignItems: 'flex-end',
    gap: 4
  },
  walletSwitchChipTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  walletSwitchChipTitleActive: {
    color: palette.grape
  },
  walletSwitchChipAddress: {
    color: palette.muted,
    fontSize: 13
  },
  formPillRow: {
    gap: 10
  },
  stack: {
    gap: 12
  },
  chainPickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  chainPickerOptionActive: {
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.12)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.84)'
          : 'rgba(255,255,255,0.1)'
  },
  chainPickerGlyph: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1
  },
  chainPickerGlyphText: {
    fontSize: 15,
    fontWeight: '900'
  },
  chainPickerCopy: {
    flex: 1,
    gap: 3
  },
  chainPickerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  chainPickerTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800'
  },
  chainPickerMeta: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  chainPickerAddress: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600'
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  walletRowActive: {
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.12)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.84)'
          : 'rgba(255,255,255,0.1)'
  },
  walletGroupSection: {
    gap: 10
  },
  walletGroupTitle: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  walletGlyph: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1
  },
  walletGlyphText: {
    fontWeight: '800'
  },
  walletCopy: {
    flex: 1,
    gap: 2
  },
  walletRowActions: {
    alignItems: 'flex-end',
    gap: 8
  },
  walletValueSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  walletValueSummaryLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  walletValueSummaryMeta: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 4
  },
  walletValueSummaryAmount: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '900'
  },
  walletCachedValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  walletName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  walletMeta: {
    color: palette.muted,
    fontSize: 14
  },
  activePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(139,247,198,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(139,247,198,0.1)'
  },
  activePillText: {
    color: palette.mint,
    fontSize: 13,
    fontWeight: '800'
  },
  walletDeleteButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 94, 122, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 94, 122, 0.14)'
  },
  assetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 4,
    paddingVertical: 14,
    borderRadius: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.panelBorder,
    backgroundColor: 'transparent'
  },
  tabletAssetsCard: { padding: 20, borderRadius: 20, borderWidth: 1, borderColor: palette.panelBorder, backgroundColor: palette.panel },
  tabletAssetHeading: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  tabletMarketColumn: { width: 96, gap: 4 },
  tabletHoldingsColumn: { width: 120, textAlign: 'right' },
  homeAssetList: {
    gap: 0
  },
  homeAssetRow: {
    minHeight: 78,
    gap: 14,
    paddingHorizontal: 0,
    paddingVertical: 13,
    borderRadius: 16,
    borderBottomWidth: 0
  },
  assetRowActive: {
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.14)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.84)'
          : 'rgba(255,255,255,0.11)',
    borderColor: palette.primaryButton
  },
  assetGlyph: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#090b14',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  assetGlyphImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24
  },
  assetGlyphText: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800'
  },
  assetCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  assetName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  assetMeta: {
    color: palette.muted,
    fontSize: 14
  },
  assetMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 2
  },
  assetMetaPositive: {
    color: palette.mint,
    fontSize: 14,
    fontWeight: '700'
  },
  assetMetaNegative: {
    color: palette.danger,
    fontSize: 14,
    fontWeight: '700'
  },
  assetValueStack: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    minWidth: 118,
    maxWidth: '48%'
  },
  assetValue: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  assetValueMeta: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600'
  },
  rowCheckIcon: {
    marginLeft: 4
  },
  rowChevron: {
    color: palette.muted,
    fontSize: 22,
    marginLeft: 4
  },
  rowChevronIcon: {
    marginLeft: 4
  },
  sendSelectedAssetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.06)'
  },
  sendAssetSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.06)'
  },
  sendSelectedAssetGlyph: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#090b14',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  sendSelectedAssetCopy: {
    flex: 1,
    gap: 2
  },
  sendSelectedAssetName: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800'
  },
  sendSelectedAssetMeta: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600'
  },
  sendSelectedAssetBalance: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  sendRecipientRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10
  },
  sendRecipientInputWrap: {
    flex: 1
  },
  sendScanButton: {
    justifyContent: 'center',
    minHeight: 56
  },
  sendAssetPickerModal: {
    alignSelf: tablet ? 'center' : 'stretch',
    width: tablet ? 560 : undefined,
    marginHorizontal: 16,
    padding: 18,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: pickerModalBackground,
    maxHeight: '76%',
    overflow: 'hidden'
  },
  chainPickerModal: {
    paddingTop: Platform.OS === 'ios' ? 26 : 22,
    paddingBottom: Platform.OS === 'ios' ? 24 : 20,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(20, 24, 32, 0.94)'
        : palette.id === 'champagne'
          ? 'rgba(255, 248, 240, 0.96)'
          : 'rgba(17, 10, 24, 0.94)'
  },
  walletPickerModal: {
    paddingTop: Platform.OS === 'ios' ? 26 : 22,
    paddingBottom: Platform.OS === 'ios' ? 24 : 20,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(20, 24, 32, 0.96)'
        : palette.id === 'champagne'
          ? 'rgba(255, 248, 240, 0.98)'
          : 'rgba(17, 10, 24, 0.96)'
  },
  modalSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.panelBorder
  },
  modalSheetHeaderCopy: {
    flex: 1,
    gap: 4
  },
  modalSheetClose: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.softPanel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.panelBorder
  },
  modalSheetScroll: {
    flex: 1,
    minHeight: 0,
    marginTop: 14
  },
  modalSheetList: {
    gap: 12,
    paddingBottom: 4
  },
  discoverApprovalModal: {
    height: '68%',
    maxHeight: '84%',
    overflow: 'hidden',
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(18,18,24,0.96)'
        : palette.id === 'champagne'
          ? 'rgba(255,250,244,0.98)'
          : 'rgba(18,10,10,0.97)'
  },
  discoverApprovalScroll: {
    flex: 1,
    minHeight: 0
  },
  discoverApprovalContent: {
    paddingBottom: 14
  },
  approvalReviewLoading: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: palette.softPanel
  },
  approvalReviewCard: {
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.panelBorder,
    backgroundColor: palette.softPanel
  },
  approvalReviewKicker: {
    color: palette.subtle,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  approvalReviewList: {
    gap: 8
  },
  approvalReviewRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.panelBorder,
    backgroundColor: palette.panel
  },
  approvalReviewCopy: {
    flex: 1,
    gap: 3
  },
  approvalReviewAsset: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  approvalReviewCaption: {
    color: palette.muted,
    fontSize: 12
  },
  approvalReviewValues: {
    flexShrink: 1,
    alignItems: 'flex-end',
    gap: 3
  },
  approvalReviewIncoming: {
    color: palette.mint,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right'
  },
  approvalReviewOutgoing: {
    color: palette.warning,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right'
  },
  approvalReviewFiat: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'right'
  },
  approvalReviewFeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.panelBorder
  },
  approvalReviewFeeSol: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  approvalReviewWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#30151b',
    borderWidth: 1,
    borderColor: '#b84c59'
  },
  approvalReviewWarningText: {
    flex: 1,
    color: '#ffb4ab',
    fontSize: 12,
    lineHeight: 17
  },
  discoverApprovalActions: {
    flexShrink: 0,
    flexWrap: 'wrap',
    minHeight: 58,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.panelBorder
  },
  discoverApprovalButton: {
    minHeight: 48
  },
  sendAssetPickerHeader: {
    gap: 4,
    marginBottom: 12
  },
  sendAssetPickerList: {
    marginTop: 14,
    flexShrink: 1
  },
  swapPopularScroller: {
    flexGrow: 0,
    flexShrink: 0,
    height: 52
  },
  swapPopularPills: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    paddingBottom: 8,
    paddingRight: 8
  },
  swapPopularPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  swapPopularPillActive: {
    borderColor: palette.grape,
    backgroundColor: 'rgba(132, 83, 255, 0.16)'
  },
  swapPopularPillImage: {
    width: 20,
    height: 20,
    borderRadius: 10
  },
  swapPopularPillText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  swapPickerSectionLabel: {
    marginTop: 16,
    color: palette.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2
  },
  swapStockDisclosure: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 4,
    paddingBottom: 4
  },
  pickerAssetRow: {
    backgroundColor: pickerRowBackground
  },
  pickerAssetRowActive: {
    backgroundColor: pickerRowActiveBackground
  },
  routePicker: {
    gap: 10,
    marginTop: 8,
    marginBottom: 12
  },
  routeOption: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)',
    gap: 4
  },
  routeOptionActive: {
    borderColor: palette.primaryButton,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.13)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.84)'
          : 'rgba(255,255,255,0.1)'
  },
  routeOptionLabel: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  routeOptionValue: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '900'
  },
  routeOptionHelper: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '600'
  },
  swapFlowCard: {
    gap: 16,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0
  },
  swapHeaderCard: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 4
  },
  swapHeaderBackButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16
  },
  swapHeaderSettingsIcon: {
    width: 42,
    height: 42,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center'
  },
  rebalanceMobileTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  rebalanceExperimentalBadge: {
    color: palette.warning,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 184, 77, 0.12)'
  },
  rebalanceMobileSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12
  },
  rebalanceMobileTotal: {
    alignItems: 'flex-end'
  },
  rebalanceMobileValue: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '900'
  },
  rebalanceMobileWarning: {
    color: palette.warning
  },
  rebalanceMobileActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  rebalanceMobileAssetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.035)'
  },
  rebalanceMobileAssetRowActive: {
    borderColor: `${palette.mint}66`,
    backgroundColor: `${palette.mint}12`
  },
  rebalanceMobileCheck: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  rebalanceMobileCheckActive: {
    borderColor: palette.mint,
    backgroundColor: palette.mint
  },
  rebalanceMobileAssetCopy: {
    flex: 1,
    gap: 2
  },
  rebalanceMobileWeightField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  rebalanceMobileWeightInput: {
    width: 68,
    minHeight: 40,
    paddingHorizontal: 8,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.07)',
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right'
  },
  rebalanceMobilePercent: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  rebalanceMobileAdd: {
    color: palette.grape,
    fontSize: 13,
    fontWeight: '800'
  },
  rebalanceMobileLeg: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 8
  },
  rebalanceMobileLegIndex: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  rebalanceMobileLegIndexText: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  rebalanceMobileReason: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3
  },
  swapFlowShell: {
    gap: 0
  },
  swapLeg: {
    gap: 14,
    minHeight: 190,
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.045)'
  },
  swapLegHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  swapLegLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  swapQuickRatios: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  swapRatioChip: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'champagne' ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.07)'
  },
  swapRatioChipDisabled: {
    opacity: 0.45
  },
  swapRatioChipText: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  swapRatioChipTextDisabled: {
    color: palette.muted
  },
  swapLegMain: {
    gap: 10
  },
  swapSelectShell: {
    minHeight: 68,
    borderRadius: 17
  },
  swapLegValueRow: {
    alignItems: 'flex-end'
  },
  swapPrecisionHint: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'right'
  },
  swapLegAmountInput: {
    width: '100%',
    color: palette.text,
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '900',
    textAlign: 'right',
    letterSpacing: -1.2,
    paddingVertical: 0
  },
  swapLegQuote: {
    width: '100%',
    color: palette.text,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    textAlign: 'right',
    letterSpacing: -1
  },
  swapLegQuotePending: {
    color: palette.muted
  },
  swapFlipButton: {
    width: 44,
    height: 44,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -10,
    zIndex: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.12)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.84)'
          : 'rgba(255,255,255,0.08)'
  },
  swapSettingsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end'
  },
  swapSlippageChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.82)'
          : 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  swapSlippageLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  swapSlippageValue: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  swapRoutePicker: {
    gap: 8
  },
  swapRouteOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  swapRouteOptionActive: {
    borderColor: palette.primaryButton,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.14)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.86)'
          : 'rgba(255,255,255,0.1)'
  },
  swapRouteOptionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4
  },
  swapRouteOptionMeta: {
    alignItems: 'flex-end',
    gap: 4
  },
  swapRouteOptionTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  swapRouteOptionSubtitle: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 17
  },
  swapRouteOptionValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '900'
  },
  swapRouteOptionImpact: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  swapSummaryCard: {
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.74)'
          : 'rgba(255,255,255,0.05)'
  },
  swapSummaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16
  },
  swapSummaryLabel: {
    flex: 1,
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700'
  },
  swapSummaryValue: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'right'
  },
  receiveAddressCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: palette.panelBorder,
    gap: 8
  },
  qrCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 28,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.66)'
          : 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  qrSurface: {
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(17,19,26,0.08)',
    padding: 18
  },
  qrPlaceholder: {
    width: 220,
    height: 220,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: palette.panelBorder,
    alignItems: 'center',
    justifyContent: 'center'
  },
  qrPlaceholderText: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: '700'
  },
  receiveActionButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.7)'
          : 'rgba(255,255,255,0.05)'
  },
  receiveActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  receiveActionText: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 14,
    fontWeight: '700'
  },
  qrScannerCard: {
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(10, 7, 20, 0.9)',
    marginBottom: 14
  },
  qrScannerCamera: {
    width: '100%',
    height: 320
  },
  qrScannerEmpty: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  receiveAddressLabel: {
    color: palette.muted,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  receiveAddressValue: {
    color: palette.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700'
  },
  tabletActivityRow: { borderWidth: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.panelBorder, backgroundColor: 'transparent', borderRadius: 0, paddingHorizontal: 0, paddingVertical: 14, gap: 8 },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  activityGlyph: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(159,99,255,0.18)'
  },
  activityGlyphText: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800'
  },
  activityCopy: {
    flex: 1,
    gap: 2
  },
  activityName: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  activityMeta: {
    color: palette.muted,
    fontSize: 13
  },
  activityStatus: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(139,247,198,0.15)'
  },
  activityStatusText: {
    color: palette.mint,
    fontSize: 12,
    fontWeight: '800'
  },
  detailBackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start'
  },
  detailBackText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700'
  },
  assetDetailHeroCard: {
    gap: 20
  },
  assetDetailSectionHeader: {
    gap: 2,
    alignItems: 'flex-start'
  },
  assetDetailSectionHint: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'left',
    opacity: 0.72
  },
  assetDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  assetDetailDisclosure: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  assetDetailDisclosureTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  assetDetailGlyph: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#090b14',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden'
  },
  assetDetailGlyphImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24
  },
  assetDetailGlyphText: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800'
  },
  assetDetailCopy: {
    flex: 1,
    gap: 4
  },
  assetDetailName: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800'
  },
  assetDetailSymbol: {
    color: palette.muted,
    fontSize: 15,
    fontWeight: '700'
  },
  assetDetailStats: {
    gap: 12
  },
  assetDetailAddressCard: {
    gap: 8,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  assetDetailAddressValue: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    fontFamily: 'Courier'
  },
  assetDetailBalanceBlock: {
    gap: 6
  },
  assetDetailBalance: {
    color: palette.text,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.3
  },
  assetDetailBalanceMeta: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: '600'
  },
  assetDetailActionsRow: {
    flexDirection: 'row',
    gap: 9
  },
  assetDetailActionButton: {
    flex: 1,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.07)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.64)'
          : 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.11)'
        : palette.id === 'champagne'
          ? 'rgba(128,93,36,0.08)'
          : 'rgba(255,255,255,0.075)'
  },
  assetDetailDangerActionButton: {
    borderColor: 'rgba(255, 94, 122, 0.2)',
    backgroundColor: 'rgba(255, 94, 122, 0.055)'
  },
  assetDetailActionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(214, 92, 202, 0.13)'
  },
  assetDetailDangerActionIcon: {
    backgroundColor: 'rgba(255, 94, 122, 0.12)'
  },
  assetDetailActionIconDisabled: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.035)'
  },
  assetDetailActionButtonDisabled: {
    flex: 1,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.06)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.52)'
          : 'rgba(255,255,255,0.03)'
  },
  assetDetailActionLabel: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700'
  },
  assetDetailActionLabelMuted: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: '700'
  },
  assetCleanupNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 94, 122, 0.22)',
    backgroundColor: 'rgba(255, 94, 122, 0.07)'
  },
  assetCleanupNoticeText: {
    flex: 1,
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600'
  },
  assetCleanupPanel: {
    gap: 12,
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 94, 122, 0.3)',
    backgroundColor: 'rgba(255, 94, 122, 0.08)'
  },
  assetCleanupTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  assetCleanupWarning: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600'
  },
  assetCleanupButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap'
  },
  assetPriceCard: {
    gap: 14,
    overflow: 'hidden'
  },
  assetPriceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12
  },
  assetPriceSummary: {
    gap: 4
  },
  assetPriceValue: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '900'
  },
  assetPriceChangePositive: {
    color: palette.mint,
    fontSize: 13,
    fontWeight: '800'
  },
  assetPriceChangeNegative: {
    color: '#ff9c9c',
    fontSize: 13,
    fontWeight: '800'
  },
  assetPriceRanges: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.06)'
  },
  assetPriceRange: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 10
  },
  assetPriceRangeActive: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)'
  },
  assetPriceRangeText: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  assetPriceRangeTextActive: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '800'
  },
  assetPriceDates: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  assetMarketGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2
  },
  assetMarketItem: {
    flex: 1,
    minWidth: 0,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.055)'
  },
  assetMarketLabel: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '700'
  },
  assetMarketValue: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  assetPriceDate: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '600'
  },
  assetPriceEmpty: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18
  },
  assetPriceEmptyText: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center'
  },
  assetActivityCard: {
    gap: 12
  },
  assetActivityHeader: {
    gap: 3
  },
  assetActivityDetailCard: {
    gap: 24
  },
  assetActivityDetailTitle: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '900'
  },
  assetActivityDetailSection: {
    gap: 8
  },
  assetActivityDetailValue: {
    color: palette.text,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700'
  },
  assetActivityAmount: {
    color: palette.mint,
    fontSize: 22,
    fontWeight: '900'
  },
  assetActivityExplorerButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  mnemonicDiscovery: {
    gap: 12
  },
  mnemonicAccountList: {
    gap: 8
  },
  mnemonicAccountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor: 'rgba(255,255,255,0.035)'
  },
  mnemonicAccountCardSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.mint,
    backgroundColor: 'rgba(139,247,198,0.08)'
  },
  mnemonicAccountCopy: {
    flex: 1,
    gap: 3
  },
  mnemonicAccountTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  mnemonicAccountAddress: {
    color: palette.text,
    fontSize: 13,
    fontFamily: 'Courier'
  },
  mnemonicAccountPath: {
    color: palette.muted,
    fontSize: 11,
    fontFamily: 'Courier'
  },
  ledgerScanMoreBlock: {
    gap: 10,
    paddingTop: 4
  },
  assetDetailStat: {
    gap: 4
  },
  assetDetailMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16
  },
  assetDetailLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  assetDetailValue: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800'
  },
  assetDetailMeta: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600'
  },
  assetDetailMetaMono: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: 'Courier'
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  dappModeGrid: {
    flexDirection: 'row',
    gap: 10
  },
  dappModeCard: {
    flex: 1,
    gap: 6,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.04)'
  },
  dappModeCardActive: {
    borderColor: palette.primaryButton,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.14)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.88)'
          : 'rgba(255,255,255,0.1)'
  },
  dappModeTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  dappModeTitleActive: {
    color: palette.text
  },
  dappModeDetail: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18
  },
  dappModeDetailActive: {
    color: palette.text
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  themeChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  themeChipActive: {
    backgroundColor: palette.softPanel,
    borderColor: palette.primaryButton
  },
  themeChipText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700'
  },
  themeChipTextActive: {
    color: palette.text
  },
  customThemeEditor: {
    gap: 12
  },
  customThemeField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  customThemeSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  customThemeInput: {
    flex: 1
  },
  settingsCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4
  },
  settingsTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800'
  },
  settingsMono: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 24,
    fontFamily: 'Courier'
  },
  exportSecretCard: {
    gap: 8,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  exportSecretLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  footerShell: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 0,
    borderWidth: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.panelBorder,
    backgroundColor: palette.footerBg,
    shadowColor: '#000',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8
  },
  footerButton: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 12
  },
  footerButtonActive: {
    backgroundColor: 'transparent'
  },
  footerGlyph: {
    color: palette.text,
    fontSize: 23,
    lineHeight: 24,
    includeFontPadding: false,
    textAlign: 'center'
  },
  footerLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  footerLabelActive: {
    color: palette.text
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  paperSegments: {
    marginTop: 2
  },
  setupOptionStack: {
    gap: 10
  },
  setupOptionCard: {
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  setupOptionCardActive: {
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderColor: palette.grape
  },
  setupOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  setupOptionTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  setupOptionTitleActive: {
    color: palette.grape
  },
  setupOptionMeta: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19
  },
  setupOptionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  setupOptionBadgeText: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700'
  },
  paperInput: {
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  paperInputContent: {
    minHeight: 56,
    color: palette.text
  },
  paperTextAreaContent: {
    minHeight: 120,
    textAlignVertical: 'top'
  },
  paperOutline: {
    borderRadius: 20,
    borderColor: palette.panelBorder
  },
  paperPrimaryButton: {
    borderRadius: 20,
    shadowColor: palette.primaryButton,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8
  },
  paperSecondaryButton: {
    borderRadius: 18,
    backgroundColor: palette.id === 'apple' ? 'rgba(255,255,255,0.11)' : 'transparent'
  },
  paperDangerButton: {
    borderRadius: 18,
    borderColor: `${palette.danger}66`,
    backgroundColor: `${palette.danger}0f`
  },
  inlineActionText: {
    color: palette.grape,
    fontSize: 13,
    fontWeight: '800'
  },
  communityShortcutRow: {
    flexDirection: 'row',
    gap: 10
  },
  communityShortcutStack: {
    gap: 8
  },
  communityShortcutCard: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.05)'
  },
  communityShortcutLabel: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    textTransform: 'uppercase'
  },
  communityShortcutValue: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18
  },
  communityShortcutMeta: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  communityInlineShortcut: {
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.04)'
  },
  communityInlineShortcutLabel: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    textTransform: 'uppercase'
  },
  communityInlineShortcutValue: {
    marginTop: 2,
    color: palette.text,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 18
  },
  communityInlineShortcutMeta: {
    marginTop: 2,
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  successBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(139,247,198,0.22)',
    backgroundColor: 'rgba(139,247,198,0.12)'
  },
  successBoxText: {
    color: palette.mint,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20
  },
  governanceParticipation: {
    gap: 4
  },
  governanceResults: {
    gap: 10
  },
  governanceResultRow: {
    gap: 6
  },
  governanceResultLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12
  },
  governanceResultTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: palette.panelBorder
  },
  governanceResultFill: {
    height: 4,
    backgroundColor: palette.mint
  },
  governanceDetailsToggle: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  governanceProposalHeader: {
    gap: 10
  },
  governanceProposalCopy: {
    flex: 1,
    gap: 4
  },
  governanceProposalTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800'
  },
  governanceProposalBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8
  },
  governanceStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  },
  governanceStatusPillSuccess: {
    backgroundColor: 'rgba(139,247,198,0.14)',
    borderColor: 'rgba(139,247,198,0.1)'
  },
  governanceStatusPillWarning: {
    backgroundColor: 'rgba(255,212,121,0.14)',
    borderColor: 'rgba(255,212,121,0.12)'
  },
  governanceStatusPillText: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  governanceStatusPillTextSuccess: {
    color: palette.mint
  },
  governanceStatusPillTextWarning: {
    color: palette.warning
  },
  governanceHubCard: {
    gap: 22,
    overflow: 'hidden'
  },
  governanceHubHeader: {
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 2
  },
  governanceDaoList: {
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.68)'
          : 'rgba(255,255,255,0.04)'
  },
  governanceDaoRow: {
    minHeight: 72,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.panelBorder
  },
  governanceDaoRowActive: {
    backgroundColor:
      palette.id === 'champagne'
        ? 'rgba(117,67,54,0.08)'
        : 'rgba(255,255,255,0.07)'
  },
  governanceDaoIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.softPanel
  },
  governanceDaoPowerList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 10,
    rowGap: 2
  },
  governanceDaoPowerText: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16
  },
  governanceDaoPowerValue: {
    color: palette.text,
    fontWeight: '800'
  },
  governanceDaoBackText: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700'
  },
  governanceRecentSection: {
    gap: 9
  },
  governanceRecentList: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.68)'
          : 'rgba(255,255,255,0.04)'
  },
  governanceRecentRow: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.panelBorder
  },
  governanceRecentTitle: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  governanceRecentMeta: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16
  },
  governanceRecentVote: {
    maxWidth: '36%',
    color: palette.mint,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    textAlign: 'right'
  },
  governanceEmptyState: {
    gap: 7,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: palette.panelBorder
  },
  governanceMetricText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '700'
  },
  governanceVoteActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  governanceEligibilityCard: {
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.08)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.68)'
          : 'rgba(255,255,255,0.04)'
  },
  governanceEligibilityActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  governanceVoteButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.primaryButton
  },
  governanceVoteButtonText: {
    color: palette.primaryButtonText,
    fontSize: 14,
    fontWeight: '800'
  },
  governanceVoteButtonSecondary: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.06)'
  },
  governanceVoteButtonSecondaryText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800'
  },
  governanceOpenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.12)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.82)'
          : 'rgba(255,255,255,0.08)'
  },
  governanceOpenButtonText: {
    color: palette.text,
    fontSize: 12,
    fontWeight: '800'
  },
  communityDetailCard: {
    borderWidth: 1,
    borderColor: palette.panelBorder,
    borderRadius: 16,
    padding: 14,
    gap: 12
  },
  communityDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44
  },
  communityScore: {
    color: palette.text,
    fontSize: 32,
    fontWeight: '900',
    flexShrink: 1
  },
  communityIconButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  communityIdentityGroup: {
    borderTopWidth: 1,
    borderColor: palette.panelBorder,
    paddingTop: 8,
    gap: 2
  },
  reputationSummaryGrid: {
    flexDirection: 'row',
    gap: 10
  },
  reputationSummaryCard: {
    flex: 1,
    gap: 4,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.1)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.76)'
          : 'rgba(255,255,255,0.06)'
  },
  reputationSummaryLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase'
  },
  reputationSummaryValue: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '900'
  },
  reputationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  reputationLeading: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  reputationAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  reputationAvatarImage: {
    width: '100%',
    height: '100%'
  },
  reputationAvatarText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '800'
  },
  reputationCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3
  },
  reputationName: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  reputationMeta: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18
  },
  reputationPoints: {
    alignItems: 'flex-end',
    gap: 3
  },
  reputationPointsMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  reputationPointsValue: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '900'
  },
  reputationPointsLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  reputationSpaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.panelBorder,
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.09)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.72)'
          : 'rgba(255,255,255,0.05)'
  },
  reputationSpaceCopy: {
    flex: 1,
    gap: 4
  },
  reputationSpaceActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  reputationSpaceTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800'
  },
  reputationSpaceMono: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'Courier'
  },
  reputationRemoveButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 94, 122, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 94, 122, 0.14)'
  },
  reputationOpenButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor:
      palette.id === 'apple'
        ? 'rgba(255,255,255,0.12)'
        : palette.id === 'champagne'
          ? 'rgba(255,255,255,0.82)'
          : 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: palette.panelBorder
  }
  });
}
