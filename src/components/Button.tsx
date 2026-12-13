import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing } from '@/styles/global';

type Props = { title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; variant?: 'primary' | 'secondary' | 'danger'; loading?: boolean; disabled?: boolean };

export default function Button({ title, onPress, icon, variant = 'primary', loading, disabled }: Props) {
  const fg = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.alert : colors.primaryDark;
  return (
    <Pressable accessibilityRole='button' accessibilityLabel={title} onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [styles.base, variant === 'primary' && styles.primary, variant === 'secondary' && styles.secondary, variant === 'danger' && styles.danger, (pressed || disabled) && { opacity: pressed ? 0.88 : 0.5 }, pressed && { transform: [{ scale: 0.985 }] }]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon && <Ionicons name={icon} size={18} color={fg} />}<Text style={[styles.text, { color: fg }]}>{title}</Text></>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 54, borderRadius: radius.pill, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.sageLight, borderWidth: 1, borderColor: '#CBECE2' },
  danger: { backgroundColor: colors.alertLight },
  text: { fontSize: 15, fontWeight: '800', letterSpacing: 0.1 },
});
