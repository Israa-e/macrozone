import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Button from './Button';
import { PlateScene } from '@/components/art/Scenes';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  actionIcon?: keyof typeof Ionicons.glyphMap;
  /** Illustration shown above the text. Defaults to the plate scene; pass `null` for an icon badge instead. */
  art?: ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({ icon, actionIcon = 'add', art, title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.wrap}>
      {art !== undefined ? (
        art
      ) : icon ? (
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={32} color={colors.secondaryText} />
        </View>
      ) : (
        <PlateScene size={190} />
      )}
      <Text style={[typography.heading, styles.center]}>{title}</Text>
      {!!message && <Text style={[typography.caption, styles.message]}>{message}</Text>}
      {actionLabel && onAction && (
        <View style={styles.action}>
          <Button title={actionLabel} icon={actionIcon} onPress={onAction} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.xs },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  center: { textAlign: 'center', marginTop: spacing.sm },
  message: { textAlign: 'center', maxWidth: 300 },
  action: { marginTop: spacing.lg, alignSelf: 'stretch' },
});
