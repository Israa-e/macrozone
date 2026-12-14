import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Text from '@/components/Text';
import GradientBg from './GradientBg';
import PressableScale from './PressableScale';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { art, colors, radius, shadow, spacing } from '@/styles/global';

/** Large call-to-action for the AI food scanner: Zozo with a camera, on a lavender-to-coral gradient. */
export default function ScanPromo() {
  const { ta, row, text } = useScanLang();
  const narrow = useWindowDimensions().width < 360;
  return (
    <PressableScale onPress={() => router.push('/scan')} accessibilityRole='button' accessibilityLabel={`${ta('scanCard.title')}. ${ta('scanCard.body')}`} to={0.97} style={styles.card}>
      <GradientBg from='#4F40B8' to='#6F5FDB' bubbles={[[95, 10, 30, art.coral, 0.35], [70, 110, 28, art.yellow, 0.22]]} />
      <View style={[styles.row, row]}>
        <View style={styles.text}>
          <Text style={[styles.title, text]}>{ta('scanCard.title')}</Text>
          <Text style={[styles.body, text]}>{ta('scanCard.body')}</Text>
          <View style={[styles.cta, row]}>
            <Ionicons name='camera' size={18} color={colors.onAccent} />
            <Text style={styles.ctaText}>{ta('add.scanCta')}</Text>
          </View>
        </View>
        <Mascot size={narrow ? 80 : 104} prop='camera' mood='wow' float />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', padding: spacing.lg, backgroundColor: colors.lavenderText, ...shadow },
  row: { alignItems: 'center', gap: spacing.md },
  text: { flex: 1, minWidth: 0, gap: 4 },
  title: { color: colors.onPrimary, fontSize: 20, lineHeight: 28, fontWeight: '800' },
  body: { color: '#F1EEFF', fontSize: 14, lineHeight: 21 },
  cta: { alignSelf: 'flex-start', alignItems: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: radius.pill, paddingVertical: 9, paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  ctaText: { color: colors.onAccent, fontWeight: '800', fontSize: 14, lineHeight: 20 },
});
