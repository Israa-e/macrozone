import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

/** Pictures of the sign-in screen, drawn from the Stitch design. All decorative. */
const hidden = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/** Soft pastel glows behind the screen: mint at the start corner, lavender at the other side. */
export function AmbientGlow({ rtl }: { rtl: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents='none' {...hidden}>
      <Svg width='100%' height='100%'>
        <Defs>
          <RadialGradient id='glowMint' cx='50%' cy='50%' r='50%'>
            <Stop offset='0' stopColor='#E6F7F5' stopOpacity='0.95' />
            <Stop offset='1' stopColor='#E6F7F5' stopOpacity='0' />
          </RadialGradient>
          <RadialGradient id='glowLav' cx='50%' cy='50%' r='50%'>
            <Stop offset='0' stopColor='#ECE9FD' stopOpacity='0.9' />
            <Stop offset='1' stopColor='#ECE9FD' stopOpacity='0' />
          </RadialGradient>
        </Defs>
        <Circle cx={rtl ? '100%' : 0} cy={20} r={190} fill='url(#glowMint)' />
        <Circle cx={rtl ? 0 : '100%'} cy={230} r={170} fill='url(#glowLav)' />
      </Svg>
    </View>
  );
}

/** The small Nomi face in the header tile. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <View {...hidden}>
      <Svg width={size} height={size * 1.1} viewBox='0 0 40 44'>
        <Defs>
          <LinearGradient id='logoBody' x1='0' y1='0' x2='0' y2='1'>
            <Stop offset='0' stopColor='#2DD4BF' />
            <Stop offset='1' stopColor='#087F7B' />
          </LinearGradient>
        </Defs>
        <Path d='M20 9 C20 5, 22 3, 25 2' fill='none' stroke='#087F7B' strokeWidth={2.5} strokeLinecap='round' />
        <Path d='M19 7 C15 2, 10 4, 12 8 C14 11, 17 9, 19 7 Z' fill='#4CD39A' />
        <Path d='M21 6 C25 1, 30 3, 28 8 C26 10, 23 9, 21 6 Z' fill='#14B8A6' />
        <Path d='M20 8 C29 8, 34 16, 34 25 C34 34, 28 39, 20 39 C12 39, 6 34, 6 25 C6 16, 11 8, 20 8 Z' fill='url(#logoBody)' />
        <Circle cx={15.5} cy={21} r={2.2} fill='#22303A' />
        <Circle cx={24.5} cy={21} r={2.2} fill='#22303A' />
        <Path d='M17.5 25 Q20 28 22.5 25' fill='none' stroke='#22303A' strokeWidth={2} strokeLinecap='round' />
      </Svg>
    </View>
  );
}

/** Nomi waving hello, on soft blobs with sparkles. */
export function WavingMascot({ size = 256 }: { size?: number }) {
  return (
    <View {...hidden}>
      <Svg width={size} height={size} viewBox='0 0 300 300'>
        <Defs>
          <LinearGradient id='wvMint' x1='0' y1='0' x2='1' y2='1'>
            <Stop offset='0' stopColor='#E6F7F5' />
            <Stop offset='1' stopColor='#B8ECE5' />
          </LinearGradient>
          <LinearGradient id='wvCream' x1='0' y1='0' x2='1' y2='1'>
            <Stop offset='0' stopColor='#FFF0C7' />
            <Stop offset='1' stopColor='#FFE08A' />
          </LinearGradient>
          <LinearGradient id='wvLav' x1='0' y1='0' x2='1' y2='1'>
            <Stop offset='0' stopColor='#ECE9FD' />
            <Stop offset='1' stopColor='#D7D0FA' />
          </LinearGradient>
          <LinearGradient id='wvBody' x1='0.25' y1='0.1' x2='0.8' y2='0.95'>
            <Stop offset='0' stopColor='#3FD5C2' />
            <Stop offset='0.55' stopColor='#14B8A6' />
            <Stop offset='1' stopColor='#087F7B' />
          </LinearGradient>
          <LinearGradient id='wvBelly' x1='0' y1='0' x2='0' y2='1'>
            <Stop offset='0' stopColor='#E6F7F5' />
            <Stop offset='1' stopColor='#99E6DC' />
          </LinearGradient>
          <LinearGradient id='wvLeaf' x1='0' y1='0' x2='1' y2='1'>
            <Stop offset='0' stopColor='#76EAB8' />
            <Stop offset='1' stopColor='#2FAE6B' />
          </LinearGradient>
        </Defs>

        <Path d='M54 102 C28 58, 82 16, 138 34 C190 50, 206 110, 166 154 C124 198, 80 146, 54 102 Z' fill='url(#wvMint)' opacity={0.95} />
        <Path d='M168 58 C216 38, 268 74, 258 130 C248 184, 186 202, 152 162 C118 122, 120 78, 168 58 Z' fill='url(#wvCream)' opacity={0.88} />
        <Path d='M58 174 C90 136, 184 142, 218 186 C248 226, 198 274, 132 266 C66 258, 28 210, 58 174 Z' fill='url(#wvLav)' opacity={0.9} />

        <Path d='M46 70 L50 78 L58 82 L50 86 L46 94 L42 86 L34 82 L42 78 Z' fill='#FFC83D' />
        <Path d='M248 196 L251 202 L257 205 L251 208 L248 214 L245 208 L239 205 L245 202 Z' fill='#9A8CF2' />
        <Circle cx={242} cy={76} r={6} fill='#9A8CF2' opacity={0.7} />
        <Circle cx={52} cy={216} r={5} fill='#14B8A6' opacity={0.65} />
        <Circle cx={218} cy={40} r={4} fill='#FFC83D' opacity={0.8} />

        <Ellipse cx={150} cy={248} rx={58} ry={10} fill='#22303A' opacity={0.12} />
        <Ellipse cx={126} cy={236} rx={16} ry={10} fill='#087F7B' />
        <Ellipse cx={174} cy={236} rx={16} ry={10} fill='#087F7B' />
        <Ellipse cx={86} cy={176} rx={14} ry={10} transform='rotate(-24 86 176)' fill='#087F7B' />

        <Path d='M204 156 C222 142, 236 120, 228 106 C221 96, 206 106, 198 126' fill='none' stroke='#14B8A6' strokeWidth={20} strokeLinecap='round' />
        <Circle cx={226} cy={108} r={10} fill='#3FD5C2' />
        <Path d='M244 92 C250 98, 252 106, 248 114' fill='none' stroke='#FFC83D' strokeWidth={3.5} strokeLinecap='round' />
        <Path d='M255 87 C262 96, 264 108, 259 119' fill='none' stroke='#FFC83D' strokeWidth={2.5} strokeLinecap='round' opacity={0.75} />

        <Path d='M150 76 C150 60, 156 50, 166 48' fill='none' stroke='#1F7A4F' strokeWidth={5} strokeLinecap='round' />
        <Path d='M149 66 C134 46, 110 54, 118 72 C126 84, 142 76, 149 66 Z' fill='url(#wvLeaf)' />
        <Path d='M153 60 C170 38, 198 44, 188 64 C180 76, 162 70, 153 60 Z' fill='url(#wvLeaf)' />

        <Path d='M150 74 C190 74, 214 116, 214 164 C214 206, 188 232, 150 232 C112 232, 86 206, 86 164 C86 116, 110 74, 150 74 Z' fill='url(#wvBody)' />
        <Ellipse cx={120} cy={108} rx={14} ry={7} transform='rotate(-32 120 108)' fill='#FFFFFF' opacity={0.32} />
        <Ellipse cx={150} cy={178} rx={44} ry={40} fill='url(#wvBelly)' opacity={0.5} />

        <Circle cx={128} cy={134} r={10} fill='#22303A' />
        <Circle cx={172} cy={134} r={10} fill='#22303A' />
        <Circle cx={124.5} cy={130.5} r={3.5} fill='#FFFFFF' />
        <Circle cx={168.5} cy={130.5} r={3.5} fill='#FFFFFF' />
        <Ellipse cx={110} cy={148} rx={10} ry={6} fill='#FF6B5B' opacity={0.52} />
        <Ellipse cx={190} cy={148} rx={10} ry={6} fill='#FF6B5B' opacity={0.52} />
        <Path d='M138 148 Q150 162 162 148 Z' fill='#22303A' />
        <Path d='M144 155 Q150 159 156 155' fill='none' stroke='#FF6B5B' strokeWidth={3} strokeLinecap='round' />
      </Svg>
    </View>
  );
}

/** The four-colour Google "G". */
export function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox='0 0 24 24'>
      <Path fill='#4285F4' d='M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z' />
      <Path fill='#34A853' d='M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z' />
      <Path fill='#FBBC05' d='M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z' />
      <Path fill='#EA4335' d='M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z' />
    </Svg>
  );
}
