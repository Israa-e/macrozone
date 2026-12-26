import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load, store } from './helpers.mjs';

const AS = await store();
const M = await load('body/measurements');
const A = await load('body/avatar');
const G = await load('body/guide');
const bodyStore = await load('storage/body');
const weights = await load('storage/weights');
const goalsStore = await load('storage/goals');
const i18n = await load('i18n/body');
const cat = await load('i18n/catalog');
/** Guide text by key, in a language. */
const tg = (lang, key) => cat.translateIn('guide', lang, key);

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const DAY = '2026-06-15';
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

beforeEach(() => AS.clear());

// ================================================================ measurement logic
test('valid values, including decimals and a decimal comma', () => {
  assert.deepEqual(M.validateMeasureText('waist', '74.5'), { ok: true, value: 74.5 });
  assert.deepEqual(M.validateMeasureText('waist', ' 74,5 '), { ok: true, value: 74.5 });
  assert.deepEqual(M.validateMeasureText('neck', '36'), { ok: true, value: 36 });
  assert.equal(M.validateMeasureText('waist', '74.456').value, 74.5);
});

test('empty, zero, negative, non-numeric and implausible values are rejected', () => {
  const err = (k, t) => M.validateMeasureText(k, t).error;
  assert.equal(err('waist', ''), 'required');
  assert.equal(err('waist', '   '), 'required');
  assert.equal(err('waist', '0'), 'positive');
  assert.equal(err('waist', '-5'), 'positive');
  assert.equal(err('waist', 'abc'), 'number');
  assert.equal(err('waist', '12abc'), 'number');
  assert.equal(err('waist', '1e3'), 'number');
  assert.equal(err('waist', 'NaN'), 'number');
  assert.equal(err('waist', '10'), 'range');
  assert.equal(err('waist', '900'), 'range');
  assert.equal(err('neck', '100'), 'range');
  assert.equal(err('armL', '5'), 'range');
  assert.equal(M.validateMeasureNumber('waist', NaN), 'number');
  assert.equal(M.validateMeasureNumber('waist', Infinity), 'number');
  assert.equal(M.validateMeasureNumber('waist', 80), null);
});

test('every one of the eleven areas has limits and a translated name', () => {
  assert.equal(M.MEASURE_KEYS.length, 12);
  for (const k of M.MEASURE_KEYS) {
    assert.ok(M.MEASURE_LIMITS[k].min > 0 && M.MEASURE_LIMITS[k].max > M.MEASURE_LIMITS[k].min);
    assert.ok(i18n.measureName('en', k) && /[؀-ۿ]/.test(i18n.measureName('ar', k)));
    for (const lang of ['fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) assert.ok(i18n.measureName(lang, k).trim(), `${lang} ${k}`);
  }
});

test('date validation: real dates only, never in the future', () => {
  assert.equal(M.validateDay('2026-06-15', NOW), null);
  assert.equal(M.validateDay('2026-06-16', NOW), 'future');
  assert.equal(M.validateDay('2026-02-30', NOW), 'invalid');
  assert.equal(M.validateDay('15/06/2026', NOW), 'invalid');
  assert.equal(M.validateDay('1800-01-01', NOW), 'old');
  assert.equal(M.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(M.daysBetween('2026-06-01', '2026-06-15'), 14);
});

test('add: optional areas, several sessions on the same date, nothing overwritten', async () => {
  const a = await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74.5 } }, NOW);
  const b = await bodyStore.addBodyRecord({ date: DAY, values: { waist: 75, hips: 99 } }, new Date(NOW.getTime() + 60_000));
  assert.equal(a.ok && b.ok, true);
  const all = await bodyStore.getBodyRecords();
  assert.equal(all.length, 2);
  assert.deepEqual(all.find((r) => r.id === a.record.id).values, { waist: 74.5 }, 'first session unchanged');
  assert.equal(all[0].id, b.record.id, 'same day: newest session first');
});

test('add refuses empty sessions, bad dates and invalid values; nothing is stored', async () => {
  assert.equal((await bodyStore.addBodyRecord({ date: DAY, values: {} }, NOW)).error, 'empty');
  assert.equal((await bodyStore.addBodyRecord({ date: DAY, values: { waist: 0 } }, NOW)).error, 'empty');
  assert.equal((await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74, hips: -3 } }, NOW)).error, 'empty');
  assert.equal((await bodyStore.addBodyRecord({ date: '2030-01-01', values: { waist: 74 } }, NOW)).error, 'date');
  assert.equal((await bodyStore.addBodyRecord({ date: 'nope', values: { waist: 74 } }, NOW)).error, 'date');
  assert.equal(await AS.getItem(bodyStore.BODY_KEY), null);
});

test('edit changes values and date only for that record; delete removes only it', async () => {
  const a = await bodyStore.addBodyRecord({ date: '2026-06-01', values: { waist: 80 } }, NOW);
  const b = await bodyStore.addBodyRecord({ date: '2026-06-10', values: { waist: 78, neck: 34 } }, NOW);
  const e = await bodyStore.updateBodyRecord(a.record.id, { date: '2026-05-30', values: { waist: 80.5, thighL: 55 }, thighLocation: '15 cm above the knee' }, NOW);
  assert.equal(e.ok, true);
  let all = await bodyStore.getBodyRecords();
  const edited = all.find((r) => r.id === a.record.id);
  assert.equal(edited.date, '2026-05-30');
  assert.deepEqual(edited.values, { waist: 80.5, thighL: 55 });
  assert.equal(edited.thighLocation, '15 cm above the knee');
  assert.equal(edited.createdAt, a.record.createdAt);
  assert.deepEqual(all.find((r) => r.id === b.record.id), b.record);
  assert.equal((await bodyStore.updateBodyRecord('nope', { date: DAY, values: { waist: 80 } }, NOW)).error, 'missing');
  assert.equal((await bodyStore.updateBodyRecord(b.record.id, { date: DAY, values: { waist: 5 } }, NOW)).error, 'empty');
  await bodyStore.deleteBodyRecord(a.record.id);
  all = await bodyStore.getBodyRecords();
  assert.deepEqual(all.map((r) => r.id), [b.record.id]);
});

test('double tap: concurrent saves never lose a record', async () => {
  await Promise.all([1, 2, 3, 4].map((i) => bodyStore.addBodyRecord({ date: DAY, values: { waist: 70 + i } }, NOW)));
  assert.equal((await bodyStore.getBodyRecords()).length, 4);
});

const rec = (id, date, values, created = `${date}T10:00:00.000Z`) => ({ id, date, values, createdAt: created, updatedAt: created });

test('latest / previous / difference / percentage; missing areas are never treated as zero', () => {
  const records = [rec('1', '2026-05-01', { waist: 80, hips: 100 }), rec('2', '2026-05-20', { hips: 101 }), rec('3', '2026-06-10', { waist: 78.5 })];
  const w = M.changeOf(records, 'waist');
  assert.equal(w.latest.value, 78.5);
  assert.equal(w.previous.value, 80, 'skips the session that has no waist');
  assert.equal(w.diffCm, -1.5);
  assert.equal(w.pct, -1.9);
  assert.equal(w.direction, 'down');
  const h = M.changeOf(records, 'hips');
  assert.equal(h.diffCm, 1);
  assert.equal(h.direction, 'up');
  const n = M.changeOf(records, 'neck');
  assert.deepEqual([n.latest, n.previous, n.diffCm, n.pct, n.direction], [null, null, null, null, null]);
  const single = M.changeOf([records[0]], 'waist');
  assert.equal(single.previous, null);
  assert.equal(single.diffCm, null);
  assert.equal(M.changeOf([rec('a', '2026-01-01', { waist: 80 }), rec('b', '2026-02-01', { waist: 80 })], 'waist').direction, 'same');
  assert.equal(M.latestDate(records), '2026-06-10');
  assert.deepEqual(M.completion(records), { done: 2, total: 12, missing: M.MEASURE_KEYS.filter((k) => k !== 'waist' && k !== 'hips') });
});

test('history filters: 7 days, 30 days, 3 months, 6 months, all time', () => {
  const day = (n) => M.addDays(M.toDay(NOW), -n);
  const records = [rec('a', day(3), { waist: 70 }), rec('b', day(20), { waist: 71 }), rec('c', day(80), { waist: 72 }), rec('d', day(170), { waist: 73 }), rec('e', day(400), { waist: 74 }), rec('f', M.addDays(M.toDay(NOW), 5), { waist: 99 })];
  const ids = (r) => M.filterRange(records, r, NOW).map((x) => x.id).sort().join('');
  assert.equal(ids('7'), 'a');
  assert.equal(ids('30'), 'ab');
  assert.equal(ids('90'), 'abc');
  assert.equal(ids('180'), 'abcd');
  assert.equal(ids('all'), 'abcde', 'future-dated records are never shown');
});

test('date-to-date comparison uses the newest value on or before each date; no value on a side means no difference', () => {
  const records = [rec('1', '2026-01-01', { waist: 90, neck: 38 }), rec('2', '2026-03-01', { waist: 86 }), rec('3', '2026-05-01', { waist: 84, hips: 100 })];
  const rows = M.compareSnapshots(M.snapshotAt(records, '2026-01-15'), M.snapshotAt(records, '2026-05-15'));
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.deepEqual([by.waist.from, by.waist.to, by.waist.diffCm, by.waist.direction], [90, 84, -6, 'down']);
  assert.deepEqual([by.neck.from, by.neck.to, by.neck.diffCm], [38, 38, 0], 'carried forward value, no change');
  assert.deepEqual([by.hips.from, by.hips.to, by.hips.diffCm], [null, 100, null], 'missing is not zero');
  assert.equal(by.calfL.diffCm, null);
  assert.equal(M.snapshotAt(records, '2025-12-31').waist, undefined);
  assert.equal(M.snapshotAt(records, '2026-03-01').waist.value, 86);
  assert.deepEqual(M.recordDays(records), ['2026-05-01', '2026-03-01', '2026-01-01']);
  assert.equal(M.formatCmDelta(2), '+2.0');
  assert.equal(M.formatCmDelta(-1.5), '-1.5');
});

// ================================================================ guide
test('every area has a guide, and every guide is complete in all nine languages', () => {
  assert.deepEqual([...G.GUIDE_IDS].sort(), ['arm', 'calf', 'chest', 'height', 'hips', 'inseam', 'neck', 'shoulders', 'thigh', 'waist', 'weight']);
  for (const k of M.MEASURE_KEYS) assert.ok(G.guideForKey(k), `no guide for ${k}`);
  const arabic = (s) => /[؀-ۿ]/.test(s);
  const all = (key, what) => {
    assert.ok(typeof key === 'string' && key.startsWith('guide.'), `${what}: not a guide key`);
    assert.ok(tg('en', key).trim().length > 3, `${what}: English missing`);
    assert.ok(arabic(tg('ar', key)), `${what}: Arabic missing`);
    for (const lang of ['fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) assert.ok(tg(lang, key).trim().length >= 2, `${what}: ${lang} missing`);
    assert.notEqual(tg('en', key), key, `${what}: key not in the catalog`);
  };
  for (const g of G.GUIDES) {
    all(g.name, `${g.id} name`);
    all(g.breathingNote, `${g.id} breathing`);
    all(g.placement, `${g.id} placement`);
    all(g.tip, `${g.id} tip`);
    assert.ok(G.BREATHING_LABEL[g.breathing]);
    for (const [name, list, min] of [['posture', g.posture, 1], ['steps', g.steps, 3], ['mistakes', g.mistakes, 2]]) {
      assert.ok(list.length >= min, `${g.id} ${name}`);
      list.forEach((l, i) => all(l, `${g.id} ${name}[${i}]`));
    }
    g.illustration.markers.forEach((m) => all(m.label, `${g.id} marker ${m.n}`));
    for (const x of g.extra ?? []) { all(x.title, `${g.id} extra`); x.items.forEach((l) => all(l, `${g.id} extra item`)); }
  }
  G.PREP.items.forEach((l) => all(l, 'prep'));
  Object.values(G.BREATHING_LABEL).forEach((l) => all(l, 'breathing label'));
});

test('guide sentences that quote a distance take it from the measurement system (15 cm = 6 in), not from the text', () => {
  for (const [key, cm] of Object.entries(G.GUIDE_DISTANCES_CM)) {
    for (const lang of ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) {
      const text = tg(lang, key);
      assert.match(text, /\{n\}/, `${lang} ${key} has {n}`);
      assert.match(text, /\{unit\}/, `${lang} ${key} has {unit}`);
      assert.doesNotMatch(text, /\b(15|20) ?(cm|سم)/, `${lang} ${key} still hard-codes centimetres`);
    }
    assert.ok(cm > 0);
  }
  assert.deepEqual(G.GUIDE_DISTANCES_CM, { 'guide.thigh.tip': 15, 'guide.inseam.posture.0': 20 });
});

test('guide content follows the required instructions', () => {
  const g = (id) => G.guideById(id);
  const en = (k) => tg('en', k);
  assert.equal(g('waist').breathing, 'exhale');
  assert.match(g('waist').steps.map(en).join(' '), /lowest rib/i);
  assert.match(g('waist').steps.map(en).join(' '), /halfway/i);
  assert.match(g('waist').mistakes.map(en).join(' '), /holding your breath/i);
  assert.match(en(g('chest').extra[0].items[0]), /same type of bra/i);
  assert.match(en(g('arm').tip), /separately/i);
  assert.deepEqual(g('arm').keys, ['armL', 'armR']);
  assert.deepEqual(g('thigh').keys, ['thighL', 'thighR']);
  assert.deepEqual(g('calf').keys, ['calfL', 'calfR']);
  assert.match(en(g('thigh').tip), /spot/i);
  assert.match(g('height').steps.map(en).join(' '), /flat object/i);
  assert.match(g('weight').steps.map(en).join(' '), /morning/i);
  assert.ok(G.GUIDES.every((x) => x.mistakes.length >= 2 && en(x.tip)));
});

test('illustrations place the tape where the guide says (checked against the body model)', () => {
  const shape = A.shapeFrom('female', {}, 170);
  const slices = A.buildSlices(shape);
  const H = shape.heightCm;
  const lvl = (s) => s.y / H;
  for (const g of G.GUIDES) {
    const il = g.illustration;
    assert.ok(il.views.length >= 1 && il.views.every((v) => v in A.VIEWS), `${g.id} views`);
    assert.ok(il.markers.length >= 1, `${g.id} markers`);
    if (il.kind === 'tape') {
      assert.ok(il.tape, `${g.id} has a tape`);
      const s = A.nearestSlice(slices, il.tape.part, il.tape.level * H);
      assert.ok(s, `${g.id}: tape part exists`);
      near(lvl(s), il.tape.level, 0.02, `${g.id} tape sits on the body part`);
    }
  }
  const tape = (id) => G.guideById(id).illustration.tape;
  // waist: halfway between the lowest rib and the top of the hip bone
  const wm = G.guideById('waist').illustration.markers;
  near(tape('waist').level, (wm[0].level + wm[1].level) / 2, 0.01, 'waist tape is the midpoint of rib and hip bone');
  assert.equal(wm[0].level > wm[1].level, true, 'rib above hip bone');
  // upper arm: halfway between shoulder tip and elbow
  const am = G.guideById('arm').illustration.markers;
  near(tape('arm').level, (am[0].level + am[1].level) / 2, 0.01, 'arm tape is the midpoint of shoulder and elbow');
  // thigh: halfway between hip crease and knee cap
  const tm = G.guideById('thigh').illustration.markers;
  near(tape('thigh').level, (tm[0].level + tm[1].level) / 2, 0.015, 'thigh tape is the midpoint of crease and knee cap');
  // hips: tape at the widest torso level below the waist
  const torso = slices.filter((s) => s.part === 'torso' && lvl(s) < A.LEVEL.waist);
  const widest = torso.reduce((m, s) => (s.a > m.a ? s : m));
  near(lvl(widest), tape('hips').level, 0.03, 'hips tape at the widest point of the hips');
  // calf: tape at the widest part of the lower leg
  const lower = slices.filter((s) => s.part === 'legR' && lvl(s) < A.LEVEL.knee);
  const calfW = lower.reduce((m, s) => (s.a > m.a ? s : m));
  near(lvl(calfW), tape('calf').level, 0.03, 'calf tape at the widest part of the calf');
  // chest: at the fullest part of the torso above the waist
  const upper = slices.filter((s) => s.part === 'torso' && lvl(s) > A.LEVEL.waist && lvl(s) < 0.78);
  near(lvl(upper.reduce((m, s) => (s.b > m.b ? s : m))), tape('chest').level, 0.04, 'chest tape at the fullest part of the chest');
  // neck: on the neck, above the shoulders
  assert.ok(tape('neck').level > A.LEVEL.shoulder && tape('neck').level < A.LEVEL.chin + 0.02);
  // views: chest is also shown from the back; waist and hips from the side
  assert.ok(G.guideById('chest').illustration.views.includes('back'));
  assert.ok(G.guideById('waist').illustration.views.includes('side'));
});

// ================================================================ 3D avatar
test('measurement -> proportion mapping: circumference of the slice equals the measured value', () => {
  const v = { chest: 102, shoulders: 41, waist: 81.5, hips: 104, neck: 36, armL: 31, armR: 29.5, thighL: 60, thighR: 58, calfL: 39, calfR: 37, inseam: 78 };
  const shape = A.shapeFrom('female', v, 172);
  const slices = A.buildSlices(shape);
  const at = (part, level) => A.nearestSlice(slices, part, level * shape.heightCm);
  const circ = (s) => A.circumferenceOf(s.a, s.b);
  near(circ(at('torso', A.LEVEL.waist)), 81.5, 1.2, 'waist');
  near(circ(at('torso', A.LEVEL.hips)), 104, 1.5, 'hips');
  near(circ(at('torso', A.LEVEL.chest)), 102, 1.5, 'chest');
  near(circ(at('armL', A.LEVEL.armMid)), 31, 0.8, 'left arm');
  near(circ(at('armR', A.LEVEL.armMid)), 29.5, 0.8, 'right arm');
  near(circ(at('legL', 0.455)), 60, 1.2, 'left thigh');
  near(circ(at('legR', 0.455)), 58, 1.2, 'right thigh');
  near(circ(at('legL', A.LEVEL.calf)), 39, 0.8, 'left calf');
  near(circ(at('legR', A.LEVEL.calf)), 37, 0.8, 'right calf');
  near(circ(at('neck', 0.875)), 36, 1.5, 'neck');
  assert.ok(Object.values(shape.source).every((s) => s === 'measured'));
  assert.equal(shape.heightCm, 172);
  assert.equal(shape.heightSource, 'measured');
});

test('missing measurements keep the default proportions and are labelled as estimated', () => {
  const none = A.shapeFrom('female', {}, null);
  assert.deepEqual(none.c, A.DEFAULTS.female.c);
  assert.equal(none.heightCm, A.DEFAULTS.female.heightCm);
  assert.ok(Object.values(none.source).every((s) => s === 'default'));
  const part = A.shapeFrom('female', { waist: 90 }, null);
  assert.equal(part.c.waist, 90);
  assert.equal(part.source.waist, 'measured');
  for (const k of M.MEASURE_KEYS.filter((x) => x !== 'waist')) {
    assert.equal(part.c[k], A.DEFAULTS.female.c[k], `${k} kept its default`);
    assert.equal(part.source[k], 'default');
  }
  // never invented: one arm does not fill in the other, zero / NaN / negative are ignored
  const arm = A.shapeFrom('male', { armL: 35 }, null);
  assert.equal(arm.c.armR, A.DEFAULTS.male.c.armR);
  const bad = A.shapeFrom('male', { waist: 0, hips: NaN, neck: -4 }, 400);
  assert.deepEqual(bad.c, A.DEFAULTS.male.c);
  assert.equal(bad.heightCm, A.DEFAULTS.male.heightCm, 'implausible height ignored');
  assert.notDeepEqual(A.DEFAULTS.male.c, A.DEFAULTS.female.c, 'two body models');
});

test('a changed measurement changes only the slices it controls', () => {
  const base = A.shapeFrom('female', { waist: 74, hips: 98 }, 165);
  const wider = A.shapeFrom('female', { waist: 90, hips: 98 }, 165);
  const a = A.buildSlices(base);
  const b = A.buildSlices(wider);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    if (a[i].key === 'waist' && a[i].part === 'torso' && Math.abs(a[i].y / 165 - A.LEVEL.waist) < 0.005) assert.ok(b[i].a > a[i].a + 1, 'waist slice is wider');
    if (a[i].part !== 'torso') assert.deepEqual(a[i], b[i], `${a[i].part} untouched`);
  }
  const wide = A.shapeFrom('female', { thighL: 70 }, 165);
  const c = A.buildSlices(wide);
  const d = A.buildSlices(A.shapeFrom('female', {}, 165));
  assert.ok(c.filter((s) => s.part === 'legL' && s.key === 'thighL').every((s, i) => s.a >= d.filter((x) => x.part === 'legL' && x.key === 'thighL')[i].a));
  assert.deepEqual(c.filter((s) => s.part === 'legR'), d.filter((s) => s.part === 'legR'), 'right leg untouched');
});

test('height scales the figure vertically; weight is not an input and never reshapes the body', () => {
  const tall = A.buildSlices(A.shapeFrom('male', {}, 200));
  const short = A.buildSlices(A.shapeFrom('male', {}, 150));
  assert.ok(Math.max(...tall.map((s) => s.y)) > Math.max(...short.map((s) => s.y)) * 1.25);
  assert.equal(A.shapeFrom.length <= 3, true, 'shapeFrom(model, values, height): no weight parameter');
  assert.deepEqual(A.shapeFrom('male', { waist: 90 }, 180), A.shapeFrom('male', { waist: 90 }, 180));
});

test('left is on the viewer\'s right in the front view; both sides are separate geometry', () => {
  const slices = A.buildSlices(A.shapeFrom('female', {}, 165));
  assert.ok(slices.filter((s) => s.part === 'armL').every((s) => s.cx > 0));
  assert.ok(slices.filter((s) => s.part === 'armR').every((s) => s.cx < 0));
  assert.ok(slices.filter((s) => s.part === 'legL').every((s) => s.cx > 0));
  const low = A.buildSlices(A.shapeFrom('female', {}, 165), 'low');
  assert.ok(low.length < slices.length * 0.75, 'low detail uses fewer slices');
});

test('projection: front shows the width, side shows the depth, back mirrors the front', () => {
  const s = { part: 'torso', key: 'waist', y: 100, cx: 0, cz: 0, a: 15, b: 10 };
  near(A.projectSlice(s, 0).w, 30, 1e-9);
  near(A.projectSlice(s, 90).w, 20, 1e-9);
  near(A.projectSlice(s, 180).w, 30, 1e-9);
  near(A.projectSlice(s, 45).w, 2 * Math.sqrt((15 * Math.SQRT1_2) ** 2 + (10 * Math.SQRT1_2) ** 2), 1e-9);
  const off = { ...s, cx: 20, cz: 0 };
  near(A.projectSlice(off, 0).x, 20, 1e-9);
  near(A.projectSlice(off, 180).x, -20, 1e-9, 'seen from behind the left side is on the left');
  near(A.projectSlice(off, 90).x, 0, 1e-9);
  assert.ok(A.projectSlice(off, 90).depth < 0 && A.projectSlice({ ...off, cx: -20 }, 90).depth > 0, 'depth orders near/far');
  const sorted = A.projectAll(A.buildSlices(A.shapeFrom('female', {}, 165)), 70);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1].depth <= sorted[i].depth + 1e-9, 'sorted back to front');
  // the figure is visibly different from the front and from the side
  const body = A.buildSlices(A.shapeFrom('female', {}, 165));
  const width = (yaw) => Math.max(...body.filter((x) => x.part === 'torso').map((x) => A.projectSlice(x, yaw).w));
  assert.ok(width(0) > width(90) * 1.15);
});

test('rotation: drag turns through 360 degrees and wraps; views are front, side and back', () => {
  assert.equal(A.dragYaw(0, 100, 0.5), 50);
  assert.equal(A.dragYaw(350, 40, 0.5), 10, 'wraps past 360');
  assert.equal(A.dragYaw(10, -40, 0.5), 350, 'wraps below 0');
  let yaw = 0;
  for (let i = 0; i < 12; i++) yaw = A.dragYaw(yaw, 30 / 0.7);
  near(yaw, 0, 1e-6, 'twelve 30-degree drags make a full turn');
  assert.deepEqual(A.VIEWS, { front: 0, side: 90, back: 180 });
  assert.equal(A.nearestView(10), 'front');
  assert.equal(A.nearestView(95), 'side');
  assert.equal(A.nearestView(185), 'back');
  assert.equal(A.nearestView(300), 'side');
  assert.equal(A.shortestTurn(350, 10), 20, 'a transition never spins the long way');
  assert.equal(A.shortestTurn(10, 350), -20);
  assert.equal(A.shortestTurn(0, 180) === 180 || A.shortestTurn(0, 180) === -180, true);
  assert.equal(A.normalizeYaw(-90), 270);
});

test('zoom: pinch scales by the finger distance ratio and stays within limits; reset values', () => {
  near(A.pinchZoom(1, 100, 200), 2, 1e-9);
  near(A.pinchZoom(1, 100, 50), 0.6, 1e-9, 'clamped at the minimum');
  assert.equal(A.pinchZoom(1, 100, 1000), A.ZOOM.max);
  assert.equal(A.pinchZoom(1.5, 0, 100), 1.5, 'no start distance: unchanged');
  assert.equal(A.clampZoom(0.1), A.ZOOM.min);
  assert.equal(A.clampZoom(9), A.ZOOM.max);
  assert.deepEqual(A.DEFAULT_CAMERA, { yaw: 0, zoom: 1 });
});

test('smooth transitions blend between two shapes', () => {
  const a = A.shapeFrom('female', { waist: 70 }, 165);
  const b = A.shapeFrom('female', { waist: 90 }, 165);
  assert.equal(A.lerpShape(a, b, 0).c.waist, 70);
  assert.equal(A.lerpShape(a, b, 1).c.waist, 90);
  near(A.lerpShape(a, b, 0.5).c.waist, 80, 1e-9);
  assert.equal(A.sameShape(a, A.shapeFrom('female', { waist: 70 }, 165)), true);
  assert.equal(A.sameShape(a, b), false);
});

test('the avatar follows added, edited and deleted measurements; dates compare', async () => {
  const shapeAt = async (day) => A.shapeFrom('female', Object.fromEntries(Object.entries(M.snapshotAt(await bodyStore.getBodyRecords(), day)).map(([k, v]) => [k, v.value])), 165);
  const first = await bodyStore.addBodyRecord({ date: '2026-03-01', values: { waist: 88 } }, NOW);
  assert.equal((await shapeAt('2026-06-15')).c.waist, 88);
  const second = await bodyStore.addBodyRecord({ date: '2026-06-01', values: { waist: 80 } }, NOW);
  assert.equal((await shapeAt('2026-06-15')).c.waist, 80, 'added');
  assert.equal((await shapeAt('2026-04-01')).c.waist, 88, 'comparison date: before the new record');
  await bodyStore.updateBodyRecord(second.record.id, { date: '2026-06-01', values: { waist: 79 } }, NOW);
  assert.equal((await shapeAt('2026-06-15')).c.waist, 79, 'edited');
  await bodyStore.deleteBodyRecord(second.record.id);
  assert.equal((await shapeAt('2026-06-15')).c.waist, 88, 'deleted: back to the older value');
  await bodyStore.deleteBodyRecord(first.record.id);
  const empty = await shapeAt('2026-06-15');
  assert.equal(empty.c.waist, A.DEFAULTS.female.c.waist, 'no data: default proportion');
  assert.equal(empty.source.waist, 'default');
});

// ================================================================ data integrity
const MEALS = JSON.stringify([{ id: '1', name: 'Oats', calories: 350, protein: 12, carbs: 60, fat: 7, createdAt: NOW.toISOString() }]);
const GOALS = JSON.stringify({ calories: 2100, protein: 140, carbs: 230, fat: 65 });
const PROFILE = JSON.stringify({ version: 1, sex: 'female', age: 30, heightCm: 165, activity: 'moderate', goal: 'maintain', calorieMode: 'auto', macroMode: 'auto', updatedAt: NOW.toISOString() });

test('body data persists across reads and uses only its own storage key', async () => {
  await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74.5, hips: 99 } }, NOW);
  const raw = JSON.parse(await AS.getItem('bodyMeasurements'));
  assert.equal(raw.version, 1);
  assert.equal(raw.records.length, 1);
  assert.deepEqual((await bodyStore.getBodyRecords())[0].values, { waist: 74.5, hips: 99 });
  assert.deepEqual(await AS.getAllKeys(), ['bodyMeasurements']);
});

test('meals, goals, profile and weight history stay byte-for-byte unchanged by body operations', async () => {
  await AS.setItem('meals', MEALS);
  await AS.setItem('goals', GOALS);
  await AS.setItem('profile', PROFILE);
  await weights.addWeight(70, NOW);
  await weights.addWeight(69.5, new Date(NOW.getTime() + 86400e3));
  const before = { meals: await AS.getItem('meals'), goals: await AS.getItem('goals'), profile: await AS.getItem('profile'), weights: await AS.getItem('weights') };
  const a = await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74.5 } }, NOW);
  await bodyStore.updateBodyRecord(a.record.id, { date: DAY, values: { waist: 75 } }, NOW);
  await bodyStore.addBodyRecord({ date: DAY, values: { neck: 34 } }, NOW);
  await bodyStore.deleteBodyRecord(a.record.id);
  await AS.setItem('bodyMeasurements', '{broken');
  await bodyStore.addBodyRecord({ date: DAY, values: { hips: 99 } }, NOW);
  for (const k of Object.keys(before)) assert.equal(await AS.getItem(k), before[k], `${k} unchanged`);
  assert.deepEqual(await goalsStore.getGoals(), JSON.parse(GOALS));
  assert.equal((await weights.getWeights()).length, 2);
});

test('corrupted data: unreadable JSON is backed up once and the app keeps working', async () => {
  await AS.setItem('bodyMeasurements', '{this is not json');
  assert.deepEqual(await bodyStore.getBodyRecords(), []);
  assert.equal(await bodyStore.bodyDataStatus(), 'damaged');
  const r = await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74 } }, NOW);
  assert.equal(r.ok, true);
  assert.equal(await AS.getItem(bodyStore.BODY_BACKUP_KEY), '{this is not json', 'original text kept');
  await AS.setItem('bodyMeasurements', '{broken again');
  await bodyStore.addBodyRecord({ date: DAY, values: { hips: 99 } }, NOW);
  assert.equal(await AS.getItem(bodyStore.BODY_BACKUP_KEY), '{this is not json', 'the first backup is never overwritten');
});

test('corrupted data: valid records survive next to broken ones', async () => {
  const good = { id: 'g1', date: '2026-05-01', values: { waist: 80 }, createdAt: '2026-05-01T10:00:00.000Z', updatedAt: '2026-05-01T10:00:00.000Z' };
  const bad = [{ id: 'b1', date: '2026-13-45', values: { waist: 80 }, createdAt: 'x', updatedAt: 'x' }, { id: 'b2', date: '2026-05-02', values: { waist: -5 }, createdAt: '2026-05-02T10:00:00.000Z', updatedAt: '2026-05-02T10:00:00.000Z' }, { id: 'b3', date: '2026-05-03', values: { toes: 9 }, createdAt: '2026-05-03T10:00:00.000Z', updatedAt: '2026-05-03T10:00:00.000Z' }, 7, null];
  await AS.setItem('bodyMeasurements', JSON.stringify({ version: 1, records: [good, ...bad] }));
  assert.deepEqual((await bodyStore.getBodyRecords()).map((r) => r.id), ['g1']);
  assert.equal(await bodyStore.bodyDataStatus(), 'damaged');
  await bodyStore.addBodyRecord({ date: DAY, values: { neck: 34 } }, NOW);
  assert.ok(await AS.getItem(bodyStore.BODY_BACKUP_KEY), 'broken entries are kept in the backup');
  assert.deepEqual((await bodyStore.getBodyRecords()).map((r) => r.id).includes('g1'), true);
});

test('migration: a bare array (version 0) is read and upgraded on the next write', async () => {
  const old = { id: 'o1', date: '2026-04-01', values: { waist: 82 }, createdAt: '2026-04-01T09:00:00.000Z', updatedAt: '2026-04-01T09:00:00.000Z' };
  await AS.setItem('bodyMeasurements', JSON.stringify([old]));
  assert.equal(await bodyStore.bodyDataStatus(), 'ok');
  assert.deepEqual(await bodyStore.getBodyRecords(), [old]);
  await bodyStore.addBodyRecord({ date: DAY, values: { hips: 99 } }, NOW);
  const raw = JSON.parse(await AS.getItem('bodyMeasurements'));
  assert.equal(raw.version, 1);
  assert.deepEqual(raw.records.map((r) => r.id).includes('o1'), true);
});

test('data written by a newer app version is never overwritten', async () => {
  const future = JSON.stringify({ version: 99, records: [], extra: 'x' });
  await AS.setItem('bodyMeasurements', future);
  assert.equal(await bodyStore.bodyDataStatus(), 'future');
  assert.equal((await bodyStore.addBodyRecord({ date: DAY, values: { waist: 74 } }, NOW)).error, 'storage');
  assert.equal(await AS.getItem('bodyMeasurements'), future);
});

// ================================================================ privacy
test('privacy: body code makes no network calls and never touches the AI / food / backend modules', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
  const files = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name))));
  for (const dir of ['body', 'components/body', 'app/body']) walk(path.join(root, dir));
  files.push(path.join(root, 'storage/body.ts'), path.join(root, 'hooks/useBody.ts'), path.join(root, 'i18n/body.ts'));
  assert.ok(files.length >= 15);
  const banned = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /https?:\/\//, /sendBeacon/, /@\/config\/api/, /@\/services\//, /@\/nutrition\//, /expo-web-browser/, /expo-image-picker/, /expo-notifications/, /analytics|telemetry|segment|amplitude|sentry/i, /gemini|usda/i];
  for (const f of files) {
    // generated binary data (base64) can contain any short word by chance; the file header and the generator are reviewed instead
    if (/body[\\/]makehuman[\\/](female|male)\.ts$/.test(f)) continue;
    const src = fs.readFileSync(f, 'utf8');
    for (const re of banned) assert.doesNotMatch(src, re, `${path.relative(root, f)} matches ${re}`);
  }
});

// ================================================================ translations
test('body strings: unit-aware messages take the unit as a variable, and read well in both languages', () => {
  assert.ok(i18n.BODY_KEYS.length > 120);
  assert.match(i18n.translateBody('en', 'err.range', { min: 40, max: 250, unit: 'cm' }), /40.*250 cm/);
  assert.match(i18n.translateBody('ar', 'err.range', { min: 40, max: 250, unit: 'سم' }), /40.*250 سم/);
  assert.equal(i18n.translateBody('en', 'hist.up', { n: '2.0 cm' }), 'Increased by 2.0 cm');
  assert.equal(i18n.translateBody('en', 'hist.down', { n: '1.5 cm' }), 'Decreased by 1.5 cm');
  assert.equal(i18n.translateBody('en', 'hist.same'), 'No change');
  assert.doesNotMatch(i18n.translateBody('en', 'hist.up', { n: 1 }) + i18n.translateBody('en', 'hist.down', { n: 1 }), /good|bad|better|worse|great|gain|loss/i, 'neutral wording');
  // the unit symbols exist in every language, the imperial and metric ones both
  for (const lang of ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) {
    for (const k of ['cm', 'in', 'ft', 'kg', 'lb', 'km', 'mi', 'degC', 'degF']) assert.ok(i18n.translateBody(lang, k).trim(), `${lang} ${k}`);
  }
});

test('validation error messages exist in both languages for every error code', () => {
  for (const code of ['required', 'number', 'positive', 'range']) {
    assert.ok(i18n.translateBody('ar', `err.${code}`, { min: 1, max: 2 }));
  }
  for (const k of ['err.dateInvalid', 'err.dateFuture', 'err.dateOld', 'err.save', 'session.nothing', 'session.enterValue']) {
    assert.match(i18n.translateBody('ar', k), /[؀-ۿ]/);
  }
});

test('guide geometry finds an outline for every tape and marker of every guide, model and view', async () => {
  const geo = await load('body/guideGeometry');
  for (const model of ['female', 'male']) {
    for (const g of G.GUIDES) {
      const il = g.illustration;
      if (il.kind !== 'tape') continue;
      for (const view of il.views) {
        const spots = [il.tape, ...il.markers].filter(Boolean);
        for (const s of spots) {
          const y = geo.levelCm(model, s.part, s.level);
          assert.ok(Number.isFinite(y), `${g.id} ${model} ${view}: level`);
          assert.ok(geo.outlineAt(model, view, s.part, y), `${g.id} ${model} ${view} ${s.part} level ${s.level} (${y.toFixed(1)} cm): no outline`);
        }
      }
    }
  }
});
