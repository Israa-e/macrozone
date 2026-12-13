import { ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { colors, motion } from '@/styles/global';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  value: number;
  goal: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  children?: ReactNode;
};

/** Circular progress that sweeps smoothly to its value. Children are centered inside the ring. */
export default function ProgressRing({ value, goal, size = 120, stroke = 12, color = colors.primaryBright, trackColor = colors.surfaceMuted, children }: Props) {
  const reduce = useReducedMotion();
  const ratio = goal > 0 ? Math.max(0, Math.min(value / goal, 1)) : 0;
  const p = useSharedValue(0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    p.value = reduce ? ratio : withTiming(ratio, { duration: motion.slow + 300, easing: Easing.out(Easing.cubic) });
  }, [ratio, reduce, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.rot}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill='none' />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap='round'
          strokeDasharray={`${c} ${c}`}
          animatedProps={props}
          fill='none'
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  rot: { transform: [{ rotate: '-90deg' }] },
});
