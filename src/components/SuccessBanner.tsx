import { StyleSheet } from 'react-native';
import Text from '@/components/Text';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { CelebrateScene } from '@/components/art/Scenes';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing } from '@/styles/global';

export default function SuccessBanner({ message }: { message: string }) {
  const { row } = useScanLang();
  return (
    <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.wrap, row]} accessibilityLiveRegion='polite'>
      <CelebrateScene size={44} />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.mintSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
  },
  text: { color: colors.mintText, fontWeight: '800', fontSize: 16, lineHeight: 24 },
});
