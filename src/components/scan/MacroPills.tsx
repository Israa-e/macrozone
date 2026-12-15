import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from './ScanLang';
import { Nutrients } from '@/nutrition/types';
import { colors, spacing } from '@/styles/global';

/** Protein / carbs / fat for a meal, in grams. */
export default function MacroPills({ totals }: { totals: Pick<Nutrients, 'protein' | 'carbs' | 'fat'> }) {
  const { t, row } = useScanLang();
  return (
    <View style={[styles.macros, row]}>
      <Pill label={t('review.protein')} value={Math.round(totals.protein)} bg={colors.secondarySoft} fg={colors.secondaryText} />
      <Pill label={t('review.carbs')} value={Math.round(totals.carbs)} bg={colors.accentSoft} fg={colors.accentText} />
      <Pill label={t('review.fat')} value={Math.round(totals.fat)} bg={colors.lavenderSoft} fg={colors.lavenderText} />
    </View>
  );
}

function Pill({ label, value, bg, fg }: { label: string; value: number; bg: string; fg: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillLabel, { color: fg }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.pillValue, { color: fg }]}>{value} g</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  macros: { gap: spacing.sm },
  pill: { flex: 1, minWidth: 0, borderRadius: 16, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, alignItems: 'center' },
  pillLabel: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
  pillValue: { fontSize: 16, lineHeight: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
