import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';

type Option<T extends string> = { value: T; label: string; sub?: string; icon?: keyof typeof Ionicons.glyphMap };

type Props<T extends string> = {
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  /**
   * "inline" = equal-width segments (2-3 short options); "stack" = full-width rows with a description;
   * "pills" = small wrapping chips; "tiles" = equal-width cards with an icon, a label and a short note.
   */
  layout?: 'inline' | 'stack' | 'pills' | 'tiles';
  label?: string;
};

/** Single-choice selector. Announced to screen readers as a radio group. */
export default function Choice<T extends string>({ options, value, onChange, layout = 'inline', label }: Props<T>) {
  const { row, text } = useScanLang();
  const flow = layout === 'inline' || layout === 'tiles';
  return (
    <View style={styles.wrap} accessibilityRole='radiogroup' accessibilityLabel={label}>
      <View style={[layout === 'stack' ? styles.stack : layout === 'pills' ? styles.pills : styles.inline, layout !== 'stack' && row]}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole='radio'
              accessibilityState={{ selected }}
              accessibilityLabel={o.sub ? `${o.label}. ${o.sub}` : o.label}
              style={({ pressed }) => [
                layout === 'pills' ? styles.pill : layout === 'tiles' ? styles.tile : styles.option,
                flow && styles.optionInline,
                selected && (layout === 'pills' ? styles.pillSelected : styles.selected),
                pressed && { opacity: 0.85 },
              ]}
            >
              {layout === 'tiles' && o.icon && <Ionicons name={o.icon} size={22} color={selected ? colors.primary : colors.text} />}
              <Text
                // Tiles are narrow: a long word (German "Abnehmen") would otherwise be cut in the middle. One word per line, shrunk to fit.
                {...(layout === 'tiles' ? { numberOfLines: o.label.trim().split(/\s+/).length, adjustsFontSizeToFit: true, minimumFontScale: 0.7 } : {})}
                style={[typography.body, styles.label, selected && styles.labelSelected, layout === 'stack' ? text : styles.center, layout === 'pills' && styles.pillLabel, layout === 'pills' && selected && { color: colors.onPrimary }]}
              >
                {layout === 'tiles' ? o.label.trim().split(/\s+/).join('\n') : o.label}
              </Text>
              {o.sub && (layout === 'stack' || layout === 'tiles') && <Text style={[typography.caption, layout === 'stack' ? text : styles.center, selected && { color: colors.primary }]}>{o.sub}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  inline: { gap: spacing.sm },
  stack: { gap: spacing.sm },
  pills: { gap: spacing.sm, flexWrap: 'wrap' },
  pill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pillSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillLabel: { fontSize: 14, lineHeight: 20 },
  tile: { minHeight: 92, alignItems: 'center', justifyContent: 'center', padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, gap: 2 },
  option: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  optionInline: { flex: 1 },
  selected: { borderColor: colors.primary, backgroundColor: colors.sageLight },
  label: { fontWeight: '600' },
  labelSelected: { color: colors.primary },
  center: { textAlign: 'center' },
});
