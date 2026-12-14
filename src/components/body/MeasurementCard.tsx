import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Card, { Tone } from '@/components/Card';
import { useScanLang } from '@/components/scan/ScanLang';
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
  tone?: Tone;
  icon?: keyof typeof Ionicons.glyphMap;
};

/** One body measurement: a tinted icon bubble, the area's name and the latest value. */
export default function MeasurementCard({ label, value, note, tone = 'teal', icon = 'resize' }: Props) {
  const { row, text } = useScanLang();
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
      <Text style={[styles.value, { color: fg }]}>{value}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, padding: spacing.md },
  bubble: { width: 48, height: 48, borderRadius: radius.pill, padding: 0, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
  value: { fontSize: 18, lineHeight: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
