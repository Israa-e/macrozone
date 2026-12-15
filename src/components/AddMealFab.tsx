import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { StyleSheet, type ViewInstance } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import PressableScale from './PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, motion, radius, shadow } from '@/styles/global';
import { isFabCovered, setFabRect, subscribeFabCovered } from '@/utils/fabAvoid';

const SIZE = 56;
/** Extra room scroll content leaves at the bottom so the last item is never hidden behind the button. */
export const FAB_CLEARANCE = SIZE + 16;

/**
 * Round "add meal" button that floats above the native tab bar (Home and Meals). While it would sit on top of a mascot
 * (see utils/fabAvoid) it fades out and lets touches through. Place it inside a bottom-safe-area overlay (see Screen's `fab`).
 */
export default function AddMealFab() {
  const { ta } = useScanLang();
  const focused = useIsFocused();
  const box = useRef<ViewInstance>(null);
  const covered = useSyncExternalStore(subscribeFabCovered, isFabCovered, () => false);
  const reduce = useReducedMotion();
  const fade = useAnimatedStyle(() => ({ opacity: reduce ? (covered ? 0 : 1) : withTiming(covered ? 0 : 1, { duration: motion.fast }) }), [covered, reduce]);

  // Tab screens stay mounted when you switch tabs, so only the focused one reports the button's position.
  useEffect(() => {
    if (!focused) return;
    // Build the Add meal screen in the background now, so tapping the button opens it at once.
    router.prefetch('/add-meal');
    return () => setFabRect(null);
  }, [focused]);

  return (
    <Animated.View
      ref={box}
      collapsable={false}
      pointerEvents={covered ? 'none' : 'box-none'}
      onLayout={() => {
        if (focused) box.current?.measureInWindow((x, y, width, height) => setFabRect({ x, y, width, height }));
      }}
      style={[styles.slot, fade]}
    >
      <PressableScale onPress={() => router.push('/add-meal')} accessibilityRole='button' accessibilityLabel={ta('tab.add')} to={0.92} style={styles.fab}>
        <Ionicons name='add' size={30} color={colors.onAccent} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { width: SIZE, height: SIZE },
  fab: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});
