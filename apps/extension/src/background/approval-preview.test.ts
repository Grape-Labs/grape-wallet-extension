import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TransactionSummary } from '@grape/solana';
import { loadApprovalPreview } from './approval-preview';
const summary = { instructions: [], balanceChanges: [], warnings: [] } as unknown as TransactionSummary;
afterEach(() => vi.useRealTimers());
describe('bounded dApp transaction previews', () => {
  it('does not make successful inspection wait indefinitely for metadata or pricing', async () => {
    vi.useFakeTimers();
    const price = vi.fn(async () => summary);
    const result = loadApprovalPreview({ inspect: async () => summary, enrich: () => new Promise(() => {}), price });
    await vi.advanceTimersByTimeAsync(1500);
    expect(await result).toBe(summary); expect(price).toHaveBeenCalledWith(summary);
  });
  it('falls back to the inspected summary when optional enrichment fails', async () => {
    expect(await loadApprovalPreview({ inspect: async () => summary, enrich: async () => { throw new Error('RPC unavailable'); }, price: async () => { throw new Error('Price API unavailable'); } })).toBe(summary);
  });
  it('fails closed when the core inspection never completes', async () => {
    vi.useFakeTimers();
    const result = loadApprovalPreview({ inspect: () => new Promise(() => {}), enrich: async () => summary, price: async () => summary });
    const check = expect(result).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(8000); await check;
  });
});
