import { ReactNode, useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Text from '@/components/Text';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, motion, radius, spacing, typography } from '@/styles/global';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/** Slide-up sheet. Tapping the dim backdrop, the handle area or the hardware back button closes it. */
export default function BottomSheet({ visible, onClose, title, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const { text, ta } = useScanLang();
  // On Android the form is a plain View: a ScrollView inside this Modal kept a stale ~70dp viewport once the keyboard was up.
  // Android draws edge-to-edge, so KeyboardAvoidingView cannot be trusted inside a Modal there (it mis-sizes the sheet).
  // Track the keyboard and lift the sheet by its height instead; iOS keeps KeyboardAvoidingView.
  const [keyboard, setKeyboard] = useState(0);
  const { height: windowHeight } = useWindowDimensions();
  // Room left for the sheet. The form's ScrollView gets an explicit max height from it: relying on parent percentages
  // collapsed the viewport to a thin strip on Android once the keyboard was up.
  const room = Math.max(280, windowHeight - (Platform.OS === 'android' ? keyboard : 0) - 48);
  const scrollMax = room - 150;
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return (
    <Modal visible={visible} transparent animationType='none' onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} enabled={Platform.OS === 'ios'}>
        <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)} style={styles.backdrop}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityRole='button' accessibilityLabel={ta('common.close')} />
        </Animated.View>
        <View style={[styles.bottom, keyboard > 0 && { paddingBottom: keyboard }]} pointerEvents='box-none'>
          <Animated.View
            entering={Platform.OS === 'android' ? undefined : SlideInDown.springify().damping(20).stiffness(220)}
            exiting={Platform.OS === 'android' ? undefined : SlideOutDown.duration(motion.base)}
            style={[styles.sheet, { maxHeight: room, paddingBottom: Math.max(bottom, spacing.lg) + spacing.sm }]}
            accessibilityViewIsModal
          >
            <View style={styles.handle} />
            <Text style={[typography.title, styles.title, text]} accessibilityRole='header'>{title}</Text>
            {Platform.OS === 'android' ? (
              <View style={styles.body}>{children}</View>
            ) : (
              <ScrollView style={{ maxHeight: scrollMax }} keyboardShouldPersistTaps='handled' showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
                {children}
              </ScrollView>
            )}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  title: { fontSize: 22, lineHeight: 30, marginBottom: spacing.md },
  body: { gap: spacing.lg, paddingBottom: spacing.sm },
});
