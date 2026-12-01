import { signLedgerSerializedTransactions } from '../../../../../packages/solana/src/ledger';
import { approvalAuthenticationMethod, approvalWarningCopy, UNAVAILABLE_BALANCE_PREVIEW } from '@grape/core';
import { useEffect, useMemo, useState, type FormEvent } from 'react';

import { Fingerprint } from 'lucide-react';
import { PublicKey } from '@solana/web3.js';

import { Button, Card, Input, KeyValueRow, StatusPill } from '@grape/ui';

import type { ApprovalRecord, WalletStateResponse } from '../../shared/models';

import { sendRuntimeMessage } from '../../shared/chrome';
import { isBiometricUnlockSupported, resolveBiometricUnlockConfig, unlockWithBiometric } from '../../shared/biometric';
import { closeCurrentWindow } from '../../shared/window';

const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112';

function formatAddress(address: string | undefined, start = 6, end = 6): string {
  if (!address) {
    return 'Unknown';
  }

  if (address.length <= start + end + 3) {
    return address;
  }

  return `${address.slice(0, start)}...${address.slice(-end)}`;
}

function normalizeAddress(address: string | undefined): string {
  return address?.trim().toLowerCase() ?? '';
}

function deriveAssociatedTokenCandidates(owner: string | undefined, mint: string | undefined): string[] {
  if (!owner || !mint) {
    return [];
  }

  try {
    const ownerKey = new PublicKey(owner);
    const mintKey = new PublicKey(mint);
    return [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map((tokenProgramId) =>
      PublicKey.findProgramAddressSync(
        [ownerKey.toBuffer(), tokenProgramId.toBuffer(), mintKey.toBuffer()],
        ASSOCIATED_TOKEN_PROGRAM_ID
      )[0].toBase58()
    );
  } catch {
    return [];
  }
}

function summarizeMessage(base64Message: string): string {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(base64Message), (item) => item.charCodeAt(0)));
  } catch {
    return 'Binary message';
  }
}

function summarizeHexMessage(message: string): string {
  const normalized = message.trim();
  if (!normalized.startsWith('0x') || normalized.length % 2 !== 0) {
    return normalized;
  }

  try {
    const bytes = new Uint8Array((normalized.length - 2) / 2);
    for (let index = 2; index < normalized.length; index += 2) {
      bytes[(index - 2) / 2] = Number.parseInt(normalized.slice(index, index + 2), 16);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return normalized;
  }
}

function formatLamports(lamports: number | null | undefined): string {
  if (lamports == null) {
    return 'Unknown';
  }

  return `${(lamports / 1_000_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 9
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
    // Small network fees and low-value token changes should remain useful
    // instead of being rounded down to "$0.00".
    maximumFractionDigits: value >= 100 ? 0 : value >= 0.01 ? 2 : 8
  }).format(value);
}

function renderInstructionValue(value: string, isAddress?: boolean) {
  if (!isAddress) {
    return value;
  }

  return (
    <span className="mono approval-address" title={value}>
      {formatAddress(value)}
    </span>
  );
}

type WalletImpactPreviewItem = {
  direction: 'in' | 'out';
  assetLabel: string;
  amountText: string;
  fiatText?: string | null;
  meta?: string;
};

export function ApprovalView(props: {
  approvalId: string;
  approval: ApprovalRecord;
  inline?: boolean;
  onResolved?: () => void;
}) {
  const { approval, approvalId, inline, onResolved } = props;
  const [password, setPassword] = useState('');
  const [passwordFallback, setPasswordFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resolution, setResolution] = useState<'approved' | 'rejected' | null>(null);
  const [walletState, setWalletState] = useState<WalletStateResponse | null>(null);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricUnlocking, setBiometricUnlocking] = useState(false);
  const [showSimulationLogs, setShowSimulationLogs] = useState(false);
  const [expandedInstructionAccounts, setExpandedInstructionAccounts] = useState<Record<string, boolean>>({});
  const selectedWalletId =
    walletState?.wallet.selectedWalletIds[walletState.wallet.selectedChain] ??
    (walletState?.wallet.selectedChain === 'solana' ? walletState?.wallet.selectedWalletId : undefined);
  const selectedWallet =
    (approval.walletId ? walletState?.wallet.wallets.find((entry) => entry.id === approval.walletId) : undefined) ??
    walletState?.wallet.wallets.find((entry) => entry.id === selectedWalletId) ??
    walletState?.wallet.wallets.find((entry) => entry.chain === walletState?.wallet.selectedChain) ??
    walletState?.wallet.wallets[0];
  const biometricUnlockConfig = resolveBiometricUnlockConfig(walletState?.wallet, selectedWallet);
  const biometricEnabled = biometricSupported && !!biometricUnlockConfig;
  const requiresPassword =
    approval.kind !== 'connect' &&
    (approval.ledger || selectedWallet?.signer.kind === 'ledger'
      ? false
      : (approval.requiresPassword ?? (walletState ? !selectedWallet || !walletState.unlockedWalletIds.includes(selectedWallet.id) : true)));
  const previewBlocked = approval.previewStatus === 'loading' || approval.previewStatus === 'failed';
  const authMethod = approvalAuthenticationMethod({ requiresReauth: requiresPassword, passkey: false, deviceAvailable: biometricEnabled, passwordFallback });
  const successCopy = useMemo(() => {
    switch (approval.kind) {
      case 'connect':
        return {
          title: 'Connected',
          body: 'Grape approved the connection request for this site.'
        };
      case 'sign-message':
        return {
          title: 'Message signed',
          body: 'The message was signed successfully and returned to the dApp.'
        };
      case 'sign-transaction':
      case 'sign-all-transactions':
        return {
          title: 'Signature approved',
          body: 'The signed transaction payload was returned to the dApp.'
        };
      case 'sign-and-send-transaction':
        return {
          title: 'Transaction submitted',
          body: 'The transaction was approved, signed, and broadcast successfully.'
        };
      default:
        return {
          title: 'Approved',
          body: 'The request was approved successfully.'
        };
    }
  }, [approval.kind]);
  const walletImpactChanges = useMemo(() => {
    if (!approval.transactionSummary) {
      return [];
    }

    const relevantAccounts = new Set(
      [approval.publicKey, approval.transactionSummary.feePayer]
        .map((value) => normalizeAddress(value))
        .filter((value) => !!value)
    );

    return approval.transactionSummary.balanceChanges.filter((change) => {
      if (relevantAccounts.has(normalizeAddress(change.account))) {
        return true;
      }

      if (relevantAccounts.has(normalizeAddress(change.ownerAddress))) {
        return true;
      }

      return deriveAssociatedTokenCandidates(approval.publicKey, change.assetAddress).some(
        (candidate) => normalizeAddress(candidate) === normalizeAddress(change.account)
      );
    });
  }, [approval.publicKey, approval.transactionSummary]);
  const feePayerMatchesWallet =
    !!approval.transactionSummary?.feePayer &&
    normalizeAddress(approval.transactionSummary.feePayer) === normalizeAddress(approval.publicKey);
  const normalizedWalletImpactChanges = useMemo(() => {
    const hasConcreteSolSend = walletImpactChanges.some(
      (change) => change.direction === 'out' && change.assetLabel === 'SOL' && !change.assetAddress
    );
    const hasNonSolTokenReceive = walletImpactChanges.some(
      (change) =>
        change.direction === 'in' &&
        !!change.assetAddress &&
        normalizeAddress(change.assetAddress) !== normalizeAddress(WRAPPED_SOL_MINT)
    );

    return walletImpactChanges
      .filter((change) => {
        if (!hasConcreteSolSend) {
          return true;
        }

        return !(
          (change.direction === 'out' &&
            change.assetLabel === 'Token' &&
            !change.assetAddress &&
            normalizeAddress(change.ownerAddress) === normalizeAddress(approval.publicKey)) ||
          // Jupiter first funds a wallet-owned wrapped-SOL account and then
          // consumes it inside the swap. That intermediate credit is not SOL
          // the user receives and must not replace the actual output token.
          (hasNonSolTokenReceive &&
            change.direction === 'in' &&
            normalizeAddress(change.assetAddress) === normalizeAddress(WRAPPED_SOL_MINT))
        );
      })
      .sort((left, right) => {
        if (left.direction !== right.direction) {
          return left.direction === 'out' ? -1 : 1;
        }

        const leftValue = Number(left.valueUsd ?? 0);
        const rightValue = Number(right.valueUsd ?? 0);
        return rightValue - leftValue;
      });
  }, [approval.publicKey, walletImpactChanges]);
  const heroWalletImpactChanges = useMemo(() => {
    if (normalizedWalletImpactChanges.length <= 2) {
      return normalizedWalletImpactChanges;
    }

    const outs = normalizedWalletImpactChanges
      .filter((change) => change.direction === 'out')
      .sort((left, right) => Number(right.valueUsd ?? 0) - Number(left.valueUsd ?? 0));
    const ins = normalizedWalletImpactChanges
      .filter((change) => change.direction === 'in')
      .sort((left, right) => Number(right.valueUsd ?? 0) - Number(left.valueUsd ?? 0));

    if (!outs.length || !ins.length) {
      return normalizedWalletImpactChanges;
    }

    const primaryOut = outs[0];
    const primaryIn = ins[0];
    const outUsd = typeof primaryOut.valueUsd === 'number' ? primaryOut.valueUsd : null;
    const inUsd = typeof primaryIn.valueUsd === 'number' ? primaryIn.valueUsd : null;
    const looksLikeSwap =
      outUsd !== null &&
      inUsd !== null &&
      Math.min(outUsd, inUsd) > 0 &&
      Math.max(outUsd, inUsd) / Math.min(outUsd, inUsd) <= 1.35;

    return looksLikeSwap ? [primaryOut, primaryIn] : normalizedWalletImpactChanges;
  }, [normalizedWalletImpactChanges]);
  const walletImpactPreviewItems = useMemo<WalletImpactPreviewItem[]>(() => {
    if (heroWalletImpactChanges.length) {
      return heroWalletImpactChanges.map((change) => ({
        direction: change.direction,
        assetLabel: change.assetLabel,
        amountText: `${change.amount} ${change.assetLabel}`,
        fiatText: formatUsd(change.valueUsd),
        meta: change.assetAddress ? formatAddress(change.assetAddress) : undefined
      }));
    }

    if (!approval.transactionSummary || !approval.publicKey) {
      return [];
    }

    const walletAddress = normalizeAddress(approval.publicKey);
    return approval.transactionSummary.instructions.flatMap<WalletImpactPreviewItem>((instruction) => {
      if (instruction.title === 'Deposit governing tokens') {
        const owner = normalizeAddress(instruction.details?.find((detail) => detail.label === 'Owner')?.value);
        const authority = normalizeAddress(instruction.details?.find((detail) => detail.label === 'Source authority')?.value);
        if (walletAddress !== owner && walletAddress !== authority) {
          return [];
        }

        const amount = instruction.details?.find((detail) => detail.label === 'Amount')?.value;
        return [
          {
            direction: 'out',
            assetLabel: 'Governance tokens',
            amountText: amount ? `${amount} governance tokens` : 'Governance tokens',
            meta: 'Deposited into governance'
          }
        ];
      }

      if (instruction.title === 'Withdraw governing tokens') {
        const owner = normalizeAddress(instruction.details?.find((detail) => detail.label === 'Owner')?.value);
        const destination = normalizeAddress(instruction.details?.find((detail) => detail.label === 'Destination')?.value);
        if (walletAddress !== owner && walletAddress !== destination) {
          return [];
        }

        return [
          {
            direction: 'in',
            assetLabel: 'Governance tokens',
            amountText: 'Deposited governance tokens',
            meta: 'Amount depends on your current governance deposit'
          }
        ];
      }

      return [];
    });
  }, [approval.publicKey, approval.transactionSummary, heroWalletImpactChanges]);

  async function handleResolved() {
    if (inline) {
      onResolved?.();
      return;
    }
    closeCurrentWindow();
  }

  useEffect(() => {
    if (!resolution) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (inline) {
        onResolved?.();
      } else {
        closeCurrentWindow();
      }
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [resolution, inline, onResolved]);

  useEffect(() => { setPassword(''); setPasswordFallback(false); setError(null); }, [approvalId]);

  useEffect(() => {
    void isBiometricUnlockSupported().then(setBiometricSupported).catch(() => setBiometricSupported(false));
    void sendRuntimeMessage<WalletStateResponse>({ type: 'wallet_get_state' })
      .then(setWalletState)
      .catch(() => setWalletState(null));
  }, []);

  async function approveRequest(passwordOverride?: string) {
    if (previewBlocked) return;
    try {
      setSubmitting(true);
      setError(null);
      let signedTransactions: string[] | undefined;
      const request = approval.request;
      const ledgerPath = approval.ledger?.derivationPath ?? (selectedWallet?.signer.kind === 'ledger' ? selectedWallet.signer.derivationPath : undefined);
      if (ledgerPath && approval.chain === 'solana' &&
          (request.method === 'signTransaction' || request.method === 'signAllTransactions' || request.method === 'signAndSendTransaction' || request.method === 'sendTransaction')) {
        signedTransactions = await signLedgerSerializedTransactions(
          request.method === 'signAllTransactions' ? request.params.transactions : [request.params.transaction],
          approval.publicKey!, ledgerPath
        );
      }
      const response = await sendRuntimeMessage<{ approved: boolean }>({
        type: 'approval_respond',
        approvalId,
        approved: true,
        signedTransactions,
        password: passwordOverride ?? (requiresPassword ? password : undefined)
      });
      if (!response.approved) {
        throw new Error('The approval request was not approved.');
      }
      setResolution('approved');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Unable to approve request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBiometricUnlock() {
    if (!biometricUnlockConfig) {
      return;
    }

    try {
      setBiometricUnlocking(true);
      setError(null);
      const nextPassword = await unlockWithBiometric(biometricUnlockConfig);
      const nextState = await sendRuntimeMessage<WalletStateResponse>({
        type: 'wallet_unlock',
        password: nextPassword
      });
      setPassword('');
      setWalletState(nextState);
      await approveRequest(nextPassword);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Unable to unlock with device.');
    } finally {
      setBiometricUnlocking(false);
    }
  }

  async function handleApproveSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || biometricUnlocking || (authMethod === 'password' && !password.trim())) {
      return;
    }
    if (authMethod === 'device') await handleBiometricUnlock();
    else await approveRequest();
  }

  if (submitting) {
    return (
      <Card className="action-status-card">
        <div className="action-status-body">
          <div className="action-status-spinner" aria-hidden="true" />
          <StatusPill tone="warning">Working</StatusPill>
          <div className="action-status-copy">
            <h2>{approval.kind === 'sign-and-send-transaction' ? 'Submitting transaction' : 'Processing approval'}</h2>
            <p className="muted">
              {selectedWallet?.signer.kind === 'ledger' ? 'Unlock your Ledger, open the Solana app, and review and approve the transaction on your device. Keep this window open.' : 'Grape is finalizing this request. Keep this window open until it completes.'}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (resolution) {
    const wasApproved = resolution === 'approved';
    return (
      <Card className={`action-status-card ${wasApproved ? 'action-status-card-success' : 'action-status-card-rejected'}`}>
        <div className="action-status-body">
          <div className={wasApproved ? 'action-status-check' : 'action-status-rejected'} aria-hidden="true">
            <span />
          </div>
          <StatusPill tone={wasApproved ? 'success' : 'danger'}>{wasApproved ? 'Success' : 'Rejected'}</StatusPill>
          <div className="action-status-copy">
            <h2>{wasApproved ? successCopy.title : 'Request rejected'}</h2>
            <p className="muted">
              {wasApproved ? successCopy.body : 'The request was declined and no transaction was approved.'}
            </p>
          </div>
          <Button className="button-block" onClick={() => void handleResolved()}>
            Done
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <>
      {error ? <p className="danger-box" role="alert" tabIndex={-1} ref={node => { node?.focus(); }}>{error}</p> : null}
      <div className="inline approval-inline-header">
        <StatusPill tone="warning">{approval.kind}</StatusPill>
      </div>

      <Card className="approval-origin-card">
        <div className="origin-box">
          {approval.origin.faviconUrl ? <img src={approval.origin.faviconUrl} alt="" /> : null}
          <div>
            <div className="approval-origin-eyebrow">Review request</div>
            <strong>{approval.origin.title ?? approval.origin.origin}</strong>
            <div className="mono muted approval-origin-url">{approval.origin.origin}</div>
          </div>
        </div>
      </Card>

      {approval.previewStatus === 'loading' ? <p role="status">Preparing transaction preview… Checking fees and expected balance changes.</p> : null}
      {approval.previewStatus === 'failed' ? <p className="error-text" role="alert">{approval.previewError ?? 'Preview unavailable. Reject this request and try again.'}</p> : null}
      {approval.transactionSummary && approval.previewStatus !== 'loading' ? (
        <>
          <Card className="approval-summary-card">
            {walletImpactPreviewItems.length ? (
              <div className="stack approval-hero-summary">
                <div className="approval-section-kicker">Estimated balance changes</div>
                <div className="approval-hero-list">
                  {walletImpactPreviewItems.map((item, index) => (
                    <div key={`impact-preview-${index}`} className="approval-hero-row">
                      <div className="approval-hero-copy">
                        <div className="approval-hero-label">{item.assetLabel}</div>
                        <div className="approval-hero-subtitle">
                          {item.direction === 'in' ? 'You receive' : 'You send'}
                        </div>
                      </div>
                      <div className="approval-hero-values">
                        <div className={`approval-hero-amount ${item.direction === 'in' ? 'positive' : 'negative'}`.trim()}>
                          {item.direction === 'in' ? '+' : '-'}
                          {item.amountText}
                        </div>
                        {item.fiatText ? <div className="muted approval-hero-fiat">{item.fiatText}</div> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="stack approval-hero-summary">
                <div className="approval-section-kicker">Request summary</div>
                <p className="approval-risk-notice" role="alert">{UNAVAILABLE_BALANCE_PREVIEW}</p>
              </div>
            )}
            {feePayerMatchesWallet && approval.transactionSummary.estimatedFeeLamports != null ? (
              <div className="approval-fee-row">
                <span className="muted">Network fee</span>
                <span className="approval-fee-value">
                  <span>{formatLamports(approval.transactionSummary.estimatedFeeLamports)}</span>
                  {approval.transactionSummary.feeUsd != null ? (
                    <span className="muted approval-fee-fiat">{formatUsd(approval.transactionSummary.feeUsd)}</span>
                  ) : null}
                </span>
              </div>
            ) : null}
            {approval.transactionSummary.warnings.slice(0, 2).map((warning) => (
              <p key={warning} className="warning-box approval-risk-notice" role="alert">
                {approvalWarningCopy(warning)}
              </p>
            ))}
          </Card>

          <details className="approval-disclosure" open={!walletImpactPreviewItems.length}>
            <summary>Request details</summary>
            <div className="approval-disclosure-body">
              <KeyValueRow label="Chain" value={approval.chain} />
              <KeyValueRow label="Network" value={approval.network} />
              <KeyValueRow
                label="Account"
                value={
                  <span className="mono approval-address" title={approval.publicKey}>
                    {formatAddress(approval.publicKey)}
                  </span>
                }
              />
              <KeyValueRow
                label="Fee payer"
                value={
                  <span className="mono approval-address" title={approval.transactionSummary.feePayer ?? 'Unknown'}>
                    {formatAddress(approval.transactionSummary.feePayer)}
                  </span>
                }
              />
              {approval.transactionSummary.estimatedFeeLamports != null ? (
                <KeyValueRow
                  label="Estimated fee"
                  value={
                    approval.transactionSummary.feeUsd != null
                      ? `${formatLamports(approval.transactionSummary.estimatedFeeLamports)} (${formatUsd(approval.transactionSummary.feeUsd)})`
                      : formatLamports(approval.transactionSummary.estimatedFeeLamports)
                  }
                />
              ) : null}
              {approval.requestedPermissions?.length ? (
                <div className="stack">
                  <span className="muted">Requested permissions</span>
                  {approval.requestedPermissions.map((permission) => (
                    <StatusPill key={permission}>{permission}</StatusPill>
                  ))}
                </div>
              ) : null}
              {(approval.request.method === 'signAndSendTransaction' || approval.request.method === 'sendTransaction') ? (
                <p className="warning-box">This will sign and broadcast the transaction to the selected RPC endpoint.</p>
              ) : null}
            </div>
          </details>

          {approval.transactionSummary.balanceChanges.length ? (
            <details className="approval-disclosure">
              <summary>All decoded changes</summary>
              <div className="approval-disclosure-body">
                <div className="approval-balance-change-list">
                  {approval.transactionSummary.balanceChanges.map((change, index) => (
                    <div key={`${change.account}-${change.assetAddress ?? change.assetLabel}-${index}`} className="approval-balance-change-row">
                      <div className="approval-balance-change-copy">
                        <div className={`approval-balance-change-amount ${change.direction === 'in' ? 'positive' : 'negative'}`.trim()}>
                          {change.direction === 'in' ? '+' : '-'}
                          {change.amount} {change.assetLabel}
                          {change.valueUsd != null ? ` (${formatUsd(change.valueUsd)})` : ''}
                        </div>
                        {change.assetAddress ? (
                          <div className="mono muted approval-balance-change-asset" title={change.assetAddress}>
                            {formatAddress(change.assetAddress)}
                          </div>
                        ) : null}
                      </div>
                      <div className="mono approval-address approval-balance-change-account" title={change.account}>
                        {formatAddress(change.account)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          ) : null}

          <details className="approval-disclosure">
            <summary>Instructions and simulation</summary>
            <div className="approval-disclosure-body">
              <KeyValueRow label="Instructions" value={approval.transactionSummary.instructionCount} />
              {approval.transactionSummary.instructions.map((instruction, index) => (
                <div key={`${instruction.programId}-${index}`} className="card approval-instruction-card">
                  <KeyValueRow label="Program" value={instruction.programName} />
                  {instruction.title ? <KeyValueRow label="Action" value={instruction.title} /> : null}
                  <KeyValueRow
                    label="Program ID"
                    value={
                      <span className="mono approval-address" title={instruction.programId}>
                        {formatAddress(instruction.programId)}
                      </span>
                    }
                  />
                  <KeyValueRow label="Accounts" value={instruction.accountCount} />
                  {instruction.accounts?.length ? (
                    <div className="approval-instruction-accounts">
                      <div className="approval-instruction-accounts-header">
                        <span className="muted">Instruction accounts</span>
                        <button
                          type="button"
                          className="button secondary mini-button"
                          onClick={() =>
                            setExpandedInstructionAccounts((current) => ({
                              ...current,
                              [`${instruction.programId}-${index}`]: !current[`${instruction.programId}-${index}`]
                            }))
                          }
                        >
                          {expandedInstructionAccounts[`${instruction.programId}-${index}`] ? 'Hide accounts' : 'Show accounts'}
                        </button>
                      </div>
                      {expandedInstructionAccounts[`${instruction.programId}-${index}`] ? (
                        <div className="approval-instruction-account-list">
                          {instruction.accounts.map((account, accountIndex) => (
                            <div key={`${instruction.programId}-${index}-account-${accountIndex}`} className="approval-instruction-account-row">
                              <span className="muted">#{accountIndex + 1}</span>
                              <span className="mono approval-address" title={account}>
                                {formatAddress(account)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {instruction.details?.map((detail) => (
                    <KeyValueRow key={`${instruction.programId}-${index}-${detail.label}`} label={detail.label} value={renderInstructionValue(detail.value, detail.address)} />
                  ))}
                  {instruction.warning ? <p className="warning-box approval-risk-notice" role="alert">{approvalWarningCopy(instruction.warning)}</p> : null}
                </div>
              ))}
              {approval.transactionSummary.simulation ? (
                <div className="card approval-simulation-card">
                  <div className="inline approval-simulation-header">
                    <span>Simulation</span>
                    <StatusPill tone={approval.transactionSummary.simulation.ok ? 'success' : 'danger'}>
                      {approval.transactionSummary.simulation.ok ? 'Passed' : 'Failed'}
                    </StatusPill>
                  </div>
                  {approval.transactionSummary.simulation.error ? (
                    <p className="warning-box approval-risk-notice" role="alert">{approval.transactionSummary.simulation.error}</p>
                  ) : (
                    <p className="muted approval-simulation-copy">
                      Grape simulated this transaction on the selected RPC before approval.
                    </p>
                  )}
                  {approval.transactionSummary.simulation.unitsConsumed != null ? (
                    <KeyValueRow label="Compute units" value={approval.transactionSummary.simulation.unitsConsumed.toLocaleString()} />
                  ) : null}
                  {approval.transactionSummary.simulation.logs.length > 0 ? (
                    <div className="stack">
                      <div className="approval-simulation-actions">
                        <button
                          type="button"
                          className="button secondary mini-button approval-simulation-toggle"
                          onClick={() => setShowSimulationLogs((current) => !current)}
                        >
                          {showSimulationLogs ? 'Hide logs' : 'Show logs'}
                        </button>
                        <p className="muted approval-simulation-hint">
                          {approval.transactionSummary.simulation.logs.length} log
                          {approval.transactionSummary.simulation.logs.length === 1 ? '' : 's'} available
                        </p>
                      </div>
                      {showSimulationLogs ? (
                        <div className="approval-log-box">
                          {approval.transactionSummary.simulation.logs.map((line, lineIndex) => (
                            <div key={`${approval.id}-simulation-log-${lineIndex}`} className="approval-log-line">
                              {line}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {approval.transactionSummary.warnings.slice(2).map((warning) => (
                <p key={warning} className="warning-box approval-risk-notice" role="alert">
                  {approvalWarningCopy(warning)}
                </p>
              ))}
            </div>
          </details>
        </>
      ) : (
        <Card title="Request details">
          <KeyValueRow label="Chain" value={approval.chain} />
          <KeyValueRow label="Network" value={approval.network} />
          <KeyValueRow
            label="Account"
            value={
              <span className="mono approval-address" title={approval.publicKey}>
                {formatAddress(approval.publicKey)}
              </span>
            }
          />
          {approval.requestedPermissions?.length ? (
            <div className="stack">
              <span className="muted">Requested permissions</span>
              {approval.requestedPermissions.map((permission) => (
                <StatusPill key={permission}>{permission}</StatusPill>
              ))}
            </div>
          ) : null}
          {approval.request.method === 'signMessage' || approval.request.method === 'sui_signPersonalMessage' ? (
            <p className="warning-box">{summarizeMessage(approval.request.params.message)}</p>
          ) : null}
          {approval.request.method === 'monad_signMessage' ? (
            <p className="warning-box">{summarizeHexMessage(approval.request.params.message)}</p>
          ) : null}
          {approval.request.method === 'signAllTransactions' ? (
            <p className="warning-box">
              This request asks to sign {approval.request.params.transactions.length} transactions.
            </p>
          ) : null}
          {approval.request.method === 'monad_sendTransaction' ? (
            <div className="stack">
              {approval.request.params.transaction.from ? (
                <KeyValueRow
                  label="From"
                  value={
                    <span className="mono approval-address" title={approval.request.params.transaction.from}>
                      {formatAddress(approval.request.params.transaction.from)}
                    </span>
                  }
                />
              ) : null}
              {approval.request.params.transaction.to ? (
                <KeyValueRow
                  label="To"
                  value={
                    <span className="mono approval-address" title={approval.request.params.transaction.to}>
                      {formatAddress(approval.request.params.transaction.to)}
                    </span>
                  }
                />
              ) : null}
              {approval.request.params.transaction.value ? (
                <KeyValueRow label="Value" value={approval.request.params.transaction.value} />
              ) : null}
              {approval.request.params.transaction.data ? (
                <KeyValueRow label="Data" value={<span className="mono">{formatAddress(approval.request.params.transaction.data, 10, 8)}</span>} />
              ) : null}
            </div>
          ) : null}
          {approval.request.method === 'zcash_sendTransaction' ? (
            <div className="stack">
              <KeyValueRow label="You send" value={`${approval.request.params.amount} ZEC`} />
              <KeyValueRow
                label="Recipient"
                value={
                  <span className="mono approval-address" title={approval.request.params.to}>
                    {formatAddress(approval.request.params.to, 12, 10)}
                  </span>
                }
              />
              <p className="warning-box">
                This is a transparent Zcash transfer. The sender, recipient, and amount will be visible on-chain.
              </p>
            </div>
          ) : null}
          {approval.request.method === 'sui_signTransaction' ? (
            <p className="warning-box">This request asks to sign a Sui transaction for the selected wallet.</p>
          ) : null}
          {approval.request.method === 'sui_signAndExecuteTransaction' ? (
            <p className="warning-box">This will sign and execute a Sui transaction on the selected network.</p>
          ) : null}
          {approval.request.method === 'monad_sendTransaction' ? (
            <p className="warning-box">This will sign and broadcast an EVM transaction to the selected RPC endpoint.</p>
          ) : null}
          {approval.request.method === 'zcash_sendTransaction' ? (
            <p className="warning-box">This will construct, sign, and broadcast a transparent Zcash transaction.</p>
          ) : null}
        </Card>
      )}

      <form className="approval-form" onSubmit={(event) => void handleApproveSubmit(event)}>
        {requiresPassword ? (
          <Card title="Confirm approval">
            <div className="stack">
              {authMethod === 'password' ? <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter wallet password" aria-label="Wallet password" /> : <p className="muted">Approve will ask you to verify with your device.</p>}
              {biometricEnabled ? <button type="button" className="approval-auth-fallback" disabled={biometricUnlocking || submitting} onClick={() => { setPasswordFallback(value => !value); setPassword(''); }}>{passwordFallback ? <><Fingerprint size={16} />Use device authentication instead</> : 'Use password instead'}</button> : null}
            </div>
          </Card>
        ) : null}


        <div className="inline approval-action-row">
          <Button
            type="button"
            tone="danger"
            disabled={submitting || biometricUnlocking}
            onClick={async () => {
              try {
                setSubmitting(true);
                setError(null);
                const response = await sendRuntimeMessage<{ approved: boolean }>({
                  type: 'approval_respond',
                  approvalId,
                  approved: false
                });
                if (response.approved) {
                  throw new Error('The approval request returned an unexpected result.');
                }
                setResolution('rejected');
              } catch (nextError) {
                setError(nextError instanceof Error ? nextError.message : 'Unable to reject request.');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            Reject
          </Button>
          <Button
            type="submit"
            disabled={previewBlocked || submitting || biometricUnlocking || (authMethod === 'password' && !password.trim())}
          >
            {biometricUnlocking ? 'Verifying…' : 'Approve'}
          </Button>
        </div>
      </form>
    </>
  );
}
