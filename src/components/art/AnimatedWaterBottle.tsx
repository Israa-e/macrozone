import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { ClipPath, Defs, G, Path } from 'react-native-svg';
import { BOTTLE_PATH, WaterBottle } from '@/components/art/Scenes';
import { colors } from '@/styles/global';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SURFACE_MIN = 78; // y of the water line when full (viewBox units, see WaterBottle)
const SURFACE_RANGE = 100; // distance between full and empty
const STEPS = 24;

/** Droplets that pop out of the bottle on every add: horizontal drift and rise, in px. */
const DROPS = [
  { dx: -26, rise: 46, size: 8 },
  { dx: -12, rise: 62, size: 6 },
  { dx: 4, rise: 54, size: 9 },
  { dx: 18, rise: 66, size: 6 },
  { dx: 30, rise: 44, size: 8 },
] as const;

function Drop({ fly, dx, rise, size, w }: { fly: SharedValue<number>; dx: number; rise: number; size: number; w: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(fly.value, [0, 0.12, 1], [0, 1, 0]),
    transform: [
      { translateX: dx * fly.value },
      // rises fast, then eases (a lob, not a straight line)
      { translateY: -rise * Math.sin(fly.value * Math.PI * 0.5) + 14 * fly.value * fly.value },
      { scale: interpolate(fly.value, [0, 0.2, 1], [0.4, 1, 0.5]) },
    ],
  }));
  return (
    <Animated.View
      pointerEvents='none'
      style={[styles.drop, { width: size, height: size, borderRadius: size / 2, left: w / 2 - size / 2 }, style]}
    />
  );
}

type Props = {
  size?: number;
  /** 0..1 fill. Changes glide to the new level with a sloshing surface. */
  level: number;
  /** Bump this number to play the "you drank a glass" celebration (bounce + droplets). */
  pulse?: number;
};

/** The hydration bottle, animated: the water rises smoothly and sloshes, and the bottle hops with droplets on `pulse`. */
export default function AnimatedWaterBottle({ size = 104, level, pulse = 0 }: Props) {
  const reduce = useReducedMotion();
  const w = size * 0.7;
  const lvl = useSharedValue(Math.max(0, Math.min(1, level)));
  const slosh = useSharedValue(1); // 0 = just disturbed, 1 = calm
  const hop = useSharedValue(0);
  const fly = useSharedValue(1);

  useEffect(() => {
    const target = Math.max(0, Math.min(1, level));
    if (reduce) {
      lvl.set(target);
      return;
    }
    lvl.set(withTiming(target, { duration: 800, easing: Easing.out(Easing.cubic) }));
    slosh.set(0);
    slosh.set(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }));
  }, [level, reduce, lvl, slosh]);

  useEffect(() => {
    if (pulse === 0 || reduce) return;
    hop.set(withSequence(withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 8, stiffness: 240, mass: 0.6 })));
    fly.set(0);
    fly.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [pulse, reduce, hop, fly]);

  const waterProps = useAnimatedProps(() => {
    const top = SURFACE_MIN + (1 - lvl.value) * SURFACE_RANGE;
    const amp = 1.5 + 7 * (1 - slosh.value);
    const phase = slosh.value * Math.PI * 5;
    let d = '';
    for (let i = 0; i <= STEPS; i++) {
      const x = 18 + (i / STEPS) * 104;
      const y = top + amp * Math.sin(((x - 18) / 52) * Math.PI + phase);
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return { d: `${d}L122 200 L18 200 Z`, opacity: lvl.value < 0.005 ? 0 : 1 };
  });

  const bottleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -12 * hop.value },
      { scaleY: 1 + 0.08 * hop.value },
      { scaleX: 1 - 0.05 * hop.value },
    ],
  }));

  return (
    <View style={{ width: w, height: size }}>
      <Animated.View style={bottleStyle}>
        <WaterBottle
          size={size}
          level={level}
          water={
            <>
              <Defs>
                <ClipPath id='wbClip'>
                  <Path d={BOTTLE_PATH} />
                </ClipPath>
              </Defs>
              <G clipPath='url(#wbClip)'>
                <AnimatedPath animatedProps={waterProps} fill='url(#wbWater)' />
              </G>
            </>
          }
        />
      </Animated.View>
      <View style={styles.dropLayer} pointerEvents='none'>
        {DROPS.map((p) => (
          <Drop key={p.dx} fly={fly} w={w} {...p} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dropLayer: { position: 'absolute', top: 0, left: 0, right: 0, height: 0 },
  drop: { position: 'absolute', top: 0, backgroundColor: colors.water },
});

