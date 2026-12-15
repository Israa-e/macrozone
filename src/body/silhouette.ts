/**
 * Smooth 2D silhouette of the body model: every body part becomes one closed, curved outline (an SVG path) instead of a
 * stack of rectangles. Pure maths, no React: the figure component only draws what this returns.
 */
import { PartId, Slice, projectSlice } from './avatar';

export type PartPath = { part: PartId; d: string; depth: number };

type Pt = { x: number; y: number };

const f = (n: number): string => (Math.round(n * 100) / 100).toString();

/** Closed Catmull-Rom spline through the points, written as cubic Bezier curves. */
function closedSpline(pts: Pt[]): string {
  const n = pts.length;
  if (n < 3) return '';
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d + 'Z';
}

/** Parts whose ends stay visible get a rounded end (a point beyond the last slice) instead of a flat cut. */
const ROUND_ENDS: Partial<Record<PartId, { top: boolean; bottom: boolean }>> = {
  armL: { top: true, bottom: false },
  armR: { top: true, bottom: false },
  handL: { top: false, bottom: true },
  handR: { top: false, bottom: true },
};

/** Drawing order when two parts are equally far from the viewer: legs, feet, torso, neck, head, arms, hands. */
const ORDER: PartId[] = ['legL', 'legR', 'footL', 'footR', 'torso', 'neck', 'head', 'armL', 'armR', 'handL', 'handR'];

/**
 * One closed outline per body part seen from `yaw`, already in screen pixels and sorted far -> near.
 * `mapX` / `mapY` turn centimetres (from the body axis / from the floor) into pixels; `scale` is pixels per centimetre.
 */
export function silhouettePaths(
  slices: Slice[],
  yaw: number,
  mapX: (cm: number) => number,
  mapY: (cm: number) => number,
  scale: number,
): PartPath[] {
  const byPart = new Map<PartId, Slice[]>();
  for (const s of slices) {
    const list = byPart.get(s.part);
    if (list) list.push(s);
    else byPart.set(s.part, [s]);
  }
  const out: (PartPath & { order: number })[] = [];
  for (const part of ORDER) {
    const rows = (byPart.get(part) ?? []).slice().sort((p, q) => q.y - p.y); // top -> bottom
    if (rows.length < 2) continue;
    const proj = rows.map((s) => projectSlice(s, yaw));
    const left: Pt[] = proj.map((p) => ({ x: mapX(p.x - p.w / 2), y: mapY(p.y) }));
    const right: Pt[] = proj.map((p) => ({ x: mapX(p.x + p.w / 2), y: mapY(p.y) }));
    const first = proj[0];
    const last = proj[proj.length - 1];
    const ends = ROUND_ENDS[part];
    // the cap sits half the slice width beyond the end, so the end is a half ellipse, not a flat cut
    const capTop = ends?.top ? { x: mapX(first.x), y: mapY(first.y) - (first.w / 2) * scale * 0.9 } : null;
    const capBottom = ends?.bottom ? { x: mapX(last.x), y: mapY(last.y) + (last.w / 2) * scale * 0.9 } : null;
    // down the left edge, under the bottom, up the right edge, over the top (closed)
    const line: Pt[] = [...left, ...(capBottom ? [capBottom] : []), ...right.slice().reverse(), ...(capTop ? [capTop] : [])];
    const d = closedSpline(line);
    const depth = proj.reduce((sum, p) => sum + p.depth, 0) / proj.length;
    out.push({ part, d, depth, order: ORDER.indexOf(part) });
  }
  // far -> near; parts at (almost) the same distance keep the fixed order above
  out.sort((p, q) => (Math.abs(p.depth - q.depth) < 0.75 ? p.order - q.order : p.depth - q.depth));
  return out.map(({ part, d, depth }) => ({ part, d, depth }));
}

/** Mixes a #rrggbb colour with white (amount > 0) or black (amount < 0). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
