// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ alert: vi.fn() }));
vi.mock('react-native', () => ({
  Alert: { alert: native.alert },
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  Pressable: ({ children, disabled, onPress }: { children: ReactNode; disabled: boolean; onPress(): void }) => createElement('button', { disabled, onClick: onPress }, children)
}));
import { WalletResetLink } from './WalletResetLink';
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
describe('discreet lock-screen reset', () => {
  it('requires explicit destructive confirmation and disables the entry while busy', async () => {
    const element = document.createElement('div'); const root = createRoot(element);
    const onReset = vi.fn(async () => {});
    try {
      await act(() => root.render(createElement(WalletResetLink, { label: 'Forgot your passcode?', muted: '#888', disabled: false, onReset })));
      await act(() => element.querySelector('button')!.click());
      expect(onReset).not.toHaveBeenCalled();
      const [title, warning, actions] = native.alert.mock.calls.at(-1)!;
      expect(title).toContain('Reset wallet');
      expect(warning).toContain('permanently lost');
      expect(warning).toContain('does not move on-chain funds');
      expect(actions[0]).toMatchObject({ text: 'Cancel', style: 'cancel' });
      expect(actions[1]).toMatchObject({ text: 'Reset wallet', style: 'destructive' });
      await act(() => actions[1].onPress());
      expect(onReset).toHaveBeenCalledOnce();
      native.alert.mockClear();
      await act(() => root.render(createElement(WalletResetLink, { label: 'Forgot your passcode?', muted: '#888', disabled: true, onReset })));
      await act(() => element.querySelector('button')!.click());
      expect(native.alert).not.toHaveBeenCalled();
    } finally { await act(() => root.unmount()); }
  });
});
