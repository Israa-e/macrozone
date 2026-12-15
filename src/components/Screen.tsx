import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import AddMealFab, { FAB_CLEARANCE } from '@/components/AddMealFab';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, motion, spacing } from '@/styles/global';
import { notifyScroll } from '@/utils/fabAvoid';

// How far below the top of the visible area the focused field is placed, so the buttons under it stay in view.
const FOCUS_TOP_OFFSET = 140;

/** `bottomInset` is extra bottom room for a tab bar that floats over the content (see TAB_BAR_SPACE). `enter={false}` skips the slide-in. `fab` floats the round "add meal" button above the native tab bar. The bottom safe-area edge also covers the tab bar. */
export default function Screen({ children, enter = true, fab = false, bottomInset = 0 }: { children: ReactNode; enter?: boolean; fab?: boolean; bottomInset?: number }) {
  const { rtl } = useScanLang();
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

  const page = (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + bottomInset + (fab ? FAB_CLEARANCE : 0) }, keyboard > 0 && { paddingBottom: keyboard + spacing.xl }]}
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
  if (!fab) return page;
  return (
    <View style={styles.flex}>
      {page}
      <SafeAreaView edges={['bottom']} pointerEvents='box-none' style={[StyleSheet.absoluteFill, styles.fabLayer, { alignItems: rtl ? 'flex-start' : 'flex-end', paddingBottom: spacing.lg + bottomInset }]}>
        <AddMealFab />
      </SafeAreaView>
    </View>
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
  fabLayer: { justifyContent: 'flex-end', paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
});
