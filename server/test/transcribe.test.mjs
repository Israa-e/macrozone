import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createHandler } from '../app.mjs';
import { validateTranscript, ModelOutputError } from '../vision/schema.mjs';

test('validateTranscript keeps plain text, a clean language code and a length cap', () => {
  assert.deepEqual(validateTranscript({ text: '  اكلت  two eggs ', language: 'AR' }), { text: 'اكلت two eggs', language: 'ar' });
  assert.equal(validateTranscript({ text: 'x'.repeat(900), language: 'en' }).text.length, 400);
  assert.equal(validateTranscript({ text: '', language: '<script>' }).language, undefined);
  assert.throws(() => validateTranscript({ language: 'en' }), ModelOutputError);
});

async function start(vision) {
  const usda = { isConfigured: () => true, isBlocked: () => false, searchFoods: async () => [] };
  const server = http.createServer(createHandler({ usda, vision: { name: 'fake', isConfigured: () => true, isBlocked: () => false, ...vision } }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}
const post = (base, body) => fetch(`${base}/api/transcribe`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const ok = { audioBase64: Buffer.from('fake audio').toString('base64'), mimeType: 'audio/mp4' };

test('/api/transcribe passes only the audio and its type to the provider', async () => {
  let seen;
  const s = await start({ transcribe: async (a) => ((seen = a), { text: 'hello', language: 'en' }) });
  const r = await post(s.base, { ...ok, extra: 'ignored' });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { provider: 'fake', text: 'hello', language: 'en' });
  assert.deepEqual(seen, { audioBase64: ok.audioBase64, mimeType: 'audio/mp4' });
  await s.close();
});

test('/api/transcribe rejects missing audio, odd types, non-base64 and oversized recordings', async () => {
  const s = await start({ transcribe: async () => ({ text: '' }) });
  assert.equal((await post(s.base, {})).status, 400);
  assert.equal((await post(s.base, { ...ok, mimeType: 'text/html' })).status, 400);
  assert.equal((await post(s.base, { ...ok, audioBase64: 'not base64!!' })).status, 400);
  assert.equal((await post(s.base, { ...ok, audioBase64: 'A'.repeat(3 * 1024 * 1024 + 4) })).status, 413);
  await s.close();
});

test('/api/transcribe says so when the provider cannot transcribe', async () => {
  const s = await start({});
  assert.equal((await post(s.base, ok)).status, 501);
  await s.close();
});
