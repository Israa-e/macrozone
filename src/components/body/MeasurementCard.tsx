import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Card, { Tone } from '@/components/Card';
import { lenText } from '@/body/units';
import { useScanLang } from '@/components/scan/ScanLang';
import { useUnits } from '@/hooks/useUnits';
import { colors, radius, spacing, typography } from '@/styles/global';

const FG: Record<Tone, string> = {
  plain: colors.primary,
  teal: colors.primary,
  coral: colors.secondaryText,
  yellow: colors.accentText,
  lavender: colors.lavenderText,
  mint: colors.mintText,
  water: colors.waterText,
};

type Props = {
  label: string;
  /** Already formatted, e.g. "82.5 cm". */
  value: string;
  note?: string;
  /** Change since the previous measurement in cm (null/undefined when there is none). Shown as a neutral chip in the chosen unit. */
  diff?: number | null;
  diffLabel?: string;
  tone?: Tone;
  icon?: keyof typeof Ionicons.glyphMap;
};

/** One body measurement: a tinted icon bubble, the area's name and the latest value. */
export default function MeasurementCard({ label, value, note, diff, diffLabel, tone = 'teal', icon = 'resize' }: Props) {
  const { row, text, tb } = useScanLang();
  const { length } = useUnits();
  const fg = FG[tone];
  return (
    <Card style={[styles.card, row]}>
      <Card tone={tone} style={styles.bubble}>
        <Ionicons name={icon} size={22} color={fg} />
      </Card>
      <View style={styles.flex}>
        <Text style={[typography.body, text, { fontWeight: '700' }]}>{label}</Text>
        {!!note && <Text style={[typography.caption, text]}>{note}</Text>}
      </View>
      <View style={styles.end}>
        <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
        {diff != null && diff !== 0 && (
          <View style={[styles.chip, row]} accessible accessibilityLabel={diffLabel}>
            <Ionicons name={diff < 0 ? 'arrow-down' : 'arrow-up'} size={12} color={colors.primary} />
            <Text style={styles.chipText}>{lenText(Math.abs(diff), length)} {tb(length)}</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, padding: spacing.md },
  bubble: { width: 48, height: 48, borderRadius: radius.pill, padding: 0, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end', gap: 2 },
  chip: { alignItems: 'center', gap: 3, borderRadius: radius.pill, backgroundColor: colors.primaryTint, paddingHorizontal: 8, paddingVertical: 1 },
  chipText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  value: { fontSize: 18, lineHeight: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
