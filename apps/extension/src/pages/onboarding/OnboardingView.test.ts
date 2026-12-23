// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createEmptyWalletState } from '@grape/core';
import { OnboardingView } from './OnboardingView';

const mocks = vi.hoisted(() => ({ send: vi.fn(), unlock: vi.fn() }));
vi.mock('../../shared/chrome', () => ({ sendRuntimeMessage: mocks.send }));
vi.mock('../../shared/biometric', () => ({
  isBiometricUnlockSupported: async () => true,
  resolveBiometricUnlockConfig: () => ({}),
  unlockWithBiometric: mocks.unlock
}));
vi.mock('@grape/solana', () => ({
  generateWalletMnemonic: () => Array(12).fill('test').join(' '),
  validateWalletMnemonic: () => true,
  normalizeMnemonic: (value: string) => value,
  deriveSolanaAccount0: () => ({ publicKey: 'test' })
}));
vi.mock('@grape/ethereum', () => ({}));
vi.mock('@grape/monad', () => ({}));
vi.mock('@grape/zcash', () => ({}));
vi.mock('../../../../../packages/solana/src/ledger', () => ({}));
vi.mock('../../../../../packages/ethereum/src/ledger', () => ({}));
vi.mock('../../../../../packages/monad/src/ledger', () => ({}));

it('requires a fresh backup confirmation and supports biometric retry or password fallback', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.history.replaceState({}, '', '?append=1&mode=create');
  const element = document.createElement('div');
  const root = createRoot(element);
  const onComplete = vi.fn();
  const wallet = { ...createEmptyWalletState(), wallets: [{ vault: {} }] };
  mocks.send.mockResolvedValue({ wallet });
  mocks.unlock.mockRejectedValueOnce(new Error('Cancelled')).mockResolvedValue('test-password');
  const button = (label: string) => [...element.querySelectorAll('button')].find(item => item.textContent === label)!;
  const click = async (target: HTMLElement) => act(async () => target.click());
  try {
    await act(async () => root.render(createElement(OnboardingView, { compact: true, onComplete })));
    await click(button('Continue'));
    const label = element.querySelector<HTMLLabelElement>('.backup-confirmation')!;
    expect(button('Continue').disabled).toBe(true);
    await click(label);
    expect(button('Continue').disabled).toBe(false);
    await click(button('Generate another phrase'));
    expect(button('Continue').disabled).toBe(true);
    await click(label);
    await click(button('Continue'));
    expect(element.querySelector('input[type=password]')).toBeNull();
    await click(button('Create wallet'));
    expect(onComplete).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Cancelled');
    await click(button('Use password instead'));
    expect(element.querySelector('input[type=password]')).toBeTruthy();
    await click(button('Use biometrics instead'));
    await click(button('Create wallet'));
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ type: 'wallet_create', password: 'test-password' }));
    expect(onComplete).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
