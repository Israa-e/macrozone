import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const U = await load('body/units');
const M = await load('body/measurements');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

test('units: inches and pounds convert exactly and round-trip', () => {
  near(U.toCm(1, 'in'), 2.54, 1e-12);
  near(U.toCm(30, 'in'), 76.2, 1e-9);
  near(U.fromCm(76.2, 'in'), 30, 1e-9);
  near(U.toKg(150, 'lb'), 68.0388555, 1e-6);
  near(U.fromKg(68, 'lb'), 149.914, 1e-3);
  for (const v of [12, 34.5, 99.9]) near(U.fromCm(U.toCm(v, 'in'), 'in'), v, 1e-9);
  assert.equal(U.toCm(50, 'cm'), 50);
  assert.equal(U.lenText(76.2, 'in'), '30.0');
  assert.equal(U.weightText(68.0388555, 'lb'), '150.0');
});

test('units: switching the unit converts what was typed, and leaves non-numbers alone', () => {
  assert.equal(U.convertTyped('76,2', 'cm', 'in'), '30.0');
  assert.equal(U.convertTyped('30', 'in', 'cm'), '76.2');
  assert.equal(U.convertTyped('', 'cm', 'in'), '');
  assert.equal(U.convertTyped('abc', 'cm', 'in'), 'abc');
  assert.equal(U.convertTyped('30', 'in', 'in'), '30');
  assert.equal(U.convertTypedWeight('150', 'lb', 'kg'), '68.0');
  assert.equal(U.limitText(40, 'in'), '16');
});

test('units: measurements typed in inches are validated and stored in centimetres', () => {
  assert.deepEqual(M.validateMeasureText('waist', '30', 'in'), { ok: true, value: 76.2 });
  assert.deepEqual(M.validateMeasureText('waist', '29,5', 'in'), { ok: true, value: 74.9 });
  assert.deepEqual(M.validateMeasureText('waist', '76.2'), { ok: true, value: 76.2 });
  assert.equal(M.validateMeasureText('waist', '10', 'in').error, 'range', '25 cm is not a waist');
  assert.equal(M.validateMeasureText('waist', '10').error, 'range');
  assert.equal(M.validateMeasureText('waist', '110', 'in').error, 'range', '279 cm is not a waist');
});

test('inseam: a length, validated like the other areas, in cm or inches', () => {
  assert.ok(M.MEASURE_KEYS.includes('inseam'));
  assert.deepEqual(M.validateMeasureText('inseam', '81'), { ok: true, value: 81 });
  assert.deepEqual(M.validateMeasureText('inseam', '32', 'in'), { ok: true, value: 81.3 });
  assert.equal(M.validateMeasureText('inseam', '20').error, 'range');
  assert.equal(M.validateMeasureText('inseam', '200').error, 'range');
});
