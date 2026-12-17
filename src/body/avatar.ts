/**
 * The 3D body model: measurements -> approximate proportions -> a stack of elliptical cross-sections (slices)
 * -> an orthographic projection for any rotation angle. Pure maths, no React, no native 3D library.
 *
 * Rules: a missing measurement keeps the model's default proportion (never 0, never guessed from another area);
 * weight is never used to reshape the body; the result is an approximation, not a scan.
 * All lengths are centimetres.
 */
import { MEASURE_KEYS, MeasureKey, MeasureValues } from './measurements';

export type BodyModel = 'female' | 'male';
export type Source = 'measured' | 'default';

export const HEIGHT_LIMITS = { min: 100, max: 250 } as const;

/** Reference body for each model (circumferences, shoulder width and inseam in cm). Used only where the user gave no value. */
export const DEFAULTS: Record<BodyModel, { heightCm: number; c: Record<MeasureKey, number> }> = {
  female: { heightCm: 165, c: { neck: 32, chest: 90, shoulders: 38, waist: 74, hips: 98, armL: 28, armR: 28, thighL: 56, thighR: 56, calfL: 36, calfR: 36, inseam: 76 } },
  male: { heightCm: 178, c: { neck: 38, chest: 100, shoulders: 45, waist: 86, hips: 99, armL: 32, armR: 32, thighL: 58, thighR: 58, calfL: 38, calfR: 38, inseam: 82 } },
};

export type Shape = {
  model: BodyModel;
  heightCm: number;
  heightSource: Source;
  /** circumference per area */
  c: Record<MeasureKey, number>;
  source: Record<MeasureKey, Source>;
};

/** Builds the shape for a set of measurements. Areas without a value keep the default proportion. */
export function shapeFrom(model: BodyModel, values: MeasureValues, heightCm?: number | null): Shape {
  const d = DEFAULTS[model];
  const c = { ...d.c };
  const source = {} as Record<MeasureKey, Source>;
  for (const k of MEASURE_KEYS) {
    const v = values[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      c[k] = v;
      source[k] = 'measured';
    } else source[k] = 'default';
  }
  const okHeight = typeof heightCm === 'number' && Number.isFinite(heightCm) && heightCm >= HEIGHT_LIMITS.min && heightCm <= HEIGHT_LIMITS.max;
  return { model, heightCm: okHeight ? (heightCm as number) : d.heightCm, heightSource: okHeight ? 'measured' : 'default', c, source };
}

/** Linear blend between two shapes (t = 0..1) for smooth transitions. Sources follow the target. */
export function lerpShape(a: Shape, b: Shape, t: number): Shape {
  const m = (x: number, y: number) => x + (y - x) * t;
  const c = {} as Record<MeasureKey, number>;
  for (const k of MEASURE_KEYS) c[k] = m(a.c[k], b.c[k]);
  return { model: b.model, heightCm: m(a.heightCm, b.heightCm), heightSource: b.heightSource, c, source: b.source };
}

export const sameShape = (a: Shape, b: Shape): boolean =>
  a.model === b.model && a.heightCm === b.heightCm && MEASURE_KEYS.every((k) => a.c[k] === b.c[k] && a.source[k] === b.source[k]);

// ------------------------------------------------------------------ circumference -> ellipse
/** Perimeter of an ellipse with semi-axes (a, k*a) divided by a (Ramanujan's approximation). */
const perimeterFactor = (k: number): number => Math.PI * (3 * (1 + k) - Math.sqrt((3 + k) * (1 + 3 * k)));

/** Semi-axes (width a, depth b = k*a) of an ellipse with the given circumference. */
export function ellipseFromCircumference(c: number, k: number): { a: number; b: number } {
  const a = c / perimeterFactor(k);
  return { a, b: a * k };
}

/** Circumference of an ellipse with semi-axes a and b (inverse of the above; used by tests). */
export const circumferenceOf = (a: number, b: number): number => a * perimeterFactor(b / a);

const circleR = (c: number): number => c / (2 * Math.PI);

// ------------------------------------------------------------------ slices
export type PartId = 'torso' | 'neck' | 'head' | 'legL' | 'legR' | 'footL' | 'footR' | 'armL' | 'armR' | 'handL' | 'handR';

export type Slice = {
  part: PartId;
  /** measurement that shapes this slice; null for parts no measurement controls (head, hands, feet) */
  key: MeasureKey | null;
  y: number;
  cx: number;
  cz: number;
  /** semi-width (left-right) and semi-depth (front-back) */
  a: number;
  b: number;
};

type Ctl = { y: number; a: number; b: number; cx?: number; cz?: number; key: MeasureKey | null };

/**
 * Smooth interpolation through control points (ascending y). Every control point is itself a slice, so a measured
 * circumference is reproduced exactly at its landmark; between two points slices are spaced about `step` apart.
 * The slice count depends on the proportions of the body only (not on its height), so meshes can be morphed.
 */
function sample(part: PartId, ctl: Ctl[], step: number): Slice[] {
  const out: Slice[] = [];
  for (let j = 0; j < ctl.length - 1; j++) {
    const p = ctl[j];
    const q = ctl[j + 1];
    const n = Math.max(1, Math.ceil((q.y - p.y) / step - 1e-6));
    for (let i = j === 0 ? 0 : 1; i <= n; i++) {
      const u = i / n;
      const s = (1 - Math.cos(Math.PI * u)) / 2; // cosine ease: no kinks at the control points
      const mix = (x: number, z: number) => x + (z - x) * s;
      out.push({
        part,
        key: u < 0.5 ? p.key : q.key,
        y: p.y + (q.y - p.y) * u,
        cx: mix(p.cx ?? 0, q.cx ?? 0),
        cz: mix(p.cz ?? 0, q.cz ?? 0),
        a: Math.max(0.4, mix(p.a, q.a)),
        b: Math.max(0.4, mix(p.b, q.b)),
      });
    }
  }
  return out;
}

/** Heights of the landmarks as a fraction of body height (standard anthropometric proportions). */
export const LEVEL = {
  head: 1,
  chin: 0.87,
  shoulder: 0.82,
  chest: 0.72,
  ribLow: 0.685,
  waist: 0.62,
  hipBone: 0.56,
  hips: 0.5,
  crotch: 0.47,
  thigh: 0.385,
  knee: 0.285,
  calf: 0.19,
  ankle: 0.04,
  /** just above the sole: row 0 of the guide outline is a single point, 2 cm up is the foot */
  floor: 0.012,
  elbow: 0.63,
  armMid: 0.715,
  wrist: 0.485,
} as const;

export type Detail = 'high' | 'low';

const TORSO_K = { female: { chest: 0.74, waist: 0.78, hips: 0.8 }, male: { chest: 0.68, waist: 0.74, hips: 0.75 } } as const;

/** All slices of the body for a shape. `low` uses fewer, thicker slices (side-by-side comparison, weak devices). */
export function buildSlices(shape: Shape, detail: Detail = 'high'): Slice[] {
  const H = shape.heightCm;
  const y = (f: number) => f * H;
  const step = detail === 'high' ? H / 62 : H / 36;
  const k = TORSO_K[shape.model];
  const chest = ellipseFromCircumference(shape.c.chest, k.chest);
  const waist = ellipseFromCircumference(shape.c.waist, k.waist);
  const hips = ellipseFromCircumference(shape.c.hips, k.hips);
  const neck = circleR(shape.c.neck);
  // the shoulder width is its own measurement: it does not depend on the chest circumference
  const shoulderHalf = shape.c.shoulders / 2;

  const slices: Slice[] = [];

  // torso: crotch -> base of neck. Hip, waist and chest cross-sections sit exactly at their landmark heights.
  slices.push(
    ...sample('torso', [
      { y: y(0.4), a: hips.a * 0.5, b: hips.b * 0.35, cz: -1.2, key: 'hips' },
      { y: y(0.435), a: hips.a * 0.76, b: hips.b * 0.62, cz: -1.2, key: 'hips' },
      { y: y(LEVEL.crotch), a: hips.a * 0.9, b: hips.b * 0.88, cz: -1.2, key: 'hips' },
      { y: y(LEVEL.hips), a: hips.a, b: hips.b, cz: -1.2, key: 'hips' },
      { y: y(LEVEL.waist), a: waist.a, b: waist.b, key: 'waist' },
      { y: y(LEVEL.chest), a: chest.a, b: chest.b, cz: 0.8, key: 'chest' },
      { y: y(0.795), a: shoulderHalf * 0.98, b: chest.b * 0.82, cz: 0.2, key: 'shoulders' },
      { y: y(0.82), a: shoulderHalf * 0.7, b: chest.b * 0.62, cz: 0.4, key: 'shoulders' },
      { y: y(0.835), a: neck * 1.9, b: neck * 1.45, cz: 0.6, key: 'neck' },
      { y: y(0.855), a: neck * 1.05, b: neck * 1.05, cz: 0.8, key: 'neck' },
    ], step),
  );
  slices.push(...sample('neck', [{ y: y(0.83), a: neck * 1.1, b: neck * 1.1, cz: 0.6, key: 'neck' }, { y: y(0.835 + 0.04), a: neck, b: neck, cz: 0.8, key: 'neck' }, { y: y(0.885), a: neck * 0.98, b: neck * 0.98, cz: 1, key: 'neck' }], step));

  // head: ellipsoid
  const headC = y(0.935);
  const headHalf = y(0.065);
  const headA = y(0.052);
  const headB = y(0.062);
  const headN = detail === 'high' ? 9 : 5;
  for (let i = 0; i <= headN; i++) {
    // stop just short of the poles so the top and bottom slices are not hair-thin spikes
    const yy = headC - headHalf * 0.94 + (2 * headHalf * 0.94 * i) / headN;
    const e = Math.sqrt(Math.max(0, 1 - ((yy - headC) / headHalf) ** 2));
    slices.push({ part: 'head', key: null, y: yy, cx: 0, cz: 0.6, a: Math.max(0.5, headA * e), b: Math.max(0.5, headB * e) });
  }

  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? 1 : -1; // the person's left is on the viewer's right in the front view
    const thighK: MeasureKey = side === 'L' ? 'thighL' : 'thighR';
    const calfK: MeasureKey = side === 'L' ? 'calfL' : 'calfR';
    const armK: MeasureKey = side === 'L' ? 'armL' : 'armR';
    const thigh = circleR(shape.c[thighK]);
    const calf = circleR(shape.c[calfK]);
    const arm = circleR(shape.c[armK]);

    // leg
    const lx = sign * Math.max(hips.a * 0.5, thigh * 0.98, hips.a - thigh * 1.04); // outer leg edge meets the hip line
    slices.push(
      ...sample(`leg${side}`, [
        { y: y(LEVEL.ankle), a: calf * 0.5, b: calf * 0.5, cx: lx, key: calfK },
        { y: y(0.09), a: calf * 0.66, b: calf * 0.68, cx: lx, cz: -0.8, key: calfK },
        { y: y(LEVEL.calf), a: calf, b: calf, cx: lx, cz: -1, key: calfK },
        { y: y(LEVEL.knee), a: calf * 0.9, b: calf * 0.9, cx: lx, key: calfK },
        { y: y(LEVEL.thigh), a: thigh * 0.9, b: thigh * 0.92, cx: lx, key: thighK },
        { y: y(0.455), a: thigh, b: thigh, cx: lx, key: thighK },
        { y: y(LEVEL.crotch), a: thigh * 1.02, b: thigh * 1.0, cx: lx, key: thighK },
        { y: y(0.5), a: thigh * 0.98, b: thigh * 1.02, cx: lx, key: thighK },
        { y: y(0.535), a: thigh * 0.8, b: thigh * 0.85, cx: lx, key: thighK }, // tucked inside the hip: no corner at the top of the leg
      ], step),
    );
    // foot
    slices.push(
      ...sample(`foot${side}`, [
        { y: y(0.003), a: calf * 0.62, b: 11.5, cx: lx, cz: 6, key: null },
        { y: y(0.02), a: calf * 0.6, b: 9.5, cx: lx, cz: 5, key: null },
        { y: y(0.044), a: calf * 0.5, b: 6, cx: lx, cz: 2.5, key: null },
      ], step),
    );
    // arm: hangs slightly away from the body
    const sx = sign * (shoulderHalf - arm * 0.85);
    const ax = (f: number) => sx + sign * (y(LEVEL.shoulder) - y(f)) * 0.2;
    slices.push(
      ...sample(`arm${side}`, [
        { y: y(LEVEL.wrist), a: arm * 0.5, b: arm * 0.5, cx: ax(LEVEL.wrist), key: armK },
        { y: y(0.56), a: arm * 0.78, b: arm * 0.78, cx: ax(0.56), key: armK },
        { y: y(LEVEL.elbow), a: arm * 0.82, b: arm * 0.82, cx: ax(LEVEL.elbow), key: armK },
        { y: y(LEVEL.armMid), a: arm, b: arm, cx: ax(LEVEL.armMid), key: armK },
        { y: y(0.8), a: arm * 0.96, b: arm * 0.96, cx: ax(0.8), key: armK },
        { y: y(0.826), a: arm * 0.78, b: arm * 0.78, cx: ax(0.826), key: armK },
      ], step),
    );
    slices.push(
      ...sample(`hand${side}`, [
        { y: y(0.4), a: arm * 0.3, b: arm * 0.2, cx: ax(0.4) + sign * 0.6, key: null },
        { y: y(0.43), a: arm * 0.5, b: arm * 0.26, cx: ax(0.43) + sign * 0.4, key: null },
        { y: y(LEVEL.wrist), a: arm * 0.5, b: arm * 0.3, cx: ax(LEVEL.wrist), key: null },
      ], step),
    );
  }
  return slices;
}

// ------------------------------------------------------------------ camera / projection
export type Camera = { yaw: number; zoom: number };
export const ZOOM = { min: 0.6, max: 2.5 } as const;
export const VIEWS = { front: 0, side: 90, back: 180 } as const;
export type ViewName = keyof typeof VIEWS;
export const DEFAULT_CAMERA: Camera = { yaw: 0, zoom: 1 };

export const normalizeYaw = (deg: number): number => ((deg % 360) + 360) % 360;
export const clampZoom = (z: number): number => Math.min(ZOOM.max, Math.max(ZOOM.min, z));

/** Horizontal drag of `dx` pixels turns the body; a full-width swipe is about one turn. */
export const dragYaw = (yaw: number, dx: number, degPerPx = 0.7): number => normalizeYaw(yaw + dx * degPerPx);

/** Pinch: ratio of the current to the starting finger distance, applied to the starting zoom. */
export const pinchZoom = (startZoom: number, startDist: number, dist: number): number =>
  startDist > 0 && dist > 0 ? clampZoom(startZoom * (dist / startDist)) : startZoom;

/** Shortest signed turn (-180..180) from one angle to another, so a transition never spins the long way round. */
export const shortestTurn = (from: number, to: number): number => ((((to - from) % 360) + 540) % 360) - 180;

export const nearestView = (yaw: number): ViewName => {
  const y = normalizeYaw(yaw);
  return y < 45 || y >= 315 ? 'front' : y < 135 ? 'side' : y < 225 ? 'back' : 'side';
};

export type Projected = { slice: Slice; x: number; y: number; w: number; depth: number };

/**
 * Orthographic projection of a slice for a given yaw. A horizontal ellipse (semi-axes a, b) seen from angle yaw
 * has the screen half-width sqrt((a cos)^2 + (b sin)^2): the body is thinnest or widest from the right directions.
 * `x` and `y` are in cm relative to the body axis and the floor; `depth` orders the slices back-to-front.
 */
export function projectSlice(s: Slice, yawDeg: number): Projected {
  const r = (yawDeg * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return {
    slice: s,
    x: s.cx * cos + s.cz * sin,
    y: s.y,
    w: 2 * Math.sqrt((s.a * cos) ** 2 + (s.b * sin) ** 2),
    depth: -s.cx * sin + s.cz * cos,
  };
}

/** Slices projected and sorted far -> near (painter's algorithm). */
export function projectAll(slices: Slice[], yawDeg: number): Projected[] {
  return slices.map((s) => projectSlice(s, yawDeg)).sort((p, q) => p.depth - q.depth || p.y - q.y);
}

/** The slice of `part` closest to height `y` (cm). */
export function nearestSlice(slices: Slice[], part: PartId, y: number): Slice | null {
  let best: Slice | null = null;
  for (const s of slices) if (s.part === part && (!best || Math.abs(s.y - y) < Math.abs(best.y - y))) best = s;
  return best;
}
