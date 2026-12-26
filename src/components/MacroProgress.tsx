import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import ProgressRing from './ProgressRing';
import { useScanLang } from '@/components/scan/ScanLang';
import { AppKey } from '@/i18n/app';
import { colors, radius, shadow, spacing } from '@/styles/global';
import { Totals } from '@/utils/macros';

const ITEMS: { key: 'protein' | 'carbs' | 'fat'; label: AppKey; ring: string; bg: string; fg: string }[] = [
  { key: 'protein', label: 'macro.protein', ring: colors.protein, bg: colors.secondarySoft, fg: colors.secondaryText },
  { key: 'carbs', label: 'macro.carbs', ring: colors.carbs, bg: colors.accentSoft, fg: colors.accentText },
  { key: 'fat', label: 'macro.fat', ring: colors.fat, bg: colors.lavenderSoft, fg: colors.lavenderText },
];

/** Three color-coded macro cards: protein (coral), carbs (yellow) and fat (lavender), each with a small ring. */
export default function MacroProgress({ totals, goals }: { totals: Totals; goals: Totals }) {
  const { ta, row } = useScanLang();
  return (
    <View style={[styles.wrap, row]}>
      {ITEMS.map(({ key, label, ring, bg, fg }) => {
        const pct = goals[key] > 0 ? Math.round((totals[key] / goals[key]) * 100) : 0;
        return (
          <View
            key={key}
            style={styles.card}
            accessible
            accessibilityLabel={`${ta(label)}: ${totals[key]} / ${goals[key]} ${ta('common.g')}`}
          >
            <ProgressRing value={totals[key]} goal={goals[key]} size={64} stroke={8} color={ring} trackColor={bg}>
              <Text style={[styles.pct, { color: fg }]}>{pct}%</Text>
            </ProgressRing>
            <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{ta(label)}</Text>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {totals[key]}
              <Text style={styles.goal}> / {goals[key]}{ta('common.g')}</Text>
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  card: { flex: 1, minWidth: 0, backgroundColor: colors.surface, ...shadow, borderRadius: radius.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, alignItems: 'center', gap: 4 },
  pct: { fontSize: 14, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '800', marginTop: 6 },
  value: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  goal: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
});
