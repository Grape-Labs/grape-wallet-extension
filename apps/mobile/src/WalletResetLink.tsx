import { Alert, Pressable, Text } from 'react-native';

export function WalletResetLink({ label, muted, disabled, onReset }: { label: string; muted: string; disabled: boolean; onReset(): Promise<void> }) {
  function confirm() {
    Alert.alert('Reset wallet on this device?', 'This removes all local wallets, saved keys, settings and history. It does not move on-chain funds.\n\nYou can only restore your wallets with your recovery phrase, private key, or original wallet passkey. Without those recovery details, access to funds may be permanently lost.\n\nContinue only if you have your recovery details.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset wallet', style: 'destructive', onPress: () => { void onReset(); } }
    ], { cancelable: true });
  }
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={confirm} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .45 : 1 }}><Text style={{ color: muted, fontSize: 12 }}>{label}</Text></Pressable>;
}
