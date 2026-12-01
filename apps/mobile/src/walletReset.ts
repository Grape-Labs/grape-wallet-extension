/** Delete secrets first; retain the wallet index if secure deletion fails so reset can be retried. */
export async function eraseLocalWalletData(input: {
  secretKeys: string[];
  storage: { getAllKeys(): Promise<readonly string[]>; multiRemove(keys: string[]): Promise<void> };
  deleteSecret(key: string): Promise<void>;
}) {
  const keys = await input.storage.getAllKeys();
  for (const key of new Set(input.secretKeys)) await input.deleteSecret(key);
  await input.storage.multiRemove(keys.filter(key => key.startsWith('grape:') || key.startsWith('grape.')));
}
