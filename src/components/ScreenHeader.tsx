import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import PressableScale from './PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** Shows a back button (for screens opened from another screen). */
  onBack?: () => void;
  backLabel?: string;
  /** Puts the subtitle under the title (the Stitch Meals and Settings headers) instead of above it. */
  subtitleBelow?: boolean;
  /** Kept for screens that pass their own flag; the language store is the default. */
  rtl?: boolean;
};

export default function ScreenHeader({ title, subtitle, right, onBack, backLabel, subtitleBelow, rtl: rtlProp }: Props) {
  const lang = useScanLang();
  const rtl = rtlProp ?? lang.rtl;
  return (
    <View style={[styles.row, rtl && { flexDirection: 'row-reverse' }]}>
      {onBack && (
        <PressableScale onPress={onBack} accessibilityRole='button' accessibilityLabel={backLabel ?? lang.th('common.back')} hitSlop={8} to={0.9} style={styles.back}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={20} color={colors.primary} />
        </PressableScale>
      )}
      <View style={styles.text}>
        {!subtitleBelow && subtitle && <Text style={[typography.caption, rtl && styles.rtlText]}>{subtitle}</Text>}
        <Text accessibilityRole='header' style={[typography.title, rtl && styles.rtlText]}>{title}</Text>
        {subtitleBelow && subtitle && <Text style={[typography.caption, rtl && styles.rtlText]}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  text: { flex: 1, gap: 0 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
