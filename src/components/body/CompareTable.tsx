import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { CompareRow } from '@/body/measurements';
import { LengthUnit, lenText } from '@/body/units';
import { useUnits } from '@/hooks/useUnits';
import { useScanLang } from '@/components/scan/ScanLang';
import { measureName } from '@/i18n/body';
import { colors, spacing, typography } from '@/styles/global';

const LRM = '‎';

/** Neutral wording: an increase or decrease is just a change, never "good" or "bad". Missing values are never zero. */
export function describeChange(tb: ReturnType<typeof useScanLang>['tb'], diff: number | null, unit: LengthUnit = 'cm'): string {
  if (diff === null) return tb('hist.bothNeeded');
  if (diff === 0) return tb('hist.same');
  return tb(diff > 0 ? 'hist.up' : 'hist.down', { n: `${lenText(Math.abs(diff), unit)} ${tb(unit)}` });
}

export default function CompareTable({ rows }: { rows: CompareRow[] }) {
  const { lang, tb, row, text } = useScanLang();
  const { length } = useUnits();
  return (
    <View style={{ gap: spacing.sm }}>
      {rows.map((r) => (
        <View key={r.key} style={styles.item}>
          <View style={[styles.line, row]}>
            <Text style={[typography.body, styles.flex, text, { fontWeight: '600' }]}>{measureName(lang, r.key)}</Text>
            <Text style={[typography.body, styles.num]}>
              {r.from === null ? tb('hist.noData') : `${LRM}${lenText(r.from, length)}`} → {r.to === null ? tb('hist.noData') : `${LRM}${lenText(r.to, length)}`}
            </Text>
          </View>
          <Text style={[typography.caption, text, r.diffCm === null && { fontStyle: 'italic' }]}>
            {describeChange(tb, r.diffCm, length)}
            {r.diffCm !== null && r.diffCm !== 0 ? ` (${LRM}${r.diffCm > 0 ? '+' : '-'}${lenText(Math.abs(r.diffCm), length)} ${tb(length)})` : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: 2, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  line: { alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  num: { fontVariant: ['tabular-nums'] },
});
