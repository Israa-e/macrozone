import { StyleSheet, Text, View } from 'react-native';
import ProgressBar from './ProgressBar';
import { colors, spacing, typography } from '@/styles/global';
import { Totals } from '@/utils/macros';

const ITEMS: { key: 'protein' | 'carbs' | 'fat'; label: string; color: string; tint: string }[] = [
  { key: 'protein', label: 'Protein', color: colors.primary, tint: colors.surfaceMuted },
  { key: 'carbs', label: 'Carbs', color: colors.coral, tint: colors.coralLight },
  { key: 'fat', label: 'Healthy fats', color: '#A38BEA', tint: colors.lavenderLight },
];

export default function MacroProgress({ totals, goals }: { totals: Totals; goals: Totals }) {
  return (
    <View style={styles.wrap}>
      {ITEMS.map(({ key, label, color, tint }) => (
        <View key={key} style={styles.row}>
          <View style={styles.rowHead}>
            <View style={styles.labelWrap}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={styles.name}>{label}</Text>
            </View>
            <Text style={typography.caption}><Text style={styles.value}>{totals[key]}g</Text><Text> / {goals[key]}g</Text></Text>
          </View>
          <View style={[styles.trackWrap, { backgroundColor: tint }]}>
            <ProgressBar value={totals[key]} goal={goals[key]} color={color} trackColor='transparent' height={9} />
          </View>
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
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { ...typography.body, fontWeight: '600' },
  value: { color: colors.text, fontWeight: '800' },
  trackWrap: { borderRadius: 999, overflow: 'hidden' },
});
