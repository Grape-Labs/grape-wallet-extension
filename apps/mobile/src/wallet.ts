import bs58 from 'bs58';
import { eraseLocalWalletData } from './walletReset';
import { estimateUsdcBridgeFees } from './bridgeFees';
import { bridgeToken, validateBridgeAssetQuote, type BridgeAsset, type BridgeAssetQuote } from '@grape/core';
import { getSolanaWireMessage, readSolanaSwapBalance, solanaSwapRpc } from './solanaSwapRpc';
import { assertPreparedRoute, assertRouteBudget, findRouteMaximum } from './routeFees';
import { recoverSubmissionJournal } from './submissionJournal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';

import {
  base64ToBytes,
  bytesToBase64,
  createDeviceLinkPayloadText,
  DEFAULT_AUTO_CONNECT_ENABLED,
  DEFAULT_CUSTOM_THEME,
  DEFAULT_DAPP_APPROVAL_MODE,
  decryptText,
  DEFAULT_THEME,
  DEFAULT_THEME_BACKGROUND_STYLE,
  DEFAULT_THEME_MOTION_INTENSITY,
  extractExecutableBridgeTransactionRequest,
  isValidBridgeRecipient,
  assertBridgeRecipient,
  GRAPE_VERIFICATION_REQUIRED_DAO_ID,
  seedGrapeCommunitySpaces,
  encryptText,
  normalizeCustomTheme,
  normalizeDappApprovalMode,
  normalizeTheme,
  normalizeThemeBackgroundStyle,
  normalizeThemeMotionIntensity,
  parseDeviceLinkPayloadText,
  type CustomThemeConfig,
  type DeviceLinkHandoffPayload,
  type DeviceLinkPreferencesSnapshot,
  type DeviceLinkSessionRecord,
  type DappApprovalMode,
  type GrapeChain,
  type GrapeTheme,
  type ThemeBackgroundStyle,
  type ThemeMotionIntensity,
  type VaultSecret,
  type WalletSetupState
} from '@grape/core';
import { generateWalletMnemonic, type WalletMnemonicLength, validateWalletMnemonic } from '../../../packages/solana/src/mnemonic';
import {
  createMobileJupiterSwapTransaction,
  fetchMobileJupiterQuote,
  fetchMobileLifiSwapQuote,
  fetchMobileLifiTokenPrice,
  fetchMobileJupiterPrices,
  fetchMobileNativeBridgeQuote,
  fetchMobileShyftTransactionHistory,
  fetchMobileShyftWalletTokens,
  formatUsdValue,
  getMobileEthereumRpcUrl,
  getMobileSupportedBridgeDestinations,
  getMobileMonadRpcUrl,
  getMobileSuiRpcUrl,
  getMobileSolanaRpcUrl,
  getMobileShyftApiKey,
  MOBILE_SOLANA_DEFAULT_RPC_URL,
  MOBILE_LIFI_NATIVE_TOKEN_ADDRESS,
  type MobileBridgeQuoteSummary,
  type MobileJupiterQuoteResponse
} from './config';
import {
  deriveMobileSuiAccount0,
  exportMobileSuiWalletSecret,
  formatMobileSuiAmount,
  getMobileSuiHoldings,
  getMobileSuiCollectibles,
  getMobileSuiSendUnsupportedMessage,
  importMobileSuiPrivateKey
} from './sui';
import {
  resolveMobileGovernanceProgramVersion,
  type MobileGovernanceResponse,
  type MobileGovernanceVoteResponse
} from './governance';
import type { MobileReputationResponse } from './reputation';
import type { MobileVerificationResponse } from './verification';
import type { MobilePasskeyWalletConfig } from './passkeys';
import { GRAPE_PASSKEY_WALLET_SPEC_VERSION } from '../../../packages/core/src/passkeys';
import {
  ZcashIndexerClient,
  deriveZcashAccount,
  importZcashPrivateKey,
  sendZcashTransparent,
  estimateZcashTransfer
} from '@grape/zcash';

export type MobileWalletSource = 'created' | 'imported-mnemonic' | 'imported-private-key' | 'ledger';

export type MobileWallet = {
  id: string;
  name: string;
  chain: GrapeChain;
  address: string;
  derivationPath: string;
  source: MobileWalletSource;
  secretRef: string;
  ledgerDeviceId?: string;
};

export type MobileActivity = {
  id: string;
  chain: GrapeChain;
  walletId: string;
  type: string;
  title: string;
  subtitle: string;
  amountLabel: string;
  timestamp: number;
  signature: string;
  status: 'success' | 'failed' | 'unknown';
  source?: 'local' | 'shyft' | 'rpc';
  assetIds?: string[];
  feeLabel?: string;
  fromAddress?: string;
  toAddress?: string;
};

export type MobileWalletState = {
  setup: WalletSetupState;
  selectedChain: GrapeChain;
  selectedTheme: GrapeTheme;
  customTheme: CustomThemeConfig;
  themeBackgroundStyle: ThemeBackgroundStyle;
  themeMotionIntensity: ThemeMotionIntensity;
  autoConnectEnabled: boolean;
  dappApprovalMode: DappApprovalMode;
  selectedWalletIds: Partial<Record<GrapeChain, string>>;
  trustedDappOrigins: string[];
  communityTrackingDefaultsApplied?: boolean;
  trackedReputationSpaceIds: string[];
  trackedVerificationSpaceIds: string[];
  trackedGovernanceDaoIds: string[];
  wallets: MobileWallet[];
  credentialKind: MobileCredentialKind;
  passwordSalt: string;
  passwordHash: string;
  passkeyWallet?: MobilePasskeyWalletConfig;
  privacyMode: boolean;
  hideZeroBalances: boolean;
  hideLowValueTokens: boolean;
  rebalanceAddonEnabled: boolean;
  privateBalanceAddonEnabled?: boolean;
  hiddenPrivateBalances?: string[];
  biometricEnabled: boolean;
  hapticsEnabled?: boolean;
  activities: MobileActivity[];
};

export type MobileCredentialKind = 'password' | 'passcode';

export type MobileAsset = {
  id: string;
  name: string;
  symbol: string;
  amountLabel: string;
  amountUi?: number;
  valueLabel: string;
  priceUsd?: number | null;
  priceChange24h?: number | null;
  logoUri?: string;
  chain: GrapeChain;
  address?: string;
  metadataSource?: 'native' | 'shyft' | 'rpc';
  decimals?: number;
  description?: string;
  tokenType?: 'native' | 'spl' | 'erc20' | 'sui-coin' | 'nft';
  accountAddress?: string;
  programId?: string;
  assetClass?: 'crypto' | 'stablecoin' | 'stock';
};

export type MobileWalletExport = {
  chain: GrapeChain;
  privateKey: string;
  sourceKind: 'mnemonic' | 'private-key';
};

export type MobileDerivedAccountCandidate = {
  index: number;
  address: string;
  derivationPath: string;
  lamports: number;
  balanceLabel: string;
};

export type MobileDeviceLinkSession = DeviceLinkSessionRecord;

export type MobileSwapQuote = {
  inputMint: string;
  outputMint: string;
  inputAmountUi: string;
  slippageBps: number;
  selectedRouteId: string;
  routes: Array<{
    id: string;
    label: string;
    quoteResponse: MobileJupiterQuoteResponse | Record<string, unknown>;
    outputAmountUi: string;
    priceImpactPct: string | null;
    routeLabels: string[];
  }>;
};

export type MobileSwapExecuteResponse = {
  signature: string;
  inputMint: string;
  outputMint: string;
  inputAmountUi: string;
  outputAmountUi: string;
};

export type MobileBridgeExecuteResponse = {
  signature: string;
  fromChain: GrapeChain;
  toChain: GrapeChain;
  fromAmountUi: string;
  toAmountUi: string;
  fromSymbol: string;
  toSymbol: string;
  destinationAddress: string;
};

type StoredSecretPayload =
  | {
      kind: 'mnemonic';
      mnemonic: string;
    }
  | {
      kind: 'private-key';
      secretKey: string;
    };

const STORAGE_KEY = 'grape:mobile:state';
const SECRET_PREFIX = 'grapemobilesecret';
const DEFAULT_CHAIN: GrapeChain = 'solana';
const DEFAULT_MOBILE_CREDENTIAL_KIND: MobileCredentialKind = 'passcode';
const DEFAULT_SOLANA_NETWORK = 'mainnet-beta';
const DEFAULT_SUI_NETWORK = 'mainnet';
const DEFAULT_EVM_NETWORK = 'mainnet';
const SOLANA_LEGACY_TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const MOBILE_WALLET_PASSCODE_LENGTH = 6;
const SOLANA_TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const JUPITER_SOL_MINT = 'So11111111111111111111111111111111111111112';
const MOBILE_SOLANA_ASSET_CACHE_TTL_MS = 30_000;
const mobileSolanaAssetCache = new Map<string, { expiresAt: number; assets: MobileAsset[] }>();
const MOBILE_TOKEN_METADATA_STORAGE_KEY = 'grape:mobile:token-metadata-cache';
const MOBILE_ASSET_SNAPSHOT_PREFIX = 'grape:mobile:asset-snapshot:';
const MOBILE_TOKEN_METADATA_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
type MobileCachedTokenMetadata = {
  name?: string;
  symbol?: string;
  logoUri?: string;
  decimals?: number;
  refreshedAt: number;
};
const MOBILE_REPUTATION_CACHE_TTL_MS = 30_000;
const mobileReputationCache = new Map<string, { expiresAt: number; data: MobileReputationResponse }>();
const MOBILE_VERIFICATION_CACHE_TTL_MS = 30_000;
const mobileVerificationCache = new Map<string, { expiresAt: number; data: MobileVerificationResponse }>();
const MOBILE_GOVERNANCE_CACHE_TTL_MS = 30_000;
const mobileGovernanceCache = new Map<string, { expiresAt: number; data: MobileGovernanceResponse }>();
const MOBILE_DEVICE_LINK_TTL_MS = 10 * 60 * 1000;
const MOBILE_DEVICE_LINK_KDF_ITERATIONS = 20_000;
const MOBILE_DEVICE_LINK_MAX_IMPORT_ITERATIONS = 50_000;

async function loadMobileTokenMetadataCache(): Promise<Record<string, MobileCachedTokenMetadata>> {
  try {
    const raw = await AsyncStorage.getItem(MOBILE_TOKEN_METADATA_STORAGE_KEY);
    return raw ? JSON.parse(raw) as Record<string, MobileCachedTokenMetadata> : {};
  } catch {
    return {};
  }
}

async function storeMobileTokenMetadata(
  metadataByMint: Record<string, { name?: string; symbol?: string; logoUri?: string; decimals?: number }>
) {
  const entries = Object.entries(metadataByMint);
  if (entries.length === 0) return;
  const cache = await loadMobileTokenMetadataCache();
  const refreshedAt = Date.now();
  for (const [mint, metadata] of entries) {
    cache[mint] = { ...cache[mint], ...metadata, refreshedAt };
  }
  const boundedCache = Object.fromEntries(
    Object.entries(cache)
      .sort(([, left], [, right]) => right.refreshedAt - left.refreshedAt)
      .slice(0, 2_000)
  );
  await AsyncStorage.setItem(MOBILE_TOKEN_METADATA_STORAGE_KEY, JSON.stringify(boundedCache));
}

function normalizeWalletAddressKey(chain: GrapeChain, address: string) {
  const trimmed = address.trim();
  if (chain === 'solana' || chain === 'sui') {
    return trimmed;
  }

  return trimmed.toLowerCase();
}

function dedupeWallets(wallets: MobileWallet[]) {
  const seen = new Map<string, MobileWallet>();
  const duplicateWalletIdMap = new Map<string, string>();

  wallets.forEach((wallet) => {
    const dedupeKey = `${wallet.chain}:${normalizeWalletAddressKey(wallet.chain, wallet.address)}`;
    const existing = seen.get(dedupeKey);
    if (!existing) {
      seen.set(dedupeKey, wallet);
      return;
    }

    duplicateWalletIdMap.set(wallet.id, existing.id);
  });

  return {
    wallets: [...seen.values()],
    duplicateWalletIdMap
  };
}

function findExistingWalletByAddress(wallets: MobileWallet[], chain: GrapeChain, address: string) {
  const normalizedAddress = normalizeWalletAddressKey(chain, address);
  return wallets.find(
    (wallet) => wallet.chain === chain && normalizeWalletAddressKey(wallet.chain, wallet.address) === normalizedAddress
  );
}

function loadSolanaDeriveModule() {
  return require('../../../packages/solana/src/derive') as typeof import('../../../packages/solana/src/derive');
}

function loadSolanaNetworksModule() {
  return require('../../../packages/solana/src/networks') as typeof import('../../../packages/solana/src/networks');
}

function loadSolanaSigningModule() {
  return require('../../../packages/solana/src/signing') as typeof import('../../../packages/solana/src/signing');
}

function loadSolanaTransfersModule() {
  return require('../../../packages/solana/src/transfers') as typeof import('../../../packages/solana/src/transfers');
}

function loadSolanaWeb3Module() {
  return require('@solana/web3.js') as typeof import('@solana/web3.js');
}

function loadEthereumModule() {
  return require('@grape/ethereum') as typeof import('@grape/ethereum');
}

function loadMonadModule() {
  return require('@grape/monad') as typeof import('@grape/monad');
}

export function createEmptyMobileWalletState(): MobileWalletState {
  return {
    setup: 'empty',
    selectedChain: DEFAULT_CHAIN,
    selectedTheme: DEFAULT_THEME,
    customTheme: DEFAULT_CUSTOM_THEME,
    themeBackgroundStyle: DEFAULT_THEME_BACKGROUND_STYLE,
    themeMotionIntensity: DEFAULT_THEME_MOTION_INTENSITY,
    autoConnectEnabled: DEFAULT_AUTO_CONNECT_ENABLED,
    dappApprovalMode: DEFAULT_DAPP_APPROVAL_MODE,
    selectedWalletIds: {},
    trustedDappOrigins: [],
    communityTrackingDefaultsApplied: true,
    trackedReputationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedVerificationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedGovernanceDaoIds: [],
    wallets: [],
    credentialKind: DEFAULT_MOBILE_CREDENTIAL_KIND,
    passwordSalt: '',
    passwordHash: '',
    passkeyWallet: undefined,
    privacyMode: false,
    hideZeroBalances: true,
    hideLowValueTokens: false,
    rebalanceAddonEnabled: false,
    biometricEnabled: false,
    activities: []
  };
}

export function createWalletMnemonic(length: WalletMnemonicLength = 12): string {
  return generateWalletMnemonic(length);
}

export function isValidMnemonic(value: string) {
  return validateWalletMnemonic(value.trim());
}

export async function loadMobileWalletState(): Promise<MobileWalletState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return createEmptyMobileWalletState();
  }

  const parsed = JSON.parse(raw) as Partial<MobileWalletState>;
  const baseState: MobileWalletState = {
    ...createEmptyMobileWalletState(),
    ...parsed,
    communityTrackingDefaultsApplied: parsed.communityTrackingDefaultsApplied === true,
    wallets: Array.isArray(parsed.wallets) ? parsed.wallets : [],
    selectedWalletIds: parsed.selectedWalletIds ?? {},
    trustedDappOrigins: Array.isArray(parsed.trustedDappOrigins) ? parsed.trustedDappOrigins : [],
    trackedReputationSpaceIds: Array.isArray(parsed.trackedReputationSpaceIds) ? parsed.trackedReputationSpaceIds : [],
    trackedVerificationSpaceIds: Array.isArray(parsed.trackedVerificationSpaceIds) ? parsed.trackedVerificationSpaceIds : [],
    trackedGovernanceDaoIds: Array.isArray(parsed.trackedGovernanceDaoIds) ? parsed.trackedGovernanceDaoIds : [],
    activities: Array.isArray(parsed.activities) ? parsed.activities : []
  };

  let normalized = normalizeMobileWalletState(baseState);
  if (!normalized.wallets.some((wallet) => wallet.chain === 'zcash')) {
    const mnemonicWallet = normalized.wallets.find((wallet) => wallet.source === 'created' || wallet.source === 'imported-mnemonic');
    if (mnemonicWallet) {
      const secret = await loadWalletSecretWithWalletFallback(normalized, mnemonicWallet).catch(() => null);
      if (secret?.kind === 'mnemonic') {
        const account = deriveZcashAccount(secret.mnemonic);
        const zcashWallet = createWallet(
          mnemonicWallet.name,
          'zcash',
          account.address,
          account.derivationPath,
          mnemonicWallet.source,
          mnemonicWallet.secretRef
        );
        normalized = normalizeMobileWalletState({
          ...normalized,
          wallets: [...normalized.wallets, zcashWallet],
          selectedWalletIds: { ...normalized.selectedWalletIds, zcash: zcashWallet.id }
        });
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      }
    }
  }

  if (parsed.communityTrackingDefaultsApplied !== true) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  }
  // Recover broadcast records if the main wallet-state write was interrupted.
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith('grape:submission:'));
    const entries = await AsyncStorage.multiGet(keys);
    normalized = { ...normalized, activities: recoverSubmissionJournal(normalized.activities, entries, normalized.wallets) };
  } catch { /* Main wallet state remains available if journal storage is unavailable. */ }
  return normalized;
}

export async function persistMobileWalletState(state: MobileWalletState) {
  const normalized = normalizeMobileWalletState(state);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  // Journal records are only removed after their activity is durably in wallet state.
  const journalKeys = normalized.activities.filter((item) => item.source === 'local' && item.signature)
    .map((item) => `grape:submission:${item.walletId}:${item.signature}`);
  if (journalKeys.length) await AsyncStorage.multiRemove(journalKeys).catch(() => undefined);
}

export async function updateMobileWalletLabel(
  state: MobileWalletState,
  walletId: string,
  label: string
): Promise<MobileWalletState> {
  const normalizedLabel = label.trim();
  if (!normalizedLabel) throw new Error('Wallet label cannot be empty.');
  if (normalizedLabel.length > 64) throw new Error('Wallet label must be 64 characters or fewer.');
  if (!state.wallets.some((wallet) => wallet.id === walletId)) throw new Error('Wallet not found.');

  const nextState = normalizeMobileWalletState({
    ...state,
    wallets: state.wallets.map((wallet) => wallet.id === walletId ? { ...wallet, name: normalizedLabel } : wallet)
  });
  await persistMobileWalletState(nextState);
  return nextState;
}

export async function createWalletSet(input: {
  mnemonic: string;
  password: string;
  source: MobileWalletSource;
  credentialKind?: MobileCredentialKind;
  passkeyWallet?: MobilePasskeyWalletConfig;
  solanaAccounts?: MobileDerivedAccountCandidate[];
}): Promise<MobileWalletState> {
  const mnemonic = input.mnemonic.trim();
  if (!validateWalletMnemonic(mnemonic)) {
    throw new Error('Recovery phrase is invalid.');
  }
  const credentialKind = resolveMobileCredentialKind(
    input.credentialKind,
    false,
    Boolean(input.passkeyWallet)
  );
  if (!input.passkeyWallet && !validateMobileWalletCredential(input.password, credentialKind)) {
    throw new Error(getInvalidMobileCredentialMessage(credentialKind));
  }

  const secretRef = createSecretRef();
  const payload: StoredSecretPayload = { kind: 'mnemonic', mnemonic };
  await setItemAsync(toSecureStoreKey(secretRef), JSON.stringify(payload));

  const passwordSalt = createSecretRef();
  const passwordHash = await createPasswordHash(input.password, passwordSalt);
  const walletLabel = getNextWalletLabel([]);
  const wallets = await createDerivedWallets(secretRef, mnemonic, input.source, walletLabel, input.solanaAccounts);

  const state: MobileWalletState = {
    setup: 'ready',
    selectedChain: DEFAULT_CHAIN,
    selectedTheme: DEFAULT_THEME,
    customTheme: DEFAULT_CUSTOM_THEME,
    themeBackgroundStyle: DEFAULT_THEME_BACKGROUND_STYLE,
    themeMotionIntensity: DEFAULT_THEME_MOTION_INTENSITY,
    autoConnectEnabled: DEFAULT_AUTO_CONNECT_ENABLED,
    dappApprovalMode: DEFAULT_DAPP_APPROVAL_MODE,
    selectedWalletIds: wallets.reduce<Partial<Record<GrapeChain, string>>>((selected, wallet) => {
      if (!selected[wallet.chain]) selected[wallet.chain] = wallet.id;
      return selected;
    }, {}),
    trustedDappOrigins: [],
    communityTrackingDefaultsApplied: true,
    trackedReputationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedVerificationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedGovernanceDaoIds: [],
    wallets,
    credentialKind,
    passwordSalt,
    passwordHash,
    passkeyWallet: input.passkeyWallet,
    privacyMode: false,
    hideZeroBalances: true,
    hideLowValueTokens: false,
    rebalanceAddonEnabled: false,
    biometricEnabled: false,
    activities: []
  };

  const normalized = normalizeMobileWalletState(state);
  await persistMobileWalletState(normalized);
  return normalized;
}

export async function addWalletSet(input: {
  state: MobileWalletState;
  mnemonic: string;
  source: MobileWalletSource;
  solanaAccounts?: MobileDerivedAccountCandidate[];
}): Promise<MobileWalletState> {
  const mnemonic = input.mnemonic.trim();
  if (!validateWalletMnemonic(mnemonic)) {
    throw new Error('Recovery phrase is invalid.');
  }

  const walletLabel = getNextWalletLabel(input.state.wallets);
  const secretRef = createSecretRef();
  const addedWallets = await createDerivedWallets(secretRef, mnemonic, input.source, walletLabel, input.solanaAccounts);
  const duplicateWallet = addedWallets.find((wallet) => findExistingWalletByAddress(input.state.wallets, wallet.chain, wallet.address));
  if (duplicateWallet) {
    throw new Error(`This ${duplicateWallet.chain} wallet already exists in Grape.`);
  }

  const payload: StoredSecretPayload = { kind: 'mnemonic', mnemonic };
  await setItemAsync(toSecureStoreKey(secretRef), JSON.stringify(payload));
  const nextState: MobileWalletState = {
    ...input.state,
    setup: 'ready',
    wallets: [...input.state.wallets, ...addedWallets],
    selectedWalletIds: {
      ...input.state.selectedWalletIds,
      ...addedWallets.reduce<Partial<Record<GrapeChain, string>>>((selected, wallet) => {
        if (!selected[wallet.chain]) selected[wallet.chain] = wallet.id;
        return selected;
      }, {})
    }
  };

  const normalized = normalizeMobileWalletState(nextState);
  await persistMobileWalletState(normalized);
  return normalized;
}

export async function createPrivateKeyWallet(input: {
  chain: GrapeChain;
  privateKey: string;
  password: string;
  credentialKind?: MobileCredentialKind;
}): Promise<MobileWalletState> {
  const importedWallet = await importPrivateKeyWallet(input.chain, input.privateKey.trim());
  const credentialKind = resolveMobileCredentialKind(input.credentialKind, false, false);
  if (!validateMobileWalletCredential(input.password, credentialKind)) {
    throw new Error(getInvalidMobileCredentialMessage(credentialKind));
  }
  const secretRef = createSecretRef();
  const payload: StoredSecretPayload = { kind: 'private-key', secretKey: importedWallet.secretKey };
  await setItemAsync(toSecureStoreKey(secretRef), JSON.stringify(payload));

  const walletLabel = getNextWalletLabel([]);
  const wallet = createWallet(walletLabel, input.chain, importedWallet.address, importedWallet.derivationPath, 'imported-private-key', secretRef);
  const passwordSalt = createSecretRef();
  const passwordHash = await createPasswordHash(input.password, passwordSalt);

  const state: MobileWalletState = {
    setup: 'ready',
    selectedChain: input.chain,
    selectedTheme: DEFAULT_THEME,
    customTheme: DEFAULT_CUSTOM_THEME,
    themeBackgroundStyle: DEFAULT_THEME_BACKGROUND_STYLE,
    themeMotionIntensity: DEFAULT_THEME_MOTION_INTENSITY,
    autoConnectEnabled: DEFAULT_AUTO_CONNECT_ENABLED,
    dappApprovalMode: DEFAULT_DAPP_APPROVAL_MODE,
    selectedWalletIds: {
      [input.chain]: wallet.id
    },
    trustedDappOrigins: [],
    communityTrackingDefaultsApplied: true,
    trackedReputationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedVerificationSpaceIds: [GRAPE_VERIFICATION_REQUIRED_DAO_ID],
    trackedGovernanceDaoIds: [],
    wallets: [wallet],
    credentialKind,
    passwordSalt,
    passwordHash,
    passkeyWallet: undefined,
    privacyMode: false,
    hideZeroBalances: true,
    hideLowValueTokens: false,
    rebalanceAddonEnabled: false,
    biometricEnabled: false,
    activities: []
  };

  const normalized = normalizeMobileWalletState(state);
  await persistMobileWalletState(normalized);
  return normalized;
}

export async function addPrivateKeyWallet(input: {
  state: MobileWalletState;
  chain: GrapeChain;
  privateKey: string;
}): Promise<MobileWalletState> {
  const importedWallet = await importPrivateKeyWallet(input.chain, input.privateKey.trim());
  const existingWallet = findExistingWalletByAddress(input.state.wallets, input.chain, importedWallet.address);
  if (existingWallet) {
    throw new Error(`This ${input.chain} wallet already exists in Grape.`);
  }

  const secretRef = createSecretRef();
  const payload: StoredSecretPayload = { kind: 'private-key', secretKey: importedWallet.secretKey };
  await setItemAsync(toSecureStoreKey(secretRef), JSON.stringify(payload));

  const walletLabel = getNextWalletLabel(input.state.wallets);
  const wallet = createWallet(walletLabel, input.chain, importedWallet.address, importedWallet.derivationPath, 'imported-private-key', secretRef);
  const nextState: MobileWalletState = {
    ...input.state,
    setup: 'ready',
    selectedChain: input.chain,
    wallets: [...input.state.wallets, wallet],
    selectedWalletIds: {
      ...input.state.selectedWalletIds,
      [input.chain]: wallet.id
    }
  };

  const normalized = normalizeMobileWalletState(nextState);
  await persistMobileWalletState(normalized);
  return normalized;
}

export async function addMobileLedgerWallets(input: {
  state: MobileWalletState;
  deviceId: string;
  accounts: MobileDerivedAccountCandidate[];
}): Promise<MobileWalletState> {
  if (input.accounts.length === 0) throw new Error('Choose at least one Ledger account.');
  const duplicates = input.accounts.filter((account) =>
    findExistingWalletByAddress(input.state.wallets, 'solana', account.address)
  );
  if (duplicates.length > 0) throw new Error('One or more selected Ledger accounts already exist in Grape.');

  const walletLabel = getNextWalletLabel(input.state.wallets);
  const addedWallets = input.accounts.map((account, index) => ({
    ...createWallet(
      input.accounts.length > 1 ? `${walletLabel} · Ledger ${index + 1}` : `${walletLabel} · Ledger`,
      'solana',
      account.address,
      account.derivationPath,
      'ledger',
      ''
    ),
    ledgerDeviceId: input.deviceId
  }));
  const nextState = normalizeMobileWalletState({
    ...input.state,
    wallets: [...input.state.wallets, ...addedWallets],
    selectedChain: 'solana',
    selectedWalletIds: { ...input.state.selectedWalletIds, solana: addedWallets[0].id }
  });
  await persistMobileWalletState(nextState);
  return nextState;
}

export async function createMobileLedgerWalletState(input: {
  deviceId: string;
  accounts: MobileDerivedAccountCandidate[];
  password: string;
  credentialKind?: MobileCredentialKind;
}): Promise<MobileWalletState> {
  const credentialKind = resolveMobileCredentialKind(input.credentialKind, false, false);
  if (!validateMobileWalletCredential(input.password, credentialKind)) {
    throw new Error(getInvalidMobileCredentialMessage(credentialKind));
  }
  const passwordSalt = createSecretRef();
  const passwordHash = await createPasswordHash(input.password, passwordSalt);
  const baseState = {
    ...createEmptyMobileWalletState(),
    setup: 'ready' as const,
    credentialKind,
    passwordSalt,
    passwordHash
  };
  return addMobileLedgerWallets({ state: baseState, deviceId: input.deviceId, accounts: input.accounts });
}

/** Local recovery path: no forgotten app password is required to erase this installation. */
export async function resetMobileWalletState(state: MobileWalletState): Promise<MobileWalletState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const persisted = raw ? JSON.parse(raw) as MobileWalletState : null;
  const refs = [...state.wallets, ...(persisted?.wallets ?? [])].map(wallet => wallet.secretRef).filter(Boolean);
  const secretKeys = refs.flatMap(getSecureStoreKeyCandidates);
  secretKeys.push('grape.solana-rpc.v1');
  await eraseLocalWalletData({ secretKeys, storage: AsyncStorage, deleteSecret: deleteItemAsync });
  return createEmptyMobileWalletState();
}

export async function removeMobileWallet(input: {
  state: MobileWalletState;
  walletId: string;
}): Promise<MobileWalletState> {
  const targetWallet = input.state.wallets.find((wallet) => wallet.id === input.walletId);
  if (!targetWallet) {
    return normalizeMobileWalletState(input.state);
  }

  const nextWallets = input.state.wallets.filter((wallet) => wallet.id !== input.walletId);
  const nextActivities = input.state.activities.filter((activity) => activity.walletId !== input.walletId);

  if (targetWallet.secretRef) {
    await deleteStoredSecretIfUnused(input.state.wallets, targetWallet.secretRef, input.walletId);
  }

  if (nextWallets.length === 0) {
    const emptyState = createEmptyMobileWalletState();
    await persistMobileWalletState(emptyState);
    return emptyState;
  }

  const nextSelectedWalletIds = { ...input.state.selectedWalletIds };
  if (nextSelectedWalletIds[targetWallet.chain] === targetWallet.id) {
    const replacement = nextWallets.find((wallet) => wallet.chain === targetWallet.chain);
    if (replacement) {
      nextSelectedWalletIds[targetWallet.chain] = replacement.id;
    } else {
      delete nextSelectedWalletIds[targetWallet.chain];
    }
  }

  const nextSelectedChain =
    nextWallets.some((wallet) => wallet.chain === input.state.selectedChain)
      ? input.state.selectedChain
      : nextWallets[0]?.chain ?? DEFAULT_CHAIN;

  const nextState = normalizeMobileWalletState({
    ...input.state,
    setup: 'ready',
    wallets: nextWallets,
    activities: nextActivities,
    selectedWalletIds: nextSelectedWalletIds,
    selectedChain: nextSelectedChain
  });

  await persistMobileWalletState(nextState);
  return nextState;
}

export async function unlockMobileWalletState(state: MobileWalletState, password: string): Promise<boolean> {
  const passwordHash = await createPasswordHash(password, state.passwordSalt);
  return passwordHash === state.passwordHash;
}

export function getSelectedWallet(state: MobileWalletState, chain = state.selectedChain): MobileWallet | undefined {
  const selectedWalletId = state.selectedWalletIds[chain];
  return state.wallets.find((wallet) => wallet.chain === chain && wallet.id === selectedWalletId) ??
    state.wallets.find((wallet) => wallet.chain === chain);
}

export async function loadWalletAssets(wallet: MobileWallet): Promise<MobileAsset[]> {
  switch (wallet.chain) {
    case 'solana':
      return loadSolanaAssets(wallet.address);
    case 'sui':
      return loadSuiAssets(wallet.address);
    case 'ethereum':
      return loadEthereumAssets(wallet.address);
    case 'monad':
      return loadMonadAssets(wallet.address);
    case 'zcash':
      return loadZcashAssets(wallet.address);
    default:
      return [];
  }
}

export async function loadWalletAssetsFast(wallet: MobileWallet): Promise<MobileAsset[]> {
  switch (wallet.chain) {
    case 'solana':
      return loadSolanaAssetsFast(wallet.address);
    default:
      return loadWalletAssets(wallet);
  }
}

export async function loadWalletActivity(wallet: MobileWallet): Promise<MobileActivity[]> {
  switch (wallet.chain) {
    case 'solana': {
      const history = await fetchMobileShyftTransactionHistory(wallet.address, DEFAULT_SOLANA_NETWORK, 30).catch(() => []);
      if (history.length > 0) {
        return history.map((entry) => ({
          ...entry,
          chain: 'solana' as const,
          walletId: wallet.id
        }));
      }

      return loadMobileSolanaRpcActivity(wallet, 30);
    }
    case 'zcash': {
      const activity = await createMobileZcashClient().getActivity(wallet.address, 30);
      return activity.map((entry) => ({
        id: `zcash:${entry.txid}`,
        chain: 'zcash' as const,
        walletId: wallet.id,
        type: entry.direction,
        title: entry.direction === 'sent' ? 'Sent ZEC' : entry.direction === 'received' ? 'Received ZEC' : 'Zcash transaction',
        subtitle: entry.txid.slice(0, 12),
        amountLabel: entry.valueZat === null ? 'ZEC' : `${Math.abs(entry.valueZat) / 100_000_000} ZEC`,
        timestamp: entry.timestamp ?? Date.now(),
        signature: entry.txid,
        status: 'success' as const,
        source: 'rpc' as const
      }));
    }
    default:
      return [];
  }
}

export async function loadMobileTokenActivity(wallet: MobileWallet, accountAddress: string): Promise<MobileActivity[]> {
  if (wallet.chain !== 'solana') return [];
  const history = await fetchMobileShyftTransactionHistory(accountAddress, DEFAULT_SOLANA_NETWORK, 20).catch(() => []);
  return history.map((entry) => ({
    ...entry,
    chain: 'solana' as const,
    walletId: wallet.id
  }));
}

function formatMobileActivityType(type: string): string {
  const normalized = type.replace(/[_-]+/g, ' ').trim();
  if (!normalized) {
    return 'Activity';
  }

  return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatSolAmountFromLamports(lamports: number): string {
  const sol = Math.abs(lamports) / 1_000_000_000;
  const formatted = sol.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: sol >= 1 ? 4 : 6
  });
  return `${lamports >= 0 ? '+' : '-'}${formatted} SOL`;
}

function shortenActivityAddress(value: string): string {
  return value.length > 12 ? `${value.slice(0, 4)}...${value.slice(-4)}` : value;
}

function extractAccountKeyString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (value && typeof value === 'object') {
    const pubkey = (value as { pubkey?: unknown }).pubkey;
    if (typeof pubkey === 'string' && pubkey.trim()) {
      return pubkey.trim();
    }
    if (pubkey && typeof (pubkey as { toBase58?: unknown }).toBase58 === 'function') {
      return ((pubkey as { toBase58: () => string }).toBase58() || '').trim() || null;
    }
  }

  return null;
}

function detectSolanaActivityType(transaction: Record<string, unknown>): string {
  const message = (transaction.transaction as { message?: Record<string, unknown> } | undefined)?.message;
  const instructions = Array.isArray(message?.instructions) ? (message.instructions as Array<Record<string, unknown>>) : [];

  for (const instruction of instructions) {
    const parsed = instruction.parsed as { type?: unknown } | undefined;
    const parsedType = typeof parsed?.type === 'string' ? parsed.type.toLowerCase() : null;
    const program = typeof instruction.program === 'string' ? instruction.program.toLowerCase() : '';
    const programId = extractAccountKeyString(instruction.programId)?.toLowerCase() ?? '';

    if (parsedType?.includes('transfer') || program.includes('system')) {
      return 'transfer';
    }
    if (parsedType?.includes('swap') || program.includes('jupiter')) {
      return 'swap';
    }
    if (parsedType?.includes('stake') || program.includes('stake')) {
      return 'stake';
    }
    if (parsedType?.includes('mint')) {
      return 'mint';
    }
    if (program.includes('spl-token') || programId === SOLANA_LEGACY_TOKEN_PROGRAM.toLowerCase() || programId === SOLANA_TOKEN_2022_PROGRAM.toLowerCase()) {
      return parsedType ?? 'token';
    }
  }

  return 'activity';
}

function buildSolanaActivityAmountLabel(transaction: Record<string, unknown>, walletAddress: string, type: string): string {
  const accountKeysRaw = ((transaction.transaction as { message?: { accountKeys?: unknown[] } } | undefined)?.message?.accountKeys ?? []) as unknown[];
  const accountKeys = accountKeysRaw.map(extractAccountKeyString);
  const walletIndex = accountKeys.findIndex((value) => value === walletAddress);
  const meta = (transaction.meta as {
    preBalances?: unknown[];
    postBalances?: unknown[];
  } | undefined) ?? {};

  if (
    walletIndex >= 0 &&
    Array.isArray(meta.preBalances) &&
    Array.isArray(meta.postBalances) &&
    typeof meta.preBalances[walletIndex] === 'number' &&
    typeof meta.postBalances[walletIndex] === 'number'
  ) {
    const delta = meta.postBalances[walletIndex] - meta.preBalances[walletIndex];
    if (delta !== 0) {
      return formatSolAmountFromLamports(delta);
    }
  }

  return formatMobileActivityType(type);
}

async function loadMobileSolanaRpcActivity(wallet: MobileWallet, limit: number): Promise<MobileActivity[]> {
  try {
    const web3 = loadSolanaWeb3Module();
    const { Connection, PublicKey } = web3;
    const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
    const owner = new PublicKey(wallet.address);
    const signatures = await connection.getSignaturesForAddress(owner, { limit });

    if (signatures.length === 0) {
      return [];
    }

    const transactions = await connection.getParsedTransactions(
      signatures.map((entry) => entry.signature),
      {
        maxSupportedTransactionVersion: 0,
        commitment: 'confirmed'
      }
    );

    const items: MobileActivity[] = [];

    transactions.forEach((transaction, index) => {
        const signature = signatures[index]?.signature;
        if (!transaction || !signature) {
          return;
        }

        const type = detectSolanaActivityType(transaction as unknown as Record<string, unknown>);
        const title = formatMobileActivityType(type);
        const timestamp = typeof signatures[index]?.blockTime === 'number' ? signatures[index].blockTime! * 1000 : Date.now();

        items.push({
          id: signature,
          chain: 'solana' as const,
          walletId: wallet.id,
          type,
          title,
          subtitle: `RPC • ${shortenActivityAddress(signature)}`,
          amountLabel: buildSolanaActivityAmountLabel(transaction as unknown as Record<string, unknown>, wallet.address, type),
          timestamp,
          signature,
          status: signatures[index]?.err ? 'failed' : 'success',
          source: 'rpc' as const
        } satisfies MobileActivity);
    });

    return items.sort((left, right) => right.timestamp - left.timestamp);
  } catch {
    return [];
  }
}

function parseDecimalAmount(amount: string, decimals: number): bigint {
  const normalized = amount.trim();
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) {
    throw new Error('Amount must be a positive decimal value.');
  }

  const [wholePart, fractionalPart = ''] = normalized.split('.');
  if (fractionalPart.length > decimals) {
    throw new Error(`Amount exceeds the maximum precision for this asset (${decimals} decimals).`);
  }

  const whole = wholePart && wholePart !== '.' ? wholePart : '0';
  const fraction = fractionalPart.padEnd(decimals, '0');
  const digits = `${whole}${fraction}`.replace(/^0+(?=\d)/, '');
  return BigInt(digits || '0');
}

function formatUiAmount(rawAmount: string, decimals: number): string {
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount)) {
    return rawAmount;
  }

  return (amount / 10 ** decimals).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.min(Math.max(decimals, 0), 6)
  });
}

async function getSolanaMintDecimals(mint: string) {
  const web3 = loadSolanaWeb3Module();
  const { Connection, PublicKey } = web3;
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const accountInfo = await connection.getParsedAccountInfo(new PublicKey(mint), 'confirmed');
  const parsed = accountInfo.value?.data;
  if (!parsed || typeof parsed !== 'object' || !('parsed' in parsed) || !parsed.parsed) {
    return 9;
  }

  const parsedInfo = (parsed as { parsed?: { info?: { decimals?: number } } }).parsed?.info;
  return typeof parsedInfo?.decimals === 'number' ? parsedInfo.decimals : 9;
}

function extractSwapRouteLabels(quoteResponse: MobileJupiterQuoteResponse): string[] {
  return Array.isArray(quoteResponse.routePlan)
    ? quoteResponse.routePlan
        .map((route) => (typeof route?.swapInfo?.label === 'string' ? route.swapInfo.label : null))
        .filter((label): label is string => !!label)
    : [];
}

function resolveBridgeDestination(state: MobileWalletState, chain: GrapeChain, walletId?: string, address?: string) {
  if (address !== undefined) {
    const recipient = address.trim();
    if (!isValidBridgeRecipient(chain, recipient)) throw new Error('Enter a valid destination address for ' + chain + '.');
    return { chain, address: recipient };
  }
  const chainWallets = state.wallets.filter((candidate) => candidate.chain === chain);
  const wallet = chainWallets.find((candidate) => candidate.id === walletId) ?? chainWallets[0];
  if (!wallet) {
    throw new Error(`Add a ${chain} wallet before bridging to that chain.`);
  }

  return wallet;
}

function getBridgeAmountUi(quote: Record<string, unknown>, side: 'from' | 'to', fallback: string) {
  const value = quote as { action?: { fromAmount?: string; fromToken?: { decimals: number }; toToken?: { decimals: number } }; estimate?: { fromAmount?: string; toAmount?: string } };
  const raw = side === 'from' ? value.action?.fromAmount ?? value.estimate?.fromAmount : value.estimate?.toAmount;
  const decimals = value.action?.[side === 'from' ? 'fromToken' : 'toToken']?.decimals;
  return raw != null && decimals != null ? formatBaseUnits(BigInt(raw), decimals) : fallback;
}
function getBridgeSymbol(quote: Record<string, unknown>, side: 'from' | 'to', fallback: string) {
  const value = quote as { action?: { fromToken?: { symbol: string }; toToken?: { symbol: string } } };
  return value.action?.[side === 'from' ? 'fromToken' : 'toToken']?.symbol ?? fallback;
}

export async function getWalletSwapQuote(input: {
  wallet: MobileWallet;
  inputAsset: MobileAsset;
  outputAsset: MobileAsset;
  amount: string;
  slippageBps: number;
}): Promise<MobileSwapQuote> {
  if (input.wallet.chain === 'ethereum' || input.wallet.chain === 'monad') {
    const fromToken = input.inputAsset.tokenType === 'erc20' ? input.inputAsset.address ?? '' : MOBILE_LIFI_NATIVE_TOKEN_ADDRESS[input.wallet.chain];
    const toToken = input.outputAsset.tokenType === 'erc20' ? input.outputAsset.address ?? '' : MOBILE_LIFI_NATIVE_TOKEN_ADDRESS[input.wallet.chain];
    if (!fromToken || !toToken || fromToken === toToken) throw new Error('Choose two different valid assets.');
    const amountRaw = parseDecimalAmount(input.amount, input.inputAsset.decimals ?? 18).toString();
    const quote = await fetchMobileLifiSwapQuote({ chain: input.wallet.chain, fromToken, toToken, amountRaw, walletAddress: input.wallet.address, slippageBps: input.slippageBps });
    const estimate = quote.estimate as { toAmount?: string; toToken?: { decimals?: number }; fromAmount?: string } | undefined;
    return { inputMint: fromToken, outputMint: toToken, inputAmountUi: input.amount, slippageBps: input.slippageBps, selectedRouteId: 'best', routes: [{ id: 'best', label: 'Best route', quoteResponse: { ...quote, _grapeSwapChain: input.wallet.chain }, outputAmountUi: formatUiAmount(estimate?.toAmount ?? '0', estimate?.toToken?.decimals ?? 18), priceImpactPct: null, routeLabels: [String(quote.toolDetails?.name ?? 'LI.FI')] }] };
  }
  if (input.wallet.chain === 'sui') {
    throw new Error('Sui swaps are temporarily unavailable in the Android build while the mobile-native route is being prepared.');
  }

  const inputMint = input.inputAsset.tokenType === 'spl' ? input.inputAsset.address ?? '' : JUPITER_SOL_MINT;
  const outputMint = input.outputAsset.tokenType === 'spl' ? input.outputAsset.address ?? '' : JUPITER_SOL_MINT;
  if (!inputMint || !outputMint) {
    throw new Error('Choose valid assets before requesting a swap quote.');
  }
  if (inputMint === outputMint) {
    throw new Error('Choose a different output asset.');
  }

  const inputDecimals = input.inputAsset.tokenType === 'spl' ? input.inputAsset.decimals ?? 0 : 9;
  const outputDecimals =
    input.outputAsset.tokenType === 'spl'
      ? input.outputAsset.decimals ?? (await getSolanaMintDecimals(outputMint))
      : 9;
  const amountBaseUnits = parseDecimalAmount(input.amount, inputDecimals).toString();
  const quoteResponse = await fetchMobileJupiterQuote({
    inputMint,
    outputMint,
    amount: amountBaseUnits,
    slippageBps: input.slippageBps
  });
  const directQuoteResponse =
    quoteResponse.routePlan && quoteResponse.routePlan.length === 1
      ? null
      : await fetchMobileJupiterQuote({
          inputMint,
          outputMint,
          amount: amountBaseUnits,
          slippageBps: input.slippageBps,
          onlyDirectRoutes: true
        }).catch(() => null);

  const routes = [quoteResponse, directQuoteResponse]
    .filter((entry): entry is MobileJupiterQuoteResponse => !!entry)
    .map((entry, index) => {
      const routeLabels = extractSwapRouteLabels(entry);
      const isDirectCandidate = index === 1;
      return {
        id: isDirectCandidate ? 'direct' : 'best',
        label: isDirectCandidate ? 'Direct route' : 'Best route',
        quoteResponse: entry,
        outputAmountUi: formatUiAmount(entry.outAmount, outputDecimals),
        priceImpactPct: typeof entry.priceImpactPct === 'string' ? entry.priceImpactPct : null,
        routeLabels
      };
    })
    .filter((route, index, allRoutes) => {
      return (
        allRoutes.findIndex((candidate) => {
          return (
            candidate.outputAmountUi === route.outputAmountUi &&
            candidate.routeLabels.join('|') === route.routeLabels.join('|')
          );
        }) === index
      );
    });

  if (routes.length === 0) {
    throw new Error('Unable to fetch a swap quote right now.');
  }

  return {
    inputMint,
    outputMint,
    inputAmountUi: input.amount,
    slippageBps: input.slippageBps,
    selectedRouteId: routes[0].id,
    routes
  };
}

export function getRouteNativeAmount(amount: string, chain: GrapeChain): bigint {
  return parseDecimalAmount(amount, chain === 'solana' ? 9 : 18);
}

export async function getZcashSubmissionStatus(signature: string): Promise<'success' | 'unknown'> {
  try { return await createMobileZcashClient().getTransactionConfirmations(signature) > 0 ? 'success' : 'unknown'; }
  catch { return 'unknown'; }
}

export type PreparedMobileRoute = {
  walletId: string; walletAddress: string; chain: GrapeChain; quoteKey: string; expiresAt: number; serialized?: string;
  request?: { to: string; data?: string; value?: string; gas: string; gasPrice: string };
  fee: string; reserve: string; symbol: string; reserveRaw: bigint; nativeAmountRaw: bigint; bridgeAsset?: BridgeAsset;
};

export async function prepareWalletRoute(input: {
  wallet: MobileWallet; quoteResponse: Record<string, unknown>; nativeAmountRaw: bigint; swap?: boolean; bridgeAsset?: BridgeAsset;
  serialized?: string;
}): Promise<PreparedMobileRoute> {
  if (input.wallet.source === 'ledger') throw new Error('Ledger route execution is not available on mobile yet.');
  const chain = input.wallet.chain;
  const base = { walletId: input.wallet.id, walletAddress: input.wallet.address, chain, quoteKey: JSON.stringify(input.quoteResponse), expiresAt: Date.now() + 45_000, bridgeAsset: input.bridgeAsset, nativeAmountRaw: input.nativeAmountRaw };
  if (chain === 'solana') {
    const rpcUrl = getMobileSolanaRpcUrl();
    const serialized = input.serialized ?? (input.swap
      ? (await createMobileJupiterSwapTransaction({ quoteResponse: input.quoteResponse as MobileJupiterQuoteResponse, userPublicKey: input.wallet.address })).swapTransaction
      : extractExecutableBridgeTransactionRequest(input.quoteResponse, chain)?.data);
    if (!serialized) throw new Error('Route transaction is unavailable.');
    const message = getSolanaWireMessage(serialized, input.wallet.address);
    const balance = await solanaSwapRpc<{ context: { slot: number }; value: number }>(rpcUrl, 'getBalance', [input.wallet.address, { commitment: 'confirmed' }]);
    if (!Number.isSafeInteger(balance.value) || balance.value < 0) throw new Error('SOL balance is unavailable.');
    const [feeResult, simulation] = await Promise.all([
      solanaSwapRpc<{ value: number | null }>(rpcUrl, 'getFeeForMessage', [message, { commitment: 'confirmed' }]),
      solanaSwapRpc<{ value: { err: unknown; accounts?: Array<{ lamports: number } | null> } }>(rpcUrl, 'simulateTransaction', [serialized, { encoding: 'base64', sigVerify: false, commitment: 'confirmed', minContextSlot: balance.context.slot, accounts: { encoding: 'base64', addresses: [input.wallet.address] } }])
    ]);
    if (feeResult.value === null || !Number.isSafeInteger(feeResult.value) || feeResult.value < 0 || simulation.value.err) throw new Error('Route simulation failed or expired. Refresh the quote before approving.');
    const postBalance = simulation.value.accounts?.[0]?.lamports;
    if (postBalance === undefined || !Number.isSafeInteger(postBalance) || postBalance < 0) throw new Error('Route account costs could not be estimated.');
    const fee = BigInt(feeResult.value);
    const debit = BigInt(balance.value) - BigInt(postBalance);
    const reserveRaw = debit - input.nativeAmountRaw > fee ? debit - input.nativeAmountRaw : fee;
    if (BigInt(balance.value) < input.nativeAmountRaw + reserveRaw) throw new Error('Insufficient SOL for route and account costs.');
    return { ...base, serialized, fee: formatBaseUnits(fee, 9), reserve: formatBaseUnits(reserveRaw, 9), reserveRaw, symbol: 'SOL' };
  }
  if (chain !== 'ethereum' && chain !== 'monad') throw new Error('Route execution is unavailable for this chain.');
  const request = extractExecutableBridgeTransactionRequest(input.quoteResponse, chain);
  if (!request?.to) throw new Error('Route transaction is unavailable.');
  const client = chain === 'ethereum' ? loadEthereumModule().createEthereumPublicClient(DEFAULT_EVM_NETWORK, getMobileEthereumRpcUrl()) : loadMonadModule().createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl());
  if (input.bridgeAsset === 'USDC') {
    const toChainId = String((input.quoteResponse as BridgeAssetQuote).action?.toChainId);
    const toChain = toChainId === '1' ? 'ethereum' : toChainId === '143' ? 'monad' : toChainId === '1151111081099710' ? 'solana' : toChainId === '9270000000000000' ? 'sui' : null;
    if (!toChain) throw new Error('Unknown bridge destination network.');
    const { gas, gasPrice, feeWei, reserveRaw } = await estimateUsdcBridgeFees(client as ReturnType<ReturnType<typeof loadEthereumModule>['createEthereumPublicClient']>, { quote: input.quoteResponse, chain, toChain, owner: input.wallet.address, to: request.to, data: request.data, value: request.value });
    return { ...base, request: { to: request.to, data: request.data, value: request.value, gas: gas.toString(), gasPrice: gasPrice.toString() }, fee: formatBaseUnits(feeWei, 18), reserve: formatBaseUnits(reserveRaw, 18), reserveRaw, symbol: chain === 'ethereum' ? 'ETH' : 'MON' };
  }
  const { gas, gasPrice, feeWei, reserveWei: reserveRaw } = await loadEthereumModule().estimateEvmRoute(client as ReturnType<ReturnType<typeof loadEthereumModule>['createEthereumPublicClient']>, {
    sender: input.wallet.address, to: request.to, data: request.data, value: request.value,
    nativeAmountRaw: input.nativeAmountRaw, chargeGasLimit: chain === 'monad'
  });
  return { ...base, request: { to: request.to, data: request.data, value: request.value, gas: gas.toString(), gasPrice: gasPrice.toString() },
    fee: formatBaseUnits(feeWei, 18), reserve: formatBaseUnits(reserveRaw, 18), reserveRaw, symbol: chain === 'monad' ? 'MON' : 'ETH' };
}

async function validatePreparedWalletRoute(wallet: MobileWallet, quoteResponse: Record<string, unknown>, prepared: PreparedMobileRoute | undefined, swap: boolean) {
  if (!prepared) throw new Error('Review route fees before signing.');
  if (prepared.chain !== wallet.chain || prepared.walletAddress !== wallet.address) throw new Error('Route account changed. Review a fresh quote.');
  assertPreparedRoute(prepared, wallet.id, JSON.stringify(quoteResponse));
  const current = await prepareWalletRoute({ wallet, quoteResponse, nativeAmountRaw: prepared.nativeAmountRaw, swap, bridgeAsset: prepared.bridgeAsset, serialized: prepared.serialized });
  assertRouteBudget(prepared, current);
  return prepared;
}

async function getNativeWalletBalance(wallet: MobileWallet): Promise<bigint> {
  if (wallet.chain === 'solana') return readSolanaSwapBalance(getMobileSolanaRpcUrl(), wallet.address);
  if (wallet.chain === 'ethereum') return loadEthereumModule().createEthereumPublicClient(DEFAULT_EVM_NETWORK, getMobileEthereumRpcUrl()).getBalance({ address: wallet.address as `0x${string}`, blockTag: 'pending' });
  if (wallet.chain === 'monad') return loadMonadModule().createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl()).getBalance({ address: wallet.address as `0x${string}`, blockTag: 'pending' });
  throw new Error('Native routes are unavailable on this chain.');
}

export async function getWalletSwapBalance(wallet: MobileWallet, asset: MobileAsset): Promise<string> {
  if (wallet.chain !== asset.chain) throw new Error('Choose an asset on the selected network.');
  const decimals = asset.decimals ?? (wallet.chain === 'ethereum' || wallet.chain === 'monad' ? 18 : 9);
  if (asset.tokenType === 'native') return formatBaseUnits(await getNativeWalletBalance(wallet), decimals);
  if (!asset.address) throw new Error('Token mint or contract address is unavailable.');
  if (wallet.chain === 'solana' && asset.tokenType === 'spl') return formatBaseUnits(await readSolanaSwapBalance(getMobileSolanaRpcUrl(), wallet.address, asset.address), decimals);
  if (wallet.chain === 'ethereum' && asset.tokenType === 'erc20') {
    const ethereum = loadEthereumModule();
    return (await ethereum.getEthereumTokenPreview(ethereum.createEthereumPublicClient(DEFAULT_EVM_NETWORK, getMobileEthereumRpcUrl()), wallet.address, asset.address)).amount;
  }
  if (wallet.chain === 'monad' && asset.tokenType === 'erc20') {
    const monad = loadMonadModule();
    return (await monad.getMonadTokenPreview(monad.createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl()), wallet.address, asset.address)).amount;
  }
  throw new Error('Swap balance is unavailable for this asset.');
}

export async function getWalletSwapMaximum(input: { wallet: MobileWallet; inputAsset: MobileAsset; outputAsset: MobileAsset; slippageBps: number }) {
  if (input.inputAsset.tokenType !== 'native') throw new Error('Choose a native asset to calculate route-aware Max.');
  const decimals = input.wallet.chain === 'solana' ? 9 : 18;
  const result = await findRouteMaximum({ balance: await getNativeWalletBalance(input.wallet),
    quote: amount => getWalletSwapQuote({ ...input, amount: formatBaseUnits(amount, decimals) }),
    reserve: async (quote, amount) => (await prepareWalletRoute({ wallet: input.wallet, quoteResponse: quote.routes[0].quoteResponse, nativeAmountRaw: amount, swap: true })).reserveRaw });
  return { amount: formatBaseUnits(result.amount, decimals), quote: result.quote };
}

export async function getWalletBridgeMaximum(input: Parameters<typeof getWalletBridgeQuote>[0]) {
  if (input.asset === 'USDC') {
    const token = bridgeToken(input.wallet.chain, 'USDC');
    const amount = await getWalletSwapBalance(input.wallet, { id: token.address, name: 'USD Coin', symbol: 'USDC', amountLabel: '', valueLabel: '', chain: input.wallet.chain, address: token.address, decimals: 6, tokenType: input.wallet.chain === 'solana' ? 'spl' : 'erc20' });
    return { amount, quote: await getWalletBridgeQuote({ ...input, amount }) };
  }
  const decimals = input.wallet.chain === 'solana' ? 9 : 18;
  const result = await findRouteMaximum({ balance: await getNativeWalletBalance(input.wallet),
    quote: amount => getWalletBridgeQuote({ ...input, amount: formatBaseUnits(amount, decimals) }),
    reserve: async (quote, amount) => (await prepareWalletRoute({ wallet: input.wallet, quoteResponse: quote.routes[0].quoteResponse, nativeAmountRaw: amount })).reserveRaw });
  return { amount: formatBaseUnits(result.amount, decimals), quote: result.quote };
}

export async function executeWalletSwap(input: {
  wallet: MobileWallet;
  prepared?: PreparedMobileRoute;
  quoteResponse: MobileJupiterQuoteResponse | Record<string, unknown>;
}): Promise<MobileSwapExecuteResponse> {
  if (input.wallet.source === 'ledger') {
    throw new Error('Ledger swaps are not available on mobile yet.');
  }
  const prepared = await validatePreparedWalletRoute(input.wallet, input.quoteResponse as Record<string, unknown>, input.prepared, true);
  const secret = await loadWalletSecret(input.wallet.secretRef);
  const genericQuote = input.quoteResponse as Record<string, unknown>;
  if (input.wallet.chain === 'ethereum' || input.wallet.chain === 'monad') {
    const transactionRequest = prepared.request;
    if (!transactionRequest?.to) throw new Error('This route is not executable.');
    const signature = input.wallet.chain === 'ethereum'
      ? await loadEthereumModule().sendEthereumTransactionRequest(DEFAULT_EVM_NETWORK, secret as VaultSecret, { to: transactionRequest.to, data: transactionRequest.data, value: transactionRequest.value, gas: transactionRequest.gas, gasPrice: transactionRequest.gasPrice, customRpcUrl: getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK) })
      : await loadMonadModule().sendMonadTransactionRequest(DEFAULT_EVM_NETWORK, secret as VaultSecret, { to: transactionRequest.to, data: transactionRequest.data, value: transactionRequest.value, gas: transactionRequest.gas, gasPrice: transactionRequest.gasPrice, customRpcUrl: getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK) });
    const estimate = genericQuote.estimate as { fromAmount?: string; toAmount?: string; fromToken?: { address?: string; decimals?: number }; toToken?: { address?: string; decimals?: number } } | undefined;
    return { signature, inputMint: estimate?.fromToken?.address ?? '', outputMint: estimate?.toToken?.address ?? '', inputAmountUi: formatUiAmount(estimate?.fromAmount ?? '0', estimate?.fromToken?.decimals ?? 18), outputAmountUi: formatUiAmount(estimate?.toAmount ?? '0', estimate?.toToken?.decimals ?? 18) };
  }
  if (input.wallet.chain === 'sui') {
    throw new Error('Sui swaps are temporarily unavailable in the Android build while the mobile-native route is being prepared.');
  }
  const solanaQuote = input.quoteResponse as MobileJupiterQuoteResponse;
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signAndSendSerializedTransaction } = loadSolanaSigningModule();
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });
  const [inputDecimals, outputDecimals] = await Promise.all([
    getSolanaMintDecimals(solanaQuote.inputMint),
    getSolanaMintDecimals(solanaQuote.outputMint)
  ]);

  const signature = await signAndSendSerializedTransaction(
    prepared.serialized!,
    keypair,
    getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK)
  );

  return {
    signature,
    inputMint: solanaQuote.inputMint,
    outputMint: solanaQuote.outputMint,
    inputAmountUi: formatUiAmount(solanaQuote.inAmount, inputDecimals),
    outputAmountUi: formatUiAmount(solanaQuote.outAmount, outputDecimals)
  };
}

export async function getWalletBridgeQuote(input: {
  asset?: BridgeAsset;
  state: MobileWalletState;
  wallet: MobileWallet;
  amount: string;
  toChain: GrapeChain;
  destinationAddress?: string;
    destinationWalletId?: string;
}): Promise<MobileBridgeQuoteSummary> {
  if (input.wallet.chain === 'sui') {
    throw new Error('Bridge source is coming soon for Sui wallets.');
  }
  if (input.toChain === input.wallet.chain) {
    throw new Error('Choose a different destination chain.');
  }

  const supported = getMobileSupportedBridgeDestinations(input.wallet.chain as 'solana' | 'ethereum' | 'monad');
  if (!supported.includes(input.toChain as never)) {
    throw new Error(`Bridging from ${input.wallet.chain} to ${input.toChain} is not supported yet.`);
  }

  const destinationWallet = resolveBridgeDestination(input.state, input.toChain, input.destinationWalletId, input.destinationAddress);
  const decimals = bridgeToken(input.wallet.chain, input.asset).decimals;
  const amountRaw = parseDecimalAmount(input.amount, decimals).toString();

  return fetchMobileNativeBridgeQuote({
    asset: input.asset,
    fromChain: input.wallet.chain as 'solana' | 'ethereum' | 'monad',
    toChain: destinationWallet.chain as 'solana' | 'ethereum' | 'monad' | 'sui',
    amountRaw,
    fromAddress: input.wallet.address,
    toAddress: destinationWallet.address
  });
}

export async function executeWalletBridge(input: {
  asset?: BridgeAsset;
  prepared?: PreparedMobileRoute;
  state: MobileWalletState;
  wallet: MobileWallet;
  quoteResponse: Record<string, unknown>;
  toChain: GrapeChain;
  destinationAddress?: string;
    destinationWalletId?: string;
}): Promise<MobileBridgeExecuteResponse> {
  if (input.wallet.source === 'ledger') {
    throw new Error('Ledger bridge execution is not available on mobile yet.');
  }
  const destinationWallet = resolveBridgeDestination(input.state, input.toChain, input.destinationWalletId, input.destinationAddress);
  assertBridgeRecipient(input.quoteResponse, input.toChain, destinationWallet.address);
  const approval = validateBridgeAssetQuote(input.quoteResponse as BridgeAssetQuote, input.wallet.chain, input.toChain, input.asset ?? 'native', input.wallet.address);
  if ((input.prepared?.bridgeAsset ?? 'native') !== (input.asset ?? 'native')) throw new Error('Bridge asset changed. Review a fresh quote.');
  const prepared = await validatePreparedWalletRoute(input.wallet, input.quoteResponse, input.prepared, false);
  const transactionRequest = prepared.request ?? { data: prepared.serialized, to: undefined, value: undefined, gas: undefined, gasPrice: undefined };
  if (!transactionRequest) {
    throw new Error('This bridge route requires an unsupported transaction format. Try a different route or amount.');
  }

  const secret = await loadWalletSecret(input.wallet.secretRef);
  let signature: string;

  if (input.wallet.chain === 'solana') {
    if (!transactionRequest.data) {
      throw new Error('This bridge route is missing the Solana transaction payload.');
    }
    const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
    const { signAndSendSerializedTransaction } = loadSolanaSigningModule();
    const keypair =
      secret.kind === 'mnemonic'
        ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
        : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });
    signature = await signAndSendSerializedTransaction(
      transactionRequest.data,
      keypair,
      getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK)
    );
  } else if (input.wallet.chain === 'ethereum') {
    if (!transactionRequest.to) {
      throw new Error('This bridge route is missing the transaction target.');
    }
    signature = await loadEthereumModule().sendEthereumTransactionRequest(
      DEFAULT_EVM_NETWORK,
      secret as VaultSecret,
      {
        to: transactionRequest.to,
        data: transactionRequest.data,
        value: transactionRequest.value,
        gas: transactionRequest.gas, gasPrice: transactionRequest.gasPrice,
        customRpcUrl: getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK)
      }
    );
  } else if (input.wallet.chain === 'monad') {
    if (!transactionRequest.to) {
      throw new Error('This bridge route is missing the transaction target.');
    }
    signature = await loadMonadModule().sendMonadTransactionRequest(
      DEFAULT_EVM_NETWORK,
      secret as VaultSecret,
      {
        to: transactionRequest.to,
        data: transactionRequest.data,
        value: transactionRequest.value,
        gas: transactionRequest.gas, gasPrice: transactionRequest.gasPrice,
        customRpcUrl: getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK)
      }
    );
  } else {
    throw new Error('Bridge source is not supported for this chain yet.');
  }

  return {
    signature,
    fromChain: input.wallet.chain,
    toChain: destinationWallet.chain,
    fromAmountUi: getBridgeAmountUi(input.quoteResponse, 'from', '0'),
    toAmountUi: getBridgeAmountUi(input.quoteResponse, 'to', '0'),
    fromSymbol: getBridgeSymbol(input.quoteResponse, 'from', input.wallet.chain === 'solana' ? 'SOL' : input.wallet.chain === 'ethereum' ? 'ETH' : 'MON'),
    toSymbol: getBridgeSymbol(input.quoteResponse, 'to', destinationWallet.chain === 'solana' ? 'SOL' : destinationWallet.chain === 'ethereum' ? 'ETH' : destinationWallet.chain === 'monad' ? 'MON' : 'SUI'),
    destinationAddress: destinationWallet.address
  };
}

export async function updateTrackedReputationSpaces(input: {
  state: MobileWalletState;
  daoIds: string[];
}): Promise<MobileWalletState> {
  const nextState = normalizeMobileWalletState({
    ...input.state,
    trackedReputationSpaceIds: input.daoIds
  });
  await persistMobileWalletState(nextState);
  return nextState;
}

export async function updateTrackedVerificationSpaces(input: {
  state: MobileWalletState;
  daoIds: string[];
}): Promise<MobileWalletState> {
  const nextState = normalizeMobileWalletState({
    ...input.state,
    trackedVerificationSpaceIds: input.daoIds
  });
  await persistMobileWalletState(nextState);
  return nextState;
}

export async function updateTrackedGovernanceDaos(input: {
  state: MobileWalletState;
  daoIds: string[];
}): Promise<MobileWalletState> {
  const nextState = normalizeMobileWalletState({
    ...input.state,
    trackedGovernanceDaoIds: input.daoIds
  });
  await persistMobileWalletState(nextState);
  return nextState;
}

export async function loadWalletReputation(
  wallet: MobileWallet,
  trackedDaoIds: string[]
): Promise<MobileReputationResponse> {
  if (wallet.chain !== 'solana' || trackedDaoIds.length === 0) {
    return {
      spaces: [],
      totalPoints: '0',
      totalEffectivePoints: '0',
      source: 'none',
      refreshedAt: Date.now()
    };
  }

  const normalizedDaoIds = normalizeTrackedReputationSpaceIds(trackedDaoIds);
  const cacheKey = `${wallet.address}:${normalizedDaoIds.join(',')}`;
  const cached = mobileReputationCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const { fetchMobileOgReputationForWallet } = require('./reputation') as typeof import('./reputation');
  const data = await fetchMobileOgReputationForWallet(wallet.address, normalizedDaoIds);
  mobileReputationCache.set(cacheKey, {
    expiresAt: Date.now() + MOBILE_REPUTATION_CACHE_TTL_MS,
    data
  });
  return data;
}

export async function loadWalletGovernance(
  wallet: MobileWallet,
  trackedDaoIds: string[],
  forceRefresh = false,
  proposalDaoId?: string
): Promise<MobileGovernanceResponse> {
  if (wallet.chain !== 'solana') {
    return {
      trackedDaos: normalizeTrackedDaoIds(trackedDaoIds),
      discoveredDaos: [],
      daos: [],
      memberDaos: 0,
      proposals: [],
      source: 'none',
      network: DEFAULT_SOLANA_NETWORK,
      refreshedAt: Date.now()
    };
  }

  const normalizedDaoIds = normalizeTrackedDaoIds(trackedDaoIds);
  const cacheKey = `${wallet.address}:${normalizedDaoIds.join(',')}:${proposalDaoId ?? 'memberships'}`;
  const cached = mobileGovernanceCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const { fetchMobileGovernanceForWallet } = require('./governance') as typeof import('./governance');
  const data = await fetchMobileGovernanceForWallet(wallet.address, normalizedDaoIds, proposalDaoId ?? null);
  if (!data.warnings?.length) mobileGovernanceCache.set(cacheKey, {
    expiresAt: Date.now() + MOBILE_GOVERNANCE_CACHE_TTL_MS,
    data
  });
  return data;
}

export async function loadWalletVerification(
  wallet: MobileWallet,
  trackedDaoIds: string[],
  forceRefresh = false
): Promise<MobileVerificationResponse> {
  if (wallet.chain !== 'solana' || trackedDaoIds.length === 0) {
    return {
      trackedSpaces: normalizeTrackedVerificationSpaceIds(trackedDaoIds),
      identities: [],
      totalVerified: 0,
      source: 'none',
      refreshedAt: Date.now()
    };
  }

  const normalizedDaoIds = normalizeTrackedVerificationSpaceIds(trackedDaoIds);
  const cacheKey = `${wallet.address}:${normalizedDaoIds.join(',')}`;
  const cached = mobileVerificationCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const { fetchMobileVerificationForWallet } = require('./verification') as typeof import('./verification');
  const data = await fetchMobileVerificationForWallet(wallet.address, normalizedDaoIds);
  mobileVerificationCache.set(cacheKey, {
    expiresAt: Date.now() + MOBILE_VERIFICATION_CACHE_TTL_MS,
    data
  });
  return data;
}

export async function castWalletGovernanceVote(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  daoId: string;
  governanceProgramId?: string;
  governanceId: string;
  proposalId: string;
  proposalOwnerRecordId: string;
  tokenOwnerRecordId: string;
  governingTokenMint: string;
  voteKind: 'approve' | 'deny' | 'abstain';
  choiceRank?: number;
}): Promise<MobileGovernanceVoteResponse> {
  if (input.wallet.chain !== 'solana') {
    throw new Error('Governance voting is currently supported for Solana wallets only.');
  }
  if (input.wallet.source === 'ledger') {
    throw new Error('Ledger governance voting is not available on mobile yet.');
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signAndSendTransaction } = loadSolanaTransfersModule();
  const web3 = loadSolanaWeb3Module();
  const { Connection, PublicKey, Transaction } = web3;
  const {
    getMaxVoterWeightRecordAddress,
    getVoterWeightRecordAddress,
    getGovernance,
    getRealm,
    getProposal,
    getTokenOwnerRecord,
    ProposalState,
    tryGetRealmConfig,
    Vote,
    VoteChoice,
    VoteKind,
    withCastVote
  } = require('@solana/spl-governance') as typeof import('@solana/spl-governance');
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });
  const owner = new PublicKey(input.wallet.address);
  const programId = new PublicKey(input.governanceProgramId ?? findGovernanceOwnerByDao(input.daoId).owner);
  const realmPk = new PublicKey(input.daoId);
  const governancePk = new PublicKey(input.governanceId);
  const proposalPk = new PublicKey(input.proposalId);
  const proposalOwnerRecordPk = new PublicKey(input.proposalOwnerRecordId);
  const tokenOwnerRecordPk = new PublicKey(input.tokenOwnerRecordId);
  const governingTokenMintPk = new PublicKey(input.governingTokenMint);
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');

  const [programVersion, proposalAccount, governanceAccount, realmAccount, tokenOwnerRecordAccount, realmConfigAccount] = await Promise.all([
    resolveMobileGovernanceProgramVersion(connection, programId, realmPk),
    getProposal(connection, proposalPk),
    getGovernance(connection, governancePk),
    getRealm(connection, realmPk),
    getTokenOwnerRecord(connection, tokenOwnerRecordPk),
    tryGetRealmConfig(connection, programId, realmPk)
  ]);

  if (proposalAccount.account.state !== ProposalState.Voting) {
    throw new Error('This proposal is not in the voting window anymore.');
  }
  if (proposalAccount.account.governance.toBase58() !== input.governanceId) {
    throw new Error('This proposal does not belong to the selected governance account.');
  }
  if (proposalAccount.account.tokenOwnerRecord.toBase58() !== input.proposalOwnerRecordId) {
    throw new Error('This proposal owner record does not match the selected proposal.');
  }
  if (proposalAccount.account.governingTokenMint.toBase58() !== input.governingTokenMint) {
    throw new Error(
      'The selected vote record does not match this proposal voting class. Community and council votes must use their matching governance mint.'
    );
  }
  if (tokenOwnerRecordAccount.account.realm.toBase58() !== input.daoId) {
    throw new Error('This token owner record does not belong to the selected DAO.');
  }
  if (tokenOwnerRecordAccount.account.governingTokenMint.toBase58() !== input.governingTokenMint) {
    throw new Error('This token owner record does not match the proposal voting mint.');
  }

  const instructions: import('@solana/web3.js').TransactionInstruction[] = [];
  const vote =
    input.voteKind === 'deny'
      ? new Vote({ voteType: VoteKind.Deny, approveChoices: undefined, deny: true, veto: undefined })
      : input.voteKind === 'abstain'
        ? new Vote({ voteType: VoteKind.Abstain, approveChoices: undefined, deny: undefined, veto: undefined })
        : new Vote({
            voteType: VoteKind.Approve,
            approveChoices: [new VoteChoice({ rank: input.choiceRank ?? 0, weightPercentage: 100 })],
            deny: undefined,
            veto: undefined
          });

  const communityMintPk = realmAccount.account.communityMint;
  const councilMintPk = realmAccount.account.config.councilMint ?? null;
  const governingTokenConfig = governingTokenMintPk.equals(communityMintPk)
    ? realmConfigAccount?.account.communityTokenConfig
    : councilMintPk && governingTokenMintPk.equals(councilMintPk)
      ? realmConfigAccount?.account.councilTokenConfig
      : null;
  const governingTokenOwnerPk = tokenOwnerRecordAccount.account.governingTokenOwner;
  const voterWeightRecordPk = governingTokenConfig?.voterWeightAddin
    ? await getVoterWeightRecordAddress(
        governingTokenConfig.voterWeightAddin,
        realmPk,
        governingTokenMintPk,
        governingTokenOwnerPk
      )
    : undefined;
  const maxVoterWeightRecordPk = governingTokenConfig?.maxVoterWeightAddin
    ? await getMaxVoterWeightRecordAddress(
        governingTokenConfig.maxVoterWeightAddin,
        realmPk,
        governingTokenMintPk
      )
    : undefined;
  const governancePluginAccounts = [voterWeightRecordPk, maxVoterWeightRecordPk].filter(
    (entry): entry is import('@solana/web3.js').PublicKey => !!entry
  );
  if (governancePluginAccounts.length > 0) {
    const pluginAccountInfos = await connection.getMultipleAccountsInfo(governancePluginAccounts, 'confirmed');
    const missingGovernancePluginAccount = governancePluginAccounts.find((_, index) => !pluginAccountInfos[index]);
    if (missingGovernancePluginAccount) {
      throw new Error(
        'This DAO uses a governance voter-weight plugin, but the required voting record is not available for this wallet yet. Voting for this DAO is not currently supported in Grape.'
      );
    }
  }

  await withCastVote(
    instructions,
    programId,
    programVersion,
    realmAccount.pubkey,
    governanceAccount.pubkey,
    proposalAccount.pubkey,
    proposalOwnerRecordPk,
    tokenOwnerRecordPk,
    owner,
    governingTokenMintPk,
    vote,
    owner,
    voterWeightRecordPk,
    maxVoterWeightRecordPk
  );

  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const transaction = new Transaction({
    feePayer: owner,
    recentBlockhash: blockhash
  });
  transaction.add(...instructions);
  const signature = await signAndSendTransaction(transaction, keypair, connection);
  mobileGovernanceCache.clear();
  mobileVerificationCache.clear();

  return {
    signature,
    daoId: input.daoId,
    proposalId: input.proposalId,
    voteKind: input.voteKind,
    choiceLabel: input.voteKind === 'approve' ? `Option ${input.choiceRank ?? 0}` : undefined,
    network: DEFAULT_SOLANA_NETWORK
  };
}

export async function sendNativeAsset(input: {
  wallet: MobileWallet;
  recipient: string;
  amount: string;
}): Promise<string> {
  return sendWalletAsset({
    ...input,
    asset: {
      id: input.wallet.chain,
      name: input.wallet.chain,
      symbol:
        input.wallet.chain === 'solana'
          ? 'SOL'
          : input.wallet.chain === 'ethereum'
            ? 'ETH'
            : input.wallet.chain === 'monad'
              ? 'MON'
              : input.wallet.chain === 'zcash'
                ? 'ZEC'
                : 'SUI',
      amountLabel: '',
      valueLabel: '',
      chain: input.wallet.chain,
      metadataSource: 'native',
      tokenType: 'native'
    }
  });
}

export async function estimateWalletSend(input: {
  wallet: MobileWallet; asset: MobileAsset; recipient: string; amount: string; maximum?: boolean;
}): Promise<{ amount: string; fee: string; reserve: string; symbol: string; gas?: bigint; gasPrice?: bigint }> {
  if (!['native', 'spl', 'erc20'].includes(input.asset.tokenType ?? 'native')) throw new Error('Fee preview is unavailable for this asset type.');
  if (input.wallet.chain !== input.asset.chain) throw new Error('Asset does not belong to this network.');
  if (input.wallet.chain === 'sui') throw new Error(getMobileSuiSendUnsupportedMessage());
  if (!input.recipient.trim()) throw new Error('Enter a recipient before estimating fees or using Max.');
  if (input.wallet.chain === 'ethereum' || input.wallet.chain === 'monad') {
    if (input.asset.tokenType === 'erc20' && !input.asset.address) throw new Error('Token address unavailable.');
    const ethereum = loadEthereumModule();
    const client = input.wallet.chain === 'ethereum'
      ? ethereum.createEthereumPublicClient(DEFAULT_EVM_NETWORK, getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK))
      : loadMonadModule().createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK));
    const estimate = await ethereum.estimateEvmTransfer(client as ReturnType<typeof ethereum.createEthereumPublicClient>, {
      sender: input.wallet.address, recipient: input.recipient.trim(), amount: input.amount,
      decimals: input.asset.decimals ?? 18, maximum: input.maximum, chargeGasLimit: input.wallet.chain === 'monad',
      tokenAddress: input.asset.tokenType === 'erc20' ? input.asset.address : undefined
    });
    return { ...estimate, symbol: input.wallet.chain === 'ethereum' ? 'ETH' : 'MON' };
  }
  if (input.wallet.chain === 'zcash') {
    const { isValidZcashTransparentAddress } = require('@grape/zcash') as typeof import('@grape/zcash');
    if (!isValidZcashTransparentAddress(input.recipient.trim(), 'mainnet')) throw new Error('Enter a transparent Zcash address.');
    const snapshot = await createMobileZcashClient().getAddress(input.wallet.address);
    const estimate = estimateZcashTransfer(snapshot.utxos, input.amount, input.maximum);
    return { ...estimate, reserve: estimate.fee, symbol: 'ZEC' };
  }
  const { Connection, PublicKey } = loadSolanaWeb3Module();
  const transfers = loadSolanaTransfersModule();
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const owner = new PublicKey(input.wallet.address);
  const spl = input.asset.tokenType === 'spl';
  let amount = input.amount;
  const balance = BigInt(await connection.getBalance(owner, 'confirmed'));
  if (input.maximum) {
    amount = spl
      ? (await connection.getTokenAccountBalance(new PublicKey(input.asset.accountAddress ?? ''))).value.amount
      : '1';
    amount = formatBaseUnits(BigInt(amount), spl ? input.asset.decimals ?? 0 : 9);
  }
  const transaction = spl ? await transfers.buildSplTokenTransferTransaction(connection, owner, {
    recipient: input.recipient, mint: input.asset.address ?? '', accountAddress: input.asset.accountAddress,
    decimals: input.asset.decimals ?? 0, programId: input.asset.programId ?? SOLANA_LEGACY_TOKEN_PROGRAM, amount
  }) : await transfers.buildSolTransferTransaction(connection, owner, { recipient: input.recipient, amount });
  const fee = BigInt(await transfers.estimateLegacyTransactionFee(connection, transaction));
  const createsAccount = transaction.instructions.some(instruction => instruction.programId.equals(transfers.ASSOCIATED_TOKEN_PROGRAM_ID));
  const rent = createsAccount ? BigInt(await transfers.estimateTransferAccountRent(connection, transaction, owner, Number(fee))) : 0n;
  const reserve = fee + rent;
  if (input.maximum && !spl) amount = formatBaseUnits(balance - reserve, 9);
  if (balance < reserve + (spl ? 0n : transfers.parseDecimalAmount(amount, 9))) throw new Error('Insufficient SOL for amount, fees and account creation.');
  return { amount, fee: formatBaseUnits(fee, 9), reserve: formatBaseUnits(reserve, 9), symbol: 'SOL' };
}

function formatBaseUnits(amount: bigint, decimals: number): string {
  if (amount < 0n) throw new Error('Insufficient balance after network fees.');
  const scale = 10n ** BigInt(decimals);
  return decimals ? `${amount / scale}.${(amount % scale).toString().padStart(decimals, '0')}` : amount.toString();
}

export async function sendWalletAsset(input: {
  wallet: MobileWallet;
  asset: MobileAsset;
  recipient: string;
  amount: string;
  approvedReserve?: string;
}): Promise<string> {
  const feeEstimate = await estimateWalletSend(input);
  const feeDecimals = input.wallet.chain === 'solana' ? 9 : input.wallet.chain === 'zcash' ? 8 : 18;
  if (input.approvedReserve && loadSolanaTransfersModule().parseDecimalAmount(feeEstimate.reserve, feeDecimals) > loadSolanaTransfersModule().parseDecimalAmount(input.approvedReserve, feeDecimals)) {
    throw new Error('Network fees increased. Review the updated fee before sending.');
  }
  const secret = input.wallet.source === 'ledger' ? null : await loadWalletSecret(input.wallet.secretRef);

  if (input.wallet.chain !== 'solana' && /\.(?:sol|skr)$/i.test(input.recipient.trim())) {
    throw new Error(`${input.wallet.chain === 'sui' ? 'Sui' : input.wallet.chain === 'monad' ? 'Monad' : 'Ethereum'} sends require a wallet address. .sol and .skr domains are only supported on Solana.`);
  }

  switch (input.wallet.chain) {
    case 'solana': {
      const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
      const {
        ASSOCIATED_TOKEN_PROGRAM_ID,
        buildSolTransferTransaction,
        buildSplTokenTransferTransaction,
        estimateLegacyTransactionFee,
        estimateTransferAccountRent,
        parseDecimalAmount
      } = loadSolanaTransfersModule();
      const web3 = loadSolanaWeb3Module();
      const { Connection, PublicKey } = web3;
      const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
      const keypair = secret?.kind === 'mnemonic'
        ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
        : secret?.kind === 'private-key'
          ? resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey })
          : null;
      const owner = new PublicKey(input.wallet.address);
      const transaction =
        input.asset.tokenType === 'spl'
          ? await buildSplTokenTransferTransaction(connection, owner, {
              recipient: input.recipient,
              mint: input.asset.address ?? '',
              accountAddress: input.asset.accountAddress ?? '',
              decimals: input.asset.decimals ?? 0,
              programId: input.asset.programId ?? SOLANA_LEGACY_TOKEN_PROGRAM,
              amount: input.amount
            })
          : await buildSolTransferTransaction(connection, owner, {
              recipient: input.recipient,
              amount: input.amount
            });
      const [balanceLamports, feeLamports] = await Promise.all([
        connection.getBalance(owner, 'confirmed'),
        estimateLegacyTransactionFee(connection, transaction)
      ]);
      const createsRecipientTokenAccount = transaction.instructions.some((instruction) =>
        instruction.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)
      );
      const ataRentLamports = createsRecipientTokenAccount
        ? await estimateTransferAccountRent(connection, transaction, owner, feeLamports)
        : 0;
      if (input.approvedReserve && BigInt(feeLamports + ataRentLamports) > parseDecimalAmount(input.approvedReserve, 9)) throw new Error('Network fees increased. Review again before sending.');
      const requiredLamports =
        input.asset.tokenType === 'spl'
          ? BigInt(feeLamports + ataRentLamports)
          : parseDecimalAmount(input.amount, 9) + BigInt(feeLamports);
      if (BigInt(balanceLamports) < requiredLamports) {
        if (input.asset.tokenType === 'spl') {
          throw new Error(
            createsRecipientTokenAccount
              ? `Not enough SOL. You need ${(Number(requiredLamports) / 1_000_000_000).toFixed(9)} SOL for network fees and recipient token account creation, but only ${(balanceLamports / 1_000_000_000).toFixed(9)} SOL is available.`
              : `Not enough SOL. You need at least ${(Number(requiredLamports) / 1_000_000_000).toFixed(9)} SOL for network fees, but only ${(balanceLamports / 1_000_000_000).toFixed(9)} SOL is available.`
          );
        }
        throw new Error(
          `Not enough SOL. You need ${(Number(requiredLamports) / 1_000_000_000).toFixed(9)} SOL including network fee, but only ${(balanceLamports / 1_000_000_000).toFixed(9)} SOL is available.`
        );
      }
      if (input.wallet.source === 'ledger') {
        if (!input.wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
        const { signAndSendMobileLedgerTransaction } = await import('./ledger');
        return signAndSendMobileLedgerTransaction({
          deviceId: input.wallet.ledgerDeviceId,
          derivationPath: input.wallet.derivationPath,
          publicKey: input.wallet.address,
          transaction
        });
      }
      if (!keypair) throw new Error('Wallet signing key is unavailable.');
      transaction.sign(keypair);
      return connection.sendRawTransaction(transaction.serialize());
    }
    case 'sui': {
      if (input.asset.tokenType === 'sui-coin') {
        throw new Error('Sui token send is not available on mobile yet.');
      }
      throw new Error(getMobileSuiSendUnsupportedMessage());
    }
    case 'ethereum': {
      if (!secret) throw new Error('Ledger Ethereum signing is not available on mobile yet.');
      const { sendEthereum, sendEthereumToken } = loadEthereumModule();
      const vaultSecret = secret.kind === 'mnemonic'
        ? { kind: 'mnemonic' as const, mnemonic: secret.mnemonic }
        : { kind: 'private-key' as const, secretKey: secret.secretKey };
      return input.asset.tokenType === 'erc20' && input.asset.address && typeof input.asset.decimals === 'number'
        ? sendEthereumToken(DEFAULT_EVM_NETWORK, vaultSecret, {
            recipient: input.recipient,
            amount: input.amount,
            tokenAddress: input.asset.address,
            decimals: input.asset.decimals,
            gas: feeEstimate.gas, gasPrice: feeEstimate.gasPrice, customRpcUrl: getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK)
          })
        : sendEthereum(DEFAULT_EVM_NETWORK, vaultSecret, {
            recipient: input.recipient,
            amountEther: input.amount,
            gas: feeEstimate.gas, gasPrice: feeEstimate.gasPrice, customRpcUrl: getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK)
          });
    }
    case 'monad': {
      if (!secret) throw new Error('Ledger Monad signing is not available on mobile yet.');
      const { sendMonad, sendMonadToken } = loadMonadModule();
      const vaultSecret = secret.kind === 'mnemonic'
        ? { kind: 'mnemonic' as const, mnemonic: secret.mnemonic }
        : { kind: 'private-key' as const, secretKey: secret.secretKey };
      return input.asset.tokenType === 'erc20' && input.asset.address && typeof input.asset.decimals === 'number'
        ? sendMonadToken(DEFAULT_EVM_NETWORK, vaultSecret, {
            recipient: input.recipient,
            amount: input.amount,
            tokenAddress: input.asset.address,
            decimals: input.asset.decimals,
            gas: feeEstimate.gas, gasPrice: feeEstimate.gasPrice, customRpcUrl: getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK)
          })
        : sendMonad(DEFAULT_EVM_NETWORK, vaultSecret, {
            recipient: input.recipient,
            amountEther: input.amount,
            gas: feeEstimate.gas, gasPrice: feeEstimate.gasPrice, customRpcUrl: getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK)
          });
    }
    case 'zcash': {
      if (!secret) throw new Error('Zcash Ledger signing is not available on mobile yet.');
      const account = secret.kind === 'mnemonic'
        ? deriveZcashAccount(secret.mnemonic, 'mainnet', input.wallet.derivationPath)
        : importZcashPrivateKey(secret.secretKey);
      if (account.address !== input.wallet.address) throw new Error('The Zcash signing key does not match this wallet.');
      return (await sendZcashTransparent({
        client: createMobileZcashClient(),
        maximumFeeZat: input.approvedReserve ? Number(loadSolanaTransfersModule().parseDecimalAmount(input.approvedReserve, 8)) : undefined,
        account,
        recipient: input.recipient.trim(),
        amount: input.amount
      })).txid;
    }
    default:
      throw new Error('Unsupported chain.');
  }
}

export async function burnMobileSolanaToken(input: {
  wallet: MobileWallet;
  asset: MobileAsset;
  amount: string;
}): Promise<string> {
  if (input.wallet.chain !== 'solana' || input.asset.tokenType !== 'spl') {
    throw new Error('Only Solana SPL tokens can be burned.');
  }
  if (!input.asset.address || !input.asset.accountAddress || typeof input.asset.decimals !== 'number' || !input.asset.programId) {
    throw new Error('This token is missing the account information required to burn it safely.');
  }

  const { Connection, PublicKey } = loadSolanaWeb3Module();
  const { buildBurnSplTokenTransaction } = loadSolanaTransfersModule();
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const owner = new PublicKey(input.wallet.address);
  const transaction = await buildBurnSplTokenTransaction(connection, owner, {
    mint: input.asset.address,
    accountAddress: input.asset.accountAddress,
    amount: input.amount,
    decimals: input.asset.decimals,
    programId: input.asset.programId
  });

  const signature = await signMobileSolanaTransaction(input.wallet, transaction, connection);
  mobileSolanaAssetCache.delete(input.wallet.address);
  return signature;
}

export async function closeMobileSolanaTokenAccount(input: {
  wallet: MobileWallet;
  asset: MobileAsset;
}): Promise<string> {
  if (input.wallet.chain !== 'solana' || input.asset.tokenType !== 'spl') {
    throw new Error('Only Solana SPL token accounts can be closed.');
  }
  if ((input.asset.amountUi ?? 0) !== 0) {
    throw new Error('Burn or transfer the remaining token balance before closing this account.');
  }
  if (!input.asset.address || !input.asset.accountAddress || !input.asset.programId) {
    throw new Error('This token is missing the account information required to close it safely.');
  }

  const { Connection, PublicKey } = loadSolanaWeb3Module();
  const { buildCloseTokenAccountTransaction } = loadSolanaTransfersModule();
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const owner = new PublicKey(input.wallet.address);
  const transaction = await buildCloseTokenAccountTransaction(connection, owner, {
    mint: input.asset.address,
    accountAddress: input.asset.accountAddress,
    programId: input.asset.programId
  });

  const signature = await signMobileSolanaTransaction(input.wallet, transaction, connection);
  mobileSolanaAssetCache.delete(input.wallet.address);
  return signature;
}

async function signMobileSolanaTransaction(
  wallet: MobileWallet,
  transaction: import('@solana/web3.js').Transaction,
  connection: import('@solana/web3.js').Connection,
  authorize: () => void = () => {},
  beforeBroadcast?: (transaction: import('@solana/web3.js').Transaction) => Promise<void>
): Promise<string> {
  authorize();
  if (wallet.source === 'ledger') {
    if (!wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
    const { signAndSendMobileLedgerTransaction } = await import('./ledger');
    return signAndSendMobileLedgerTransaction({
      deviceId: wallet.ledgerDeviceId,
      derivationPath: wallet.derivationPath,
      publicKey: wallet.address,
      transaction, beforeBroadcast: authorize
    });
  }

  const secret = await loadWalletSecret(wallet.secretRef);
  authorize();
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const keypair = secret.kind === 'mnemonic'
    ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
    : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });
  if (keypair.publicKey.toBase58() !== wallet.address) throw new Error('The signing key does not match the selected wallet.');
  transaction.partialSign(keypair);
  authorize();
  if (beforeBroadcast) await beforeBroadcast(transaction);
  authorize();
  return connection.sendRawTransaction(transaction.serialize());
}

export async function exportMobileWalletPrivateKey(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  password?: string;
  allowUnlockedSession?: boolean;
}): Promise<MobileWalletExport> {
  if (input.wallet.source === 'ledger') {
    throw new Error('Ledger private keys never leave the hardware device and cannot be exported.');
  }
  const password = input.password?.trim() ?? '';
  const credentialLabel = getMobileCredentialLabel(input.state.credentialKind);
  if (password) {
    const valid = await unlockMobileWalletState(input.state, password);
    if (!valid) {
      throw new Error(`${credentialLabel} is incorrect.`);
    }
  } else if (!input.allowUnlockedSession) {
    throw new Error(`${capitalizeWord(credentialLabel)} is required.`);
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);

  switch (input.wallet.chain) {
    case 'solana': {
      const { exportSolanaSoftwareWalletSecret } = loadSolanaDeriveModule();
      const exported = exportSolanaSoftwareWalletSecret(secret as VaultSecret);
      return {
        chain: 'solana',
        privateKey: exported.privateKeyBase58,
        sourceKind: exported.kind
      };
    }
    case 'sui': {
      const exported = exportMobileSuiWalletSecret(secret as VaultSecret);
      return {
        chain: 'sui',
        privateKey: exported.privateKey,
        sourceKind: secret.kind
      };
    }
    case 'ethereum': {
      return {
        chain: 'ethereum',
        privateKey: exportEvmPrivateKey(secret, loadEthereumModule().resolveEthereumVaultSecret(secret as VaultSecret)),
        sourceKind: secret.kind
      };
    }
    case 'monad': {
      return {
        chain: 'monad',
        privateKey: exportEvmPrivateKey(secret, loadMonadModule().resolveMonadVaultSecret(secret as VaultSecret)),
        sourceKind: secret.kind
      };
    }
    case 'zcash': {
      const account = secret.kind === 'mnemonic'
        ? deriveZcashAccount(secret.mnemonic, 'mainnet', input.wallet.derivationPath)
        : importZcashPrivateKey(secret.secretKey);
      return {
        chain: 'zcash',
        privateKey: account.privateKey,
        sourceKind: secret.kind
      };
    }
    default:
      throw new Error('This wallet cannot be exported.');
  }
}

export async function signMobileSolanaProviderMessage(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  message: string;
}) {
  if (input.wallet.chain !== 'solana') {
    throw new Error('Grape Discover currently supports Solana wallet injection only.');
  }
  if (input.wallet.source === 'ledger') {
    if (!input.wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
    const { signMobileLedgerMessage } = await import('./ledger');
    const signature = await signMobileLedgerMessage({
      deviceId: input.wallet.ledgerDeviceId,
      derivationPath: input.wallet.derivationPath,
      message: base64ToBytes(input.message)
    });
    return { publicKey: input.wallet.address, signature: bytesToBase64(signature) };
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signMessageBytes } = loadSolanaSigningModule();
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });

  return {
    publicKey: input.wallet.address,
    signature: bytesToBase64(signMessageBytes(base64ToBytes(input.message), keypair))
  };
}

export async function signMobileSolanaProviderTransaction(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  transaction: string;
}) {
  if (input.wallet.chain !== 'solana') {
    throw new Error('Grape Discover currently supports Solana wallet injection only.');
  }
  if (input.wallet.source === 'ledger') {
    if (!input.wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
    const { signMobileLedgerSerializedTransaction } = await import('./ledger');
    return { transaction: await signMobileLedgerSerializedTransaction({
      deviceId: input.wallet.ledgerDeviceId,
      derivationPath: input.wallet.derivationPath,
      publicKey: input.wallet.address,
      transaction: input.transaction
    }) };
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signSerializedTransaction } = loadSolanaSigningModule();
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });

  return {
    transaction: signSerializedTransaction(input.transaction, keypair)
  };
}

export async function signMobileSolanaProviderTransactions(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  transactions: string[];
}) {
  if (input.wallet.chain !== 'solana') {
    throw new Error('Grape Discover currently supports Solana wallet injection only.');
  }
  if (input.wallet.source === 'ledger') {
    if (!input.wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
    const { signMobileLedgerSerializedTransaction } = await import('./ledger');
    const transactions: string[] = [];
    for (const transaction of input.transactions) {
      transactions.push(await signMobileLedgerSerializedTransaction({
        deviceId: input.wallet.ledgerDeviceId,
        derivationPath: input.wallet.derivationPath,
        publicKey: input.wallet.address,
        transaction
      }));
    }
    return { transactions };
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signSerializedTransactions } = loadSolanaSigningModule();
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });

  return {
    transactions: signSerializedTransactions(input.transactions, keypair)
  };
}

export async function signAndSendMobileSolanaProviderTransaction(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  transaction: string;
}) {
  if (input.wallet.chain !== 'solana') {
    throw new Error('Grape Discover currently supports Solana wallet injection only.');
  }
  if (input.wallet.source === 'ledger') {
    if (!input.wallet.ledgerDeviceId) throw new Error('This Ledger wallet is missing its paired device identifier.');
    const { signAndSendMobileLedgerSerializedTransaction } = await import('./ledger');
    const signature = await signAndSendMobileLedgerSerializedTransaction({
      deviceId: input.wallet.ledgerDeviceId,
      derivationPath: input.wallet.derivationPath,
      publicKey: input.wallet.address,
      transaction: input.transaction
    });
    return { signature };
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const { signAndSendSerializedTransaction } = loadSolanaSigningModule();
  const web3 = loadSolanaWeb3Module();
  const { Connection } = web3;
  const keypair =
    secret.kind === 'mnemonic'
      ? resolveSolanaVaultSecret({ kind: 'mnemonic', mnemonic: secret.mnemonic })
      : resolveSolanaVaultSecret({ kind: 'private-key', secretKey: secret.secretKey });
  const rpcEndpoint = getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK);
  const signature = await signAndSendSerializedTransaction(input.transaction, keypair, rpcEndpoint);
  const connection = new Connection(rpcEndpoint, 'confirmed');

  try {
    await connection.confirmTransaction(signature, 'confirmed');
  } catch {
    // Some RPCs can broadcast successfully but fail the follow-up confirm call.
    // Return the signature so the dapp can continue its own confirmation flow.
  }

  return {
    signature
  };
}

export async function createMobileDeviceLinkSession(input: {
  state: MobileWalletState;
  wallet: MobileWallet;
  password?: string;
  allowUnlockedSession?: boolean;
}): Promise<MobileDeviceLinkSession> {
  if (input.wallet.source === 'ledger') {
    throw new Error('Ledger wallets must be paired directly on each mobile device.');
  }
  const credentialLabel = getMobileCredentialLabel(input.state.credentialKind);
  if (!input.allowUnlockedSession) {
    if (!input.password?.trim()) {
      throw new Error(`${capitalizeWord(credentialLabel)} is required to link a new device.`);
    }
    const valid = await unlockMobileWalletState(input.state, input.password);
    if (!valid) {
      throw new Error(`${capitalizeWord(credentialLabel)} is incorrect.`);
    }
  }

  const secret = await loadWalletSecretWithWalletFallback(input.state, input.wallet);
  const publicKey = await resolveWalletAddressFromSecret(secret, input.wallet.chain);
  if (publicKey !== input.wallet.address) {
    throw new Error('Wallet secret does not match the selected wallet.');
  }

  const sessionId = createSecretRef();
  const createdAt = Date.now();
  const expiresAt = createdAt + MOBILE_DEVICE_LINK_TTL_MS;
  const pairingCode = createDeviceLinkPairingCode();
  const payload: DeviceLinkHandoffPayload = {
    version: 1,
    type: 'grape-device-link',
    sessionId,
    createdAt,
    expiresAt,
    wallet: {
      walletName: input.wallet.name,
      chain: input.wallet.chain,
      publicKey: input.wallet.address,
      derivationPath: input.wallet.derivationPath,
      source: secret.kind === 'mnemonic' ? input.wallet.source : 'imported-private-key',
      secret: secret.kind === 'mnemonic'
        ? { kind: 'mnemonic', mnemonic: secret.mnemonic }
        : { kind: 'private-key', secretKey: secret.secretKey }
    },
    preferences: getMobileDeviceLinkPreferencesSnapshot(input.state)
  };
  const handoff = await encryptText(JSON.stringify(payload), normalizeDeviceLinkPairingCode(pairingCode), undefined, MOBILE_DEVICE_LINK_KDF_ITERATIONS);
  const envelope = {
    version: 1 as const,
    type: 'grape-device-link-qr' as const,
    sessionId,
    createdAt,
    expiresAt,
    walletName: input.wallet.name,
    chain: input.wallet.chain,
    publicKey: input.wallet.address,
    handoff
  };

  return {
    id: sessionId,
    walletId: input.wallet.id,
    walletName: input.wallet.name,
    chain: input.wallet.chain,
    publicKey: input.wallet.address,
    pairingCode,
    createdAt,
    expiresAt,
    qrPayload: createDeviceLinkPayloadText(envelope),
    envelope,
    status: 'ready'
  };
}

export async function importMobileDeviceLink(input: {
  state: MobileWalletState;
  payload: string;
  pairingCode: string;
  password?: string;
  credentialKind?: MobileCredentialKind;
}): Promise<MobileWalletState> {
  const envelope = parseDeviceLinkPayloadText(input.payload);
  if (envelope.expiresAt <= Date.now()) {
    throw new Error('This restore payload has expired. Create a new link from your existing device.');
  }
  if (envelope.handoff.iterations > MOBILE_DEVICE_LINK_MAX_IMPORT_ITERATIONS) {
    throw new Error('This restore payload was created by an older Grape build. Create a new link from the extension and try again.');
  }

  const raw = await decryptText(envelope.handoff, normalizeDeviceLinkPairingCode(input.pairingCode)).catch(() => {
    throw new Error('Pairing code is incorrect, or the restore payload was scanned incorrectly. Try scanning again or paste the restore payload manually.');
  });
  const payload = JSON.parse(raw) as DeviceLinkHandoffPayload;
  if (
    payload.version !== 1 ||
    payload.type !== 'grape-device-link' ||
    payload.sessionId !== envelope.sessionId ||
    payload.expiresAt <= Date.now()
  ) {
    throw new Error('Restore payload is invalid or expired.');
  }

  const hasExistingWallets = input.state.setup === 'ready' && input.state.wallets.length > 0;
  const credentialKind = resolveMobileCredentialKind(input.credentialKind, false, false);
  if (!hasExistingWallets && !validateMobileWalletCredential(input.password ?? '', credentialKind)) {
    throw new Error(getInvalidMobileCredentialMessage(credentialKind));
  }
  let nextState: MobileWalletState;

  if (payload.wallet.secret.kind === 'mnemonic') {
    nextState = hasExistingWallets
      ? await addWalletSet({
          state: input.state,
          mnemonic: payload.wallet.secret.mnemonic,
          source: payload.wallet.source === 'created' ? 'created' : 'imported-mnemonic'
        })
      : await createWalletSet({
          mnemonic: payload.wallet.secret.mnemonic,
          password: input.password ?? '',
          credentialKind,
          source: payload.wallet.source === 'created' ? 'created' : 'imported-mnemonic'
        });
  } else {
    nextState = hasExistingWallets
      ? await addPrivateKeyWallet({
          state: input.state,
          chain: payload.wallet.chain,
          privateKey: payload.wallet.secret.secretKey
        })
      : await createPrivateKeyWallet({
          chain: payload.wallet.chain,
          privateKey: payload.wallet.secret.secretKey,
          password: input.password ?? '',
          credentialKind
        });
  }

  const mergedState = normalizeMobileWalletState({
    ...applyMobileDeviceLinkPreferences(nextState, payload.preferences)
  });
  await persistMobileWalletState(mergedState);
  return mergedState;
}

export function createSendActivity(input: {
  wallet: MobileWallet;
  asset: MobileAsset;
  recipient: string;
  amountLabel: string;
  signature: string;
}): MobileActivity {
  return {
    id: `activity-${createSecretRef()}`,
    chain: input.wallet.chain,
    walletId: input.wallet.id,
    type: 'send',
    title: `Send ${input.asset.symbol}`,
    subtitle: shortenAddress(input.recipient),
    amountLabel: input.amountLabel,
    timestamp: Date.now(),
    signature: input.signature,
    status: 'unknown'
    ,
    fromAddress: input.wallet.address,
    toAddress: input.recipient,
    source: 'local'
  };
}

export function createSwapActivity(input: {
  wallet: MobileWallet;
  inputAsset: MobileAsset;
  outputAsset: MobileAsset;
  inputAmountLabel: string;
  outputAmountLabel: string;
  signature: string;
}): MobileActivity {
  return {
    id: `activity-${createSecretRef()}`,
    chain: input.wallet.chain,
    walletId: input.wallet.id,
    type: 'swap',
    title: `Swap ${input.inputAsset.symbol} to ${input.outputAsset.symbol}`,
    subtitle: `${input.inputAmountLabel} -> ${input.outputAmountLabel}`,
    amountLabel: input.outputAmountLabel,
    timestamp: Date.now(),
    signature: input.signature,
    status: 'unknown',
    source: 'local'
  };
}

export function createBridgeActivity(input: {
  wallet: MobileWallet;
  destinationWallet: Pick<MobileWallet, 'chain' | 'address'>;
  fromAmountLabel: string;
  toAmountLabel: string;
  signature: string;
}): MobileActivity {
  return {
    id: `activity-${createSecretRef()}`,
    chain: input.wallet.chain,
    walletId: input.wallet.id,
    type: 'bridge',
    title: `Bridge to ${input.destinationWallet.chain}`,
    subtitle: shortenAddress(input.destinationWallet.address),
    amountLabel: `${input.fromAmountLabel} -> ${input.toAmountLabel}`,
    timestamp: Date.now(),
    signature: input.signature,
    status: 'unknown',
    fromAddress: input.wallet.address,
    toAddress: input.destinationWallet.address,
    source: 'local'
  };
}

async function createDerivedWallets(
  secretRef: string,
  mnemonic: string,
  source: MobileWalletSource,
  walletLabel: string,
  selectedSolanaAccounts?: MobileDerivedAccountCandidate[]
): Promise<MobileWallet[]> {
  const wallets: MobileWallet[] = [];
  const { deriveSolanaAccount0 } = loadSolanaDeriveModule();
  const solana = deriveSolanaAccount0(mnemonic);
  const solanaAccounts = selectedSolanaAccounts?.length
    ? selectedSolanaAccounts
    : [{ index: 0, address: solana.publicKey, derivationPath: solana.derivationPath, lamports: 0, balanceLabel: '0 SOL' }];
  solanaAccounts.forEach((account, accountOffset) => {
    const name = solanaAccounts.length > 1 ? `${walletLabel} · Solana ${accountOffset + 1}` : walletLabel;
    wallets.push(createWallet(name, 'solana', account.address, account.derivationPath, source, secretRef));
  });

  await tryAddDerivedWallet(wallets, async () => {
    const sui = deriveMobileSuiAccount0(mnemonic);
    return createWallet(walletLabel, 'sui', sui.address, sui.derivationPath, source, secretRef);
  }, 'sui');

  await tryAddDerivedWallet(wallets, async () => {
    const { deriveEthereumAccount0 } = loadEthereumModule();
    const ethereum = deriveEthereumAccount0(mnemonic);
    return createWallet(walletLabel, 'ethereum', ethereum.address, ethereum.derivationPath, source, secretRef);
  }, 'ethereum');

  await tryAddDerivedWallet(wallets, async () => {
    const { deriveMonadAccount0 } = loadMonadModule();
    const monad = deriveMonadAccount0(mnemonic);
    return createWallet(walletLabel, 'monad', monad.address, monad.derivationPath, source, secretRef);
  }, 'monad');

  await tryAddDerivedWallet(wallets, async () => {
    const zcash = deriveZcashAccount(mnemonic);
    return createWallet(walletLabel, 'zcash', zcash.address, zcash.derivationPath, source, secretRef);
  }, 'zcash');

  return wallets;
}

export async function scanMobileMnemonicAccounts(mnemonic: string, count = 10): Promise<MobileDerivedAccountCandidate[]> {
  if (!validateWalletMnemonic(mnemonic.trim())) throw new Error('Recovery phrase is invalid.');
  const { deriveSolanaAccount } = loadSolanaDeriveModule();
  const { Connection, PublicKey } = loadSolanaWeb3Module();
  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const accounts = Array.from({ length: count }, (_value, index) => {
    const derivationPath = `m/44'/501'/${index}'/0'`;
    const derived = deriveSolanaAccount(mnemonic, derivationPath);
    return { index, address: derived.publicKey, derivationPath };
  });
  const accountInfos = await connection.getMultipleAccountsInfo(accounts.map((account) => new PublicKey(account.address)));
  return accounts.map((account, index) => {
    const lamports = accountInfos[index]?.lamports ?? 0;
    return {
      ...account,
      lamports,
      balanceLabel: `${(lamports / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 6 })} SOL`
    };
  });
}

function createWallet(
  name: string,
  chain: GrapeChain,
  address: string,
  derivationPath: string,
  source: MobileWalletSource,
  secretRef: string
): MobileWallet {
  return {
    id: `${chain}-${createSecretRef()}`,
    name,
    chain,
    address,
    derivationPath,
    source,
    secretRef
  };
}

function getNextWalletLabel(existingWallets: MobileWallet[]) {
  const maxIndex = existingWallets.reduce((currentMax, wallet) => {
    const match = /^Wallet (\d+)$/.exec(wallet.name);
    if (!match) {
      return currentMax;
    }

    return Math.max(currentMax, Number(match[1]));
  }, 0);

  return `Wallet ${maxIndex + 1}`;
}

function shortenAddress(address: string) {
  if (address.length <= 12) {
    return address;
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

async function loadWalletSecret(secretRef: string): Promise<StoredSecretPayload> {
  const candidates = getSecureStoreKeyCandidates(secretRef);

  for (const key of candidates) {
    const raw = await getItemAsync(key);
    if (!raw) {
      continue;
    }

    const preferredKey = toSecureStoreKey(secretRef);
    if (key !== preferredKey) {
      await setItemAsync(preferredKey, raw).catch(() => undefined);
    }

    return JSON.parse(raw) as StoredSecretPayload;
  }

  throw new Error('Wallet secret could not be found on this device.');
}

async function loadWalletSecretWithWalletFallback(state: MobileWalletState, wallet: MobileWallet): Promise<StoredSecretPayload> {
  try {
    return await loadWalletSecret(wallet.secretRef);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (!message.includes('Wallet secret could not be found on this device')) {
      throw error;
    }

    const siblingCandidates = state.wallets.filter(
      (candidate) =>
        candidate.id !== wallet.id &&
        candidate.name === wallet.name &&
        candidate.source === wallet.source &&
        candidate.secretRef &&
        candidate.secretRef !== wallet.secretRef
    );

    for (const candidate of siblingCandidates) {
      try {
        return await loadWalletSecret(candidate.secretRef);
      } catch {
        continue;
      }
    }

    throw error;
  }
}

async function importPrivateKeyWallet(chain: GrapeChain, privateKey: string) {
  switch (chain) {
    case 'solana': {
      const { importSolanaPrivateKey } = loadSolanaDeriveModule();
      const imported = importSolanaPrivateKey(privateKey);
      return {
        secretKey: imported.secretKey,
        derivationPath: imported.derivationPath,
        address: imported.publicKey
      };
    }
    case 'sui':
      return importMobileSuiPrivateKey(privateKey);
    case 'ethereum': {
      const { importEthereumPrivateKey } = loadEthereumModule();
      return importEthereumPrivateKey(privateKey);
    }
    case 'monad': {
      const { importMonadPrivateKey } = loadMonadModule();
      return importMonadPrivateKey(privateKey);
    }
    case 'zcash': {
      const imported = importZcashPrivateKey(privateKey);
      return { secretKey: imported.privateKey, derivationPath: imported.derivationPath, address: imported.address };
    }
    default:
      throw new Error('Unsupported chain for private key import.');
  }
}

function exportEvmPrivateKey(
  secret: StoredSecretPayload,
  account: { getHdKey?: () => { privateKey?: Uint8Array | null } } | { address: string }
) {
  if (secret.kind === 'private-key') {
    return secret.secretKey;
  }

  const hdKey = (account as { getHdKey?: () => { privateKey?: Uint8Array | null } }).getHdKey?.();
  if (hdKey?.privateKey) {
    return bytesToHexPrivateKey(hdKey.privateKey);
  }

  throw new Error('Private key export is not available for this wallet.');
}

function bytesToHexPrivateKey(bytes: Uint8Array) {
  return `0x${Array.from(bytes)
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

function getMobileDeviceLinkPreferencesSnapshot(state: MobileWalletState): DeviceLinkPreferencesSnapshot {
  return {
    trackedReputationSpaceIds: [...state.trackedReputationSpaceIds],
    trackedVerificationSpaceIds: [...state.trackedVerificationSpaceIds],
    trackedGovernanceDaoIds: [...state.trackedGovernanceDaoIds],
    selectedChain: state.selectedChain,
    selectedNetwork: 'mainnet-beta',
    selectedTheme: state.selectedTheme,
    customTheme: state.customTheme,
    themeBackgroundStyle: state.themeBackgroundStyle,
    themeMotionIntensity: state.themeMotionIntensity,
    autoConnectEnabled: state.autoConnectEnabled,
    dappApprovalMode: state.dappApprovalMode,
    privacyMode: state.privacyMode
  };
}

function applyMobileDeviceLinkPreferences(state: MobileWalletState, preferences: DeviceLinkPreferencesSnapshot): MobileWalletState {
  return {
    ...state,
    trackedReputationSpaceIds: Array.from(new Set([...state.trackedReputationSpaceIds, ...preferences.trackedReputationSpaceIds])),
    trackedVerificationSpaceIds: Array.from(new Set([...state.trackedVerificationSpaceIds, ...preferences.trackedVerificationSpaceIds])),
    trackedGovernanceDaoIds: Array.from(new Set([...state.trackedGovernanceDaoIds, ...preferences.trackedGovernanceDaoIds])),
    selectedChain: preferences.selectedChain,
    selectedTheme: preferences.selectedTheme,
    customTheme: preferences.customTheme,
    themeBackgroundStyle: preferences.themeBackgroundStyle,
    themeMotionIntensity: preferences.themeMotionIntensity,
    autoConnectEnabled: preferences.autoConnectEnabled,
    dappApprovalMode: preferences.dappApprovalMode,
    privacyMode: preferences.privacyMode
  };
}

function normalizeDeviceLinkPairingCode(input: string) {
  return input.trim().toUpperCase().replace(/[^A-Z2-9]/g, '');
}

function createDeviceLinkPairingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = Crypto.getRandomBytes(8);
  const raw = Array.from(randomBytes, (value) => alphabet[value % alphabet.length]).join('');
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

async function resolveWalletAddressFromSecret(secret: StoredSecretPayload, chain: GrapeChain): Promise<string> {
  if (secret.kind === 'mnemonic') {
    switch (chain) {
      case 'solana':
        return loadSolanaDeriveModule().deriveSolanaAccount0(secret.mnemonic).publicKey;
      case 'sui':
        return deriveMobileSuiAccount0(secret.mnemonic).address;
      case 'ethereum':
        return loadEthereumModule().deriveEthereumAccount0(secret.mnemonic).address;
      case 'monad':
        return loadMonadModule().deriveMonadAccount0(secret.mnemonic).address;
      case 'zcash':
        return deriveZcashAccount(secret.mnemonic).address;
    }
  }

  const wallet = await importPrivateKeyWallet(chain, secret.secretKey);
  return wallet.address;
}

async function createPasswordHash(password: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

async function loadMobileSolanaBalanceLamports(address: string): Promise<number | null> {
  const { Connection, PublicKey } = loadSolanaWeb3Module();
  const owner = new PublicKey(address);
  const configuredRpc = getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK);
  const rpcUrls = [...new Set([configuredRpc, MOBILE_SOLANA_DEFAULT_RPC_URL])];

  for (const rpcUrl of rpcUrls) {
    const connection = new Connection(rpcUrl, 'confirmed');
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await connection.getBalance(owner, 'confirmed');
      } catch {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }
    }
  }

  return null;
}

async function loadSolanaAssets(address: string): Promise<MobileAsset[]> {
  const web3 = loadSolanaWeb3Module();
  const { Connection, PublicKey } = web3;
  if (!isValidSolanaPublicKey(address)) {
    console.warn('[Grape mobile] Skipping Solana asset load for invalid address', address);
    return [];
  }

  const cached = mobileSolanaAssetCache.get(address);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.assets;
  }

  const connection = new Connection(getMobileSolanaRpcUrl(DEFAULT_SOLANA_NETWORK), 'confirmed');
  const owner = new PublicKey(address);
  type SolanaRpcTokenEntry = {
    mint: string;
    amountLabel: string;
    numericAmount: number;
    accountAddress: string;
    programId: string;
    decimals?: number;
  };
  const [lamports, rpcTokenEntries, cachedMetadata] = await Promise.all([
    loadMobileSolanaBalanceLamports(address),
    Promise.all([
      connection.getParsedTokenAccountsByOwner(owner, {
        programId: new PublicKey(SOLANA_LEGACY_TOKEN_PROGRAM)
      }),
      connection.getParsedTokenAccountsByOwner(owner, {
        programId: new PublicKey(SOLANA_TOKEN_2022_PROGRAM)
      })
    ])
      .then(([legacyTokenAccounts, token2022Accounts]) => {
        const parsedEntries: SolanaRpcTokenEntry[] = [];
        [...legacyTokenAccounts.value, ...token2022Accounts.value].forEach((account) => {
            const parsed = account.account.data.parsed.info as {
              mint: string;
              tokenAmount: { uiAmountString?: string; amount: string; uiAmount?: number; decimals?: number };
            };
            const amount = parsed.tokenAmount.uiAmountString ?? parsed.tokenAmount.amount;
            const numericAmount = Number(parsed.tokenAmount.uiAmount ?? amount);
            if (!amount || amount === '0' || numericAmount <= 0) {
              return;
            }

            parsedEntries.push({
              mint: parsed.mint,
              amountLabel: amount,
              numericAmount,
              accountAddress: account.pubkey.toBase58(),
              programId: account.account.owner.toBase58(),
              decimals: parsed.tokenAmount.decimals
            });
          });
        return parsedEntries;
      })
      .catch(() => [] as SolanaRpcTokenEntry[]),
    loadMobileTokenMetadataCache()
  ]);

  const metadataNeedsRefresh = rpcTokenEntries.length === 0 || rpcTokenEntries.some((entry) => {
    const metadata = cachedMetadata[entry.mint];
    return !metadata || Date.now() - metadata.refreshedAt >= MOBILE_TOKEN_METADATA_CACHE_TTL_MS;
  });
  const refreshedTokens = metadataNeedsRefresh
    ? await fetchMobileShyftWalletTokens(address, DEFAULT_SOLANA_NETWORK).catch(() => null)
    : null;
  const shyftTokens = refreshedTokens ?? [];
  if (refreshedTokens) {
    const refreshedMetadata = Object.fromEntries(shyftTokens.map((token) => [token.mint, token]));
    await storeMobileTokenMetadata(Object.fromEntries(
      rpcTokenEntries.map((token) => [token.mint, refreshedMetadata[token.mint] ?? {}])
    ));
  }

  const mergedTokenEntries = new Map<
    string,
    {
      mint: string;
      amountLabel: string;
      numericAmount: number;
      name?: string;
      symbol?: string;
      logoUri?: string;
      decimals?: number;
      metadataSource: 'shyft' | 'rpc';
      accountAddress?: string;
      programId?: string;
    }
  >();

  const shyftTokenMap = new Map<string, { name?: string; symbol?: string; logoUri?: string; decimals?: number; balanceLabel?: string; balanceUi?: number }>(
    Object.entries(cachedMetadata).map(([mint, metadata]) => [mint, metadata])
  );
  shyftTokens.forEach((token) => shyftTokenMap.set(token.mint.trim(), token));

  rpcTokenEntries.forEach((entry) => {
    const mint = entry.mint.trim();
    const shyftToken = shyftTokenMap.get(mint);
    const symbol = shyftToken?.symbol || shortenAddress(entry.mint);
    mergedTokenEntries.set(mint, {
      mint,
      amountLabel: `${entry.amountLabel} ${symbol}`.trim(),
      numericAmount: entry.numericAmount,
      name: shyftToken?.name,
      symbol: shyftToken?.symbol,
      logoUri: shyftToken?.logoUri,
      decimals: shyftToken?.decimals ?? entry.decimals,
      accountAddress: entry.accountAddress,
      programId: entry.programId,
      metadataSource: shyftToken ? 'shyft' : 'rpc'
    });
  });

  shyftTokens.forEach((token) => {
    const mint = token.mint.trim();
    const existing = mergedTokenEntries.get(mint);
    if (existing) {
      mergedTokenEntries.set(mint, {
        ...existing,
        name: token.name || existing.name,
        symbol: token.symbol || existing.symbol,
        logoUri: token.logoUri || existing.logoUri,
        decimals: token.decimals ?? existing.decimals,
        metadataSource: 'shyft'
      });
      return;
    }

    const symbol = token.symbol || shortenAddress(mint);
    mergedTokenEntries.set(mint, {
      mint,
      amountLabel: token.balanceLabel ?? `${token.balanceUi ?? 0}`,
      numericAmount: token.balanceUi ?? 0,
      name: token.name,
      symbol,
        logoUri: token.logoUri,
        decimals: token.decimals,
        metadataSource: 'shyft'
      });
  });

  const tokenEntries = [...mergedTokenEntries.values()].sort(
    (left, right) => right.numericAmount - left.numericAmount
  );

  const jupiterPrices: Record<string, { usdPrice: number | null; priceChange24h: number | null }> =
    await fetchMobileJupiterPrices([JUPITER_SOL_MINT, ...tokenEntries.map((entry) => entry.mint)]).catch(
      () => ({})
    );
  const solUsdPrice = jupiterPrices[JUPITER_SOL_MINT]?.usdPrice ?? null;
  const solAmount = lamports == null ? null : lamports / 1_000_000_000;
  const assets: MobileAsset[] = [
    {
      id: 'sol',
      name: 'Solana',
      symbol: 'SOL',
      amountLabel: solAmount == null ? 'Balance unavailable' : `${solAmount.toFixed(9).replace(/\.?0+$/, '')} SOL`,
      amountUi: solAmount ?? undefined,
      valueLabel: formatUsdValue(solUsdPrice && solAmount != null ? solAmount * solUsdPrice : null),
      priceUsd: solUsdPrice,
      priceChange24h: jupiterPrices[JUPITER_SOL_MINT]?.priceChange24h ?? null,
      logoUri: 'https://media.solana-cdn.com/image/width=100/https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/solana/info/logo.png',
      chain: 'solana',
      address: JUPITER_SOL_MINT,
      metadataSource: 'native',
      decimals: 9,
      description: 'Native SOL balance on this wallet.',
      tokenType: 'native'
    }
  ];

  tokenEntries.forEach((entry) => {
    const tokenUsdPrice = jupiterPrices[entry.mint]?.usdPrice ?? null;
    const symbol = entry.symbol || shortenAddress(entry.mint);
    assets.push({
      id: entry.mint,
      name: entry.name || shortenAddress(entry.mint),
      symbol,
      amountLabel: entry.amountLabel,
      amountUi: entry.numericAmount,
      valueLabel: formatUsdValue(tokenUsdPrice ? entry.numericAmount * tokenUsdPrice : null),
      priceUsd: tokenUsdPrice,
      priceChange24h: jupiterPrices[entry.mint]?.priceChange24h ?? null,
      logoUri: entry.logoUri,
      chain: 'solana',
      address: entry.mint,
      metadataSource: entry.metadataSource,
      decimals: entry.decimals,
      description: entry.metadataSource === 'shyft' ? `Metadata powered by Shyft for ${symbol}.` : undefined,
      tokenType: 'spl',
      accountAddress: entry.accountAddress,
      programId: entry.programId
    });
  });

  mobileSolanaAssetCache.set(address, {
    expiresAt: Date.now() + (lamports != null && assets.length > 1 ? MOBILE_SOLANA_ASSET_CACHE_TTL_MS : 5_000),
    assets
  });
  await AsyncStorage.setItem(`${MOBILE_ASSET_SNAPSHOT_PREFIX}${address}`, JSON.stringify(assets)).catch(() => undefined);

  return assets;
}

async function loadSolanaAssetsFast(address: string): Promise<MobileAsset[]> {
  if (!isValidSolanaPublicKey(address)) {
    console.warn('[Grape mobile] Skipping fast Solana asset load for invalid address', address);
    return [];
  }

  const [lamports, storedSnapshot] = await Promise.all([
    loadMobileSolanaBalanceLamports(address),
    AsyncStorage.getItem(`${MOBILE_ASSET_SNAPSHOT_PREFIX}${address}`).catch(() => null)
  ]);

  const solAmount = lamports == null ? null : lamports / 1_000_000_000;
  if (storedSnapshot) {
    try {
      const cachedAssets = JSON.parse(storedSnapshot) as MobileAsset[];
      if (Array.isArray(cachedAssets) && cachedAssets.length > 0) {
        return cachedAssets.map((asset) => asset.id === 'sol'
          ? {
              ...asset,
              amountLabel: solAmount == null ? asset.amountLabel : `${solAmount.toFixed(9).replace(/\.?0+$/, '')} SOL`,
              amountUi: solAmount ?? asset.amountUi,
              valueLabel: formatUsdValue(asset.priceUsd && solAmount != null ? solAmount * asset.priceUsd : null)
            }
          : asset);
      }
    } catch {
      // Ignore malformed snapshots and fall back to a native-balance-only shell.
    }
  }

  const assets: MobileAsset[] = [
    {
      id: 'sol',
      name: 'Solana',
      symbol: 'SOL',
      amountLabel: solAmount == null ? 'Balance unavailable' : `${solAmount.toFixed(9).replace(/\.?0+$/, '')} SOL`,
      amountUi: solAmount ?? undefined,
      valueLabel: formatUsdValue(null),
      logoUri: 'https://media.solana-cdn.com/image/width=100/https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/solana/info/logo.png',
      chain: 'solana',
      address: JUPITER_SOL_MINT,
      metadataSource: 'native',
      decimals: 9,
      description: 'Native SOL balance on this wallet.',
      tokenType: 'native'
    }
  ];

  return assets;
}

function normalizeMobileWalletState(state: MobileWalletState): MobileWalletState {
  const validChains = new Set<GrapeChain>(['solana', 'sui', 'ethereum', 'monad']);
  const deduped = dedupeWallets(
    state.wallets
    .filter(
      (wallet): wallet is MobileWallet =>
        Boolean(wallet) &&
        typeof wallet.id === 'string' &&
        typeof wallet.name === 'string' &&
        typeof wallet.address === 'string' &&
        typeof wallet.chain === 'string' &&
        validChains.has(wallet.chain as GrapeChain)
    )
  );
  const wallets = deduped.wallets;
  const duplicateWalletIdMap = deduped.duplicateWalletIdMap;

  const selectedWalletIds = Object.fromEntries(
    Object.entries(state.selectedWalletIds)
      .map(([chain, walletId]) => [chain, duplicateWalletIdMap.get(walletId) ?? walletId] as const)
      .filter(([chain, walletId]) =>
        wallets.some((wallet) => wallet.chain === chain && wallet.id === walletId)
      )
  ) as Partial<Record<GrapeChain, string>>;

  const preferredChain =
    validChains.has(state.selectedChain)
      ? state.selectedChain
      : wallets[0]?.chain ?? DEFAULT_CHAIN;
  const selectedChain = wallets.some((wallet) => wallet.chain === preferredChain)
    ? preferredChain
    : wallets[0]?.chain ?? DEFAULT_CHAIN;

  return {
    ...state,
    wallets,
    selectedChain,
    selectedWalletIds,
    credentialKind: resolveMobileCredentialKind(state.credentialKind, Boolean(state.passwordHash), Boolean(state.passkeyWallet)),
    passkeyWallet: normalizePasskeyWalletConfig(state.passkeyWallet),
    selectedTheme: normalizeTheme(state.selectedTheme),
    customTheme: normalizeCustomTheme(state.customTheme),
    themeBackgroundStyle: normalizeThemeBackgroundStyle(state.themeBackgroundStyle),
    themeMotionIntensity: normalizeThemeMotionIntensity(state.themeMotionIntensity),
    autoConnectEnabled: state.autoConnectEnabled ?? DEFAULT_AUTO_CONNECT_ENABLED,
    dappApprovalMode: normalizeDappApprovalMode(state.dappApprovalMode),
    rebalanceAddonEnabled: state.rebalanceAddonEnabled === true,
    privateBalanceAddonEnabled: state.privateBalanceAddonEnabled === true,
    hiddenPrivateBalances: Array.isArray(state.hiddenPrivateBalances) ? state.hiddenPrivateBalances.filter((key): key is string => typeof key === 'string') : [],
    trustedDappOrigins: normalizeTrustedDappOrigins(state.trustedDappOrigins),
    communityTrackingDefaultsApplied: true,
    trackedReputationSpaceIds: seedGrapeCommunitySpaces(state.trackedReputationSpaceIds, state.communityTrackingDefaultsApplied === true),
    trackedVerificationSpaceIds: normalizeTrackedVerificationSpaceIds(state.trackedVerificationSpaceIds),
    trackedGovernanceDaoIds: normalizeTrackedDaoIds(state.trackedGovernanceDaoIds)
  };
}

export function validateMobileWalletCredential(value: string, credentialKind: MobileCredentialKind): boolean {
  const normalized = value.trim();
  if (credentialKind === 'passcode') {
    return new RegExp(`^\\d{${MOBILE_WALLET_PASSCODE_LENGTH}}$`).test(normalized);
  }

  return normalized.length >= 8;
}

function getInvalidMobileCredentialMessage(credentialKind: MobileCredentialKind) {
  if (credentialKind === 'passcode') {
    return `Use a ${MOBILE_WALLET_PASSCODE_LENGTH}-digit passcode.`;
  }

  return 'Use a password with at least 8 characters.';
}

function getMobileCredentialLabel(credentialKind: MobileCredentialKind) {
  return credentialKind === 'passcode' ? 'passcode' : 'password';
}

function resolveMobileCredentialKind(
  value: MobileCredentialKind | null | undefined,
  hasPasswordHash: boolean,
  hasPasskeyWallet: boolean
): MobileCredentialKind {
  if (value === 'password' || value === 'passcode') {
    return value;
  }

  if (hasPasskeyWallet) {
    return DEFAULT_MOBILE_CREDENTIAL_KIND;
  }

  if (hasPasswordHash) {
    return 'password';
  }

  return DEFAULT_MOBILE_CREDENTIAL_KIND;
}

function capitalizeWord(value: string) {
  return value.length > 0 ? `${value[0]!.toUpperCase()}${value.slice(1)}` : value;
}

function normalizePasskeyWalletConfig(value: MobilePasskeyWalletConfig | null | undefined): MobilePasskeyWalletConfig | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const candidate = value as Partial<MobilePasskeyWalletConfig>;
  if (
    candidate.mode !== 'deterministic-passkey' ||
    candidate.version !== GRAPE_PASSKEY_WALLET_SPEC_VERSION ||
    typeof candidate.credentialId !== 'string' ||
    typeof candidate.rpId !== 'string' ||
    typeof candidate.createdAt !== 'number'
  ) {
    return undefined;
  }

  return {
    mode: 'deterministic-passkey',
    version: GRAPE_PASSKEY_WALLET_SPEC_VERSION,
    credentialId: candidate.credentialId,
    credentialIdB64Url: typeof candidate.credentialIdB64Url === 'string' && candidate.credentialIdB64Url ? candidate.credentialIdB64Url : undefined,
    rpId: candidate.rpId,
    createdAt: candidate.createdAt
  };
}

function normalizeTrustedDappOrigins(value: string[] | null | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
        .filter(Boolean)
    )
  );
}

function normalizeTrackedReputationSpaceIds(value: string[] | null | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
        .filter(Boolean)
    )
  );
}

function normalizeTrackedVerificationSpaceIds(value: string[] | null | undefined) {
  return normalizeTrackedDaoIds([...(Array.isArray(value) ? value : []), GRAPE_VERIFICATION_REQUIRED_DAO_ID]);
}

function normalizeTrackedDaoIds(value: string[] | null | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
        .filter(Boolean)
    )
  );
}

function findGovernanceOwnerByDao(daoId: string) {
  const governanceOwners = [
    { owner: 'GovMaiHfpVPw8BAM1mbdzgmSZYDw2tdP32J2fapoQoYs', dao: '899YG3yk4F66ZgbNWLHriZHTXSKk9e1kvsKEquW7L6Mo' },
    { owner: 'GqTPL6qRf5aUuqscLh8Rg2HTxPUXfhhAXDptTLhp1t2J', dao: 'DPiH3H3c7t47BMxqTxLsuPQpEC6Kne8GA9VXbxpnZxFE' },
    { owner: 'GovHgfDPyQ1GwazJTDY2avSVY8GGcpmCapmmCsymRaGe', dao: 'FiG6YoqWnVzUmxFNukcRVXZC51HvLr6mts8nxcm7ScR8' },
    { owner: 'JPGov2SBA6f7XSJF5R4Si5jEJekGiyrwP2m7gSEqLUs', dao: 'FbpwgUzRPTneoZHDMNnM1zXb7Jm9iY8MzX2mAM8L6f43' },
    { owner: 'JPGov2SBA6f7XSJF5R4Si5jEJekGiyrwP2m7gSEqLUs', dao: 'ATnhhZJ74xg4mzxDyNQ5YAE1BZ98PhrhAsMS4xNXquvX' },
    { owner: 'pytGY6tWRgGinSCvRLnSv4fHfBTMoiDGiCsesmHWM6U', dao: '4ct8XU5tKbMNRphWy4rePsS9kBqPhDdvZoGpmprPaug4' },
    { owner: 'GMnke6kxYvqoAXgbFGnu84QzvNHoqqTnijWSXYYTFQbB', dao: 'B1CxhV1khhj7n5mi5hebbivesqH9mvXr5Hfh2nD2UCh6' },
    { owner: 'hgovkRU6Ghe1Qoyb54HdSLdqN7VtxaifBzRmh9jtd3S', dao: '2VfPJn8ML1hNBnsEBo7SzmG11UJc7gbY8b23A3K8expd' },
    { owner: 'MGovW65tDhMMcpEmsegpsdgvzb6zUwGsNjhXFxRAnjd', dao: '5o6gEoeJBpuXT1H1ijFTq3KcSGx7ayabdG2hji7cB3FG' },
    { owner: 'J9uWvULFL47gtCPvgR3oN7W357iehn5WF2Vn9MJvcSxz', dao: '66Du7mXgS2KMQBUk6m9h3TszMjqZqdWhsG3Duuf69VNW' },
    { owner: 'ALLGnZikNaJQeN4KCAbDjZRSzvSefUdeTpk18yfizZvT', dao: 'A7nud4wxpAySc7Ai11vwXtkez79tHvcEvSquFBxw4iDh' },
    { owner: 'AEauWRrpn9Cs6GXujzdp1YhMmv2288kBt3SdEcPYEerr', dao: 'DA5G7QQbFioZ6K33wQcH8fVdgFcnaDjLD7DLQkapZg5X' },
    { owner: 'GMpXgTSJt2nJ7zjD1RwbT2QyPhKqD2MjAZuEaLsfPYLF', dao: 'Cdui9Va8XnKVng3VGZXcfBFF6XSxbqSi2XruMc7iu817' },
    { owner: 'GmtpXy362L8cZfkRmTZMYunWVe8TyRjX5B7sodPZ63LJ', dao: '2sEcHwzsNBwNoTM1yAXjtF1HTMQKUAXf8ivtdpSpo9Fv' },
    { owner: 'AVoAYTs36yB5izAaBkxRG67wL1AMwG3vo41hKtUSb8is', dao: '3MMDxjv1SzEFQDKryT7csAvaydYtrgMAc3L9xL9CVLCg' },
    { owner: '5hAykmD4YGcQ7Am3N7nC9kyELq6CThAkU82nhNKDJiCy', dao: '759qyfKDMMuo9v36tW7fbGanL63mZFPNbhU7zjPrkuGK' },
    { owner: 'jdaoDN37BrVRvxuXSeyR7xE5Z9CAoQApexGrQJbnj6V', dao: '5g94Ver64ruf9CGBL3k2oQGdKCUt4QKjN7NQojSrHAwH' },
    { owner: 'jtogvBNH3WBSWDYD5FJfQP2ZxNTuf82zL8GkEhPeaJx', dao: 'jjCAwuuNpJCNMLAanpwgJZ6cdXzLPXe2GfD6TaDQBXt' }
  ];

  return governanceOwners.find((entry) => entry.dao === daoId) ?? {
    owner: 'GovER5Lthms3bLBqWub97yVrMmEogzX7xNjdXpPPCVZw',
    dao: daoId
  };
}

function isValidSolanaPublicKey(value: string) {
  try {
    const { PublicKey } = loadSolanaWeb3Module();
    void new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

async function loadSuiAssets(address: string): Promise<MobileAsset[]> {
  const holdings = await getMobileSuiHoldings(address, DEFAULT_SUI_NETWORK);
  const collectibles = await getMobileSuiCollectibles(address, DEFAULT_SUI_NETWORK).catch(() => []);
  return [
    {
      id: 'sui',
      name: 'Sui',
      symbol: 'SUI',
      amountLabel: `${formatMobileSuiAmount(holdings.totalMist, 9)} SUI`,
      valueLabel: '',
      chain: 'sui',
      address,
      metadataSource: 'native',
      decimals: 9,
      tokenType: 'native'
    },
    ...holdings.coins.map((coin) => ({
      id: coin.coinType,
      name: coin.name,
      symbol: coin.symbol,
      amountLabel: `${coin.amount} ${coin.symbol}`,
      valueLabel: '',
      chain: 'sui' as const,
      address: coin.coinType,
      metadataSource: 'rpc' as const,
      decimals: coin.decimals,
      tokenType: coin.coinType === '0x2::sui::SUI' ? 'native' as const : 'sui-coin' as const
    })),
    ...collectibles.map((item) => ({
      id: `sui-nft:${item.objectId}`, name: item.name, symbol: 'NFT', amountLabel: '1 NFT', valueLabel: '',
      chain: 'sui' as const, address: item.objectId, accountAddress: item.objectId, programId: item.objectType,
      logoUri: item.imageUrl, description: item.description, metadataSource: 'rpc' as const, tokenType: 'nft' as const
    }))
  ];
}

async function loadEthereumAssets(address: string): Promise<MobileAsset[]> {
  const { createEthereumPublicClient, getEthereumHoldings } = loadEthereumModule();
  const client = createEthereumPublicClient(DEFAULT_EVM_NETWORK, getMobileEthereumRpcUrl(DEFAULT_EVM_NETWORK));
  const holdings = await getEthereumHoldings(client, address);
  const nfts = await loadMobileEvmNfts('ethereum', address).catch(() => []);
  return [
    {
      id: 'eth',
      name: 'Ethereum',
      symbol: 'ETH',
      amountLabel: `${holdings.formatted} ETH`,
      valueLabel: '',
      chain: 'ethereum',
      address,
      metadataSource: 'native',
      decimals: 18,
      tokenType: 'native'
    },
    ...nfts
  ];
}

async function loadMonadAssets(address: string): Promise<MobileAsset[]> {
  const { createMonadPublicClient, getMonadHoldings } = loadMonadModule();
  const client = createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK));
  const holdings = await getMonadHoldings(client, address);
  const monPriceUsd = await fetchMobileLifiTokenPrice('monad', MOBILE_LIFI_NATIVE_TOKEN_ADDRESS.monad).catch(() => null);
  const monValueUsd = monPriceUsd === null ? null : Number(holdings.formatted) * monPriceUsd;
  const nfts = await loadMobileEvmNfts('monad', address).catch(() => []);
  return [
    {
      id: 'mon',
      name: 'Monad',
      symbol: 'MON',
      amountLabel: `${holdings.formatted} MON`,
      valueLabel: formatUsdValue(monValueUsd),
      priceUsd: monPriceUsd,
      priceChange24h: null,
      chain: 'monad',
      address,
      metadataSource: 'native',
      decimals: 18,
      tokenType: 'native'
    },
    ...nfts
  ];
}

function createMobileZcashClient() {
  return new ZcashIndexerClient({
    network: 'mainnet',
    baseUrl: process.env.EXPO_PUBLIC_ZCASH_INDEXER_URL?.trim() || undefined
  });
}

async function loadZcashAssets(address: string): Promise<MobileAsset[]> {
  const snapshot = await createMobileZcashClient().getAddress(address);
  const amountUi = snapshot.confirmedBalanceZat / 100_000_000;
  return [{
    id: 'zec',
    name: 'Zcash',
    symbol: 'ZEC',
    amountLabel: `${amountUi.toLocaleString(undefined, { maximumFractionDigits: 8 })} ZEC`,
    amountUi,
    valueLabel: '',
    chain: 'zcash',
    address,
    metadataSource: 'native',
    decimals: 8,
    description: 'Transparent ZEC balance. Shielded addresses are not supported yet.',
    tokenType: 'native'
  }];
}

async function loadMobileEvmNfts(chain: 'ethereum' | 'monad', owner: string): Promise<MobileAsset[]> {
  const { loadEvmCollectibles } = await import('./collectibles');
  // Assets and the gallery share the same NFT endpoint, parsing and error handling.
  const page = await loadEvmCollectibles(chain, owner);
  return page.items.map(item => ({ id: `${chain}-nft:${item.id}`, chain, name: item.name, symbol: 'NFT', amountLabel: '1 NFT', valueLabel: '', address: item.contract, accountAddress: item.tokenId, programId: item.contract, logoUri: item.image, description: item.collection, metadataSource: 'rpc' as const, tokenType: 'nft' as const }));
}

export async function loadMobileMonadTokenAsset(owner: string, tokenAddress: string): Promise<MobileAsset> {
  const { createMonadPublicClient, getMonadTokenPreview } = loadMonadModule();
  const client = createMonadPublicClient(DEFAULT_EVM_NETWORK, getMobileMonadRpcUrl(DEFAULT_EVM_NETWORK));
  const token = await getMonadTokenPreview(client, owner, tokenAddress);
  const tokenPriceUsd = await fetchMobileLifiTokenPrice('monad', token.tokenAddress).catch(() => null);
  const tokenValueUsd = tokenPriceUsd === null ? null : Number(token.amount) * tokenPriceUsd;
  return {
    id: `monad-token:${token.tokenAddress.toLowerCase()}`,
    name: token.name,
    symbol: token.symbol,
    amountLabel: `${token.amount} ${token.symbol}`,
    amountUi: Number(token.amount),
    valueLabel: formatUsdValue(tokenValueUsd),
    chain: 'monad',
    address: token.tokenAddress,
    decimals: token.decimals,
    metadataSource: 'rpc',
    tokenType: 'erc20'
  };
}

function createSecretRef() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '');
  }

  return `${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
}

function toSecureStoreKey(secretRef: string) {
  return `${SECRET_PREFIX}${secretRef}`.replace(/[^a-zA-Z0-9]/g, '');
}

function getSecureStoreKeyCandidates(secretRef: string) {
  const candidates = new Set<string>();
  const trimmed = secretRef.trim();

  if (trimmed) {
    candidates.add(toSecureStoreKey(trimmed));
    candidates.add(trimmed);
    candidates.add(`${SECRET_PREFIX}${trimmed}`);
    candidates.add(`grape:mobile:secret:${trimmed}`);
    candidates.add(`grape-mobile-secret-${trimmed}`);

    const alphanumeric = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    if (alphanumeric) {
      candidates.add(toSecureStoreKey(alphanumeric));
      candidates.add(`${SECRET_PREFIX}${alphanumeric}`);
      candidates.add(`grape:mobile:secret:${alphanumeric}`);
      candidates.add(`grape-mobile-secret-${alphanumeric}`);
    }
  }

  return [...candidates].filter((candidate) => isValidSecureStoreKey(candidate));
}

function isValidSecureStoreKey(value: string) {
  return /^[a-zA-Z0-9]+$/.test(value);
}

async function deleteStoredSecretIfUnused(wallets: MobileWallet[], secretRef: string, removedWalletId: string) {
  const stillUsed = wallets.some((wallet) => wallet.id !== removedWalletId && wallet.secretRef === secretRef);
  if (stillUsed) {
    return;
  }

  const preferredKey = toSecureStoreKey(secretRef);
  await deleteItemAsync(preferredKey).catch(() => undefined);
}

async function tryAddDerivedWallet(
  wallets: MobileWallet[],
  factory: () => Promise<MobileWallet>,
  chain: GrapeChain
) {
  try {
    wallets.push(await factory());
  } catch (error) {
    console.warn(`[Grape mobile] Skipping ${chain} wallet derivation`, error);
  }
}

export async function submitMobileStake(wallet: MobileWallet, prepared: import('./solanaStaking').PreparedMobileStake, authorize: () => void): Promise<string> {
  if (wallet.chain !== 'solana') throw new Error('Native SOL staking requires a Solana wallet.');
  const { createMobileStakingService } = await import('./solanaStaking');
  const rpcUrl = getMobileSolanaRpcUrl('mainnet-beta');
  const { Connection } = loadSolanaWeb3Module();
  return createMobileStakingService(rpcUrl).submit(wallet, prepared, authorize,
    transaction => signMobileSolanaTransaction(wallet, transaction, new Connection(rpcUrl, 'confirmed'), authorize));
}

export async function loadWalletCollectibles(wallet: Pick<MobileWallet, 'chain' | 'address'>, cursor?: string): Promise<import('./collectibles').CollectiblePage> {
  const { loadSolanaCollectibles, loadEvmCollectibles, solanaNftIndexerKey } = await import('./collectibles');
  if (wallet.chain === 'solana') {
    const rpcUrl = getMobileSolanaRpcUrl('mainnet-beta');
    return loadSolanaCollectibles(rpcUrl, wallet.address, cursor, solanaNftIndexerKey(rpcUrl, MOBILE_SOLANA_DEFAULT_RPC_URL, getMobileShyftApiKey()));
  }
  if (wallet.chain === 'ethereum' || wallet.chain === 'monad') return loadEvmCollectibles(wallet.chain, wallet.address, cursor);
  if (wallet.chain === 'sui') {
    const collectibles = await getMobileSuiCollectibles(wallet.address, DEFAULT_SUI_NETWORK);
    return { items: collectibles.map(item => ({ id: item.objectId, chain: 'sui', name: item.name, image: item.imageUrl, description: item.description, collection: item.objectType.split('::').slice(-2).join('::') })) };
  }
  return { items: [] };
}

/** Only the trusted local privacy engine receives this seed; never UI or dapp code. */
export async function withMobilePrivacySeed<T>(state: MobileWalletState, wallet: MobileWallet, authorize: () => void, use: (seed: string) => Promise<T>): Promise<T> {
  authorize();
  if (wallet.chain !== 'solana' || wallet.source === 'ledger') throw new Error('Private balances require a Solana software wallet.');
  const secret = await loadWalletSecretWithWalletFallback(state, wallet);
  authorize();
  const { resolveSolanaVaultSecret } = loadSolanaDeriveModule();
  const signer = resolveSolanaVaultSecret(secret.kind === 'mnemonic' ? { kind: 'mnemonic', mnemonic: secret.mnemonic } : { kind: 'private-key', secretKey: secret.secretKey }, wallet.derivationPath === 'imported-private-key' ? undefined : wallet.derivationPath);
  const seed = signer.secretKey.slice(0, 32);
  try {
    if (signer.publicKey.toBase58() !== wallet.address) throw new Error('Private balance signer does not match this wallet.');
    authorize();
    return await use(bytesToBase64(seed));
  } finally { seed.fill(0); signer.secretKey.fill(0); }
}


export async function submitMobileFoxAction(wallet: MobileWallet, prepared: import('./foxActions').PreparedMobileFox, authorize: () => void): Promise<string> {
  if (wallet.chain !== 'solana' || wallet.source === 'ledger') throw new Error('Native Fox actions currently require a Solana software wallet.');
  const { createMobileFoxService, mobileFoxPendingKey } = await import('./foxActions');
  const { Connection } = loadSolanaWeb3Module();
  const rpcUrl = getMobileSolanaRpcUrl('mainnet-beta');
  return createMobileFoxService(rpcUrl).submit(wallet, prepared, authorize, transaction => signMobileSolanaTransaction(wallet, transaction, new Connection(rpcUrl, 'confirmed'), authorize, async signed => {
    if (!signed.signature) throw new Error('Fox transaction signature is unavailable.');
    await AsyncStorage.setItem(mobileFoxPendingKey(wallet.address, prepared.request.mint), JSON.stringify({ signature: bs58.encode(signed.signature), lastValidBlockHeight: prepared.lifetime.lastValidBlockHeight }));
  }));
}
