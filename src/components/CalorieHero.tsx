import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import GradientBg from './GradientBg';
import ProgressArc from './ProgressArc';
import { useScanLang } from '@/components/scan/ScanLang';
import { art, colors, radius, shadow, spacing } from '@/styles/global';

type Props = { consumed: number; goal: number };

/** The home screen's centerpiece: a half-circle gauge of today's calories, how many are left, and what has been eaten. */
export default function CalorieHero({ consumed, goal }: Props) {
  const { t, ta, int, row, text } = useScanLang();
  const [inner, setInner] = useState(0);
  const remaining = goal - consumed;
  const over = remaining < 0;
  const pct = goal > 0 ? Math.round((consumed / goal) * 100) : 0;
  const gauge = Math.max(200, Math.min(320, Math.round(inner)));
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
      <View style={[styles.top, row]}>
        <Text style={[styles.title, text]} numberOfLines={1}>{t('ing.calories')}</Text>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{pct}%</Text>
        </View>
      </View>

      <View style={styles.gaugeBox} onLayout={(e: LayoutChangeEvent) => setInner(e.nativeEvent.layout.width)}>
        {inner > 0 && (
          <ProgressArc
            value={consumed}
            goal={goal}
            width={gauge}
            stroke={18}
            color={over ? colors.secondary : colors.accent}
            gradient={over ? undefined : [colors.accent, colors.mint]}
            trackColor='rgba(255,255,255,0.18)'
          >
            <View
              style={styles.center}
              accessible
              accessibilityLabel={ta('hero.a11y', { n: int(n), state: over ? ta('hero.overState') : ta('hero.remaining') })}
            >
              <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
                {int(n)}
              </Text>
              <Text style={styles.unit} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{ta('common.kcal')} · {over ? ta('hero.over') : ta('hero.left')}</Text>
            </View>
          </ProgressArc>
        )}
      </View>

      <View style={[styles.ends, { width: gauge }]}>
        <Text style={styles.endLabel}>0</Text>
        <Text style={styles.endLabel}>{int(goal)}</Text>
      </View>

      <View style={[styles.stats, row]}>
        <View style={styles.stat}>
          <Text style={styles.statValue} numberOfLines={1}>{int(consumed)}</Text>
          <Text style={styles.statLabel} numberOfLines={1}>{ta('hero.consumed')}</Text>
        </View>
        <View style={styles.vDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue} numberOfLines={1}>{int(goal)}</Text>
          <Text style={styles.statLabel} numberOfLines={1}>{ta('hero.goal')}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden', gap: spacing.sm, backgroundColor: colors.primary, ...shadow },
  top: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { color: colors.primarySoft, fontSize: 14, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  pill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 2 },
  pillText: { color: colors.onPrimary, fontSize: 13, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  gaugeBox: { alignItems: 'center', alignSelf: 'stretch' },
  ends: { alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  endLabel: { color: colors.primarySoft, fontSize: 12, lineHeight: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  center: { alignItems: 'center', paddingHorizontal: 14 },
  big: { color: colors.onPrimary, fontSize: 44, lineHeight: 52, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  unit: { color: colors.primarySoft, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  stats: { alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs },
  stat: { flex: 1, alignItems: 'center', minWidth: 0 },
  vDivider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.22)' },
  statValue: { color: colors.onPrimary, fontSize: 20, lineHeight: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLabel: { color: colors.primarySoft, fontSize: 13, lineHeight: 18, fontWeight: '600' },
});
