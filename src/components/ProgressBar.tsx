import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, motion, radius } from '@/styles/global';

type Props = {
  value: number; // current
  goal: number;
  color?: string;
  trackColor?: string;
  height?: number;
};

/** Rounded bar whose fill glides to its value. */
export default function ProgressBar({ value, goal, color = colors.primaryBright, trackColor = colors.surfaceMuted, height = 10 }: Props) {
  const { rtl } = useScanLang();
  const reduce = useReducedMotion();
  const ratio = goal > 0 ? Math.max(0, Math.min(value / goal, 1)) : 0;
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = reduce ? ratio : withTiming(ratio, { duration: motion.slow, easing: Easing.out(Easing.cubic) });
  }, [ratio, reduce, p]);

  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));

  return (
    <View style={[styles.track, { height, backgroundColor: trackColor, flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <Animated.View style={[styles.fill, fill, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.pill, overflow: 'hidden', width: '100%' },
  fill: { height: '100%', borderRadius: radius.pill },
});
