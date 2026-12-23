import type { WalletState } from '@grape/core';

// Keep the original profiles and per-chain selections available for migration.
export function applySuiVisibility(wallet: WalletState): WalletState {
  if (wallet.showLegacySui || wallet.selectedChain !== 'sui') return wallet;
  const alternative = wallet.wallets.find((entry) => entry.chain !== 'sui');
  if (!alternative) return wallet;
  const chain = alternative.chain;
  return {
    ...wallet,
    selectedChain: chain,
    selectedWalletId: wallet.selectedWalletIds[chain] ?? alternative.id,
    selectedNetwork: wallet.chainState[chain].selectedNetwork
  };
}
