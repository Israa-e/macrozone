import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { load, store } from './helpers.mjs';

const U = await load('body/units');
const M = await load('body/measurements');
const E = await load('health/entry');
const F = await load('i18n/format');
const SU = await load('storage/units');
const SL = await load('storage/language');
const AS = await store();

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

beforeEach(() => AS.clear());

// ================================================================ conversions
test('units: inches and pounds convert exactly and round-trip', () => {
  near(U.toCm(1, 'in'), 2.54, 1e-12);
  near(U.toCm(30, 'in'), 76.2, 1e-9);
  near(U.fromCm(76.2, 'in'), 30, 1e-9);
  near(U.toKg(150, 'lb'), 68.0388555, 1e-6);
  near(U.fromKg(68, 'lb'), 149.914, 1e-3);
  for (const v of [12, 34.5, 99.9]) near(U.fromCm(U.toCm(v, 'in'), 'in'), v, 1e-9);
  for (const v of [30, 68.5, 150, 399.9]) near(U.fromKg(U.toKg(v, 'lb'), 'lb'), v, 1e-9);
  assert.equal(U.toCm(50, 'cm'), 50);
  assert.equal(U.toKg(70, 'kg'), 70);
  assert.equal(U.lenText(76.2, 'in'), '30.0');
  assert.equal(U.weightText(68.0388555, 'lb'), '150.0');
});

test('units: the constants are the exact international definitions', () => {
  assert.equal(U.CM_PER_IN, 2.54);
  assert.equal(U.KG_PER_LB, 0.45359237);
  assert.equal(U.KM_PER_MI, 1.609344);
  assert.equal(U.IN_PER_FT, 12);
});

test('units: distance and temperature (for the system, even though no screen shows them yet)', () => {
  near(U.toKm(1, 'mi'), 1.609344, 1e-12);
  near(U.fromKm(10, 'mi'), 6.2137119, 1e-6);
  near(U.fromKm(U.toKm(26.2, 'mi'), 'mi'), 26.2, 1e-9);
  assert.equal(U.toKm(5, 'km'), 5);
  assert.equal(U.fromCelsius(0, 'f'), 32);
  assert.equal(U.fromCelsius(100, 'f'), 212);
  near(U.fromCelsius(37, 'f'), 98.6, 1e-9);
  assert.equal(U.fromCelsius(-40, 'f'), -40);
  near(U.toCelsius(98.6, 'f'), 37, 1e-9);
  near(U.toCelsius(U.fromCelsius(21.5, 'f'), 'f'), 21.5, 1e-9);
  assert.equal(U.toCelsius(20, 'c'), 20);
});

test('system -> units: metric is kg/cm/km/°C, imperial is lb/in/mi/°F', () => {
  assert.deepEqual(U.unitsFor('metric'), { system: 'metric', length: 'cm', weight: 'kg', distance: 'km', temperature: 'c' });
  assert.deepEqual(U.unitsFor('imperial'), { system: 'imperial', length: 'in', weight: 'lb', distance: 'mi', temperature: 'f' });
  assert.deepEqual(U.DEFAULT_UNITS, U.unitsFor('metric'));
  assert.deepEqual([...U.MEASUREMENT_SYSTEMS], ['metric', 'imperial']);
  assert.equal(U.isMeasurementSystem('imperial'), true);
  for (const bad of ['', 'Metric', 'us', null, undefined, 1]) assert.equal(U.isMeasurementSystem(bad), false);
});

// ================================================================ feet + inches
test('height: feet and inches, with the carry (5 ft 11.6 in is 6 ft 0 in, never 5 ft 12 in)', () => {
  assert.deepEqual(U.cmToFeetInches(170), { ft: 5, inch: 7 });
  assert.deepEqual(U.cmToFeetInches(182.88), { ft: 6, inch: 0 });
  assert.deepEqual(U.cmToFeetInches(152.4), { ft: 5, inch: 0 });
  assert.deepEqual(U.cmToFeetInches(180.3), { ft: 5, inch: 11 }, '70.98 in rounds to 71 in');
  assert.deepEqual(U.cmToFeetInches(182.5), { ft: 6, inch: 0 }, '71.85 in rounds to 72 in: carries');
  assert.deepEqual(U.cmToFeetInches(182.5, 1), { ft: 5, inch: 11.9 });
  assert.deepEqual(U.cmToFeetInches(182.85, 1), { ft: 6, inch: 0 }, '71.99 in rounds up to 72.0: carries');
  for (let cm = 100; cm <= 230; cm += 0.7) {
    const { ft, inch } = U.cmToFeetInches(cm, 1);
    assert.ok(inch >= 0 && inch < 12, `${cm}: ${ft}'${inch}`);
  }
  near(U.feetInchesToCm(5, 7), 170.18, 1e-9);
  near(U.feetInchesToCm(6, 0), 182.88, 1e-9);
  near(U.feetInchesToCm(0, 30), 76.2, 1e-9);
});

test('height: typing ft + in is read to centimetres, validated, and inches >= 12 are refused', () => {
  near(E.readHeight('ftin', '', '5', '7').cm, 170.18, 1e-9);
  assert.equal(E.readHeight('ftin', '', '5', '').cm, 152.4, 'inches may be left empty');
  assert.equal(E.readHeight('ftin', '', '5', '12').error, 'inches');
  assert.equal(E.readHeight('ftin', '', '', '7').error, 'required');
  assert.equal(E.readHeight('ftin', '', '1', '0').error, 'range', '30 cm is not a height');
  assert.equal(E.readHeight('cm', '175', '', '').cm, 175);
  assert.equal(E.readHeight('ftin', '', '٥', '٧').cm.toFixed(2), '170.18', 'Arabic-Indic digits');
});

// ================================================================ rounding
test('roundTo: no floating-point noise', () => {
  assert.equal(U.roundTo(1.005, 2), 1.01);
  assert.equal(U.roundTo(2.675, 2), 2.68);
  assert.equal(U.roundTo(0.1 + 0.2, 1), 0.3);
  assert.equal(U.roundTo(72.54, 1), 72.5);
  assert.equal(U.roundTo(72.55, 1), 72.6);
  assert.equal(U.roundTo(-1.25, 1), -1.2);
  assert.equal(U.roundTo(5, 0), 5);
});

test('storing: weight typed in lb keeps 2 decimals of kg, so it never drifts when shown again', () => {
  for (let lb = 66; lb <= 400; lb += 0.5) {
    const kg = U.kgFromTyped(lb, 'lb');
    assert.equal(kg, Math.round(kg * 100) / 100, `${lb} lb stored with more than 2 decimals`);
    assert.equal(U.weightText(kg, 'lb'), lb.toFixed(1), `${lb} lb came back as ${U.weightText(kg, 'lb')}`);
  }
  assert.equal(U.kgFromTyped(72.5, 'kg'), 72.5, 'metric keeps exactly what was typed');
  assert.equal(U.kgFromTyped(160, 'lb'), 72.57);
});

test('no repeated conversion: showing a stored value and storing it again is stable, in either unit', () => {
  // A stored value is shown in the unit, "re-saved" untouched through the same text, many times.
  let kg = 72.57;
  for (let i = 0; i < 25; i++) kg = U.kgFromTyped(Number(U.weightText(kg, 'lb')), 'lb');
  assert.equal(kg, 72.57);
  let cm = 74.9;
  for (let i = 0; i < 25; i++) cm = M.roundCm(U.toCm(Number(U.lenText(cm, 'in')), 'in'));
  near(cm, 74.9, 0.1, 'a length shown in inches and saved back 25 times moves by less than a rounding step');
  // The screens go further: a field left as shown keeps the stored value exactly. A metric round trip is the identity.
  for (const v of [74.9, 100, 33.3]) assert.equal(Number(U.lenText(v, 'cm')), v);
  for (const v of [68.5, 70, 123.4]) assert.equal(Number(U.weightText(v, 'kg')), v);
});

test('typed values are converted when the unit changes, and non-numbers are left alone', () => {
  assert.equal(U.convertTyped('76,2', 'cm', 'in'), '30.0');
  assert.equal(U.convertTyped('30', 'in', 'cm'), '76.2');
  assert.equal(U.convertTyped('', 'cm', 'in'), '');
  assert.equal(U.convertTyped('abc', 'cm', 'in'), 'abc');
  assert.equal(U.convertTyped('30', 'in', 'in'), '30');
  assert.equal(U.convertTypedWeight('150', 'lb', 'kg'), '68.0');
  assert.equal(U.limitText(40, 'in'), '16');
});

// ================================================================ measurements typed in any system/language
test('units: measurements typed in inches are validated and stored in centimetres', () => {
  assert.deepEqual(M.validateMeasureText('waist', '30', 'in'), { ok: true, value: 76.2 });
  assert.deepEqual(M.validateMeasureText('waist', '29,5', 'in'), { ok: true, value: 74.9 });
  assert.deepEqual(M.validateMeasureText('waist', '76.2'), { ok: true, value: 76.2 });
  assert.equal(M.validateMeasureText('waist', '10', 'in').error, 'range', '25 cm is not a waist');
  assert.equal(M.validateMeasureText('waist', '10').error, 'range');
  assert.equal(M.validateMeasureText('waist', '110', 'in').error, 'range', '279 cm is not a waist');
});

test('measurements can be typed with the digits and decimal separator of any language', () => {
  assert.deepEqual(M.validateMeasureText('waist', '٧٤٫٥'), { ok: true, value: 74.5 }, 'Arabic');
  assert.deepEqual(M.validateMeasureText('waist', '۷۴٫۵'), { ok: true, value: 74.5 }, 'Urdu');
  assert.deepEqual(M.validateMeasureText('waist', '७४.५'), { ok: true, value: 74.5 }, 'Hindi');
  assert.deepEqual(M.validateMeasureText('waist', '74,5'), { ok: true, value: 74.5 }, 'French/German');
  assert.equal(M.validateMeasureText('waist', 'abc').error, 'number');
  assert.equal(M.validateMeasureText('waist', '').error, 'required');
});

test('inseam: a length, validated like the other areas, in cm or inches', () => {
  assert.ok(M.MEASURE_KEYS.includes('inseam'));
  assert.deepEqual(M.validateMeasureText('inseam', '81'), { ok: true, value: 81 });
  assert.deepEqual(M.validateMeasureText('inseam', '32', 'in'), { ok: true, value: 81.3 });
  assert.equal(M.validateMeasureText('inseam', '20').error, 'range');
  assert.equal(M.validateMeasureText('inseam', '200').error, 'range');
});

// ================================================================ weight
test('weight: typed in lb or kg, read to kg and validated against the same limits', () => {
  near(E.readWeight('lb', '150').kg, 68.0388555, 1e-6);
  assert.equal(E.readWeight('kg', '70').kg, 70);
  assert.equal(E.readWeight('lb', '10').error, 'range');
  assert.equal(E.readWeight('lb', '').error, 'required');
  assert.deepEqual(E.weightLimitsLb(), { min: 67, max: 661 });
  near(E.readWeight('lb', '٧٠٫٥').kg, 70.5 * U.KG_PER_LB, 1e-9);
});

// ================================================================ formatting by unit and language
test('formatting: a stored value shown in the system and language, without unnecessary decimals', () => {
  const show = (cm, u, lang, d = 1) => F.formatFixed(U.fromCm(cm, u), lang, d);
  assert.equal(show(74.9, 'cm', 'en'), '74.9');
  assert.equal(show(74.9, 'in', 'en'), '29.5');
  assert.equal(show(74.9, 'in', 'fr'), '29,5');
  assert.equal(show(74.9, 'in', 'de'), '29,5');
  assert.equal(F.formatTrim(U.fromKg(70, 'lb'), 'en', 1), '154.3');
  assert.equal(F.formatTrim(70, 'en', 1), '70', 'a whole number has no ".0"');
  assert.equal(F.formatTrim(U.fromKg(45.359237, 'lb'), 'en', 1), '100', '100 lb is not "100.0"');
  assert.equal(F.formatSigned(U.fromKg(-0.45, 'lb'), 'en'), '-1.0');
  assert.equal(F.formatFixed(2.2, 'tr', 1), '2,2');
});

// ================================================================ persistence
test('persistence: the chosen system is saved and read back', async () => {
  assert.equal(await SU.loadSystem(), 'metric', 'metric when nothing is saved');
  await SU.saveSystem('imperial');
  assert.equal(await AS.getItem(SU.SYSTEM_KEY), 'imperial');
  assert.equal(await SU.loadSystem(), 'imperial');
  await SU.saveSystem('metric');
  assert.equal(await SU.loadSystem(), 'metric');
});

test('persistence: a corrupt saved system reads as metric, never throws', async () => {
  for (const bad of ['', 'Imperial', '{"system":"imperial"}', 'null', '5']) {
    await AS.setItem(SU.SYSTEM_KEY, bad);
    assert.equal(await SU.loadSystem(), 'metric', bad);
  }
});

test('persistence: the two older per-page switches migrate to one system (imperial if lb or in was chosen)', async () => {
  assert.equal(SU.systemFromLegacy({ length: 'cm', weight: 'kg' }), 'metric');
  assert.equal(SU.systemFromLegacy({ length: 'cm', weight: 'lb' }), 'imperial');
  assert.equal(SU.systemFromLegacy({ length: 'in', weight: 'kg' }), 'imperial');
  assert.equal(SU.systemFromLegacy({ length: 'in', weight: 'lb' }), 'imperial');
  assert.equal(SU.systemFromLegacy(null), 'metric');
  assert.equal(SU.systemFromLegacy('x'), 'metric');
  await AS.setItem(SU.LEGACY_UNITS_KEY, JSON.stringify({ length: 'in', weight: 'lb' }));
  assert.equal(await SU.loadSystem(), 'imperial');
  await AS.setItem(SU.LEGACY_UNITS_KEY, 'not json');
  assert.equal(await SU.loadSystem(), 'metric', 'a broken legacy value does not crash');
  // an explicit new choice beats the legacy value
  await AS.setItem(SU.LEGACY_UNITS_KEY, JSON.stringify({ length: 'in', weight: 'lb' }));
  await SU.saveSystem('metric');
  assert.equal(await SU.loadSystem(), 'metric');
});

test('persistence: changing the system never touches stored measurements (they stay in cm and kg)', async () => {
  const bodyStore = await load('storage/body');
  const weights = await load('storage/weights');
  const body = await bodyStore.addBodyRecord({ date: '2026-06-15', values: { waist: 74.9, hips: 99 } });
  assert.equal(body.ok, true);
  const w = await weights.addWeight(72.57);
  assert.equal(w.ok, true);
  const snapshot = async () => JSON.stringify([await AS.getItem(bodyStore.BODY_KEY), await AS.getItem('weights')]);
  const before = await snapshot();
  assert.ok(before.length > 20);
  await SU.saveSystem('imperial');
  await SU.saveSystem('metric');
  await SU.saveSystem('imperial');
  assert.equal(await snapshot(), before);
  const recs = await bodyStore.getBodyRecords();
  assert.equal(recs[0].values.waist, 74.9);
  assert.equal(U.lenText(recs[0].values.waist, 'in'), '29.5');
  assert.equal((await weights.getWeights())[0].kg, 72.57);
});

test('persistence: the language is saved, read back, and a bad stored value is ignored', async () => {
  assert.equal(await SL.loadLang(), null, 'nothing saved');
  for (const lang of ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur']) {
    await SL.saveLang(lang);
    assert.equal(await AS.getItem(SL.LANG_KEY), lang);
    assert.equal(await SL.loadLang(), lang);
  }
  assert.equal(SL.LANG_KEY, 'scanLang', 'same key as the old English/Arabic switch: an earlier choice survives the update');
  for (const bad of ['', 'xx', 'EN', 'en-US', '{"a":1}']) {
    await AS.setItem(SL.LANG_KEY, bad);
    assert.equal(await SL.loadLang(), null, bad);
  }
});

test('persistence: language and system are independent, and neither is reset by the other', async () => {
  await SL.saveLang('ur');
  await SU.saveSystem('imperial');
  await SU.saveSystem('metric');
  assert.equal(await SL.loadLang(), 'ur');
  await SL.saveLang('de');
  assert.equal(await SU.loadSystem(), 'metric');
});
