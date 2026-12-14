import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const { applyAnswer } = await load('nutrition/questions');
const { defaultGrams } = await load('nutrition/servings');

const ing = (id, name, foodId, source, origin = 'detected', grams = 10) => ({
  id, name, grams, gramsConfirmed: false, per100g: { calories: 884, protein: 0, carbs: 0, fat: 100 },
  food: { source, id: foodId, name }, origin, confidence: 'low',
});

test('answering the oil question replaces an AI-inferred oil even when it was matched to USDA (no double counting)', () => {
  const state = { eatenFraction: 1, ingredients: [ing('a', 'Olive oil', '748608', 'usda'), ing('b', 'Tomato, roma', '1', 'usda', 'detected', 50)] };
  const { state: out } = applyAnswer(state, { topic: 'oil_fat', optionIds: [] }, { optionId: 'oil_tsp' });
  const oils = out.ingredients.filter((i) => /oil/i.test(i.name));
  assert.equal(oils.length, 1);
  assert.equal(oils[0].grams, 5);
  assert.equal(out.ingredients.some((i) => i.name === 'Tomato, roma'), true);
});

test('"None" removes the inferred USDA oil and adds nothing', () => {
  const state = { eatenFraction: 1, ingredients: [ing('a', 'Oil, olive, salad or cooking', '748608', 'usda')] };
  const { state: out } = applyAnswer(state, { topic: 'oil_fat', optionIds: [] }, { optionId: 'none' });
  assert.equal(out.ingredients.length, 0);
});

test('non-fat foods with butter/oil in the name are not removed (peanut butter, oil-packed tuna)', () => {
  const state = { eatenFraction: 1, ingredients: [ing('a', 'Peanut butter, smooth', '1', 'usda'), ing('b', 'Fish, tuna, canned in oil', '2', 'usda')] };
  const { state: out } = applyAnswer(state, { topic: 'oil_fat', optionIds: [] }, { optionId: 'oil_tsp' });
  assert.equal(out.ingredients.length, 3);
});

test('seasonings start at a pinch, vegetables named pepper do not', () => {
  assert.equal(defaultGrams(['black pepper'], 'small'), 1);
  assert.equal(defaultGrams(['Spices, pepper, black'], 'medium'), 2);
  assert.equal(defaultGrams(['فلفل أسود'], 'unknown'), 2);
  assert.ok(defaultGrams(['bell pepper'], 'small') >= 40);
  assert.equal(defaultGrams(['hard boiled egg'], 'medium'), 100);
});
