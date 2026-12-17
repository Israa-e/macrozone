import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const E = await load('health/entry');

test('parseDecimal accepts commas and Arabic digits, rejects junk', () => {
  assert.equal(E.parseDecimal('68.5'), 68.5);
  assert.equal(E.parseDecimal('68,5'), 68.5);
  assert.equal(E.parseDecimal('٦٨٫٥'), 68.5);
  assert.equal(E.parseDecimal(' 170 '), 170);
  for (const bad of ['', 'abc', '1.2.3', '-5', '1e3']) assert.ok(Number.isNaN(E.parseDecimal(bad)), bad);
  assert.equal(E.parseWhole('5'), 5);
  assert.ok(Number.isNaN(E.parseWhole('5.5')));
});

test('cm and ft + in convert both ways', () => {
  assert.deepEqual(E.cmToFtIn(170), { ft: 5, inch: 7 });
  assert.deepEqual(E.cmToFtIn(182.88), { ft: 6, inch: 0 });
  assert.ok(Math.abs(E.ftInToCm(5, 7) - 170.18) < 0.01);
});

test('height: cm mode validates 120-230', () => {
  assert.deepEqual(E.readHeight('cm', '170', '', ''), { cm: 170 });
  assert.equal(E.readHeight('cm', '', '', '').error, 'required');
  assert.equal(E.readHeight('cm', '119', '', '').error, 'range');
  assert.equal(E.readHeight('cm', '231', '', '').error, 'range');
  assert.equal(E.readHeight('cm', '120', '', '').cm, 120);
});

test('height: ft + in mode, inches default to 0 and must be below 12', () => {
  assert.ok(Math.abs(E.readHeight('ftin', '', '5', '7').cm - 170.18) < 0.01);
  assert.ok(Math.abs(E.readHeight('ftin', '', '6', '').cm - 182.88) < 0.01);
  assert.equal(E.readHeight('ftin', '', '5', '14').error, 'inches');
  assert.equal(E.readHeight('ftin', '', '5', '12').error, 'inches');
  assert.equal(E.readHeight('ftin', '', '', '7').error, 'required');
  assert.equal(E.readHeight('ftin', '', '3', '11').error, 'range'); // 119.4 cm
  assert.equal(E.readHeight('ftin', '', '7', '7').error, 'range'); // 231.1 cm
  assert.ok('cm' in E.readHeight('ftin', '', '4', '0'));
  assert.ok('cm' in E.readHeight('ftin', '', '7', '6'));
});

test('the limits shown in messages are really valid in each unit', () => {
  const h = E.heightLimitsFtIn();
  assert.deepEqual(h, { min: { ft: 4, inch: 0 }, max: { ft: 7, inch: 6 } });
  assert.ok('cm' in E.readHeight('ftin', '', String(h.min.ft), String(h.min.inch)));
  assert.ok('cm' in E.readHeight('ftin', '', String(h.max.ft), String(h.max.inch)));
  const w = E.weightLimitsLb();
  assert.deepEqual(w, { min: 67, max: 661 });
  assert.ok('kg' in E.readWeight('lb', String(w.min)));
  assert.ok('kg' in E.readWeight('lb', String(w.max)));
  assert.equal(E.readWeight('lb', String(w.min - 1)).error, 'range');
  assert.equal(E.readWeight('lb', String(w.max + 1)).error, 'range');
});

test('weight: kg and lb', () => {
  assert.deepEqual(E.readWeight('kg', '68.5'), { kg: 68.5 });
  assert.ok(Math.abs(E.readWeight('lb', '154.3').kg - 69.99) < 0.02);
  assert.equal(E.readWeight('kg', '22').error, 'range');
  assert.equal(E.readWeight('kg', '').error, 'required');
  assert.equal(E.readWeight('kg', 'x').error, 'range');
  assert.equal(E.trimNumber(151.04), '151');
  assert.equal(E.trimNumber(154.32), '154.3');
  assert.ok(Math.abs(E.kgToLb(70) - 154.32) < 0.01);
});
