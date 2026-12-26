import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { art, colors, radius, shadow, spacing } from '@/styles/global';
import GradientBg from './GradientBg';
import PressableScale from './PressableScale';

/** Half-width tile next to the camera tile: say what you ate (opens Voice mode, which is its own screen). */
export default function VoicePromo() {
  const { ta, row } = useScanLang();
  return (
    <PressableScale onPress={() => router.push('/voice')} accessibilityRole='button' accessibilityLabel={`${ta('voiceCard.title')}. ${ta('voiceCard.body')}`} to={0.97} style={styles.card}>
      <GradientBg from={colors.primaryDark} to={colors.primary} bubbles={[[95, 10, 30, art.mint, 0.3], [70, 110, 28, art.yellow, 0.2]]} />
      <View style={styles.col}>
        <Mascot size={84} prop='mic' mood='happy' alive={false} />
        <View style={styles.titleBox}>
          <Text style={styles.title} numberOfLines={2}>{ta('voiceCard.title')}</Text>
        </View>
        <View style={[styles.cta, row]}>
          <Ionicons name='mic' size={16} color={colors.onAccent} />
          <Text style={styles.ctaText} numberOfLines={1}>{ta('voiceCard.cta')}</Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, borderRadius: radius.xl, overflow: 'hidden', padding: spacing.lg, backgroundColor: colors.primary, ...shadow },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  titleBox: { minHeight: 48, justifyContent: 'center', alignSelf: 'stretch' },
  title: { color: colors.onPrimary, fontSize: 18, lineHeight: 24, fontWeight: '800', textAlign: 'center' },
  cta: { alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: radius.pill, paddingVertical: 9, paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  ctaText: { color: colors.onAccent, fontWeight: '800', fontSize: 14, lineHeight: 20 },
});
