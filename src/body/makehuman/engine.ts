/**
 * Realistic body engine: a MakeHuman base mesh (CC0) morphed by the measurements. The two meshes (female / male) are
 * generated offline by scripts/body/build.py and bundled as plain data, so nothing is downloaded and nothing leaves the
 * device. Each measurement becomes a morph weight through a calibration table (tape-measure circumference of the mesh
 * at weights -1, 0 and +1), so a measured circumference is reproduced by the mesh, not just suggested.
 *
 * A missing measurement keeps the model's default proportion; weight never reshapes the body (see `avatar.ts`).
 * Pure maths: no React, no native code.
 */
import type { BodyEngine, BodyMesh } from '../engine';
import { PROCEDURAL_CAPABILITIES } from '../engine';
import { DEFAULTS, Detail, Shape } from '../avatar';
import { MEASURE_KEYS, MeasureKey } from '../measurements';
import { FEMALE_DATA, FEMALE_META } from './female';
import { MALE_DATA, MALE_META } from './male';

type Meta = {
  readonly vertices: number;
  readonly triangles: number;
  readonly heightCm: number;
  readonly targets: readonly { readonly key: string; readonly dir: string; readonly n: number }[];
  readonly calib: Readonly<Record<string, readonly number[]>>;
  /** morph weights of the calibration points (-2..2) */
  readonly weights: readonly number[];
  /** mesh height at those weights of the inseam morph */
  readonly inseamHeights: readonly number[];
};

type Morph = { ids: Uint16Array; delta: Int16Array };
type Decoded = {
  meta: Meta;
  base: Float32Array;
  indices: Uint16Array;
  morphs: Record<string, { decr: Morph; incr: Morph }>;
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = (() => {
  const t = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

/** Base64 -> bytes (own decoder: no dependency on atob / Buffer being present). */
export function decodeBase64(s: string): Uint8Array {
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((s.length / 4) * 3 - pad);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = B64_INDEX[s.charCodeAt(i)];
    const b = B64_INDEX[s.charCodeAt(i + 1)];
    const c = B64_INDEX[s.charCodeAt(i + 2)];
    const d = B64_INDEX[s.charCodeAt(i + 3)];
    const n = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

const pad4 = (n: number) => (n + 3) & ~3;
const cache: Partial<Record<'female' | 'male', Decoded>> = {};

function decode(model: 'female' | 'male'): Decoded {
  const hit = cache[model];
  if (hit) return hit;
  const meta: Meta = model === 'female' ? FEMALE_META : MALE_META;
  const bytes = decodeBase64(model === 'female' ? FEMALE_DATA : MALE_DATA);
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  let at = 0;
  const base = new Float32Array(buf, at, meta.vertices * 3);
  at += base.byteLength;
  const indices = new Uint16Array(buf, at, meta.triangles * 3);
  at += pad4(indices.byteLength);
  const morphs: Decoded['morphs'] = {};
  for (const t of meta.targets) {
    const ids = new Uint16Array(buf, at, t.n);
    at += pad4(ids.byteLength);
    const delta = new Int16Array(buf, at, t.n * 3);
    at += pad4(delta.byteLength);
    (morphs[t.key] ||= {} as { decr: Morph; incr: Morph })[t.dir as 'decr' | 'incr'] = { ids, delta };
  }
  return (cache[model] = { meta, base, indices, morphs });
}

/** Largest morph weight used: the calibration table covers -2..+2 and the limb morphs scale the whole limb, so it stays natural. */
export const MAX_WEIGHT = 2;

const interp = (xs: readonly number[], ys: readonly number[], x: number): number => {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  for (let i = 0; i < n - 1; i++) {
    if (x <= xs[i + 1]) return ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / (xs[i + 1] - xs[i]);
  }
  return ys[n - 1];
};

/** The calibration table of an area, in cm (inseam: a fraction of body height). Shoulder width is matched relatively. */
function table(model: 'female' | 'male', key: MeasureKey): number[] {
  const t = [...decode(model).meta.calib[key]];
  if (key !== 'shoulders') return t;
  const shift = DEFAULTS[model].c.shoulders - t[2];
  return t.map((v) => v + shift);
}

/**
 * Morph weight that makes the mesh measure `value` at this area (piecewise linear through the calibration points,
 * clamped to the safe range). `value` is in cm, except for the inseam, which is a fraction of the body height.
 * Shoulder width is a joint distance on the mesh, so it is matched relatively to the model's default width.
 */
export function weightFor(model: 'female' | 'male', key: MeasureKey, value: number): number {
  const d = decode(model);
  const w = interp(table(model, key), d.meta.weights, value);
  return Number.isFinite(w) ? Math.max(-MAX_WEIGHT, Math.min(MAX_WEIGHT, w)) : 0;
}

/** Height of the unscaled mesh once the inseam morph is applied (the mesh is then scaled to the profile height). */
export function meshHeight(model: 'female' | 'male', inseamWeight: number): number {
  const d = decode(model);
  return interp(d.meta.weights, d.meta.inseamHeights, inseamWeight);
}

export const MORPH_TOPOLOGY = (model: 'female' | 'male') => `makehuman:${model}:${decode(model).meta.vertices}`;

/**
 * Morph weights for a shape, one per measurement key. An area without a measurement gets weight 0: the neutral body,
 * never a value guessed from another area. Returns the weights and the scale that brings the mesh to the profile height.
 */
export function weightsFor(shape: Shape): { weights: Record<MeasureKey, number>; scale: number } {
  const weights = {} as Record<MeasureKey, number>;
  const measured = (k: MeasureKey) => shape.source[k] === 'measured';
  weights.inseam = measured('inseam') ? weightFor(shape.model, 'inseam', shape.c.inseam / shape.heightCm) : 0;
  const scale = shape.heightCm / meshHeight(shape.model, weights.inseam);
  for (const k of MEASURE_KEYS) {
    if (k === 'inseam') continue;
    weights[k] = measured(k) ? weightFor(shape.model, k, shape.c[k] / scale) : 0;
  }
  return { weights, scale };
}

export function generateMakeHumanMesh(shape: Shape, _detail: Detail = 'high'): BodyMesh {
  const d = decode(shape.model);
  const { weights: w, scale: s } = weightsFor(shape);
  const pos = Float32Array.from(d.base);
  for (const key of MEASURE_KEYS) {
    const m = d.morphs[key];
    const wt = w[key];
    if (!m || wt === 0) continue;
    const { ids, delta } = wt > 0 ? m.incr : m.decr;
    const f = Math.abs(wt) / 100; // deltas are stored in 0.01 cm
    for (let i = 0; i < ids.length; i++) {
      const v = ids[i] * 3;
      pos[v] += delta[i * 3] * f;
      pos[v + 1] += delta[i * 3 + 1] * f;
      pos[v + 2] += delta[i * 3 + 2] * f;
    }
  }
  let floor = Infinity;
  for (let i = 1; i < pos.length; i += 3) if (pos[i] < floor) floor = pos[i];
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] *= s;
    pos[i + 1] = (pos[i + 1] - floor) * s; // feet on the floor
    pos[i + 2] *= s;
  }
  return { positions: pos, indices: Uint32Array.from(d.indices), topology: MORPH_TOPOLOGY(shape.model) };
}

export const makeHumanEngine: BodyEngine = {
  capabilities: { ...PROCEDURAL_CAPABILITIES, id: 'makehuman-morph', label: 'MakeHuman morph body (CC0 base mesh)', unsupported: ['weight', 'bodyFat', 'muscle'] },
  generate: generateMakeHumanMesh,
};
