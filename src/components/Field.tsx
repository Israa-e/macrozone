import { ComponentRef, Ref, useState } from 'react';
import { Platform, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from '@/components/scan/ScanLang';
import { fontFamilyFor } from '@/styles/fonts';
import { colors, radius, spacing, typography } from '@/styles/global';

export type FieldInput = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  label: string;
  error?: string;
  suffix?: string;
  /** Small coloured dot before the label (macro colour). */
  dot?: string;
  ref?: Ref<FieldInput>;
};

export default function Field({ label, error, suffix, dot, style, ref, ...props }: Props) {
  const { row, text, rtl } = useScanLang();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <View style={[styles.labelRow, row]}>
        {dot && <View style={[styles.dotMark, { backgroundColor: dot }]} />}
        <Text style={[typography.label, text]}>{label}</Text>
      </View>
      <View style={[styles.inputWrap, row, focused && styles.focused, !!error && styles.errorBorder]}>
        <TextInput
          ref={ref}
          {...props}
          accessibilityLabel={label}
          style={[styles.input, text, { fontFamily: fontFamilyFor(rtl, '400') }, style]}
          placeholderTextColor={colors.textSecondary}
          cursorColor={colors.primary}
          selectionColor={colors.primaryBright}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
        />
        {suffix && <Text style={typography.caption}>{suffix}</Text>}
      </View>
      {!!error && <Text style={[styles.error, text]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: { alignItems: 'center', gap: 6 },
  dotMark: { width: 8, height: 8, borderRadius: 4 },
  inputWrap: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    minHeight: 54,
    gap: spacing.sm,
  },
  focused: { borderColor: colors.primaryBright, backgroundColor: colors.primaryTint },
  errorBorder: { borderColor: colors.secondary, backgroundColor: colors.secondarySoft },
  input: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 22, color: colors.text, paddingVertical: spacing.md, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  error: { color: colors.alert, fontSize: 12, lineHeight: 18, fontWeight: '600' },
});
