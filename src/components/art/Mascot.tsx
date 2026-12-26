import { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { art } from '@/styles/global';

const AnimatedG = Animated.createAnimatedComponent(G);
const loop = (...steps: number[]) => withRepeat(withSequence(...steps), -1);
const ease = Easing.inOut(Easing.sin);

export type MascotMood = 'happy' | 'wow' | 'wink';
export type MascotProp = 'none' | 'camera' | 'tape' | 'mic';

type Props = {
  size?: number;
  mood?: MascotMood;
  /** What Nomi is holding: a camera for scanning, a microphone for voice, a measuring tape for body tracking. */
  prop?: MascotProp;
  /** Gentle floating motion. Switched off automatically when the system asks for reduced motion. */
  float?: boolean;
  /** Idle life: blinking, breathing and a swaying sprout. On by default, and off when the system asks for reduced motion. */
  alive?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Nomi, the app mascot: an egg-shaped teal sprout with a lighter belly. Decorative, so it is hidden from screen readers.
 */
export default function Mascot({ size = 140, mood = 'happy', prop = 'none', float = false, alive = true, style }: Props) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  const blink = useSharedValue(1);
  const breathe = useSharedValue(0);
  const sway = useSharedValue(0);

  useEffect(() => {
    if (!float || reduce) {
      y.value = 0;
      return;
    }
    y.value = loop(withTiming(-6, { duration: 1400, easing: ease }), withTiming(0, { duration: 1400, easing: ease }));
  }, [float, reduce, y]);

  useEffect(() => {
    if (!alive || reduce) {
      blink.value = 1;
      breathe.value = 0;
      sway.value = 0;
      return;
    }
    blink.value = loop(
      withDelay(2600, withTiming(0.08, { duration: 80 })),
      withTiming(1, { duration: 120 }),
      withDelay(380, withTiming(0.08, { duration: 80 })),
      withTiming(1, { duration: 120 }),
      withDelay(2200, withTiming(1, { duration: 1 })),
    );
    breathe.value = loop(withTiming(1, { duration: 1700, easing: ease }), withTiming(0, { duration: 1700, easing: ease }));
    sway.value = loop(withTiming(1, { duration: 1900, easing: ease }), withTiming(-1, { duration: 1900, easing: ease }));
  }, [alive, reduce, blink, breathe, sway]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  // The body squashes a little on the in-breath, pivoting on the ground so the feet stay put.
  const bodyProps = useAnimatedProps(() => ({
    scaleX: 1 - breathe.value * 0.012,
    scaleY: 1 + breathe.value * 0.02,
  }));
  const sproutProps = useAnimatedProps(() => ({ rotation: sway.value * 4 }));
  const leftEyeProps = useAnimatedProps(() => ({ scaleY: blink.value }));
  const rightEyeProps = useAnimatedProps(() => ({ scaleY: blink.value }));
  const leftArmProps = useAnimatedProps(() => ({
    rotation: -breathe.value * 7,
  }));
  const rightArmProps = useAnimatedProps(() => ({
    rotation: breathe.value * 7,
  }));

  return (
    <Animated.View
      style={[{ width: size, height: size }, anim, style]}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
    >
      <Svg width={size} height={size} viewBox='160 164 704 704'>
        <Defs>
          <LinearGradient id='nomiBody' x1='0' y1='0' x2='0' y2='1'>
            <Stop offset='0' stopColor={art.tealBright} />
            <Stop offset='1' stopColor={art.teal} />
          </LinearGradient>
        </Defs>
        {/* ground shadow */}
        <Ellipse cx='512' cy='832' rx='195' ry='30' fill={art.ink} opacity={0.12} />
        {/* feet stay planted while the body breathes */}
        <Ellipse cx='428' cy='775' rx='56' ry='32' fill={art.tealDark} />
        <Ellipse cx='596' cy='775' rx='56' ry='32' fill={art.tealDark} />
        <AnimatedG originX={512} originY={768} animatedProps={bodyProps}>
          {/* sprout */}
          <AnimatedG originX={512} originY={280} animatedProps={sproutProps}>
            <Path d='M512 280 C512 238 526 202 558 187' stroke={art.leafDark} strokeWidth='20' strokeLinecap='round' fill='none' />
            <Path d='M520 235 C545 205 585 185 615 192 C640 200 636 245 612 262 C585 278 545 262 520 235 Z' fill={art.mint} />
            <Path d='M507 252 C490 225 455 205 425 212 C400 218 395 255 410 272 C425 290 482 288 507 252 Z' fill={art.leaf} />
          </AnimatedG>
          {/* arms */}
          <AnimatedG originX={325} originY={545} animatedProps={leftArmProps}>
            <Ellipse cx='292' cy='545' rx='38' ry='31' transform='rotate(-25 292 545)' fill={art.tealDark} />
          </AnimatedG>
          <AnimatedG originX={699} originY={545} animatedProps={rightArmProps}>
            <Ellipse cx='732' cy='545' rx='38' ry='31' transform='rotate(25 732 545)' fill={art.tealDark} />
          </AnimatedG>
          {/* body */}
          <Path
            d='M512 265 C640 265 711 410 711 550 C711 680 630 768 512 768 C394 768 313 680 313 550 C313 410 384 265 512 265 Z'
            fill='url(#nomiBody)'
          />
          <Ellipse cx='512' cy='604' rx='130' ry='115' fill={art.white} opacity={0.3} />
          <Ellipse cx='414' cy='366' rx='44' ry='27' transform='rotate(-35 414 366)' fill={art.white} opacity={0.3} />
          {/* face */}
          <AnimatedG originX={445} originY={471} animatedProps={leftEyeProps}>
            <Circle cx='445' cy='471' r='28' fill={art.ink} />
            <Circle cx='436' cy='461' r='9' fill={art.white} />
          </AnimatedG>
          {mood === 'wink' ? (
            <Path d='M552 480 Q578 448 604 480' stroke={art.ink} strokeWidth='14' strokeLinecap='round' fill='none' />
          ) : (
            <>
              <AnimatedG originX={578} originY={471} animatedProps={rightEyeProps}>
                <Circle cx='578' cy='471' r='28' fill={art.ink} />
                <Circle cx='569' cy='461' r='9' fill={art.white} />
              </AnimatedG>
            </>
          )}
          <Ellipse cx='392' cy='517' rx='32' ry='18' fill={art.cheek} />
          <Ellipse cx='630' cy='517' rx='32' ry='18' fill={art.cheek} />
          {mood === 'wow' ? (
            <Ellipse cx='512' cy='532' rx='18' ry='23' fill={art.ink} />
          ) : (
            <Path d='M473 513 Q512 566 551 513' stroke={art.ink} strokeWidth='14' strokeLinecap='round' fill='none' />
          )}
          {prop === 'camera' && (
            <G>
              <Rect x='418' y='590' width='188' height='120' rx='30' fill={art.ink} />
              <Rect x='466' y='568' width='92' height='32' rx='12' fill={art.ink} />
              <Circle cx='512' cy='650' r='40' fill={art.white} />
              <Circle cx='512' cy='650' r='27' fill={art.lavender} />
              <Circle cx='501' cy='639' r='9' fill={art.white} opacity={0.8} />
              <Circle cx='586' cy='614' r='9' fill={art.yellow} />
            </G>
          )}
          {prop === 'mic' && (
            <G>
              <Rect x='474' y='566' width='76' height='118' rx='38' fill={art.ink} />
              <Rect x='496' y='590' width='32' height='8' rx='4' fill={art.white} opacity={0.85} />
              <Rect x='496' y='610' width='32' height='8' rx='4' fill={art.white} opacity={0.85} />
              <Rect x='496' y='630' width='32' height='8' rx='4' fill={art.white} opacity={0.85} />
              <Path d='M448 640 Q448 716 512 716 Q576 716 576 640' stroke={art.ink} strokeWidth='16' strokeLinecap='round' fill='none' />
              <Rect x='504' y='712' width='16' height='26' rx='6' fill={art.ink} />
              <Circle cx='590' cy='590' r='9' fill={art.yellow} />
            </G>
          )}
          {prop === 'tape' && (
            <G>
              <Rect x='345' y='640' width='334' height='50' rx='14' fill={art.yellow} />
              {[367, 399, 431, 463, 495, 527, 559, 591, 623, 655].map((x, i) => (
                <Rect key={x} x={x} y='640' width='6' height={i % 2 ? 18 : 30} fill={art.ink} opacity={0.65} />
              ))}
            </G>
          )}
        </AnimatedG>
      </Svg>
    </Animated.View>
  );
}
