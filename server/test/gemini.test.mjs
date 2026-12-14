import test from 'node:test';
import assert from 'node:assert/strict';
import { createGeminiProvider } from '../vision/gemini.mjs';

const OK_BODY = {
  steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify({ image_quality: 'clear', items: [{ name_en: 'egg', name_ar: 'بيض', confidence: 'high', evidence: 'visible', portion_hint: 'medium', is_composite_dish: false }], uncertainties: [] }) }] }],
};
const res = (status, body) => ({ ok: status < 400, status, json: async () => body });
const base = { apiKey: 'k', model: 'm', retryDelayMs: 0, sleep: async () => {}, log: () => {} };
const IMG = { imageBase64: 'AAAA', mimeType: 'image/jpeg' };

test('a fast 503 is retried exactly once and can succeed', async () => {
  let calls = 0;
  const p = createGeminiProvider({ ...base, fetchImpl: async () => (++calls === 1 ? res(503, { error: { code: 503 } }) : res(200, OK_BODY)) });
  const out = await p.analyzeMeal(IMG);
  assert.equal(calls, 2);
  assert.equal(out.items[0].nameEn, 'egg');
});

test('a persistent 503 stops after two attempts with UPSTREAM_UNAVAILABLE', async () => {
  let calls = 0;
  const p = createGeminiProvider({ ...base, fetchImpl: async () => (calls++, res(503, {})) });
  await assert.rejects(p.analyzeMeal(IMG), (e) => e.code === 'UPSTREAM_UNAVAILABLE');
  assert.equal(calls, 2);
});

test('timeouts and 4xx/429 are never retried', async () => {
  let calls = 0;
  const hang = (_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(Object.assign(new Error('a'), { name: 'AbortError' }))));
  const p = createGeminiProvider({ ...base, timeoutMs: 20, fetchImpl: (...a) => (calls++, hang(...a)) });
  await assert.rejects(p.analyzeMeal(IMG), (e) => e.code === 'TIMEOUT' && /Try again/.test(e.message));
  assert.equal(calls, 1);
  calls = 0;
  const q = createGeminiProvider({ ...base, fetchImpl: async () => (calls++, res(429, { error: { code: 'quota_exceeded' } })) });
  await assert.rejects(q.analyzeMeal(IMG), (e) => e.code === 'QUOTA_EXHAUSTED');
  assert.equal(calls, 1);
});

test('logs never contain the API key or image data', async () => {
  const lines = [];
  const p = createGeminiProvider({ ...base, apiKey: 'SECRET-KEY', fetchImpl: async () => res(503, {}), log: (m) => lines.push(m) });
  await assert.rejects(p.analyzeMeal({ imageBase64: 'IMAGEDATA', mimeType: 'image/jpeg' }));
  assert.ok(lines.length > 0);
  assert.ok(lines.every((l) => !l.includes('SECRET-KEY') && !l.includes('IMAGEDATA')));
});
