import { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { art } from '@/styles/global';

export type MascotMood = 'happy' | 'wow' | 'wink';
export type MascotProp = 'none' | 'camera' | 'tape';

type Props = {
  size?: number;
  mood?: MascotMood;
  /** What "Zozo" is holding: a camera for scanning, a measuring tape for body tracking. */
  prop?: MascotProp;
  /** Gentle floating motion. Switched off automatically when the system asks for reduced motion. */
  float?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Zozo, the MacroZone mascot: a round teal sprout with rosy cheeks. Decorative, so it is hidden from screen readers.
 */
export default function Mascot({ size = 140, mood = 'happy', prop = 'none', float = false, style }: Props) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);

  useEffect(() => {
    if (!float || reduce) {
      y.value = 0;
      return;
    }
    y.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, [float, reduce, y]);

  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, anim, style]} accessibilityElementsHidden importantForAccessibility='no-hide-descendants'>
      <Svg width={size} height={size} viewBox='0 0 200 200'>
        <Defs>
          <LinearGradient id='zBody' x1='0' y1='0' x2='0' y2='1'>
            <Stop offset='0' stopColor='#3FD5C2' />
            <Stop offset='1' stopColor={art.teal} />
          </LinearGradient>
        </Defs>
        {/* ground shadow */}
        <Ellipse cx='100' cy='190' rx='52' ry='6' fill={art.ink} opacity={0.08} />
        {/* sprout */}
        <Path d='M100 42 C100 32 100 27 103 20' stroke={art.leafDark} strokeWidth='4' strokeLinecap='round' fill='none' />
        <Path d='M103 24 C112 6 136 8 141 13 C137 31 116 36 103 24 Z' fill={art.mint} />
        <Path d='M99 29 C90 14 70 14 64 19 C68 34 88 38 99 29 Z' fill={art.leaf} />
        {/* arms and feet */}
        <Ellipse cx='36' cy='128' rx='10' ry='17' transform='rotate(18 36 128)' fill={art.tealDark} opacity={0.9} />
        <Ellipse cx='164' cy='128' rx='10' ry='17' transform='rotate(-18 164 128)' fill={art.tealDark} opacity={0.9} />
        <Ellipse cx='78' cy='184' rx='17' ry='8' fill={art.tealDark} />
        <Ellipse cx='122' cy='184' rx='17' ry='8' fill={art.tealDark} />
        {/* body */}
        <Path
          d='M100 40 C150 40 168 84 168 122 C168 162 138 184 100 184 C62 184 32 162 32 122 C32 84 50 40 100 40 Z'
          fill='url(#zBody)'
        />
        <Ellipse cx='100' cy='144' rx='38' ry='30' fill={art.white} opacity={0.28} />
        <Ellipse cx='72' cy='72' rx='16' ry='9' transform='rotate(-35 72 72)' fill={art.white} opacity={0.35} />
        {/* face */}
        <Circle cx='80' cy='106' r='8' fill={art.ink} />
        <Circle cx='83' cy='103' r='2.6' fill={art.white} />
        {mood === 'wink' ? (
          <Path d='M112 107 Q120 99 128 107' stroke={art.ink} strokeWidth='4.5' strokeLinecap='round' fill='none' />
        ) : (
          <>
            <Circle cx='120' cy='106' r='8' fill={art.ink} />
            <Circle cx='123' cy='103' r='2.6' fill={art.white} />
          </>
        )}
        <Circle cx='62' cy='124' r='8' fill={art.blush} opacity={0.9} />
        <Circle cx='138' cy='124' r='8' fill={art.blush} opacity={0.9} />
        {mood === 'wow' ? (
          <Ellipse cx='100' cy='128' rx='8' ry='10' fill={art.ink} />
        ) : (
          <Path d='M84 123 Q100 142 116 123' stroke={art.ink} strokeWidth='4.5' strokeLinecap='round' fill='none' />
        )}
        {prop === 'camera' && (
          <G>
            <Rect x='68' y='140' width='64' height='42' rx='11' fill={art.ink} />
            <Rect x='86' y='134' width='28' height='10' rx='4' fill={art.ink} />
            <Circle cx='100' cy='161' r='14' fill={art.white} />
            <Circle cx='100' cy='161' r='9.5' fill={art.lavender} />
            <Circle cx='96' cy='157' r='3' fill={art.white} opacity={0.8} />
            <Circle cx='122' cy='148' r='3' fill={art.yellow} />
          </G>
        )}
        {prop === 'tape' && (
          <G>
            <Rect x='33' y='146' width='134' height='18' rx='5' fill={art.yellow} />
            {[46, 58, 70, 82, 94, 106, 118, 130, 142, 154].map((x, i) => (
              <Rect key={x} x={x} y='146' width='2' height={i % 2 ? 6 : 10} fill={art.ink} opacity={0.65} />
            ))}
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}
