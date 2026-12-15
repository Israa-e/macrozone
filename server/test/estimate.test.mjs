import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createHandler } from '../app.mjs';
import { VisionError } from '../vision/gemini.mjs';
import { validateEstimate, ModelOutputError } from '../vision/schema.mjs';

const good = { is_food: true, name_en: 'Chicken salad', serving_grams: 250, calories: 320, protein: 28, carbs: 12, fat: 18, confidence: 'medium' };

test('validateEstimate keeps a consistent answer and rounds it', () => {
  const e = validateEstimate({ ...good, protein: 28.04 });
  assert.equal(e.isFood, true);
  assert.equal(e.servingGrams, 250);
  assert.equal(e.protein, 28);
  assert.equal(e.confidence, 'medium');
});

test('validateEstimate rejects impossible numbers', () => {
  assert.throws(() => validateEstimate({ ...good, calories: -5 }), ModelOutputError);
  assert.throws(() => validateEstimate({ ...good, calories: '320' }), ModelOutputError);
  assert.throws(() => validateEstimate({ ...good, serving_grams: 20, protein: 30 }), ModelOutputError); // macros outweigh the serving
  assert.throws(() => validateEstimate({ ...good, calories: 1500 }), ModelOutputError); // macros say ~340 kcal
});

test('validateEstimate: not food', () => {
  assert.deepEqual(validateEstimate({ is_food: false }), { isFood: false });
});

async function start(vision) {
  const usda = { isConfigured: () => true, isBlocked: () => false, searchFoods: async () => [] };
  const server = http.createServer(createHandler({ usda, vision: { name: 'fake', isConfigured: () => true, isBlocked: () => false, ...vision } }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}
const post = (base, body) => fetch(`${base}/api/estimate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('/api/estimate returns the estimate and passes only the trimmed name to the provider', async () => {
  let seen;
  const s = await start({ estimateMeal: async (a) => ((seen = a), { isFood: true, nameEn: 'Hummus', servingGrams: 100, calories: 166, protein: 8, carbs: 14, fat: 10, confidence: 'high' }) });
  const r = await post(s.base, { name: '  حمص  ', extra: 'ignored' });
  assert.equal(r.status, 200);
  assert.deepEqual(seen, { name: 'حمص' });
  assert.equal((await r.json()).estimate.calories, 166);
  await s.close();
});

test('/api/estimate validates the name and maps provider errors', async () => {
  const s = await start({ estimateMeal: async () => { throw new VisionError('QUOTA_EXHAUSTED', 429, 'quota', { retryAfterSec: 60, manualEntry: true }); } });
  assert.equal((await post(s.base, { name: 'a' })).status, 400);
  assert.equal((await post(s.base, { name: 'x'.repeat(81) })).status, 400);
  assert.equal((await post(s.base, {})).status, 400);
  const r = await post(s.base, { name: 'rice' });
  assert.equal(r.status, 429);
  assert.equal((await r.json()).error.code, 'QUOTA_EXHAUSTED');
  await s.close();
});
