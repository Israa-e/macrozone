import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Mascot from '@/components/art/Mascot';
import Text from '@/components/Text';
import { art, colors } from '@/styles/global';

/** The three hero pictures of the onboarding, composed from soft blobs, simple cards and the Nomi mascot. Decorative. */
const W = 300;
const H = 280;
const AI = '#4F40B8';

const Blob = ({ cx, cy, rx, ry, c, o = 1 }: { cx: number; cy: number; rx: number; ry: number; c: string; o?: number }) => (
  <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={c} opacity={o} />
);

const Sparkle = ({ x, y, s = 1, c = art.yellow }: { x: number; y: number; s?: number; c?: string }) => (
  <Path transform={`translate(${x} ${y}) scale(${s})`} d='M0 -9 C1 -3 3 -1 9 0 C3 1 1 3 0 9 C-1 3 -3 1 -9 0 C-3 -1 -1 -3 0 -9 Z' fill={c} />
);

const Frame = ({ children, overlay }: { children: React.ReactNode; overlay?: React.ReactNode }) => (
  <View style={styles.frame} accessibilityElementsHidden importantForAccessibility='no-hide-descendants'>
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {children}
    </Svg>
    {overlay}
  </View>
);

/** 1. Welcome: Nomi on soft colour blobs. */
export function WelcomeArt() {
  return (
    <Frame
      overlay={
        <View style={styles.center}>
          <Mascot size={210} mood='happy' float />
        </View>
      }
    >
      <Blob cx={130} cy={120} rx={96} ry={92} c={colors.primarySoft} o={0.9} />
      <Blob cx={200} cy={150} rx={70} ry={70} c={colors.accentSoft} />
      <Blob cx={110} cy={205} rx={88} ry={52} c={colors.lavenderSoft} />
      <Sparkle x={52} y={110} s={1.5} />
      <Circle cx={236} cy={96} r={7} fill={art.lavender} opacity={0.7} />
      <Circle cx={226} cy={212} r={6} fill={art.mint} />
    </Frame>
  );
}

/** 2. Scan: a plate inside scan brackets, a calorie badge and Nomi with a camera. */
export function ScanArt() {
  return (
    <Frame
      overlay={
        <>
          <View style={styles.pill}>
            <Text style={styles.pillText}>420 kcal</Text>
          </View>
          <View style={styles.mascotLeft}>
            <Mascot size={118} prop='camera' mood='happy' />
          </View>
        </>
      }
    >
      <Defs>
        <LinearGradient id='obScan' x1='0' y1='0' x2='0' y2='1'>
          <Stop offset='0' stopColor={AI} stopOpacity='0.28' />
          <Stop offset='1' stopColor={AI} stopOpacity='0' />
        </LinearGradient>
      </Defs>
      <Blob cx={110} cy={90} rx={76} ry={66} c={colors.lavenderSoft} />
      <Blob cx={215} cy={120} rx={62} ry={78} c={colors.primarySoft} />
      <Blob cx={150} cy={225} rx={110} ry={46} c={colors.accentSoft} />
      <Rect x={72} y={40} width={156} height={150} rx={26} fill={art.white} />
      {['M92 66 V58 Q92 54 96 54 H108', 'M208 66 V58 Q208 54 204 54 H192', 'M92 164 V172 Q92 176 96 176 H108', 'M208 164 V172 Q208 176 204 176 H192'].map((d) => (
        <Path key={d} d={d} stroke={AI} strokeWidth={4} strokeLinecap='round' fill='none' />
      ))}
      <Circle cx={150} cy={113} r={42} fill={art.cream} stroke={art.cream2} strokeWidth={5} />
      <Ellipse cx={138} cy={104} rx={11} ry={7} fill={art.coral} transform='rotate(-12 138 104)' />
      <Circle cx={164} cy={102} r={9} fill={art.mint} />
      <Circle cx={164} cy={102} r={4} fill={art.leafDark} />
      <Ellipse cx={150} cy={128} rx={16} ry={8} fill={art.yellow} />
      <Rect x={84} y={114} width={132} height={3} rx={1.5} fill={AI} />
      <Rect x={84} y={117} width={132} height={26} fill='url(#obScan)' />
      <Sparkle x={250} y={176} s={0.9} c={art.lavender} />
    </Frame>
  );
}

/** 3. Progress: a trend card, a scale showing a weight, a measuring tape and Nomi. */
export function ProgressArt() {
  return (
    <Frame
      overlay={
        <>
          <View style={styles.scaleBadge}>
            <Text style={styles.scaleText}>75.0</Text>
          </View>
          <View style={styles.mascotLeft}>
            <Mascot size={128} mood='wink' />
          </View>
        </>
      }
    >
      <Defs>
        <LinearGradient id='obArea' x1='0' y1='0' x2='0' y2='1'>
          <Stop offset='0' stopColor={art.teal} stopOpacity='0.3' />
          <Stop offset='1' stopColor={art.teal} stopOpacity='0' />
        </LinearGradient>
      </Defs>
      <Blob cx={92} cy={70} rx={64} ry={54} c={colors.accentSoft} />
      <Blob cx={232} cy={100} rx={62} ry={78} c={colors.lavenderSoft} />
      <Blob cx={160} cy={205} rx={104} ry={52} c={colors.primarySoft} />
      <Rect x={62} y={22} width={186} height={84} rx={22} fill={art.white} />
      <Path d='M80 48 C104 50 112 62 136 58 C160 54 170 62 192 80 L228 90 V96 H80 Z' fill='url(#obArea)' />
      <Path d='M80 48 C104 50 112 62 136 58 C160 54 172 64 196 80 L228 84' stroke={art.teal} strokeWidth={3} strokeLinecap='round' fill='none' />
      <Circle cx={80} cy={48} r={4.5} fill={art.teal} />
      <Circle cx={136} cy={58} r={4.5} fill={art.teal} />
      <Circle cx={228} cy={84} r={5} fill={art.teal} />
      <Rect x={150} y={134} width={112} height={74} rx={26} fill={art.white} stroke={art.cream2} strokeWidth={3} />
      <Rect x={170} y={170} width={26} height={22} rx={8} fill={colors.primarySoft} />
      <Rect x={214} y={170} width={26} height={22} rx={8} fill={colors.primarySoft} />
      <G>
        <Path d='M246 150 C290 146 292 206 240 224 L120 224' stroke={art.yellow} strokeWidth={14} strokeLinecap='round' fill='none' />
        {[140, 162, 184, 206, 228].map((x) => (
          <Rect key={x} x={x} y={213} width={2} height={8} fill={art.ink} opacity={0.5} />
        ))}
      </G>
      <Sparkle x={36} y={128} s={0.9} c={art.lavender} />
    </Frame>
  );
}

const styles = StyleSheet.create({
  frame: { width: W, height: H },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 14, right: 12, backgroundColor: AI, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  pillText: { color: art.white, fontSize: 14, lineHeight: 20, fontWeight: '800' },
  mascotLeft: { position: 'absolute', left: 8, bottom: 14 },
  scaleBadge: { position: 'absolute', left: 178, top: 140, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 3 },
  scaleText: { color: art.white, fontSize: 14, lineHeight: 20, fontWeight: '800' },
});
