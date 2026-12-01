import type { TransactionSummary } from '@grape/solana';
export async function previewDeadline<T>(work: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Transaction preview timed out. Reject this request and try again.')), milliseconds); })]); }
  finally { clearTimeout(timer!); }
}
/** Optional display hints never prevent a successfully inspected transaction from being reviewed. */
export async function loadApprovalPreview(input: {
  inspect(): Promise<TransactionSummary>; enrich(summary: TransactionSummary): Promise<TransactionSummary>; price(summary: TransactionSummary): Promise<TransactionSummary>;
}) {
  const inspected = await previewDeadline(input.inspect(), 8000);
  const enriched = await previewDeadline(input.enrich(inspected), 1500).catch(() => inspected);
  return previewDeadline(input.price(enriched), 800).catch(() => enriched);
}
