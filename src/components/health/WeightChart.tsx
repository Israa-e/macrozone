import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { WeightEntry } from '@/health/weight';
import { colors, spacing, typography } from '@/styles/global';

type Props = {
  /** Oldest first. */
  entries: WeightEntry[];
  height?: number;
  /** Spoken description for screen readers. */
  summary: string;
  formatDay: (iso: string) => string;
};

const GUTTER = 44; // room for the kg labels, so they can never cover a data point
const PAD = { left: GUTTER, right: 12, top: 14, bottom: 8 };
const MAX_POINTS = 90;

/** Keeps the first and last measurement and thins the middle so very long histories stay light. */
const thin = (e: WeightEntry[]): WeightEntry[] => {
  if (e.length <= MAX_POINTS) return e;
  const out: WeightEntry[] = [];
  for (let i = 0; i < MAX_POINTS; i++) out.push(e[Math.round((i * (e.length - 1)) / (MAX_POINTS - 1))]);
  return out;
};

/** A small line chart built from plain Views, so it needs no native chart library. */
export default function WeightChart({ entries, height = 180, summary, formatDay }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const pts = thin(entries);

  const kgs = pts.map((p) => p.kg);
  let min = Math.min(...kgs);
  let max = Math.max(...kgs);
  if (max - min < 1) {
    min -= 0.5;
    max += 0.5;
  }
  const t0 = new Date(pts[0].at).getTime();
  const t1 = new Date(pts[pts.length - 1].at).getTime();
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const pos = pts.map((p) => ({
    x: PAD.left + (t1 === t0 ? innerW / 2 : ((new Date(p.at).getTime() - t0) / (t1 - t0)) * innerW),
    y: PAD.top + (1 - (p.kg - min) / (max - min)) * innerH,
  }));

  return (
    <View accessible accessibilityRole='image' accessibilityLabel={summary}>
      <View style={{ height }} onLayout={onLayout}>
        {width > 0 && (
          <>
            {[0, 0.5, 1].map((f) => (
              <View key={f} style={[styles.grid, { top: PAD.top + f * innerH }]} />
            ))}
            {pos.slice(1).map((p, i) => {
              const a = pos[i];
              const dx = p.x - a.x;
              const dy = p.y - a.y;
              return (
                <View
                  key={i}
                  style={[
                    styles.segment,
                    { left: a.x, top: a.y - 1, width: Math.hypot(dx, dy), transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] },
                  ]}
                />
              );
            })}
            {pos.map((p, i) => {
              const last = i === pos.length - 1;
              const size = last ? 12 : pts.length > 40 ? 4 : 8;
              return <View key={i} style={[styles.dot, last && styles.lastDot, { left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, borderRadius: size / 2 }]} />;
            })}
          </>
        )}
        <Text style={[typography.caption, styles.axis, { top: PAD.top - 9 }]}>{max.toFixed(1)}</Text>
        <Text style={[typography.caption, styles.axis, { top: PAD.top + innerH - 9 }]}>{min.toFixed(1)}</Text>
      </View>
      <View style={[styles.dates, { paddingLeft: PAD.left - 8 }]}>
        <Text style={typography.caption}>{formatDay(pts[0].at)}</Text>
        <Text style={typography.caption}>{formatDay(pts[pts.length - 1].at)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { position: 'absolute', left: PAD.left, right: PAD.right, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  segment: { position: 'absolute', height: 2, backgroundColor: colors.sage, transformOrigin: 'left center' },
  dot: { position: 'absolute', backgroundColor: colors.primary, borderWidth: 1.5, borderColor: colors.surface },
  lastDot: { backgroundColor: colors.sand },
  axis: { position: 'absolute', left: 0, width: GUTTER - 6, textAlign: 'right', fontVariant: ['tabular-nums'] },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs, paddingRight: 4 },
});
