import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Button from './Button';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = { icon?: keyof typeof Ionicons.glyphMap; actionIcon?: keyof typeof Ionicons.glyphMap; title: string; message: string; actionLabel?: string; onAction?: () => void };

export default function EmptyState({ icon = 'restaurant-outline', actionIcon = 'add', title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.art}>
        <View style={styles.artCircle}><Ionicons name={icon} size={31} color={colors.primaryDark} /></View>
        <View style={styles.sparkle}><Ionicons name='sparkles' size={15} color='#B78317' /></View>
      </View>
      <Text style={typography.heading}>{title}</Text>
      <Text style={[typography.caption, styles.message]}>{message}</Text>
      {actionLabel && onAction && <View style={styles.action}><Button title={actionLabel} icon={actionIcon} onPress={onAction} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  art: { width: 86, height: 78, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  artCircle: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  sparkle: { position: 'absolute', right: 2, top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: colors.sunshineLight, alignItems: 'center', justifyContent: 'center' },
  message: { textAlign: 'center', marginTop: spacing.xs, lineHeight: 21 },
  action: { marginTop: spacing.xl, alignSelf: 'stretch' },
});
