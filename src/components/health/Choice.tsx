import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';

type Option<T extends string> = { value: T; label: string; sub?: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  /** "inline" = equal-width segments (2-3 short options); "stack" = full-width rows with a description. */
  layout?: 'inline' | 'stack';
  label?: string;
};

/** Single-choice selector. Announced to screen readers as a radio group. */
export default function Choice<T extends string>({ options, value, onChange, layout = 'inline', label }: Props<T>) {
  const { row, text } = useScanLang();
  return (
    <View style={styles.wrap} accessibilityRole='radiogroup' accessibilityLabel={label}>
      <View style={[layout === 'inline' ? styles.inline : styles.stack, layout === 'inline' && row]}>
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
                styles.option,
                layout === 'inline' && styles.optionInline,
                selected && styles.selected,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[typography.body, styles.label, selected && styles.labelSelected, layout === 'stack' ? text : styles.center]}>{o.label}</Text>
              {o.sub && layout === 'stack' && <Text style={[typography.caption, text, selected && { color: colors.primary }]}>{o.sub}</Text>}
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
