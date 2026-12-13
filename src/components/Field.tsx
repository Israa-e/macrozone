import { ComponentRef, Ref, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';

export type FieldInput = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  label: string;
  error?: string;
  suffix?: string;
  ref?: Ref<FieldInput>;
};

export default function Field({ label, error, suffix, style, ref, ...props }: Props) {
  const { row, text } = useScanLang();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={[typography.label, text]}>{label}</Text>
      <View style={[styles.inputWrap, row, focused && styles.focused, !!error && styles.errorBorder]}>
        <TextInput
          ref={ref}
          {...props}
          accessibilityLabel={label}
          style={[styles.input, text, style]}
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
  inputWrap: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    minHeight: 54,
    gap: spacing.sm,
  },
  focused: { borderColor: colors.primaryBright, backgroundColor: colors.primaryTint },
  errorBorder: { borderColor: colors.secondary, backgroundColor: colors.secondarySoft },
  input: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 22, color: colors.text, paddingVertical: spacing.md, outlineStyle: 'none' } as object,
  error: { color: colors.alert, fontSize: 12, lineHeight: 18, fontWeight: '600' },
});
