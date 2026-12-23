import { createEmptyWalletState, migrateWalletState, type WalletProfile, type WalletState } from '@grape/core';
import { expect, it } from 'vitest';
import { applySuiVisibility } from './sui-sunset';

function profile(id: string, chain: WalletProfile['chain']): WalletProfile {
  return {
    id, chain, name: id, source: 'watch-only', signer: { kind: 'watch-only' },
    accounts: [{ id, index: 0, publicKey: id, derivationPath: 'watch-only' }],
    selectedAccountId: id, recentRecipients: [], contacts: []
  };
}

const wallet: WalletState = {
  ...createEmptyWalletState(),
  setup: 'ready',
  wallets: [profile('old', 'sui'), profile('first', 'ethereum'), profile('second', 'ethereum')],
  selectedChain: 'sui',
  selectedWalletIds: { sui: 'old', ethereum: 'second' },
  selectedWalletId: 'old'
};

it('switches away from hidden SUI without losing profiles or account selections', () => {
  const next = applySuiVisibility(wallet);
  expect(next.selectedChain).toBe('ethereum');
  expect(next.selectedWalletId).toBe('second');
  expect(next.wallets).toBe(wallet.wallets);
  expect(next.selectedWalletIds).toEqual(wallet.selectedWalletIds);
});

it('preserves explicit legacy access across storage migration', () => {
  const restored = migrateWalletState({ ...wallet, showLegacySui: true });
  expect(applySuiVisibility(restored).selectedChain).toBe('sui');
});

it('keeps SUI accessible when it is the only chain', () => {
  const only = { ...wallet, wallets: wallet.wallets.slice(0, 1) };
  expect(applySuiVisibility(only)).toBe(only);
});
