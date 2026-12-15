import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const { resolveAnalysis, estimateIngredient, MAX_ESTIMATES } = await load('nutrition/resolve');
const { totalNutrients, calorieRange } = await load('nutrition/calc');

const item = (nameEn, extra = {}) => ({ nameEn, confidence: 'medium', evidence: 'visible', portionHint: 'medium', isCompositeDish: false, ...extra });
const analysis = (...items) => ({ imageQuality: 'clear', items, uncertainties: [] });
const noUsda = { searchUsda: async () => [] };
const truffle = { isFood: true, nameEn: 'Chocolate truffle', servingGrams: 40, calories: 240, protein: 3, carbs: 22, fat: 16, confidence: 'medium' };

test('a food no database knows gets an AI estimate, labelled as such and editable', async () => {
  const calls = [];
  const r = await resolveAnalysis(analysis(item('chocolate truffle')), { ...noUsda, estimate: async (n) => (calls.push(n), truffle) });
  assert.deepEqual(calls, ['chocolate truffle']);
  const [ing] = r.ingredients;
  assert.equal(ing.food.source, 'ai');
  assert.equal(ing.needsValues, false);
  // the estimate is for a 40 g serving; per 100 g it is scaled up, so any weight reproduces the AI's own numbers
  assert.equal(Math.round(ing.per100g.calories), 600);
  assert.equal(Math.round(ing.per100g.fat), 40);
  const kcalAtServing = (ing.per100g.calories * 40) / 100;
  assert.equal(Math.round(kcalAtServing), 240);
  assert.equal(ing.gramsConfirmed, false, 'the weight is still an estimate the user can confirm');
  assert.ok(totalNutrients([ing]).calories > 0);
});

test('an AI estimate widens the calorie range more than a database value', async () => {
  const r = await resolveAnalysis(analysis(item('chocolate truffle')), { ...noUsda, estimate: async () => truffle });
  const ing = r.ingredients[0];
  const ai = calorieRange([ing]);
  const user = calorieRange([{ ...ing, food: { ...ing.food, source: 'user' } }]);
  assert.ok(ai.max - ai.min > user.max - user.min);
});

test('without an estimate (offline, quota, not a food) the item still asks the user for values', async () => {
  for (const estimate of [undefined, async () => { throw new Error('offline'); }, async () => ({ isFood: false })]) {
    const r = await resolveAnalysis(analysis(item('chocolate truffle')), { ...noUsda, estimate });
    assert.equal(r.ingredients[0].needsValues, true);
    assert.equal(r.ingredients[0].food.source, 'user');
    assert.equal(r.ingredients[0].per100g.calories, 0);
  }
});

test('a USDA or local match is never replaced by an estimate; only a few foods are estimated per photo', async () => {
  const calls = [];
  const names = Array.from({ length: MAX_ESTIMATES + 2 }, (_, i) => `zzqx dessert ${i}`);
  const r = await resolveAnalysis(analysis(item('banana'), ...names.map((n) => item(n))), { ...noUsda, estimate: async (n) => (calls.push(n), truffle) });
  assert.equal(r.ingredients[0].food.source, 'local', 'banana comes from the local table');
  assert.equal(calls.length, MAX_ESTIMATES);
  assert.equal(r.ingredients.filter((i) => i.needsValues).length, 2, 'the rest wait for the user');
});

test('estimateIngredient fills one row from the AI and keeps its grams', async () => {
  const ing = {
    id: 'x', name: 'pickled cucumber', grams: 50, gramsConfirmed: false,
    per100g: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    food: { source: 'user', id: 'user-x', name: 'pickled cucumber' }, origin: 'detected', confidence: 'low', needsValues: true,
  };
  const ok = await estimateIngredient(ing, async () => ({ isFood: true, nameEn: 'Pickled cucumber', servingGrams: 50, calories: 8, protein: 0.3, carbs: 1.8, fat: 0.1, confidence: 'medium' }));
  assert.equal(ok.needsValues, false);
  assert.equal(ok.food.source, 'ai');
  assert.equal(ok.grams, 50);
  assert.ok(Math.abs(ok.per100g.calories - 16) < 1e-9);
  assert.equal(await estimateIngredient(ing, async () => ({ isFood: false })), null);
  await assert.rejects(estimateIngredient(ing, async () => { throw new Error('offline'); }));
});
