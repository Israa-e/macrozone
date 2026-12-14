import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Text from '@/components/Text';
import GradientBg from './GradientBg';
import ProgressRing from './ProgressRing';
import { useScanLang } from '@/components/scan/ScanLang';
import { art, colors, radius, shadow, spacing } from '@/styles/global';

type Props = { consumed: number; goal: number };

/** The home screen's centerpiece: a ring of today's calories, how many are left, and what has been eaten. */
export default function CalorieHero({ consumed, goal }: Props) {
  const { ta, row, text, rtl } = useScanLang();
  const { width } = useWindowDimensions();
  const remaining = goal - consumed;
  const over = remaining < 0;
  const pct = goal > 0 ? Math.round((consumed / goal) * 100) : 0;
  const ring = Math.max(116, Math.min(164, Math.round((width - 48 - 40) * (width < 360 ? 0.5 : 0.56))));
  const n = Math.abs(remaining);

  return (
    <View style={styles.card}>
      <GradientBg
        from={colors.primaryDark}
        to={colors.primary}
        bubbles={[
          [92, 8, 30, art.teal, 0.25],
          [4, 100, 26, art.yellow, 0.14],
          [60, 112, 30, art.mint, 0.12],
        ]}
      />
      <View style={[styles.mid, row]}>
        <ProgressRing
          value={consumed}
          goal={goal}
          size={ring}
          stroke={15}
          color={over ? colors.secondary : colors.accent}
          gradient={over ? undefined : [colors.accent, colors.mint]}
          trackColor='rgba(255,255,255,0.18)'
        >
          <View
            style={styles.center}
            accessible
            accessibilityLabel={ta('hero.a11y', { n: n.toLocaleString('en-US'), state: over ? ta('hero.overState') : ta('hero.remaining') })}
          >
            <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
              {n.toLocaleString('en-US')}
            </Text>
            <Text style={styles.unit} numberOfLines={1}>{ta('common.kcal')} · {over ? ta('hero.over') : ta('hero.left')}</Text>
          </View>
        </ProgressRing>

        <View style={styles.stats}>
          <View style={[styles.pill, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}>
            <Text style={styles.pillText}>{pct}%</Text>
          </View>
          <View style={[styles.statRow, row]}>
            <Text style={[styles.statLabel, text]} numberOfLines={1}>{ta('hero.consumed')}</Text>
            <Text style={styles.statValue} numberOfLines={1}>{consumed.toLocaleString('en-US')}</Text>
          </View>
          <View style={styles.divider} />
          <View style={[styles.statRow, row]}>
            <Text style={[styles.statLabel, text]} numberOfLines={1}>{ta('hero.goal')}</Text>
            <Text style={styles.statValue} numberOfLines={1}>{goal.toLocaleString('en-US')}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden', gap: spacing.md, backgroundColor: colors.primary, ...shadow },
  pill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 2 },
  pillText: { color: colors.onPrimary, fontSize: 13, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  mid: { alignItems: 'center', gap: spacing.md },
  center: { alignItems: 'center', paddingHorizontal: 14 },
  big: { color: colors.onPrimary, fontSize: 38, lineHeight: 46, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  unit: { color: colors.primarySoft, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  stats: { flex: 1, gap: spacing.sm, minWidth: 0 },
  statRow: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  statValue: { color: colors.onPrimary, fontSize: 20, lineHeight: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLabel: { color: colors.primarySoft, fontSize: 14, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
});
