import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** Shows a back button (for screens opened from another screen). */
  onBack?: () => void;
  backLabel?: string;
  /** Mirrors the header for right-to-left languages. */
  rtl?: boolean;
};

export default function ScreenHeader({ title, subtitle, right, onBack, backLabel = 'Back', rtl }: Props) {
  return (
    <View style={[styles.row, rtl && { flexDirection: 'row-reverse' }]}>
      {onBack && (
        <Pressable
          onPress={onBack}
          accessibilityRole='button'
          accessibilityLabel={backLabel}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.primary} />
        </Pressable>
      )}
      <View style={styles.text}>
        {subtitle && <Text style={[typography.caption, rtl && styles.rtlText]}>{subtitle}</Text>}
        <Text style={[typography.title, rtl && styles.rtlText]}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
