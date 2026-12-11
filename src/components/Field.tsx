import { ComponentRef, Ref, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/styles/global';

export type FieldInput = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  label: string;
  error?: string;
  suffix?: string;
  ref?: Ref<FieldInput>;
};

export default function Field({ label, error, suffix, style, ref, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={typography.label}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          focused && styles.focused,
          !!error && styles.errorBorder,
        ]}
      >
        <TextInput
          ref={ref}
          {...props}
          accessibilityLabel={label}
          style={[styles.input, style]}
          placeholderTextColor={colors.textSecondary}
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
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  focused: { borderColor: colors.primary },
  errorBorder: { borderColor: colors.alert },
  input: { flex: 1, minWidth: 0, fontSize: 16, color: colors.text, paddingVertical: spacing.md },
  error: { color: colors.alert, fontSize: 12 },
});
