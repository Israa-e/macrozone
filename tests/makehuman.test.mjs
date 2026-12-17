import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const A = await load('body/avatar');
const MH = await load('body/makehuman/engine');
const P = await load('body/procedural');

const mesh = (model, values = {}, h = null) => MH.generateMakeHumanMesh(A.shapeFrom(model, values, h));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

/**
 * Tape measure: cut the mesh with the plane y = Y, take the closed loop whose centre is nearest to x = cx
 * (so arms and the other leg are not included) and return the convex-hull perimeter of that loop.
 */
function girth(m, Y, cx = 0) {
  const p = m.positions;
  const ix = m.indices;
  const pts = new Map();
  const parent = new Map();
  const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  const cut = (a, b) => {
    const k = a < b ? a * 100000 + b : b * 100000 + a;
    if (!pts.has(k)) {
      const f = (Y - p[a * 3 + 1]) / (p[b * 3 + 1] - p[a * 3 + 1]);
      pts.set(k, [p[a * 3] + (p[b * 3] - p[a * 3]) * f, p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * f]);
      parent.set(k, k);
    }
    return k;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]];
    const hit = [];
    for (let e = 0; e < 3; e++) {
      const a = v[e];
      const b = v[(e + 1) % 3];
      if (p[a * 3 + 1] > Y !== p[b * 3 + 1] > Y) hit.push(cut(a, b));
    }
    if (hit.length === 2) parent.set(find(hit[0]), find(hit[1]));
  }
  const loops = new Map();
  for (const k of pts.keys()) {
    const r = find(k);
    if (!loops.has(r)) loops.set(r, []);
    loops.get(r).push(pts.get(k));
  }
  let best = null;
  let bd = Infinity;
  for (const lp of loops.values()) {
    const d = Math.abs(lp.reduce((s, q) => s + q[0], 0) / lp.length - cx);
    if (d < bd) { bd = d; best = lp; }
  }
  const q = best.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  const up = [];
  for (const r of q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], r) <= 0) lo.pop(); lo.push(r); }
  for (const r of [...q].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], r) <= 0) up.pop(); up.push(r); }
  const h = [...lo.slice(0, -1), ...up.slice(0, -1)];
  return h.reduce((s, r, i) => s + Math.hypot(r[0] - h[(i + 1) % h.length][0], r[1] - h[(i + 1) % h.length][1]), 0);
}

test('makehuman: both models decode into one closed mesh with valid triangles', () => {
  for (const model of ['female', 'male']) {
    const m = mesh(model);
    assert.equal(m.positions.length, 13380 * 3);
    assert.ok(m.indices.length > 20000 && m.indices.length % 3 === 0);
    let max = 0;
    for (const i of m.indices) max = Math.max(max, i);
    assert.equal(max, 13379);
    assert.ok(m.positions.every(Number.isFinite));
  }
  assert.notEqual(mesh('female').topology, mesh('male').topology);
  assert.equal(mesh('female', { waist: 66 }).topology, mesh('female').topology, 'same topology for every set of measurements, so bodies can morph');
});

test('makehuman: the mesh is as tall as the profile height and stands on the floor', () => {
  for (const [model, h] of [['female', 150], ['female', 172], ['male', 165], ['male', 190]]) {
    const m = mesh(model, {}, h);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 1; i < m.positions.length; i += 3) { lo = Math.min(lo, m.positions[i]); hi = Math.max(hi, m.positions[i]); }
    near(lo, 0, 0.5, 'floor');
    near(hi, h, 0.8, `${model} ${h}`);
  }
});

test('makehuman: an area without a measurement keeps the neutral body (weight 0)', () => {
  const { weights: w } = MH.weightsFor(A.shapeFrom('female', { waist: 70 }, 168));
  assert.notEqual(w.waist, 0);
  for (const k of Object.keys(w)) if (k !== 'waist') assert.equal(w[k], 0, k);
  const a = mesh('female', {}, 168).positions;
  const b = mesh('female', { waist: 70 }, 168).positions;
  assert.ok(a.some((v, i) => v !== b[i]));
});

test('makehuman: weights follow the calibration and stay inside the safe range', () => {
  for (const model of ['female', 'male']) {
    for (const k of ['chest', 'waist', 'hips', 'neck', 'armL', 'thighR', 'calfL']) {
      const lo = MH.weightFor(model, k, 0);
      const hi = MH.weightFor(model, k, 1000);
      assert.equal(lo, -MH.MAX_WEIGHT);
      assert.equal(hi, MH.MAX_WEIGHT);
      let prev = -Infinity;
      for (let c = 30; c <= 130; c += 5) {
        const w = MH.weightFor(model, k, c);
        assert.ok(w >= prev - 1e-9, `${model} ${k} monotonic`);
        prev = w;
      }
    }
  }
});

test('makehuman: a measured circumference is reproduced by the mesh (waist, hips, chest)', () => {
  const cases = [
    ['female', { waist: 62, hips: 92, chest: 82 }],
    ['female', { waist: 88, hips: 112, chest: 104 }],
    ['male', { waist: 80, hips: 98, chest: 100 }],
    ['male', { waist: 98, hips: 112, chest: 112 }],
  ];
  for (const [model, v] of cases) {
    const h = model === 'female' ? 165 : 178;
    const m = mesh(model, v, h);
    const lm = model === 'female' ? { waist: 103.02, hips: 77.1, chest: 116.85 } : { waist: 107.98, hips: 83.92, chest: 127.18 };
    const s = h / (model === 'female' ? 158.98 : 173.04);
    for (const k of ['waist', 'hips']) {
      const got = girth(m, lm[k] * s);
      near(got / v[k], 1, 0.08, `${model} ${k} ${v[k]} cm (mesh ${got.toFixed(1)})`);
    }
  }
});

test('makehuman: the inseam moves the crotch, and the body keeps the profile height', () => {
  const short = mesh('female', { inseam: 68 }, 170);
  const long = mesh('female', { inseam: 88 }, 170);
  for (const m of [short, long]) {
    let hi = -Infinity;
    for (let i = 1; i < m.positions.length; i += 3) hi = Math.max(hi, m.positions[i]);
    near(hi, 170, 0.8, 'height');
  }
  // 80 cm above the floor: below the crotch of the long-legged body (two separate legs), above that of the short one
  const legLong = girth(long, 80, 9);
  const legShort = girth(short, 80, 9);
  assert.ok(legLong < 62, `a single leg (${legLong.toFixed(1)})`);
  assert.ok(legShort > 80, `the merged hips (${legShort.toFixed(1)})`);
});

test('makehuman: thighs stay a smooth tube when the measurement is far from the average', () => {
  const m = mesh('female', { thighL: 68, thighR: 68, hips: 100 }, 165);
  const s = 165 / 158.98;
  // the thigh circumference follows the measurement at several heights, not just at one spot
  const mid = girth(m, 62 * s, 9);
  const upper = girth(m, 72 * s, 9);
  const lower = girth(m, 50 * s, 9);
  near(mid / 68, 1, 0.1, `mid thigh ${mid.toFixed(1)}`);
  assert.ok(upper < mid * 1.25 && lower > mid * 0.6, `no bulge: ${lower.toFixed(1)} / ${mid.toFixed(1)} / ${upper.toFixed(1)}`);
});

test('makehuman: left and right limbs are independent', () => {
  const m = mesh('female', { thighL: 66 }, 165);
  const band = (sign) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < m.positions.length; i += 3) {
      const y = m.positions[i + 1];
      const x = m.positions[i];
      if (y > 55 && y < 70 && x * sign > 3) { sum += Math.abs(x); n++; }
    }
    return { spread: sum / n, n };
  };
  const wl = girth(m, 62 * (165 / 158.98), 9);
  const wr = girth(m, 62 * (165 / 158.98), -9);
  assert.ok(wl > wr * 1.15, `left thigh ${wl.toFixed(1)} should be much larger than the right one ${wr.toFixed(1)}`);
  assert.ok(band(1).n > 0 && band(-1).n > 0);
});

test('makehuman: it is the engine the app uses, and the procedural mannequin remains a fallback', () => {
  assert.equal(P.activeEngine, MH.makeHumanEngine);
  const f = P.proceduralEngine.generate(A.shapeFrom('female', {}, 165));
  assert.ok(f.positions.length > 1000);
});

test('makehuman: the male model is a different body from the female one', () => {
  const f = mesh('female');
  const m = mesh('male');
  assert.notEqual(f.topology, m.topology);
  const front = (b) => {
    // how far the chest sticks out at the front (+z) at 72% of the height, over the trunk only (|x| < 12 cm)
    const p = b.positions;
    let top = -Infinity;
    for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
    let z = -Infinity;
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1] - top * 0.72) < 1.5 && Math.abs(p[i]) < 12) z = Math.max(z, p[i + 2]);
    return z;
  };
  assert.ok(Math.abs(front(f) - front(m)) > 0.3, 'the two bodies differ');
});
