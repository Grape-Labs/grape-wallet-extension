// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const fixtures = vi.hoisted(() => ({ value: {} as any }));
vi.mock('react-native', () => ({
  View: ({ children }: { children: ReactNode }) => createElement('div', null, children), Text: ({ children }: { children: ReactNode }) => createElement('span', null, children), ActivityIndicator: () => null,
  Pressable: ({ children, onPress, disabled }: { children: ReactNode; onPress(): void; disabled?: boolean }) => createElement('button', { onClick: onPress, disabled }, children), Linking: { openURL: vi.fn() }
}));
vi.mock('./foxActions', () => ({ createMobileFoxService: () => ({ inspect: async () => fixtures.value }) }));
import { FoxNftActions } from './FoxNftActions';
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { fixtures.value = { pendingSignature: null, staking: { eligible: true, staked: false, dailyReward: '100', canStake: true }, mission: { eligible: true, canStart: true, fame: '1000', powerups: [{ mint: 'rod', name: 'Fishing Rod', power: 50, powerType: 'absolute', balance: '1' }] } }; });
describe('native Fox NFT controls', () => {
  it('distinguishes FOXY staking from missions and sends the selected consumable to review', async () => {
    const element = document.createElement('div'), root = createRoot(element), onReview = vi.fn();
    const props = { owner: 'owner', mint: 'fox', rpcUrl: 'https://rpc.example', palette: {} as any, signing: true, busy: false, onReview };
    try {
      await act(async () => root.render(createElement(FoxNftActions, props)));
      expect(element.textContent).toContain('FOXY staking'); expect(element.textContent).toContain('Weekly missions');
      const button = (text: string) => Array.from(element.querySelectorAll('button')).find(item => item.textContent?.includes(text))!;
      await act(() => button('Review Fox staking').click()); expect(onReview).toHaveBeenLastCalledWith({ mint: 'fox', action: 'stake', powerupMint: undefined });
      await act(() => button('Fishing Rod').click());
      await act(() => button('Review mission deployment').click()); expect(onReview).toHaveBeenLastCalledWith({ mint: 'fox', action: 'start-mission', powerupMint: 'rod' });
      await act(() => root.render(createElement(FoxNftActions, { ...props, signing: false })));
      expect(button('Review mission deployment').disabled).toBe(true);
    } finally { await act(() => root.unmount()); }
  });
  it('disables new transactions when a signed transaction is pending', async () => {
    fixtures.value.pendingSignature = 'pending';
    const element = document.createElement('div'), root = createRoot(element);
    try {
      await act(async () => root.render(createElement(FoxNftActions, { owner: 'owner', mint: 'fox', rpcUrl: 'https://rpc.example', palette: {} as any, signing: true, busy: false, onReview: vi.fn() })));
      expect(Array.from(element.querySelectorAll('button')).filter(item => item.textContent?.startsWith('Review')).every(item => item.disabled)).toBe(true);
    } finally { await act(() => root.unmount()); }
  });
});
