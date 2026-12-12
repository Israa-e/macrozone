import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { createHandler, MAX_BODY_BYTES } from '../app.mjs';
import { VisionError } from '../vision/gemini.mjs';

const okAnalysis = { imageQuality: 'clear', items: [], uncertainties: [] };
const fakes = (over = {}) => ({
  usda: { isConfigured: () => true, isBlocked: () => false, searchFoods: async () => [] },
  vision: { name: 'fake', isConfigured: () => true, isBlocked: () => false, analyzeMeal: async () => okAnalysis, ...over },
});

async function start(opts = {}, v = {}) {
  const server = http.createServer(createHandler({ ...fakes(v), ...opts }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, close: () => new Promise((r) => server.close(r)) };
}

const IMG = 'A'.repeat(200);
const post = (base, body, headers = {}) =>
  fetch(`${base}/api/analyze`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const good = { image: IMG, mimeType: 'image/jpeg', consent: true };

test('/health works (GET and HEAD) and exposes configuration flags only', async () => {
  const s = await start();
  const r = await fetch(`${s.base}/health`);
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.ok, true);
  assert.deepEqual(Object.keys(j).sort(), ['ok', 'usdaBlocked', 'usdaConfigured', 'visionBlocked', 'visionConfigured', 'visionProvider']);
  assert.equal((await fetch(`${s.base}/health`, { method: 'HEAD' })).status, 200);
  await s.close();
});

test('root and unknown routes return JSON, never HTML or a stack trace', async () => {
  const s = await start();
  assert.equal((await (await fetch(`${s.base}/`)).json()).service, 'macrozone-api');
  const r = await fetch(`${s.base}/nope`);
  assert.equal(r.status, 404);
  assert.equal((await r.json()).error.code, 'NOT_FOUND');
  await s.close();
});

test('CORS: none by default, allow-list honoured, preflight answered', async () => {
  let s = await start();
  let r = await fetch(`${s.base}/health`, { headers: { origin: 'https://evil.example' } });
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  await s.close();

  s = await start({ corsOrigins: ['https://app.example'] });
  r = await fetch(`${s.base}/health`, { headers: { origin: 'https://app.example' } });
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://app.example');
  r = await fetch(`${s.base}/health`, { headers: { origin: 'https://evil.example' } });
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  r = await fetch(`${s.base}/api/analyze`, { method: 'OPTIONS', headers: { origin: 'https://app.example', 'access-control-request-method': 'POST' } });
  assert.equal(r.status, 204);
  assert.match(r.headers.get('access-control-allow-headers'), /content-type/);
  await s.close();
});

test('analyze validation: consent, mime, base64, bad JSON', async () => {
  const s = await start();
  const code = async (body) => (await (await post(s.base, body)).json()).error.code;
  assert.equal(await code({ ...good, consent: undefined }), 'CONSENT_REQUIRED');
  assert.equal(await code({ ...good, consent: 'true' }), 'CONSENT_REQUIRED');
  assert.equal(await code({ ...good, mimeType: 'image/gif' }), 'BAD_MIME');
  assert.equal(await code({ ...good, image: 'not base64!!' }), 'BAD_IMAGE');
  assert.equal(await code('{oops'), 'BAD_JSON');
  const ok = await post(s.base, good);
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).provider, 'fake');
  await s.close();
});

test('size limit: declared and streamed oversize bodies get 413 IMAGE_TOO_LARGE', async () => {
  const s = await start();
  const big = JSON.stringify({ ...good, image: 'A'.repeat(MAX_BODY_BYTES + 10) });
  const r = await post(s.base, big);
  assert.equal(r.status, 413);
  assert.equal((await r.json()).error.code, 'IMAGE_TOO_LARGE');
  await s.close();
});

test('error responses: VisionError is passed through, unknown errors are generic 500 without details', async () => {
  let s = await start({}, { analyzeMeal: async () => { throw new VisionError('QUOTA_EXHAUSTED', 429, 'quota used up', { retryAfterSec: 3600, manualEntry: true }); } });
  let r = await post(s.base, good);
  let j = await r.json();
  assert.equal(r.status, 429);
  assert.deepEqual([j.error.code, j.error.manualEntry, j.error.retryAfterSec], ['QUOTA_EXHAUSTED', true, 3600]);
  await s.close();

  s = await start({}, { analyzeMeal: async () => { throw new Error('secret-internal-detail /srv/app.mjs:12'); } });
  r = await post(s.base, good);
  const text = await r.text();
  assert.equal(r.status, 500);
  assert.ok(!text.includes('secret-internal-detail') && !text.includes('.mjs'));
  assert.equal(JSON.parse(text).error.manualEntry, true);
  await s.close();
});

test('rate limits: per client IP (via X-Forwarded-For behind a proxy) and global cap', async () => {
  let s = await start({ trustProxy: true });
  for (let i = 0; i < 10; i++) assert.equal((await post(s.base, good, { 'x-forwarded-for': '1.1.1.1' })).status, 200);
  const blocked = await post(s.base, good, { 'x-forwarded-for': '1.1.1.1' });
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error.code, 'LOCAL_RATE_LIMIT');
  assert.equal((await post(s.base, good, { 'x-forwarded-for': '2.2.2.2' })).status, 200, 'another user is not blocked');
  await s.close();

  s = await start({ trustProxy: false });
  for (let i = 0; i < 10; i++) await post(s.base, good, { 'x-forwarded-for': `9.9.9.${i}` });
  assert.equal((await post(s.base, good, { 'x-forwarded-for': '8.8.8.8' })).status, 429, 'header ignored when proxy not trusted');
  await s.close();

  s = await start({ trustProxy: true, globalAnalyzePerMinute: 3 });
  for (let i = 0; i < 3; i++) assert.equal((await post(s.base, good, { 'x-forwarded-for': `5.5.5.${i}` })).status, 200);
  const g = await post(s.base, good, { 'x-forwarded-for': '5.5.5.99' });
  assert.equal(g.status, 429);
  const gj = await g.json();
  assert.deepEqual([gj.error.code, gj.error.manualEntry], ['RATE_LIMITED', true]);
  await s.close();
});

test('index.mjs: honours PORT, binds 0.0.0.0, serves /health, never prints keys, exits 0 on SIGTERM', async () => {
  const port = 18900 + Math.floor(Math.random() * 500);
  const child = spawn(process.execPath, [fileURLToPath(new URL('../index.mjs', import.meta.url))], {
    env: { PATH: process.env.PATH, PORT: String(port), RENDER: 'true', USDA_API_KEY: 'TESTSECRET-usda', GEMINI_API_KEY: 'TESTSECRET-gem', GEMINI_MODEL: 'some-model' },
  });
  let out = '';
  child.stdout.on('data', (d) => (out += d));
  child.stderr.on('data', (d) => (out += d));
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start: ' + out)), 8000);
    child.stdout.on('data', () => out.includes('listening') && (clearTimeout(t), resolve()));
  });
  assert.match(out, new RegExp(`0\\.0\\.0\\.0:${port}`));
  const j = await (await fetch(`http://127.0.0.1:${port}/health`)).json();
  assert.equal(j.ok, true);
  assert.equal(j.visionConfigured, true);
  assert.ok(!out.includes('TESTSECRET'), 'keys must never be logged');
  const exited = new Promise((r) => child.on('exit', (code) => r(code)));
  child.kill('SIGTERM');
  assert.equal(await exited, 0);
});
