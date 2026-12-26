import { ReactNode, useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, motion } from '@/styles/global';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  value: number;
  goal: number;
  /** Full width of the gauge; its height is derived (a half circle plus the stroke). */
  width: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  /** Two colours for a gradient stroke (overrides `color`). */
  gradient?: [string, string];
  /** Rendered in the hollow of the arc, bottom-centered. */
  children?: ReactNode;
};

/** Half-circle gauge (opens downwards) that sweeps smoothly to its value. Children sit inside the arc. */
export default function ProgressArc({ value, goal, width, stroke = 16, color = colors.primaryBright, trackColor = colors.surfaceMuted, gradient, children }: Props) {
  const reduce = useReducedMotion();
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ratio = goal > 0 ? Math.max(0, Math.min(value / goal, 1)) : 0;
  const p = useSharedValue(0);
  const r = (width - stroke) / 2;
  const cx = width / 2;
  const cy = r + stroke / 2;
  const len = Math.PI * r;
  const height = cy + stroke / 2;
  // left end -> over the top -> right end (the arc is drawn left-to-right even in RTL: it is a gauge, not text)
  const d = `M ${stroke / 2} ${cy} A ${r} ${r} 0 0 1 ${width - stroke / 2} ${cy}`;

  useEffect(() => {
    p.value = reduce ? ratio : withTiming(ratio, { duration: motion.slow + 300, easing: Easing.out(Easing.cubic) });
  }, [ratio, reduce, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {gradient && (
          <Defs>
            <LinearGradient id={gid} x1='0' y1='0' x2='1' y2='0'>
              <Stop offset='0' stopColor={gradient[0]} />
              <Stop offset='1' stopColor={gradient[1]} />
            </LinearGradient>
          </Defs>
        )}
        <Path d={d} stroke={trackColor} strokeWidth={stroke} strokeLinecap='round' fill='none' />
        <AnimatedPath
          d={d}
          stroke={gradient ? `url(#${gid})` : color}
          strokeWidth={stroke}
          strokeLinecap='round'
          strokeDasharray={`${len} ${len}`}
          animatedProps={props}
          fill='none'
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center, { left: cx - r * 0.7, right: cx - r * 0.7, paddingBottom: 0 }]} pointerEvents='box-none'>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'flex-end' },
});
