import { View } from 'react-native';
import type { ReactNode } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { art } from '@/styles/global';

/**
 * Spot illustrations used for empty states, headers and onboarding. They share one style: soft rounded shapes,
 * a 4px-equivalent outline-free fill, light gradients and the same teal / coral / yellow / lavender palette.
 * All are decorative and hidden from screen readers (the text next to them carries the meaning).
 */
type P = { size?: number };
const hiddenProps = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;
/** Decorative art wrapper: hides the drawing from screen readers without leaking RN-only props onto the SVG element. */
const Art = ({ w, h, box, children }: { w: number; h: number; box: string; children: ReactNode }) => (
  <View style={{ width: w, height: h }} {...hiddenProps}>
    <Svg width={w} height={h} viewBox={box}>{children}</Svg>
  </View>
);

const Sparkle = ({ x, y, s = 1, c = art.yellow }: { x: number; y: number; s?: number; c?: string }) => (
  <Path
    transform={`translate(${x} ${y}) scale(${s})`}
    d='M0 -9 C1 -3 3 -1 9 0 C3 1 1 3 0 9 C-1 3 -3 1 -9 0 C-3 -1 -1 -3 0 -9 Z'
    fill={c}
  />
);

/** Apple, broccoli and orange: the "fresh food" hero. */
export function Produce({ size = 180 }: P) {
  return (
    <Art w={size} h={size * 0.8} box='0 0 200 160'>
      <Defs>
        <LinearGradient id='pApple' x1='0' y1='0' x2='1' y2='1'>
          <Stop offset='0' stopColor='#FF8A7A' />
          <Stop offset='1' stopColor={art.coral} />
        </LinearGradient>
        <LinearGradient id='pOrange' x1='0' y1='0' x2='1' y2='1'>
          <Stop offset='0' stopColor='#FFC15E' />
          <Stop offset='1' stopColor={art.orange} />
        </LinearGradient>
      </Defs>
      <Ellipse cx='100' cy='148' rx='86' ry='8' fill={art.ink} opacity={0.06} />
      {/* broccoli */}
      <Path d='M112 100 H132 L130 142 Q122 148 114 142 Z' fill='#A5DB84' />
      <Circle cx='108' cy='84' r='22' fill={art.leaf} />
      <Circle cx='142' cy='84' r='22' fill={art.leaf} />
      <Circle cx='125' cy='64' r='25' fill='#3DC37C' />
      <Circle cx='116' cy='58' r='6' fill={art.white} opacity={0.25} />
      {/* apple */}
      <Path d='M64 74 C34 66 22 94 30 118 C36 138 52 146 64 140 C76 146 92 138 98 118 C106 94 94 66 64 74 Z' fill='url(#pApple)' />
      <Path d='M64 72 C64 62 66 56 72 50' stroke={art.brown} strokeWidth='4' strokeLinecap='round' fill='none' />
      <Path d='M70 56 C74 42 90 38 98 42 C94 56 80 62 70 56 Z' fill={art.mint} />
      <Ellipse cx='46' cy='96' rx='6' ry='12' transform='rotate(20 46 96)' fill={art.white} opacity={0.4} />
      {/* orange */}
      <Circle cx='154' cy='128' r='24' fill='url(#pOrange)' />
      <Path d='M154 106 C150 102 150 98 154 96 C158 98 158 102 154 106 Z' fill={art.leaf} />
      <Ellipse cx='144' cy='120' rx='5' ry='9' transform='rotate(30 144 120)' fill={art.white} opacity={0.4} />
      <Sparkle x={20} y={40} s={0.9} />
      <Sparkle x={178} y={44} s={0.7} c={art.lavender} />
      <Circle cx='92' cy='26' r='4' fill={art.lavender} />
    </Art>
  );
}

/** A plate of food with cutlery: meals and empty diary. */
export function PlateScene({ size = 180 }: P) {
  return (
    <Art w={size} h={size * 0.8} box='0 0 200 160'>
      <Defs>
        <LinearGradient id='plChicken' x1='0' y1='0' x2='1' y2='1'>
          <Stop offset='0' stopColor='#FFB07A' />
          <Stop offset='1' stopColor='#F08A4B' />
        </LinearGradient>
      </Defs>
      <Ellipse cx='100' cy='134' rx='88' ry='9' fill={art.ink} opacity={0.06} />
      {/* fork and knife */}
      <Rect x='10' y='56' width='6' height='62' rx='3' fill={art.tealLight} />
      <Rect x='4' y='44' width='18' height='20' rx='6' fill={art.tealLight} />
      <Rect x='184' y='56' width='7' height='62' rx='3.5' fill={art.tealLight} />
      <Path d='M184 52 C198 54 198 82 184 86 Z' fill={art.tealLight} />
      {/* plate */}
      <Ellipse cx='100' cy='96' rx='76' ry='38' fill={art.white} />
      <Ellipse cx='100' cy='92' rx='76' ry='38' fill={art.white} stroke={art.cream2} strokeWidth='4' />
      <Ellipse cx='100' cy='92' rx='54' ry='26' fill={art.cream2} />
      {/* food */}
      <Path d='M62 90 C60 74 84 66 98 74 C108 80 104 98 90 102 C76 106 64 102 62 90 Z' fill='url(#plChicken)' />
      <Path d='M118 76 C130 66 150 72 148 86 C146 98 128 102 120 94 C114 88 114 82 118 76 Z' fill={art.leaf} />
      <Path d='M124 80 C132 76 140 80 142 86' stroke={art.mint} strokeWidth='3' strokeLinecap='round' fill='none' />
      <Circle cx='108' cy='98' r='8' fill={art.coral} />
      <Circle cx='105' cy='95' r='2.4' fill={art.white} opacity={0.6} />
      <Circle cx='84' cy='80' r='3' fill={art.yellow} />
      {/* steam */}
      <Path d='M84 48 C78 40 90 36 84 28' stroke={art.tealLight} strokeWidth='4' strokeLinecap='round' fill='none' />
      <Path d='M108 46 C102 38 114 34 108 26' stroke={art.tealLight} strokeWidth='4' strokeLinecap='round' fill='none' />
      <Sparkle x={160} y={36} s={0.8} />
    </Art>
  );
}

/** A smiling water bottle. `level` (0..1) fills it. */
export const BOTTLE_PATH = 'M46 36 H94 C108 50 118 62 118 84 V176 C118 188 110 194 98 194 H42 C30 194 22 188 22 176 V84 C22 62 32 50 46 36 Z';

/** `water` replaces the static water fill (used by the animated bottle); it must paint with the `wbWater` gradient. */
export function WaterBottle({ size = 120, level = 0.6, water }: P & { level?: number; water?: ReactNode }) {
  const l = Math.max(0, Math.min(1, level));
  const top = 78 + (1 - l) * 100; // inner height 78..178
  return (
    <Art w={size * 0.7} h={size} box='0 0 140 200'>
      <Defs>
        <LinearGradient id='wbWater' x1='0' y1='0' x2='0' y2='1'>
          <Stop offset='0' stopColor='#7CCBFA' />
          <Stop offset='1' stopColor={art.teal} />
        </LinearGradient>
      </Defs>
      <Rect x='52' y='6' width='36' height='20' rx='7' fill={art.coral} />
      <Rect x='46' y='22' width='48' height='14' rx='5' fill='#FF8A7A' />
      <Path d={BOTTLE_PATH} fill='#E6F5FF' />
      {water}
      {!water && l > 0 && (
        <Path
          d={`M22 ${top} Q46 ${top - 8} 70 ${top} T118 ${top} V176 C118 188 110 194 98 194 H42 C30 194 22 188 22 176 Z`}
          fill='url(#wbWater)'
        />
      )}
      <Rect x='32' y='64' width='8' height='60' rx='4' fill={art.white} opacity={0.55} />
      <Circle cx='55' cy='122' r='5.5' fill={art.ink} />
      <Circle cx='85' cy='122' r='5.5' fill={art.ink} />
      <Circle cx='57' cy='120' r='1.8' fill={art.white} />
      <Circle cx='87' cy='120' r='1.8' fill={art.white} />
      <Path d='M58 134 Q70 146 82 134' stroke={art.ink} strokeWidth='4' strokeLinecap='round' fill='none' />
      <Circle cx='46' cy='134' r='5' fill={art.coral} opacity={0.45} />
      <Circle cx='94' cy='134' r='5' fill={art.coral} opacity={0.45} />
    </Art>
  );
}

/** Bathroom scale with a dial: weight tracking. */
export function ScaleScene({ size = 160 }: P) {
  return (
    <Art w={size} h={size * 0.85} box='0 0 200 170'>
      <Defs>
        <LinearGradient id='scBody' x1='0' y1='0' x2='0' y2='1'>
          <Stop offset='0' stopColor='#3FD5C2' />
          <Stop offset='1' stopColor={art.tealDark} />
        </LinearGradient>
      </Defs>
      <Ellipse cx='100' cy='156' rx='78' ry='8' fill={art.ink} opacity={0.07} />
      <Rect x='24' y='30' width='152' height='118' rx='34' fill='url(#scBody)' />
      <Rect x='44' y='46' width='112' height='72' rx='26' fill={art.white} opacity={0.95} />
      <Path d='M62 98 A38 38 0 0 1 138 98' stroke={art.cream2} strokeWidth='10' strokeLinecap='round' fill='none' />
      <Path d='M62 98 A38 38 0 0 1 108 62' stroke={art.coral} strokeWidth='10' strokeLinecap='round' fill='none' />
      <Path d='M100 98 L116 74' stroke={art.ink} strokeWidth='4.5' strokeLinecap='round' />
      <Circle cx='100' cy='98' r='6' fill={art.ink} />
      <Circle cx='62' cy='132' r='5' fill={art.white} opacity={0.5} />
      <Circle cx='138' cy='132' r='5' fill={art.white} opacity={0.5} />
      <Sparkle x={178} y={26} />
      <Sparkle x={20} y={52} s={0.7} c={art.lavender} />
    </Art>
  );
}

/** Measuring tape roll: body measurements. */
export function TapeScene({ size = 160 }: P) {
  return (
    <Art w={size} h={size * 0.8} box='0 0 200 160'>
      <Ellipse cx='100' cy='148' rx='80' ry='7' fill={art.ink} opacity={0.07} />
      <Path d='M110 118 C150 118 176 128 196 112 V134 C176 150 150 140 110 140 Z' fill={art.yellow} />
      {[124, 136, 148, 160, 172, 184].map((x, i) => (
        <Rect key={x} x={x} y={i % 2 ? 121 : 117} width='2' height={i % 2 ? 7 : 11} fill={art.ink} opacity={0.55} transform={`rotate(${(x - 110) * 0.04} ${x} 128)`} />
      ))}
      <Circle cx='80' cy='86' r='60' fill={art.yellow} />
      <Circle cx='80' cy='86' r='60' fill='none' stroke='#E5AD1E' strokeWidth='4' />
      <Circle cx='80' cy='86' r='36' fill={art.cream} />
      <Circle cx='80' cy='86' r='14' fill={art.coral} />
      <Circle cx='80' cy='86' r='5' fill={art.white} />
      <Ellipse cx='52' cy='52' rx='14' ry='6' transform='rotate(-40 52 52)' fill={art.white} opacity={0.5} />
      <Sparkle x={176} y={40} s={0.9} c={art.lavender} />
      <Sparkle x={150} y={20} s={0.6} />
    </Art>
  );
}

/** Phone frame scanning a bowl: AI food scan. */
export function ScanScene({ size = 160 }: P) {
  return (
    <Art w={size} h={size} box='0 0 200 200'>
      <Defs>
        <LinearGradient id='scnBowl' x1='0' y1='0' x2='0' y2='1'>
          <Stop offset='0' stopColor='#FFB07A' />
          <Stop offset='1' stopColor='#F08A4B' />
        </LinearGradient>
      </Defs>
      <Rect x='44' y='14' width='112' height='172' rx='24' fill={art.ink} />
      <Rect x='52' y='24' width='96' height='152' rx='16' fill={art.cream} />
      {/* bowl */}
      <Path d='M64 106 H136 C136 134 120 146 100 146 C80 146 64 134 64 106 Z' fill='url(#scnBowl)' />
      <Ellipse cx='100' cy='106' rx='36' ry='9' fill='#FFD7B0' />
      <Circle cx='86' cy='100' r='9' fill={art.leaf} />
      <Circle cx='104' cy='96' r='10' fill={art.mint} />
      <Circle cx='118' cy='102' r='7' fill={art.coral} />
      {/* corner brackets */}
      {[
        'M62 48 V40 Q62 36 66 36 H76',
        'M138 48 V40 Q138 36 134 36 H124',
        'M62 154 V162 Q62 166 66 166 H76',
        'M138 154 V162 Q138 166 134 166 H124',
      ].map((d) => (
        <Path key={d} d={d} stroke={art.teal} strokeWidth='5' strokeLinecap='round' fill='none' />
      ))}
      <Rect x='60' y='70' width='80' height='4' rx='2' fill={art.coral} opacity={0.9} />
      <Sparkle x={168} y={52} />
      <Sparkle x={30} y={120} s={0.8} c={art.lavender} />
    </Art>
  );
}

/** Two figures and an arrow: body progress. Intentionally abstract: it does not depict a real body shape. */
export function ProgressScene({ size = 160 }: P) {
  return (
    <Art w={size} h={size * 0.8} box='0 0 200 160'>
      <Ellipse cx='100' cy='146' rx='84' ry='7' fill={art.ink} opacity={0.06} />
      <G opacity={0.55}>
        <Circle cx='48' cy='52' r='15' fill={art.lavender} />
        <Path d='M24 134 C22 98 28 74 48 74 C68 74 74 98 72 134 Z' fill={art.lavender} />
      </G>
      <Path d='M82 86 H118' stroke={art.coral} strokeWidth='6' strokeLinecap='round' />
      <Path d='M108 74 L120 86 L108 98' stroke={art.coral} strokeWidth='6' strokeLinecap='round' strokeLinejoin='round' fill='none' />
      <Circle cx='152' cy='48' r='17' fill={art.teal} />
      <Path d='M126 134 C124 94 132 70 152 70 C172 70 180 94 178 134 Z' fill={art.teal} />
      <Sparkle x={184} y={22} s={0.9} />
      <Sparkle x={124} y={30} s={0.6} c={art.coral} />
    </Art>
  );
}

/** Check badge with confetti: success states. */
export function CelebrateScene({ size = 120 }: P) {
  return (
    <Art w={size} h={size} box='0 0 160 160'>
      <Circle cx='80' cy='80' r='46' fill={art.mint} />
      <Circle cx='80' cy='80' r='46' fill={art.white} opacity={0.18} />
      <Path d='M58 82 L74 98 L104 64' stroke={art.white} strokeWidth='10' strokeLinecap='round' strokeLinejoin='round' fill='none' />
      <Rect x='18' y='30' width='10' height='10' rx='3' transform='rotate(25 23 35)' fill={art.coral} />
      <Rect x='128' y='22' width='10' height='10' rx='3' transform='rotate(-20 133 27)' fill={art.yellow} />
      <Circle cx='140' cy='118' r='5' fill={art.lavender} />
      <Circle cx='20' cy='114' r='5' fill={art.yellow} />
      <Sparkle x={134} y={64} s={0.7} c={art.coral} />
      <Sparkle x={30} y={72} s={0.6} c={art.lavender} />
    </Art>
  );
}
