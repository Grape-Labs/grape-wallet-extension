import { describe, expect, it, vi } from 'vitest';
import { eraseLocalWalletData } from './walletReset';
describe('local wallet reset', () => {
  it('deletes each secure key once before removing wallet state and caches', async () => {
    const events: string[] = [];
    const storage = { getAllKeys: vi.fn(async () => ['grape:mobile:state', 'grape:submission:pending', 'grape:houdini:orders', 'grape.wallet-setting', 'unrelated-app-key']), multiRemove: vi.fn(async () => { events.push('remove-state'); }) };
    const deleteSecret = vi.fn(async (key: string) => { events.push(key); });
    await eraseLocalWalletData({ secretKeys: ['shared-seed', 'shared-seed', 'legacy-key'], storage, deleteSecret });
    expect(events).toEqual(['shared-seed', 'legacy-key', 'remove-state']);
    expect(storage.multiRemove).toHaveBeenCalledWith(['grape:mobile:state', 'grape:submission:pending', 'grape:houdini:orders', 'grape.wallet-setting']);
  });
  it('retains the wallet index when secure deletion fails, allowing retry', async () => {
    const storage = { getAllKeys: vi.fn(async () => ['grape:mobile:state']), multiRemove: vi.fn(async () => {}) };
    await expect(eraseLocalWalletData({ secretKeys: ['seed'], storage, deleteSecret: async () => { throw new Error('Keychain unavailable'); } })).rejects.toThrow('Keychain unavailable');
    expect(storage.multiRemove).not.toHaveBeenCalled();
  });
  it('does not report success when local storage removal fails', async () => {
    await expect(eraseLocalWalletData({ secretKeys: [], storage: { getAllKeys: async () => ['grape:mobile:state'], multiRemove: async () => { throw new Error('Storage unavailable'); } }, deleteSecret: async () => {} })).rejects.toThrow('Storage unavailable');
  });
});
