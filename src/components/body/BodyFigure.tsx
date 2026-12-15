import { ReactNode, memo, useCallback, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Detail, Shape, Slice, buildSlices } from '@/body/avatar';
import { shade, silhouettePaths } from '@/body/silhouette';
import { figure } from '@/styles/global';

const TONES = { measured: figure.measured, estimated: figure.estimated, fixed: figure.fixed } as const;
export type FigureTone = keyof typeof TONES;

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
  /** body colour: one smooth tone for the whole figure */
  tone?: FigureTone;
  overlay?: (ctx: FigureContext) => ReactNode;
  behind?: (ctx: FigureContext) => ReactNode;
};

/**
 * Draws the body model as one smooth, single-colour mannequin, like a clothing-size avatar: every body part is a curved
 * outline as wide as the body is at that height when seen from `yaw`, so turning the figure really shows its front,
 * side and back. One soft gradient runs across the whole figure, so parts blend into a single body.
 */
function BodyFigure({ shape, yaw, zoom = 1, width, height, detail = 'high', fill = 0.92, tone = 'fixed', overlay, behind }: Props) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const slices = useMemo(() => buildSlices(shape, detail), [shape, detail]);
  const scale = ((height * fill) / shape.heightCm) * zoom;
  const heightCm = shape.heightCm;
  const mapX = useCallback((cm: number) => width / 2 + cm * scale, [width, scale]);
  const mapY = useCallback((cm: number) => height / 2 + (heightCm / 2 - cm) * scale, [height, heightCm, scale]);
  const ctx: FigureContext = { slices, yaw, scale, mapX, mapY, width, height };
  // the outlines only change with the body, the angle or the size: not on every unrelated render
  const paths = useMemo(() => silhouettePaths(slices, yaw, mapX, mapY, scale), [slices, yaw, mapX, mapY, scale]);
  const base = TONES[tone].base;
  const half = 28; // cm: the shading spans the widest the body gets (arms out), so it is the same on every part

  return (
    <View style={{ width, height, overflow: 'hidden' }} pointerEvents='none'>
      <View style={[styles.shadow, { left: mapX(0) - 24 * scale, width: 48 * scale, top: mapY(0) - 4, height: 8 }]} />
      {behind?.(ctx)}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gid} gradientUnits='userSpaceOnUse' x1={mapX(-half)} y1={0} x2={mapX(half)} y2={0}>
            <Stop offset='0' stopColor={shade(base, 0.22)} />
            <Stop offset='0.42' stopColor={shade(base, 0.06)} />
            <Stop offset='1' stopColor={shade(base, -0.22)} />
          </LinearGradient>
        </Defs>
        {paths.map((p) => (
          <Path key={p.part} d={p.d} fill={`url(#${gid})`} />
        ))}
      </Svg>
      {overlay?.(ctx)}
    </View>
  );
}

export default memo(BodyFigure);

const styles = StyleSheet.create({
  shadow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(30,42,34,0.10)' },
});
