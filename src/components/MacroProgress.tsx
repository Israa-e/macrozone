import { StyleSheet, Text, View } from 'react-native';
import ProgressBar from './ProgressBar';
import { colors, spacing, typography } from '@/styles/global';
import { Totals } from '@/utils/macros';

const ITEMS: { key: 'protein' | 'carbs' | 'fat'; label: string; color: string }[] = [
  { key: 'protein', label: 'Protein', color: colors.primary },
  { key: 'carbs', label: 'Carbs', color: colors.sage },
  { key: 'fat', label: 'Fat', color: colors.sand },
];

export default function MacroProgress({ totals, goals }: { totals: Totals; goals: Totals }) {
  return (
    <View style={styles.wrap}>
      {ITEMS.map(({ key, label, color }) => (
        <View key={key} style={styles.row}>
          <View style={styles.rowHead}>
            <View style={styles.labelWrap}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={typography.body}>{label}</Text>
            </View>
            <Text style={typography.caption}>
              <Text style={styles.value}>{totals[key]}g</Text> / {goals[key]}g
            </Text>
          </View>
          <ProgressBar value={totals[key]} goal={goals[key]} color={color} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  row: { gap: spacing.sm },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  value: { color: colors.text, fontWeight: '600' },
});
