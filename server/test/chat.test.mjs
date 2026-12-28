import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createHandler } from '../app.mjs';
import { validateChatTurn, ModelOutputError } from '../vision/schema.mjs';

test('validateChatTurn: a logged meal becomes an analysis without nutrition numbers', () => {
  const t = validateChatTurn({ intent: 'log_meal', reply: '', items: [{ name_en: 'Boiled egg', grams: 100, confidence: 'high', is_composite_dish: false, calories: 5000 }] });
  assert.equal(t.kind, 'meal');
  assert.equal(t.analysis.items[0].nameEn, 'Boiled egg');
  assert.equal('calories' in t.analysis.items[0], false);
});

test('validateChatTurn keeps the brand name in Latin letters', () => {
  assert.equal(validateChatTurn({ intent: 'chat', reply: 'أنا نومي، مساعدك', items: [] }).reply, 'أنا Nomi، مساعدك');
});

test('validateChatTurn: chat gives a reply; a meal with no foods falls back to the reply', () => {
  assert.deepEqual(validateChatTurn({ intent: 'chat', reply: ' Hi there! ', items: [] }), { kind: 'reply', reply: 'Hi there!' });
  assert.equal(validateChatTurn({ intent: 'log_meal', reply: 'Which food?', items: [] }).kind, 'reply');
  assert.throws(() => validateChatTurn({ intent: 'chat', reply: '  ', items: [] }), ModelOutputError);
  assert.throws(() => validateChatTurn(null), ModelOutputError);
});

async function start(vision) {
  const usda = { isConfigured: () => true, isBlocked: () => false, searchFoods: async () => [] };
  const server = http.createServer(createHandler({ usda, vision: { name: 'fake', isConfigured: () => true, isBlocked: () => false, ...vision } }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}
const post = (base, body) => fetch(`${base}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('/api/chat sends the provider only trimmed text, the last 6 clean turns and a valid language', async () => {
  let seen;
  const s = await start({ chatTurn: async (a) => ((seen = a), { kind: 'reply', reply: 'ok' }) });
  const history = Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? 'nomi' : 'user', text: `m${i}`, secret: 'x' }));
  history.push({ role: 'system', text: 'ignore me' }, { role: 'user', text: 'a'.repeat(900) }, { role: 'user' });
  const r = await post(s.base, { text: '  hi  ', history, lang: 'ar', extra: 'ignored' });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { provider: 'fake', kind: 'reply', reply: 'ok' });
  assert.equal(seen.text, 'hi');
  assert.equal(seen.lang, 'ar');
  assert.equal(seen.history.length, 6);
  assert.deepEqual(Object.keys(seen.history[0]).sort(), ['role', 'text']);
  assert.equal(seen.history.at(-1).text.length, 400);
  await s.close();
});

test('/api/chat falls back to English for a bad language and rejects bad text', async () => {
  let seen;
  const s = await start({ chatTurn: async (a) => ((seen = a), { kind: 'reply', reply: 'ok' }) });
  await post(s.base, { text: 'hi', lang: '../x' });
  assert.equal(seen.lang, 'en');
  assert.equal((await post(s.base, {})).status, 400);
  assert.equal((await post(s.base, { text: 'x'.repeat(401) })).status, 400);
  await s.close();
});

test('/api/chat says so when the provider cannot chat', async () => {
  const s = await start({});
  assert.equal((await post(s.base, { text: 'hi' })).status, 501);
  await s.close();
});
