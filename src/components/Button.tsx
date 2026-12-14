import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet } from 'react-native';
import Text from '@/components/Text';
import PressableScale from './PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing } from '@/styles/global';

type Variant = 'primary' | 'secondary' | 'accent' | 'coral' | 'danger' | 'ghost';

type Props = {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
};

const THEME: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary },
  secondary: { bg: colors.primarySoft, fg: colors.primary },
  accent: { bg: colors.accent, fg: colors.onAccent },
  coral: { bg: colors.secondary, fg: colors.onAccent },
  danger: { bg: colors.alertLight, fg: colors.alert },
  ghost: { bg: 'transparent', fg: colors.primary, border: colors.border },
};

export default function Button({ title, onPress, icon, variant = 'primary', loading, disabled }: Props) {
  const { row } = useScanLang();
  const t = THEME[variant];
  return (
    <PressableScale
      accessibilityRole='button'
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.base, row, { backgroundColor: t.bg, opacity: disabled ? 0.5 : 1 }, t.border ? { borderWidth: 1.5, borderColor: t.border } : null]}
    >
      {loading ? (
        <ActivityIndicator color={t.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={20} color={t.fg} />}
          <Text style={[styles.text, { color: t.fg }]}>{title}</Text>
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  text: { fontSize: 16, lineHeight: 24, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});
