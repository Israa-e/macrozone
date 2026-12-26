import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createHandler } from '../app.mjs';
import { validateTextAnalysis, ModelOutputError } from '../vision/schema.mjs';

test('validateTextAnalysis keeps foods, clamps grams and drops everything else', () => {
  const a = validateTextAnalysis({
    is_food: true,
    items: [
      { name_en: 'Boiled egg', grams: 100.4, confidence: 'high', is_composite_dish: false, calories: 9999 },
      { name_en: 'Toast', confidence: 'weird', is_composite_dish: false },
      { name_en: 'Rice', grams: 99999, confidence: 'low', is_composite_dish: false },
      { name_en: '  ', confidence: 'low', is_composite_dish: false },
    ],
  });
  assert.equal(a.imageQuality, 'clear');
  assert.equal(a.items.length, 3);
  assert.equal(a.items[0].grams, 100);
  assert.equal('calories' in a.items[0], false);
  assert.equal(a.items[1].confidence, 'low');
  assert.equal(a.items[2].grams, undefined);
  assert.deepEqual(a.uncertainties, []);
});

test('validateTextAnalysis: not food or no items means not_food', () => {
  assert.equal(validateTextAnalysis({ is_food: false, items: [{ name_en: 'x', confidence: 'high', is_composite_dish: false }] }).imageQuality, 'not_food');
  assert.deepEqual(validateTextAnalysis({ is_food: true, items: [] }).items, []);
  assert.throws(() => validateTextAnalysis({ is_food: true }), ModelOutputError);
});

async function start(vision) {
  const usda = { isConfigured: () => true, isBlocked: () => false, searchFoods: async () => [] };
  const server = http.createServer(createHandler({ usda, vision: { name: 'fake', isConfigured: () => true, isBlocked: () => false, ...vision } }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}
const post = (base, body) => fetch(`${base}/api/parse-meal`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('/api/parse-meal passes only the trimmed text to the provider', async () => {
  let seen;
  const s = await start({ analyzeText: async (a) => ((seen = a), { imageQuality: 'clear', items: [], uncertainties: [] }) });
  const r = await post(s.base, { text: '  two eggs  ', extra: 'ignored' });
  assert.equal(r.status, 200);
  assert.deepEqual(seen, { text: 'two eggs' });
  await s.close();
});

test('/api/parse-meal rejects missing or oversized text', async () => {
  const s = await start({ analyzeText: async () => ({}) });
  assert.equal((await post(s.base, {})).status, 400);
  assert.equal((await post(s.base, { text: 'x'.repeat(401) })).status, 400);
  await s.close();
});

test('/api/parse-meal says so when the provider cannot parse text', async () => {
  const s = await start({});
  assert.equal((await post(s.base, { text: 'two eggs' })).status, 501);
  await s.close();
});
