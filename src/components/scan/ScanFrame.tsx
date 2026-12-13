import { ReactNode, useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { colors, radius } from '@/styles/global';

type Props = {
  children: ReactNode;
  /** Sweeps a scan line over the content. Stays still when the system asks for reduced motion. */
  scanning?: boolean;
  aspectRatio?: number;
};

const ARM = 34;
const W = 5;

/** Viewfinder: rounded corner brackets around its content and an optional animated scan line. */
export default function ScanFrame({ children, scanning = false, aspectRatio = 4 / 3 }: Props) {
  const reduce = useReducedMotion();
  const [h, setH] = useState(0);
  const y = useSharedValue(0);

  useEffect(() => {
    if (!scanning || reduce || h === 0) {
      y.value = 0;
      return;
    }
    y.value = withRepeat(
      withSequence(withTiming(h - 8, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })),
      -1,
    );
  }, [scanning, reduce, h, y]);

  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const onLayout = (e: LayoutChangeEvent) => setH(e.nativeEvent.layout.height);

  return (
    <View style={[styles.frame, { aspectRatio }]} onLayout={onLayout}>
      <View style={styles.content}>{children}</View>
      {scanning && (
        <Animated.View style={[styles.line, line]} pointerEvents='none'>
          <View style={styles.lineGlow} />
        </Animated.View>
      )}
      <View style={[styles.corner, styles.tl]} pointerEvents='none' />
      <View style={[styles.corner, styles.tr]} pointerEvents='none' />
      <View style={[styles.corner, styles.bl]} pointerEvents='none' />
      <View style={[styles.corner, styles.br]} pointerEvents='none' />
    </View>
  );
}

const corner = { position: 'absolute' as const, width: ARM, height: ARM, borderColor: colors.accent };
const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: radius.xl, backgroundColor: colors.primarySoft, padding: 10 },
  content: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  corner,
  tl: { top: 0, left: 0, borderTopWidth: W, borderLeftWidth: W, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: W, borderRightWidth: W, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: W, borderLeftWidth: W, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: W, borderRightWidth: W, borderBottomRightRadius: radius.lg },
  line: { position: 'absolute', left: 14, right: 14, top: 10, height: 8, justifyContent: 'center' },
  lineGlow: { height: 4, borderRadius: 2, backgroundColor: colors.secondary, opacity: 0.95 },
});
