import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const { liveFoods } = await load('nutrition/liveFoods');

test('splits a spoken English sentence into foods with quantities', () => {
  const r = liveFoods('I had two boiled eggs and a toast with butter for');
  assert.equal(r.length, 3);
  assert.equal(r[0].qty, 2);
  assert.equal(r[1].qty, 1);
  assert.ok(r[2].label.toLowerCase().includes('butter'));
});

test('ignores meal-time words and verbs', () => {
  const r = liveFoods('I ate breakfast');
  assert.equal(r.length, 0);
});

test('reads digits as the quantity', () => {
  const r = liveFoods('3 bananas');
  assert.equal(r[0].qty, 3);
});

test('handles Arabic sentences', () => {
  const r = liveFoods('اكلت رز و دجاج');
  assert.ok(r.length >= 2);
});

test('empty transcript gives no chips', () => {
  assert.deepEqual(liveFoods(''), []);
});
