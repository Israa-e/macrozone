import { ReactNode, memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Detail, Shape, Slice, buildSlices, projectAll } from '@/body/avatar';

/** Colours by where the proportion comes from: measured areas are green, default (estimated) areas are sand. */
const TONES = {
  measured: { base: '#86A37F', light: '#B4CBAC', shine: '#D5E4CF' },
  estimated: { base: '#C2AB7C', light: '#DCCCA4', shine: '#EDE3C9' },
  fixed: { base: '#B5AE9C', light: '#CFC9B8', shine: '#E1DDD0' },
} as const;

export type FigureContext = {
  slices: Slice[];
  yaw: number;
  /** pixels per centimetre */
  scale: number;
  mapX: (cm: number) => number;
  mapY: (cm: number) => number;
  width: number;
  height: number;
};

type Props = {
  shape: Shape;
  yaw: number;
  zoom?: number;
  width: number;
  height: number;
  detail?: Detail;
  /** fraction of the box height the body fills at zoom 1 */
  fill?: number;
  /** colour every area as measured/estimated (default) or as neutral (illustrations) */
  neutral?: boolean;
  overlay?: (ctx: FigureContext) => ReactNode;
  behind?: (ctx: FigureContext) => ReactNode;
};

/**
 * Draws the body model as a stack of rounded slices, far to near. Each slice is as wide as the body is at that height
 * when seen from `yaw`, so turning the figure really shows its front, side and back. Plain Views only.
 */
function BodyFigure({ shape, yaw, zoom = 1, width, height, detail = 'high', fill = 0.92, neutral, overlay, behind }: Props) {
  const slices = useMemo(() => buildSlices(shape, detail), [shape, detail]);
  const scale = ((height * fill) / shape.heightCm) * zoom;
  const mapX = (cm: number) => width / 2 + cm * scale;
  const mapY = (cm: number) => height / 2 + (shape.heightCm / 2 - cm) * scale;
  const ctx: FigureContext = { slices, yaw, scale, mapX, mapY, width, height };
  const projected = projectAll(slices, yaw);
  const thick = Math.max(2, (shape.heightCm / (detail === 'high' ? 62 : 36)) * scale * 2.4);
  const round = Math.min(3, thick * 0.3); // small corners: smooth silhouette, no scalloped edge

  return (
    <View style={{ width, height, overflow: 'hidden' }} pointerEvents='none'>
      <View style={[styles.shadow, { left: mapX(0) - 24 * scale, width: 48 * scale, top: mapY(0) - 4, height: 8 }]} />
      {behind?.(ctx)}
      {projected.map((p, i) => {
        const tone = TONES[neutral ? 'fixed' : p.slice.key === null ? 'fixed' : shape.source[p.slice.key] === 'measured' ? 'measured' : 'estimated'];
        const w = Math.max(2, p.w * scale);
        const x = mapX(p.x) - w / 2;
        const y = mapY(p.y) - thick / 2;
        return (
          <View key={i} style={{ position: 'absolute', left: x, top: y, width: w, height: thick, borderRadius: round, backgroundColor: tone.base }}>
            <View style={{ position: 'absolute', left: w * 0.14, top: 0, width: w * 0.58, height: thick, borderRadius: round, backgroundColor: tone.light }} />
            <View style={{ position: 'absolute', left: w * 0.24, top: 0, width: w * 0.2, height: thick, borderRadius: round, backgroundColor: tone.shine }} />
          </View>
        );
      })}
      {overlay?.(ctx)}
    </View>
  );
}

export default memo(BodyFigure);

const styles = StyleSheet.create({
  shadow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(30,42,34,0.10)' },
});
