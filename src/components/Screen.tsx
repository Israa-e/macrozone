import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  TextInput,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, motion, spacing } from '@/styles/global';
import { notifyScroll } from '@/utils/fabAvoid';

// How far below the top of the visible area the focused field is placed, so the buttons under it stay in view.
const FOCUS_TOP_OFFSET = 140;

/** Pass `bottomInset` for screens that sit above the floating tab bar. `enter={false}` skips the slide-in (tab screens already fade). */
export default function Screen({ children, bottomInset = 0, enter = true }: { children: ReactNode; bottomInset?: number; enter?: boolean }) {
  const scroll = useRef<ScrollViewInstance>(null);
  const [keyboard, setKeyboard] = useState(0);

  // Android draws edge-to-edge, so the window no longer resizes for the keyboard and the keyboard simply covers the lower
  // part of the screen. Add the keyboard's height as bottom padding so the content can be scrolled above it, then scroll
  // the focused field (and the buttons under it) into view. iOS keeps using KeyboardAvoidingView.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboard(e.endCoordinates.height);
      // Wait one frame so the extra padding is laid out before scrolling.
      requestAnimationFrame(() => {
        const input = TextInput.State.currentlyFocusedInput?.();
        const inner = scroll.current?.getInnerViewRef?.();
        if (!input || !inner) return;
        input.measureLayout(
          inner,
          (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - FOCUS_TOP_OFFSET), animated: true }),
          () => {},
        );
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottomInset }, keyboard > 0 && { paddingBottom: keyboard + spacing.xl }]}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
          onScroll={notifyScroll}
          scrollEventThrottle={16}
        >
          <Animated.View entering={enter ? FadeInDown.duration(motion.base) : undefined} style={styles.inner}>
            {children}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  inner: { gap: spacing.xl },
});
