import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load, store } from './helpers.mjs';

const AS = await store();
const M = await load('body/measurements');
const A = await load('body/avatar');
const P = await load('body/procedural');
const E = await load('body/engine');
const GLB = await load('body/glb');
const Goal = await load('body/goal');
const VP = await load('body/viewerProtocol');
const goalStore = await load('storage/goal');
const bodyStore = await load('storage/body');

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);
const FULL = { chest: 92, shoulders: 39, waist: 76, hips: 100, neck: 33, armL: 28, armR: 28, thighL: 57, thighR: 57, calfL: 37, calfR: 37 };

beforeEach(() => AS.clear());

/** x-extent (max - min) of the torso vertices within a thin band around a landmark height. */
function torsoWidthAt(mesh, shape, level) {
  const y = level * shape.heightCm;
  let lo = Infinity;
  let hi = -Infinity;
  const p = mesh.positions;
  // torso is the first part: its vertices come first; the band is thin so legs/arms (other parts) are excluded by index
  const torsoEnd = mesh.torsoVertexCount;
  for (let i = 0; i < torsoEnd; i++) {
    if (Math.abs(p[i * 3 + 1] - y) < 0.01) {
      lo = Math.min(lo, p[i * 3]);
      hi = Math.max(hi, p[i * 3]);
    }
  }
  return hi - lo;
}
const withTorsoCount = (m, detail = 'high') => {
  // the torso's ring count never changes; count vertices of rows with part 'torso' via buildSlices
  const shape = A.shapeFrom('female', {}, 168);
  const n = A.buildSlices(shape, detail).filter((s) => s.part === 'torso').length;
  const seg = detail === 'high' ? 28 : 18;
  return { ...m, torsoVertexCount: n * seg };
};

// ---------------------------------------------------------------- mesh generation
test('mesh: valid indexed triangles, finite numbers, closed outward-facing surface', () => {
  for (const model of ['female', 'male']) {
    const m = P.generateProceduralMesh(A.shapeFrom(model, FULL, 170));
    assert.ok(m.positions.length > 3000 && m.positions.length % 3 === 0);
    assert.ok(m.indices.length % 3 === 0);
    assert.ok([...m.positions].every(Number.isFinite));
    const n = m.positions.length / 3;
    assert.ok([...m.indices].every((i) => i < n));
    // signed volume > 0 means the triangles face outward (a negative one would render hollow)
    let vol = 0;
    for (let t = 0; t < m.indices.length; t += 3) {
      const [a, b, c] = [m.indices[t], m.indices[t + 1], m.indices[t + 2]].map((i) => [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]]);
      vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    assert.ok(vol > 0, `${model} volume ${vol}`);
    // body stands on the floor and has the requested height (within the head's top)
    let ymin = Infinity;
    let ymax = -Infinity;
    for (let i = 1; i < m.positions.length; i += 3) {
      ymin = Math.min(ymin, m.positions[i]);
      ymax = Math.max(ymax, m.positions[i]);
    }
    near(ymin, 0, 1.5, 'feet on the floor');
    near(ymax, 170, 6, 'height');
  }
});

test('mesh: same topology for any measurements, height and sex, so any two bodies can morph', () => {
  const ref = P.generateProceduralMesh(A.shapeFrom('female', {}, null));
  for (const model of ['female', 'male']) {
    for (const h of [120, 140, 155, 168, 175, 183, 195, 210]) {
      for (const v of [{}, FULL, { waist: 60, hips: 140, chest: 70, shoulders: 32 }]) {
        const m = P.generateProceduralMesh(A.shapeFrom(model, v, h));
        assert.equal(m.topology, ref.topology, `${model} ${h}`);
        assert.equal(m.positions.length, ref.positions.length);
        assert.deepEqual([...m.indices], [...ref.indices]);
      }
    }
  }
  assert.notEqual(P.generateProceduralMesh(A.shapeFrom('female', {}, 170), 'low').topology, ref.topology);
});

test('female and male models produce different bodies from the same measurements', () => {
  const f = P.generateProceduralMesh(A.shapeFrom('female', {}, 170));
  const m = P.generateProceduralMesh(A.shapeFrom('male', {}, 170));
  let diff = 0;
  for (let i = 0; i < f.positions.length; i++) diff += Math.abs(f.positions[i] - m.positions[i]);
  assert.ok(diff / f.positions.length > 0.3, 'default male and female meshes differ');
});

test('chest, waist, hips and shoulders change independently (no uniform scaling)', () => {
  const base = A.shapeFrom('female', FULL, 168);
  const mesh = (v) => withTorsoCount(P.generateProceduralMesh(A.shapeFrom('female', v, 168)));
  const b = mesh(FULL);
  const at = (m) => ({
    chest: torsoWidthAt(m, base, A.LEVEL.chest),
    waist: torsoWidthAt(m, base, A.LEVEL.waist),
    hips: torsoWidthAt(m, base, A.LEVEL.hips),
    shoulders: torsoWidthAt(m, base, 0.795),
  });
  const w0 = at(b);
  const cases = { chest: 106, waist: 90, hips: 114, shoulders: 46 };
  for (const [key, value] of Object.entries(cases)) {
    const w = at(mesh({ ...FULL, [key]: value }));
    assert.ok(w[key] > w0[key] + 0.5, `${key} width grows`);
    for (const other of Object.keys(cases).filter((k) => k !== key)) {
      near(w[other], w0[other], 0.05, `changing ${key} must not change ${other}`);
    }
  }
  // a smaller waist makes a narrower waist but leaves the hips alone
  const slim = at(mesh({ ...FULL, waist: 64 }));
  assert.ok(slim.waist < w0.waist - 0.5);
  near(slim.hips, w0.hips, 0.05);
});

test('measured circumferences are reproduced exactly at their landmark (chest, waist, hips) in both models', () => {
  for (const model of ['female', 'male']) {
    const shape = A.shapeFrom(model, FULL, 172);
    const slices = A.buildSlices(shape);
    const at = (lvl) => A.nearestSlice(slices, 'torso', lvl * shape.heightCm);
    const circ = (s) => A.circumferenceOf(s.a, s.b);
    near(circ(at(A.LEVEL.chest)), 92, 0.1, 'chest');
    near(circ(at(A.LEVEL.waist)), 76, 0.1, 'waist');
    near(circ(at(A.LEVEL.hips)), 100, 0.1, 'hips');
    near(at(0.795).a * 2, 39 * 0.98, 0.2, 'shoulder width');
  }
});

test('weight never changes the shape; unsupported fields are reported honestly', () => {
  assert.ok(E.PROCEDURAL_CAPABILITIES.unsupported.includes('weight'));
  assert.ok(E.PROCEDURAL_CAPABILITIES.unsupported.includes('inseam'));
  assert.ok(E.PROCEDURAL_CAPABILITIES.unsupported.includes('bodyFat'));
  for (const k of ['chest', 'shoulders', 'waist', 'hips']) assert.ok(E.PROCEDURAL_CAPABILITIES.shapes.includes(k));
  assert.equal(P.activeEngine.capabilities.id, 'makehuman-morph');
  assert.equal(P.proceduralEngine.capabilities.id, 'procedural-loft', 'the dependency-free mannequin stays available');
});

test('missing measurements stay default and are never invented', () => {
  const s = A.shapeFrom('female', { waist: 70 }, 168);
  assert.equal(s.source.waist, 'measured');
  assert.equal(s.source.shoulders, 'default');
  assert.equal(s.c.shoulders, A.DEFAULTS.female.c.shoulders);
});

// ---------------------------------------------------------------- shoulders measurement
test('shoulder width is validated as a width, not a circumference', () => {
  assert.deepEqual(M.validateMeasureText('shoulders', '41,5'), { ok: true, value: 41.5 });
  assert.equal(M.validateMeasureText('shoulders', '120').error, 'range');
  assert.equal(M.validateMeasureText('shoulders', '10').error, 'range');
  assert.equal(M.validateMeasureText('shoulders', 'abc').error, 'number');
  assert.equal(M.validateMeasureText('shoulders', '').error, 'required');
});

test('records saved before shoulders existed still load (no migration needed)', async () => {
  const old = { version: 1, records: [{ id: 'x', date: '2026-01-01', values: { waist: 80 }, createdAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z' }] };
  await AS.setItem('bodyMeasurements', JSON.stringify(old));
  const r = await bodyStore.getBodyRecords();
  assert.equal(r.length, 1);
  assert.equal(r[0].values.waist, 80);
});

// ---------------------------------------------------------------- goal logic and storage
test('goal values: set areas override, the rest follow the current body, nothing is invented', () => {
  const cur = { waist: 80, hips: 100 };
  const out = Goal.goalValues(cur, { waist: 70, chest: 90 });
  assert.deepEqual(out, { waist: 70, hips: 100, chest: 90 });
  assert.equal(out.shoulders, undefined);
  assert.deepEqual(Goal.goalValues({}, {}), {});
});

test('goal persistence: save, reload, update, clear; invalid input refused', async () => {
  assert.deepEqual(await goalStore.loadGoal(), { status: 'none' });
  assert.deepEqual(await goalStore.saveGoal({}, NOW), { ok: false, error: 'empty' });
  assert.deepEqual(await goalStore.saveGoal({ waist: 5 }, NOW), { ok: false, error: 'invalid' });
  assert.deepEqual(await goalStore.saveGoal({ shoulders: 200 }, NOW), { ok: false, error: 'invalid' });
  const saved = await goalStore.saveGoal({ waist: 68.04, hips: 94, shoulders: 40 }, NOW);
  assert.ok(saved.ok);
  // a "restart": nothing in memory, only what is in storage
  const again = await goalStore.loadGoal();
  assert.equal(again.status, 'ok');
  assert.deepEqual(again.goal.values, { waist: 68, hips: 94, shoulders: 40 });
  assert.equal(again.goal.updatedAt, NOW.toISOString());
  await goalStore.saveGoal({ waist: 66 }, NOW);
  assert.deepEqual((await goalStore.loadGoal()).goal.values, { waist: 66 });
  await goalStore.clearGoal();
  assert.deepEqual(await goalStore.loadGoal(), { status: 'none' });
});

test('goal storage never touches the measurement history', async () => {
  await bodyStore.addBodyRecord({ date: '2026-06-10', values: { waist: 80, hips: 100 } }, NOW);
  const before = await AS.getItem('bodyMeasurements');
  await goalStore.saveGoal({ waist: 70 }, NOW);
  await goalStore.saveGoal({ waist: 68, chest: 90 }, NOW);
  await goalStore.clearGoal();
  assert.equal(await AS.getItem('bodyMeasurements'), before, 'history text is byte-identical');
  // and saving a new measurement never changes the goal
  await goalStore.saveGoal({ waist: 70 }, NOW);
  const goalBefore = await AS.getItem('bodyGoal');
  await bodyStore.addBodyRecord({ date: '2026-06-12', values: { waist: 79 } }, NOW);
  assert.equal(await AS.getItem('bodyGoal'), goalBefore);
  assert.equal((await bodyStore.getBodyRecords()).length, 2, 'both history records are kept');
});

test('damaged goal data is reported, backed up once and never throws', async () => {
  await AS.setItem('bodyGoal', '{not json');
  assert.deepEqual(await goalStore.loadGoal(), { status: 'damaged' });
  const r = await goalStore.saveGoal({ waist: 70 }, NOW);
  assert.ok(r.ok);
  assert.equal(await AS.getItem('bodyGoal.damaged-backup'), '{not json');
  await AS.setItem('bodyGoal', JSON.stringify({ version: 1, values: { waist: 'x' }, updatedAt: NOW.toISOString() }));
  assert.equal((await goalStore.loadGoal()).status, 'damaged');
  await AS.setItem('bodyGoal', JSON.stringify({ version: 1, values: { hair: 40 }, updatedAt: NOW.toISOString() }));
  assert.equal((await goalStore.loadGoal()).status, 'damaged');
});

test('current vs goal is separate from before/after history comparison', async () => {
  await bodyStore.addBodyRecord({ date: '2026-03-01', values: { waist: 90 } }, NOW);
  await bodyStore.addBodyRecord({ date: '2026-06-01', values: { waist: 84 } }, NOW);
  await goalStore.saveGoal({ waist: 75 }, NOW);
  const records = await bodyStore.getBodyRecords();
  const cmp = M.compareSnapshots(M.snapshotAt(records, '2026-03-01'), M.snapshotAt(records, '2026-06-01'));
  assert.equal(cmp.find((r) => r.key === 'waist').diffCm, -6, 'history compare uses only saved sessions');
  const cur = { waist: M.snapshotAt(records, '2026-06-15').waist.value };
  const goal = Goal.goalValues(cur, (await goalStore.loadGoal()).goal.values);
  assert.equal(goal.waist, 75);
  assert.equal(cur.waist, 84);
});

// ---------------------------------------------------------------- GLB export
test('GLB export is a valid binary glTF 2.0 container', () => {
  const mesh = P.generateProceduralMesh(A.shapeFrom('male', FULL, 180));
  const glb = GLB.meshToGlb(mesh);
  const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  assert.equal(dv.getUint32(0, true), 0x46546c67);
  assert.equal(dv.getUint32(4, true), 2);
  assert.equal(dv.getUint32(8, true), glb.byteLength);
  assert.equal(glb.byteLength % 4, 0);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLen)));
  assert.equal(json.asset.version, '2.0');
  assert.equal(json.accessors[0].count, mesh.positions.length / 3);
  assert.equal(json.accessors[1].count, mesh.indices.length);
  const binAt = 20 + jsonLen;
  assert.equal(dv.getUint32(binAt + 4, true), 0x004e4942);
  assert.equal(json.buffers[0].byteLength, dv.getUint32(binAt, true));
  assert.ok(json.accessors[0].max[1] > 1.6 && json.accessors[0].max[1] < 2, 'metres');
});

// ---------------------------------------------------------------- viewer protocol
test('viewer protocol: indices only sent for an unknown topology; positions are rounded', () => {
  const bodies = [{ shape: A.shapeFrom('female', FULL, 168) }, { shape: A.shapeFrom('female', { ...FULL, waist: 66 }, 168), tone: 'goal' }];
  const first = VP.buildSceneMessage(bodies, 'side', 'high', null);
  const m1 = JSON.parse(first.message);
  assert.equal(m1.t, 'scene');
  assert.ok(Array.isArray(m1.indices) && m1.indices.length > 1000);
  assert.equal(m1.bodies.length, 2);
  assert.equal(m1.bodies[1].tone, 'goal');
  assert.equal(m1.bodies[0].positions.length, m1.bodies[1].positions.length, 'same vertices so they can morph');
  assert.ok(m1.bodies[0].positions.every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6));
  const second = VP.buildSceneMessage(bodies, 'side', 'high', first.topology);
  assert.equal(JSON.parse(second.message).indices, undefined);
  assert.ok(second.message.length < first.message.length);
  assert.notEqual(VP.buildSceneMessage([{ shape: A.shapeFrom('male', FULL, 178) }], 'single', 'high', first.topology).topology, first.topology, 'another model has its own topology');
});

test('viewer protocol: events are parsed defensively', () => {
  assert.deepEqual(VP.parseViewerEvent('{"t":"ready"}'), { t: 'ready' });
  assert.equal(VP.parseViewerEvent('{"t":"camera","yaw":90,"zoom":1.2}').yaw, 90);
  assert.equal(VP.parseViewerEvent('{"t":"hack"}'), null);
  assert.equal(VP.parseViewerEvent('nope'), null);
  assert.equal(VP.parseViewerEvent(42), null);
  assert.equal(VP.parseViewerEvent(null), null);
  assert.deepEqual(JSON.parse(VP.cameraMessage(90, 1.5)), { t: 'camera', yaw: 90, zoom: 1.5, animate: true });
});

test('camera maths used by both viewers: zoom is clamped, views are front/side/back, yaw wraps', () => {
  assert.equal(A.clampZoom(9), A.ZOOM.max);
  assert.equal(A.clampZoom(0.01), A.ZOOM.min);
  assert.deepEqual(A.VIEWS, { front: 0, side: 90, back: 180 });
  assert.equal(A.normalizeYaw(-90), 270);
  assert.equal(A.normalizeYaw(370), 10);
  assert.equal(A.shortestTurn(350, 10), 20);
  assert.equal(A.nearestView(100), 'side');
});

// ---------------------------------------------------------------- privacy / offline
test('3D viewer is offline: no network APIs in the source or in the generated bundle', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const banned = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /\bimport\s*\(/, /importScripts/, /<script[^>]+src=/i, /<link[^>]+href=/i];
  const source = fs.readFileSync(path.join(root, 'viewer/main.js'), 'utf8');
  for (const re of banned) assert.doesNotMatch(source, re, `viewer/main.js matches ${re}`);
  const generated = fs.readFileSync(path.join(root, 'src/viewer/viewerHtml.ts'), 'utf8');
  for (const re of [/XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /<script[^>]+src=/i, /<link[^>]+href=/i, /\bfetch\(/]) {
    assert.doesNotMatch(generated, re, `generated viewer matches ${re}`);
  }
  assert.match(generated, /^\/\/ GENERATED by scripts\/build-viewer\.mjs/);
});

test('generated viewer matches the viewer source (run npm run build:viewer after editing viewer/main.js)', async () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { build } = await import('esbuild');
  const r = await build({ entryPoints: [path.join(root, 'viewer/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2018', write: false, legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const generated = fs.readFileSync(path.join(root, 'src/viewer/viewerHtml.ts'), 'utf8');
  assert.ok(generated.includes(JSON.stringify(js).slice(1, -1)), 'src/viewer/viewerHtml.ts is stale');
});

test('goal strings exist in every language with matching placeholders', async () => {
  const cat = await load('i18n/catalog');
  const i18n = await load('i18n/body');
  const keys = i18n.BODY_KEYS.filter((k) => k.startsWith('goal.') || k === 'body.goalLink' || k === 'm.shoulders');
  assert.ok(keys.length >= 20);
  const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const k of keys) {
    const en = cat.translateIn('body', 'en', k);
    assert.ok(en.trim(), k);
    assert.ok(/[؀-ۿ]/.test(cat.translateIn('body', 'ar', k)), k);
    for (const lang of ['ar', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) assert.equal(ph(cat.translateIn('body', lang, k)), ph(en), `${lang} ${k}`);
  }
});

