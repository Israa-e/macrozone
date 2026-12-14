import { Modal, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import Button from './Button';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, motion, radius, shadow, spacing, typography } from '@/styles/global';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Red confirm button for destructive actions. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Centered confirmation dialog with Zozo looking concerned. */
export default function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel, destructive, onConfirm, onCancel }: Props) {
  const { text } = useScanLang();
  return (
    <Modal visible={visible} transparent animationType='none' onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)} style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(16)} style={styles.card} accessibilityViewIsModal accessibilityRole='alert'>
          <Mascot size={84} mood='wow' />
          <Text style={[typography.heading, styles.center]}>{title}</Text>
          <Text style={[typography.body, styles.center, text, { textAlign: 'center' }]}>{message}</Text>
          <View style={styles.actions}>
            <Button title={confirmLabel} variant={destructive ? 'coral' : 'primary'} onPress={onConfirm} />
            <Button title={cancelLabel} variant='ghost' onPress={onCancel} />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.background,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    ...shadow,
  },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
});
