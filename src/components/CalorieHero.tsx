import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProgressBar from './ProgressBar';
import { colors, radius, spacing } from '@/styles/global';

type Props = { consumed: number; goal: number };

export default function CalorieHero({ consumed, goal }: Props) {
  const remaining = goal - consumed;
  const over = remaining < 0;
  const pct = goal > 0 ? Math.round((consumed / goal) * 100) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.orbLarge} />
      <View style={styles.orbSmall} />
      <View style={styles.top}>
        <View style={styles.titleRow}>
          <View style={styles.iconBubble}><Ionicons name='sunny' size={17} color={colors.primaryDark} /></View>
          <Text style={styles.eyebrow}>{over ? 'A LITTLE OVER YOUR GOAL' : 'YOUR DAILY ENERGY'}</Text>
        </View>
        <View style={styles.pill}><Text style={styles.pillText}>{pct}%</Text></View>
      </View>
      <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`${Math.abs(remaining)} calories ${over ? 'over' : 'remaining'}`}>
        {Math.abs(remaining).toLocaleString()}
      </Text>
      <Text style={styles.remaining}>{over ? 'kcal over your daily target' : 'kcal left for today'}</Text>
      <View style={styles.bar}>
        <ProgressBar value={consumed} goal={goal} color={over ? colors.sunshine : '#FFFFFF'} trackColor='rgba(255,255,255,0.24)' height={11} />
      </View>
      <View style={styles.stats}>
        <View><Text style={styles.statValue}>{consumed.toLocaleString()}</Text><Text style={styles.statLabel}>Eaten</Text></View>
        <View style={styles.right}><Text style={styles.statValue}>{goal.toLocaleString()}</Text><Text style={styles.statLabel}>Daily goal</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primary, borderRadius: radius.lg + 5, padding: spacing.xl, overflow: 'hidden' },
  orbLarge: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.08)', right: -58, top: -86 },
  orbSmall: { position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,209,102,0.20)', right: 34, bottom: -54 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  iconBubble: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.sunshine, alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { color: colors.onPrimary, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  eyebrow: { color: '#DDF8F1', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  big: { color: colors.onPrimary, fontSize: 58, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -2, marginTop: spacing.md },
  remaining: { color: '#DDF8F1', fontSize: 14, fontWeight: '500', marginTop: -2 },
  bar: { marginTop: spacing.xl },
  stats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  right: { alignItems: 'flex-end' },
  statValue: { color: colors.onPrimary, fontSize: 18, fontWeight: '800' },
  statLabel: { color: '#DDF8F1', fontSize: 12, marginTop: 3 },
});
