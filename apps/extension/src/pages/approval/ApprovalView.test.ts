// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { createEmptyWalletState, createPendingApproval } from '@grape/core';
const mocks = vi.hoisted(() => ({ send: vi.fn(), authorize: vi.fn(), sign: vi.fn() }));
vi.mock('../../../../../packages/solana/src/ledger', () => ({ authorizeLedgerTransport: mocks.authorize, signLedgerSerializedTransactions: mocks.sign }));
vi.mock('../../shared/chrome', () => ({ sendRuntimeMessage: mocks.send }));
vi.mock('../../shared/biometric', () => ({ isBiometricUnlockSupported: async () => false, resolveBiometricUnlockConfig: () => null, unlockWithBiometric: vi.fn() }));
vi.mock('../../shared/window', () => ({ closeCurrentWindow: vi.fn() }));
vi.mock('@grape/ui', () => ({
  Button: ({ children, tone: _tone, ...props }: any) => createElement('button', props, children),
  Card: ({ children, title }: { children: ReactNode; title?: string }) => createElement('section', null, title, children),
  Input: (props: any) => createElement('input', props),
  KeyValueRow: ({ label, value }: any) => createElement('div', null, label, value),
  StatusPill: ({ children }: any) => createElement('span', null, children)
}));
import { ApprovalView } from './ApprovalView';
import type { ApprovalRecord } from '../../shared/models';
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
describe('approval preview loading', () => {
  it('keeps Reject available and prevents approval until the preview is ready', async () => {
    mocks.send.mockImplementation(async (message: any) => message.type === 'wallet_get_state' ? { wallet: createEmptyWalletState(), unlockedWalletIds: [] } : { approved: true });
    const approval: ApprovalRecord = { id: 'approval', kind: 'sign-transaction', state: createPendingApproval('approval', 'sign-transaction'), chain: 'solana', createdAt: Date.now(), network: 'mainnet-beta', requiresPassword: false, previewStatus: 'loading', origin: { origin: 'https://jup.ag', href: 'https://jup.ag' }, request: { id: 'request', method: 'signTransaction', origin: { origin: 'https://jup.ag', href: 'https://jup.ag' }, params: { transaction: 'base64' } } };
    const element = document.createElement('div'), root = createRoot(element);
    const props = { approvalId: 'approval', approval, inline: true, onResolved: vi.fn() };
    const button = (label: string) => [...element.querySelectorAll('button')].find(item => item.textContent === label)!;
    try {
      await act(async () => root.render(createElement(ApprovalView, props)));
      expect(element.textContent).toContain('Preparing transaction preview');
      expect(button('Approve').disabled).toBe(true); expect(button('Reject').disabled).toBe(false);
      await act(async () => element.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
      expect(mocks.send.mock.calls.some(([message]) => message.type === 'approval_respond')).toBe(false);
      await act(async () => root.render(createElement(ApprovalView, { ...props, approval: { ...approval, previewStatus: 'failed' } })));
      expect(button('Approve').disabled).toBe(true);
      await act(async () => root.render(createElement(ApprovalView, { ...props, approval: { ...approval, previewStatus: 'ready' } })));
      expect(button('Approve').disabled).toBe(false);
    } finally { await act(() => root.unmount()); }
  });
  it('signs Ledger requests in the approval window before responding to the background', async () => {
    const wallet = createEmptyWalletState();
    wallet.wallets = [{ id: 'ledger', chain: 'solana', name: 'Ledger', signer: { kind: 'ledger', derivationPath: "44'/501'/0'/0'" }, accounts: [] } as any];
    mocks.send.mockClear();
    mocks.send.mockImplementation(async (message: any) => { if (message.type === 'wallet_get_state') throw new Error('Wallet state unavailable'); return { approved: true }; });
    mocks.authorize.mockResolvedValue(undefined);
    mocks.sign.mockResolvedValue(['signed-device-transaction']);
    const origin = { origin: 'https://jup.ag', href: 'https://jup.ag' };
    const approval: ApprovalRecord = { id: 'ledger-request', kind: 'sign-transaction', state: createPendingApproval('ledger-request', 'sign-transaction'), walletId: 'ledger', ledger: { derivationPath: "44'/501'/0'/0'" }, publicKey: 'device-public-key', chain: 'solana', createdAt: Date.now(), network: 'mainnet-beta', requiresPassword: false, previewStatus: 'ready', origin, request: { id: 'request', method: 'signTransaction', origin, params: { transaction: 'original-transaction' } } };
    const element = document.createElement('div'), root = createRoot(element);
    try {
      await act(async () => root.render(createElement(ApprovalView, { approvalId: approval.id, approval, inline: true })));
      await act(async () => element.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
      expect(mocks.authorize).not.toHaveBeenCalled();
      expect(mocks.sign).toHaveBeenCalledWith(['original-transaction'], 'device-public-key', "44'/501'/0'/0'");
      expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ type: 'approval_respond', approved: true, signedTransactions: ['signed-device-transaction'] }));
    } finally { await act(() => root.unmount()); }
  });

});
