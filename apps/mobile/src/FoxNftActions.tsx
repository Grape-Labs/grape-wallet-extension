import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { redactRpcDetails } from '@grape/core';
import { createMobileFoxService, type MobileFoxRequest } from './foxActions';
import type { MobileThemePalette } from './theme';
export function FoxNftActions({ owner, mint, rpcUrl, palette, signing, busy, onReview }: { owner: string; mint: string; rpcUrl: string; palette: MobileThemePalette; signing: boolean; busy: boolean; onReview(request: MobileFoxRequest): void }) {
  const [state, setState] = useState<Awaited<ReturnType<ReturnType<typeof createMobileFoxService>['inspect']>> | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [powerup, setPowerup] = useState('');
  const version = useRef(0);
  async function refresh() { const id = ++version.current; setLoading(true); setError(''); try { const result = await createMobileFoxService(rpcUrl).inspect(owner, mint); if (version.current === id) setState(result); } catch (cause) { if (version.current === id) setError(redactRpcDetails(cause instanceof Error ? cause.message : 'Fox actions could not be loaded.')); } finally { if (version.current === id) setLoading(false); } }
  useEffect(() => { setState(null); setPowerup(''); void refresh(); return () => { version.current++; }; }, [owner, mint, rpcUrl]);
  const text = (value: string, muted = false) => <Text style={{ color: muted ? palette.muted : palette.text, fontSize: 13, lineHeight: 20 }}>{value}</Text>;
  const button = (label: string, action: MobileFoxRequest['action']) => <Pressable accessibilityRole="button" disabled={!signing || busy || loading || !!state?.pendingSignature} onPress={() => onReview({ mint, action, powerupMint: action === 'start-mission' ? powerup || undefined : undefined })} style={{ minHeight: 46, padding: 12, borderRadius: 16, alignItems: 'center', backgroundColor: palette.frost, opacity: !signing || busy || loading || state?.pendingSignature ? .5 : 1 }}>{text(label)}</Pressable>;
  if (!loading && !error && !state?.staking?.eligible && !state?.mission?.eligible) return null;
  const staking = state?.staking, mission = state?.mission;
  return <View style={{ borderWidth: 1, borderColor: palette.panelBorder, borderRadius: 18, padding: 16, gap: 12 }}>
    <Text accessibilityRole="header" style={{ color: palette.text, fontSize: 17, fontWeight: '700' }}>Fox staking & missions</Text>
    {loading ? <ActivityIndicator color={palette.grape} /> : null}
    {error ? <Text accessibilityRole="alert" style={{ color: palette.danger }}>{error}</Text> : null}
    {state?.pendingSignature ? text('A Fox transaction is pending. Refresh to check it before sending another.', true) : null}
    {state?.pendingSignature ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`https://explorer.solana.com/tx/${state.pendingSignature}`)}>{text('View pending transaction')}</Pressable> : null}
    {staking?.eligible ? <View style={{ gap: 10 }}><Text style={{ color: palette.text, fontWeight: '600' }}>FOXY staking</Text>{text(staking.staked ? `${staking.rewards} FOXY available · ${staking.dailyReward ?? '—'} FOXY/day` : `${staking.dailyReward ?? '—'} FOXY/day while staked`, true)}{staking.unlocksAt ? text(`Staking lock ends ${new Date(staking.unlocksAt * 1000).toLocaleString()}`, true) : null}{staking.reason ? text(staking.reason, true) : null}{staking.canStake ? button('Review Fox staking', 'stake') : null}{staking.canClaim ? button('Review FOXY claim', 'claim-foxy') : null}{staking.canUnstake ? button('Review unstake & rewards', 'unstake') : null}</View> : null}
    {state?.stakingError ? text(state.stakingError, true) : null}
    {mission?.eligible ? <View style={{ gap: 10 }}><Text style={{ color: palette.text, fontWeight: '600' }}>Weekly missions</Text>{text(`${mission.fame ?? '0'} FAME · ${mission.completedMissions ?? '0'} missions completed`, true)}{mission.mission ? text(`${mission.mission.name} · Ends ${new Date(mission.mission.endsAt * 1000).toLocaleString()}`, true) : null}{mission.reason ? text(mission.reason, true) : null}{mission.canStart ? <><Text style={{ color: palette.muted, fontSize: 12 }}>Optional consumable — one is permanently burned on deployment</Text><Pressable accessibilityRole="radio" accessibilityState={{ checked: !powerup }} onPress={() => setPowerup('')} disabled={busy}>{text(`${!powerup ? '●' : '○'} No powerup`)}</Pressable>{mission.powerups?.filter(item => BigInt(item.balance) > 0n).map(item => <Pressable key={item.mint} accessibilityRole="radio" accessibilityState={{ checked: powerup === item.mint }} disabled={busy} onPress={() => setPowerup(item.mint)} style={{ minHeight: 44, justifyContent: 'center' }}>{text(`${powerup === item.mint ? '●' : '○'} ${item.name} · +${item.power}${item.powerType === 'percentage' ? '%' : ''} Power · ${item.balance} owned`)}</Pressable>)}{button('Review mission deployment', 'start-mission')}</> : null}{mission.canClaim ? button('Review mission claim', 'claim-mission') : null}</View> : null}
    {state?.missionError ? text(state.missionError, true) : null}
    {!signing ? text('Select a supported Solana software wallet to sign Fox actions.', true) : null}
    <Pressable accessibilityRole="button" disabled={loading || busy} onPress={() => void refresh()} style={{ minHeight: 44, justifyContent: 'center' }}>{text('Refresh Fox status')}</Pressable>
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://famousfoxes.com/stake')}>{text('Open Famous Foxes')}</Pressable>
  </View>;
}
