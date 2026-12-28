import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Button from '@/components/Button';
import Text from '@/components/Text';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { colors, radius, spacing, typography } from '@/styles/global';
import { useScanLang } from './ScanLang';
import VoiceOrb from './VoiceOrb';

type Props = { onDone: (text: string) => void; onCancel: () => void; notice?: string };
/**
 * Voice in any language: records a short clip, sends it to the AI to be written down (it detects Arabic, English, a mix or
 * another language by itself), then hands the text on. Only used after the user agreed to send audio (see VoiceEntry).
 */
export default function CloudVoice({ onDone, onCancel, notice }: Props) {
  const { t, text, int } = useScanLang();
  const { phase: raw, seconds, vol, start, finish, cancel } = useVoiceRecorder(onDone);
  const phase = raw === 'idle' ? 'starting' : raw;

  // Start on open (the permission prompt makes start() async, so nothing changes synchronously here).
  useEffect(() => {
    start();
  }, [start]);

  const active = phase === 'starting' || phase === 'recording';
  const problem: string | null = phase === 'denied' ? t('voice.denied') : phase === 'empty' ? t('voice.noSpeech') : phase === 'error' ? t('voice.error') : null;

  return (
    <View style={styles.wrap}>
      <View style={styles.pill}>
        <View style={[styles.pillDot, { backgroundColor: active ? colors.mint : colors.border }]} />
        <Text style={styles.pillText}>{t('voice.autoLang')}</Text>
      </View>

      <VoiceOrb vol={vol} label={t('voice.listening')} />

      <Text style={[typography.heading, styles.center]}>{active ? t('voice.listening') : phase === 'sending' ? t('voice.sending') : problem ?? ''}</Text>
      {phase === 'recording' && <Text style={[typography.body, styles.center, styles.clock]}>{`${int(Math.floor(seconds / 60))}:${seconds % 60 < 10 ? int(0) : ''}${int(seconds % 60)}`}</Text>}
      {notice ? <Text style={[typography.caption, styles.center, { color: colors.alert }]}>{notice}</Text> : null}
      {active && <Text style={[typography.caption, styles.center, text, { textAlign: 'center' }]}>{t('voice.cloudHint')}</Text>}

      {active ? (
        <View style={styles.controls}>
          <Pressable onPress={() => { cancel(); onCancel(); }} accessibilityRole='button' accessibilityLabel={t('voice.cancel')} hitSlop={8} style={styles.side}>
            <Ionicons name='close' size={22} color={colors.textSecondary} />
          </Pressable>
          <Pressable onPress={finish} disabled={phase !== 'recording'} accessibilityRole='button' accessibilityLabel={t('voice.stop')} style={[styles.stop, phase !== 'recording' && { opacity: 0.5 }]}>
            <View style={styles.stopSquare} />
          </Pressable>
          <View style={styles.spacer} />
        </View>
      ) : phase === 'sending' ? (
        <View style={styles.actions}>
          <Button title={t('voice.cancel')} variant='secondary' onPress={() => { cancel(); onCancel(); }} />
        </View>
      ) : (
        <View style={styles.actions}>
          {phase !== 'denied' && <Button title={t('voice.retry')} icon='refresh' onPress={start} />}
          <Button title={t('voice.cancel')} variant='secondary' onPress={() => { cancel(); onCancel(); }} />
        </View>
      )}

      <Text style={[typography.caption, styles.center]}>{t('voice.cloudPrivacy')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, alignItems: 'stretch' },
  pill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  center: { textAlign: 'center' },
  clock: { fontVariant: ['tabular-nums'], color: colors.textSecondary },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  spacer: { width: 48, height: 48 },
  side: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  stop: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stopSquare: { width: 22, height: 22, borderRadius: 5, backgroundColor: colors.onPrimary },
  actions: { gap: spacing.md },
});
