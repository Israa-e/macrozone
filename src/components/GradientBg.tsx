import { useId, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type Props = {
  from: string;
  to: string;
  /** Soft decorative bubbles, as [cx%, cy%, r%, color, opacity] (percent of the card's width/height). */
  bubbles?: [number, number, number, string, number][];
};

/**
 * Fills its (overflow-hidden) parent with a diagonal gradient; no extra dependency needed. It measures the parent and
 * draws at the exact pixel size, because a stretched viewBox is not reliable across platforms.
 */
export default function GradientBg({ from, to, bubbles = [] }: Props) {
  const id = `gbg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const { w, h } = box;
  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents='none'>
      {w > 0 && (
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id={id} x1='0' y1='0' x2='1' y2='1'>
              <Stop offset='0' stopColor={from} />
              <Stop offset='1' stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect x='0' y='0' width={w} height={h} fill={`url(#${id})`} />
          {bubbles.map(([cx, cy, r, c, o], i) => (
            <Circle key={i} cx={(cx / 100) * w} cy={(cy / 100) * h} r={(r / 100) * w} fill={c} opacity={o} />
          ))}
        </Svg>
      )}
    </View>
  );
}
