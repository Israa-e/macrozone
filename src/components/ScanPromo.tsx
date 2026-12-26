import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { onScrollTick, setAvoidZone } from '@/utils/fabAvoid';
import Text from '@/components/Text';
import GradientBg from './GradientBg';
import PressableScale from './PressableScale';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { art, colors, motion, radius, shadow, spacing } from '@/styles/global';

/** Large call-to-action for the AI food scanner: Nomi with a camera, on a lavender-to-coral gradient. */
export default function ScanPromo({ avoidFab = true, compact = false }: { avoidFab?: boolean; /** Half-width tile, shown next to the voice tile. */ compact?: boolean }) {
  const { ta, row, text } = useScanLang();
  const narrow = useWindowDimensions().width < 360;
  const id = useId();
  const focused = useIsFocused();
  const mascotBox = useRef<ViewInstance>(null);
  // Nomi stays still while the screen is opening, so the mount/transition is not competing with SVG animations.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => setSettled(true), motion.base + 200);
    return () => clearTimeout(t);
  }, [focused]);

  // The floating + button must not sit on the mascot: report where the mascot is on screen (see utils/fabAvoid).
  const measure = useCallback(() => {
    mascotBox.current?.measureInWindow((x, y, width, height) => setAvoidZone(id, { x, y, width, height }));
  }, [id]);
  useEffect(() => {
    // Only screens that float the + button need the mascot's position (see utils/fabAvoid).
    if (!avoidFab || !focused) return;
    const off = onScrollTick(measure);
    // The screen fades in while sliding up, so measure again once that has settled.
    const settle = setTimeout(measure, motion.base + 120);
    return () => {
      off();
      clearTimeout(settle);
      setAvoidZone(id, null);
    };
  }, [avoidFab, focused, id, measure]);

  return (
    <PressableScale onPress={() => router.push('/scan')} accessibilityRole='button' accessibilityLabel={`${ta('scanCard.title')}. ${ta('scanCard.body')}`} to={0.97} style={[styles.card, compact && styles.tile]}>
      <GradientBg from='#4F40B8' to='#6F5FDB' bubbles={[[95, 10, 30, art.coral, 0.35], [70, 110, 28, art.yellow, 0.22]]} />
      {compact ? (
        <View style={styles.col}>
          <View ref={mascotBox} onLayout={avoidFab ? measure : undefined} collapsable={false}>
            <Mascot size={84} prop='camera' mood='wow' float={settled && focused} alive={settled && focused} />
          </View>
          <View style={styles.titleBox}>
            <Text style={styles.titleSm} numberOfLines={2}>{ta('scanCard.title')}</Text>
          </View>
          <View style={[styles.cta, styles.ctaFull, row]}>
            <Ionicons name='camera' size={16} color={colors.onAccent} />
            <Text style={styles.ctaText} numberOfLines={1}>{ta('scanCard.ctaShort')}</Text>
          </View>
        </View>
      ) : (
      <View style={[styles.row, row]}>
        <View style={styles.text}>
          <Text style={[styles.title, text]}>{ta('scanCard.title')}</Text>
          <Text style={[styles.body, text]}>{ta('scanCard.body')}</Text>
          <View style={[styles.cta, row]}>
            <Ionicons name='camera' size={18} color={colors.onAccent} />
            <Text style={styles.ctaText}>{ta('add.scanCta')}</Text>
          </View>
        </View>
        <View ref={mascotBox} onLayout={avoidFab ? measure : undefined} collapsable={false}>
          <Mascot size={narrow ? 80 : 104} prop='camera' mood='wow' float={settled && focused} alive={settled && focused} />
        </View>
      </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', padding: spacing.lg, backgroundColor: colors.lavenderText, ...shadow },
  tile: { flex: 1, minWidth: 0 },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  titleBox: { minHeight: 48, justifyContent: 'center', alignSelf: 'stretch' },
  titleSm: { color: colors.onPrimary, fontSize: 18, lineHeight: 24, fontWeight: '800', textAlign: 'center' },
  ctaFull: { alignSelf: 'stretch', justifyContent: 'center' },
  row: { alignItems: 'center', gap: spacing.md },
  text: { flex: 1, minWidth: 0, gap: 4 },
  title: { color: colors.onPrimary, fontSize: 20, lineHeight: 28, fontWeight: '800' },
  body: { color: '#F1EEFF', fontSize: 14, lineHeight: 21 },
  cta: { alignSelf: 'flex-start', alignItems: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: radius.pill, paddingVertical: 9, paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  ctaText: { color: colors.onAccent, fontWeight: '800', fontSize: 14, lineHeight: 20 },
});
