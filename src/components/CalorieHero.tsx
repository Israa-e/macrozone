import { StyleSheet, Text, View } from 'react-native';
import ProgressBar from './ProgressBar';
import { colors, radius, spacing } from '@/styles/global';

type Props = { consumed: number; goal: number };

export default function CalorieHero({ consumed, goal }: Props) {
  const remaining = goal - consumed;
  const over = remaining < 0;
  const pct = goal > 0 ? Math.round((consumed / goal) * 100) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.eyebrow}>{over ? 'OVER GOAL BY' : 'CALORIES LEFT TODAY'}</Text>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{pct}%</Text>
        </View>
      </View>
      <Text
        style={styles.big}
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={`${Math.abs(remaining)} calories ${over ? 'over' : 'remaining'}`}>
        {Math.abs(remaining).toLocaleString()}
      </Text>
      <View style={styles.bar}>
        <ProgressBar
          value={consumed}
          goal={goal}
          color={over ? colors.sand : colors.onPrimary}
          trackColor='rgba(246,243,234,0.2)'
          height={10}
        />
      </View>
      <View style={styles.stats}>
        <View>
          <Text style={styles.statValue}>{consumed.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Consumed</Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.statValue}>{goal.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Daily goal</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg + 4,
    padding: spacing.xl,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: {
    backgroundColor: 'rgba(246,243,234,0.16)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  pillText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  eyebrow: { color: colors.sageLight, fontSize: 12, fontWeight: '600', letterSpacing: 1.2 },
  big: {
    color: colors.onPrimary,
    fontSize: 56,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1.5,
    marginTop: spacing.xs,
  },
  bar: { marginTop: spacing.lg },
  stats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  right: { alignItems: 'flex-end' },
  statValue: { color: colors.onPrimary, fontSize: 18, fontWeight: '600' },
  statLabel: { color: colors.sageLight, fontSize: 12, marginTop: 2 },
});
