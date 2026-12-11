import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, radius, spacing } from '@/styles/global';

export default function SuccessBanner({ message }: { message: string }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.wrap} accessibilityLiveRegion='polite'>
      <Ionicons name='checkmark-circle' size={20} color={colors.primary} />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.sageLight,
    borderRadius: radius.md,
  },
  text: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
