import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const w = await load('health/weight');
const { isDuplicate, trend, totalChange, currentAndPrevious, goalProgress, inRange, sortNewestFirst, validateKg, roundKg, isValidEntry } = w;

const day = 24 * 3600 * 1000;
const NOW = new Date(2026, 5, 15, 12, 0, 0); // local time, so results do not depend on the machine's timezone
const at = (daysAgo) => new Date(NOW.getTime() - daysAgo * day).toISOString();
const entry = (id, kg, daysAgo) => ({ id, kg, at: at(daysAgo) });
const HIST = [entry('a', 80, 40), entry('b', 79, 20), entry('c', 78.5, 8), entry('d', 78, 3), entry('e', 77.6, 0)];

test('kg validation: required and plausible range', () => {
  assert.equal(validateKg(NaN), 'required');
  assert.equal(validateKg(24.9), 'range');
  assert.equal(validateKg(400.1), 'range');
  assert.equal(validateKg(70), null);
  assert.equal(roundKg(70.04), 70);
  assert.equal(roundKg(70.06), 70.1);
});

test('entries are always sorted newest first, whatever the storage order', () => {
  assert.deepEqual(sortNewestFirst([HIST[0], HIST[4], HIST[2]]).map((e) => e.id), ['e', 'c', 'a']);
});

test('current weight, previous weight and total change', () => {
  const { current, previous } = currentAndPrevious(HIST);
  assert.deepEqual([current.kg, previous.kg], [77.6, 78]);
  assert.equal(totalChange(HIST), -2.4);
  assert.equal(totalChange([HIST[0]]), null);
  assert.deepEqual(currentAndPrevious([]), { current: null, previous: null });
});

test('weekly trend compares with the last entry at or before 7 days ago', () => {
  assert.deepEqual(trend(HIST, NOW, 7), { change: -0.9, spanDays: 8 });
});

test('monthly trend compares with the last entry at or before 30 days ago', () => {
  assert.deepEqual(trend(HIST, NOW, 30), { change: -2.4, spanDays: 40 });
});

test('short history: trend uses the oldest entry in the window and reports the real span', () => {
  assert.deepEqual(trend([entry('x', 70, 2), entry('y', 69.4, 0)], NOW, 30), { change: -0.6, spanDays: 2 });
});

test('trend needs two entries; future-dated entries are ignored', () => {
  assert.equal(trend([entry('x', 70, 0)], NOW, 7), null);
  assert.equal(trend([], NOW, 7), null);
  assert.equal(trend([entry('x', 70, 5), entry('f', 99, -3)], NOW, 7), null);
});

test('chart range: entries inside the window, oldest first', () => {
  assert.deepEqual(inRange(HIST, NOW, 30).map((e) => e.id), ['b', 'c', 'd', 'e']);
  assert.deepEqual(inRange(HIST, NOW, null).map((e) => e.id), ['a', 'b', 'c', 'd', 'e']);
});

test('duplicate: same weight on the same LOCAL day is rejected, even hours apart', () => {
  const morning = new Date(2026, 5, 15, 7, 0).toISOString();
  const evening = new Date(2026, 5, 15, 22, 0).toISOString();
  const list = [{ id: '1', kg: 70, at: morning }];
  assert.equal(isDuplicate(list, 70, evening), true);
  assert.equal(isDuplicate(list, 70.04, evening), true, 'within the 0.1 kg display precision');
  assert.equal(isDuplicate(list, 70.5, evening), false, 'a different weight is a real second measurement');
});

test('duplicate: same weight on the next local day (even minutes later) is allowed', () => {
  const late = new Date(2026, 5, 15, 23, 55).toISOString();
  const early = new Date(2026, 5, 16, 0, 5).toISOString();
  assert.equal(isDuplicate([{ id: '1', kg: 70, at: late }], 70, early), false);
});

test('editing an entry does not collide with itself', () => {
  const list = [{ id: '1', kg: 70, at: at(0) }];
  assert.equal(isDuplicate(list, 70, at(0), '1'), false);
  assert.equal(isDuplicate(list, 70, at(0)), true);
});

test('entry validation drops malformed records', () => {
  assert.equal(isValidEntry({ id: '1', kg: 70, at: at(0) }), true);
  for (const bad of [null, {}, { id: '', kg: 70, at: at(0) }, { id: '1', kg: '70', at: at(0) }, { id: '1', kg: 5, at: at(0) }, { id: '1', kg: 70, at: 'not a date' }]) {
    assert.equal(isValidEntry(bad), false);
  }
});

test('goal progress: lose, gain, overshoot, wrong direction, reached', () => {
  assert.deepEqual(goalProgress('lose', 80, 77, 70), { kind: 'toward', pct: 0.3, remainingKg: 7, reached: false });
  assert.deepEqual(goalProgress('gain', 60, 62.5, 65), { kind: 'toward', pct: 0.5, remainingKg: 2.5, reached: false });
  assert.deepEqual(goalProgress('lose', 80, 69, 70), { kind: 'toward', pct: 1, remainingKg: 0, reached: true });
  assert.equal(goalProgress('lose', 80, 82, 70).pct, 0, 'moving away clamps at 0');
});

test('goal progress: maintain band and goals without a target weight', () => {
  assert.deepEqual(goalProgress('maintain', 70, 70.5), { kind: 'hold', deltaKg: 0.5, withinBand: true });
  assert.equal(goalProgress('maintain', 70, 72).withinBand, false);
  assert.deepEqual(goalProgress('lose', 80, 78.5), { kind: 'change', deltaKg: -1.5 });
  assert.deepEqual(goalProgress('lose', 80, 78.5, 80), { kind: 'change', deltaKg: -1.5 }, 'target equal to start has no direction');
});
