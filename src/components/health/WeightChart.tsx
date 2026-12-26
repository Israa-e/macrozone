import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { WeightEntry } from '@/health/weight';
import { colors, spacing, typography } from '@/styles/global';

type Props = {
  /** Oldest first. */
  entries: WeightEntry[];
  height?: number;
  /** Spoken description for screen readers. */
  summary: string;
  formatDay: (iso: string) => string;
  /** Draws a dashed goal line with its label when the goal sits inside (or near) the plotted range. */
  goal?: { kg: number; label: string };
  /** How the two axis values are written (unit and language aware). Defaults to one decimal. */
  formatValue?: (value: number) => string;
};

const GUTTER = 44; // room for the value labels, so they can never cover a data point
const PAD = { left: GUTTER, right: 14, top: 16, bottom: 10 };
const MAX_POINTS = 90;

/** Keeps the first and last measurement and thins the middle so very long histories stay light. */
const thin = (e: WeightEntry[]): WeightEntry[] => {
  if (e.length <= MAX_POINTS) return e;
  const out: WeightEntry[] = [];
  for (let i = 0; i < MAX_POINTS; i++) out.push(e[Math.round((i * (e.length - 1)) / (MAX_POINTS - 1))]);
  return out;
};

type Pt = { x: number; y: number };

/** Catmull-Rom spline converted to cubic Béziers: a smooth line through every point. */
const smooth = (p: Pt[]): string => {
  if (p.length === 0) return '';
  let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
};

/**
 * A smooth area line chart drawn with react-native-svg. Time always runs left to right, also in Arabic: that is how
 * charts are read in both languages, so the chart keeps its direction while the text around it mirrors.
 */
export default function WeightChart({ entries, height = 190, summary, formatDay, goal, formatValue }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const pts = thin(entries);

  const kgs = pts.map((p) => p.kg);
  let min = Math.min(...kgs);
  let max = Math.max(...kgs);
  // The goal line only joins the scale when it is close to the data, so a far-away goal never flattens the curve.
  const span = Math.max(max - min, 1);
  const goalNear = goal !== undefined && goal.kg >= min - span && goal.kg <= max + span;
  if (goalNear && goal) {
    min = Math.min(min, goal.kg);
    max = Math.max(max, goal.kg);
  }
  if (max - min < 1) {
    min -= 0.5;
    max += 0.5;
  }
  const t0 = new Date(pts[0].at).getTime();
  const t1 = new Date(pts[pts.length - 1].at).getTime();
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const pos: Pt[] = pts.map((p) => ({
    x: PAD.left + (t1 === t0 ? innerW / 2 : ((new Date(p.at).getTime() - t0) / (t1 - t0)) * innerW),
    y: PAD.top + (1 - (p.kg - min) / (max - min)) * innerH,
  }));
  const line = smooth(pos);
  const last = pos[pos.length - 1];
  const base = PAD.top + innerH;
  const area = pos.length > 1 ? `${line} L${last.x.toFixed(1)} ${base} L${pos[0].x.toFixed(1)} ${base} Z` : '';
  const goalY = goalNear && goal ? PAD.top + (1 - (goal.kg - min) / (max - min)) * innerH : null;
  // Several weigh-ins on the same day would print the same label twice: show it once.
  const firstDay = formatDay(pts[0].at);
  const lastDay = formatDay(pts[pts.length - 1].at);
  const dotR = pts.length > 40 ? 0 : pts.length > 20 ? 3 : 4.5;

  return (
    <View accessible accessibilityRole='image' accessibilityLabel={summary} >
      <View style={{ height }} onLayout={onLayout}>
        {width > 0 && (
          <View style={styles.layer}>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id='wcArea' x1='0' y1='0' x2='0' y2='1'>
                  <Stop offset='0' stopColor={colors.primaryBright} stopOpacity={0.35} />
                  <Stop offset='1' stopColor={colors.primaryBright} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              {[0, 0.5, 1].map((f) => (
                <Line key={f} x1={PAD.left} x2={width - PAD.right} y1={PAD.top + f * innerH} y2={PAD.top + f * innerH} stroke={colors.border} strokeWidth={1} strokeDasharray='4 6' />
              ))}
              {goalY !== null && <Line x1={PAD.left} x2={width - PAD.right} y1={goalY} y2={goalY} stroke={colors.primaryBright} strokeWidth={1.5} strokeDasharray='5 5' />}
              {area !== '' && <Path d={area} fill='url(#wcArea)' />}
              <Path d={line} stroke={colors.primary} strokeWidth={3.5} strokeLinecap='round' strokeLinejoin='round' fill='none' />
              <G>
                {dotR > 0 &&
                  pos.slice(0, -1).map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={dotR} fill={colors.surface} stroke={colors.primaryBright} strokeWidth={2.5} />)}
                <Circle cx={last.x} cy={last.y} r={9} fill={colors.mint} opacity={0.35} />
                <Circle cx={last.x} cy={last.y} r={5.5} fill={colors.mint} stroke={colors.surface} strokeWidth={2.5} />
              </G>
            </Svg>
          </View>
        )}
        <Text style={[typography.caption, styles.axis, { top: PAD.top - 10 }]}>{(formatValue ?? ((v: number) => v.toFixed(1)))(max)}</Text>
        <Text style={[typography.caption, styles.axis, { top: PAD.top + innerH - 10 }]}>{(formatValue ?? ((v: number) => v.toFixed(1)))(min)}</Text>
        {goalY !== null && goal && (
          <View style={[styles.goalTag, { top: Math.min(goalY + 4, height - 28), right: PAD.right }]} pointerEvents='none'>
            <Text style={styles.goalText}>{goal.label}</Text>
          </View>
        )}
      </View>
      <View style={[styles.dates, { paddingLeft: PAD.left - 8 }, firstDay === lastDay && { justifyContent: 'flex-end' }]}>
        {firstDay !== lastDay && <Text style={typography.caption}>{firstDay}</Text>}
        <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>{lastDay}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Out of flow, so the drawing can never widen the container it is measured from.
  layer: { position: 'absolute', left: 0, top: 0 },
  axis: { position: 'absolute', left: 0, width: GUTTER - 8, textAlign: 'right', fontVariant: ['tabular-nums'] },
  goalTag: { position: 'absolute', backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  goalText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs, paddingRight: 4 },
});
