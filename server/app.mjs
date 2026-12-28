import { UsdaError } from './usda.mjs';
import { VisionError } from './vision/gemini.mjs';

export const MAX_BODY_BYTES = 6 * 1024 * 1024; // ~4.5 MB of image once base64-encoded
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
// m4a/AAC is what the phones record. Roughly one minute at the app's low bitrate is ~250 KB, so this is generous.
const ALLOWED_AUDIO_MIME = ['audio/mp4', 'audio/aac', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'];
const MAX_AUDIO_BASE64 = 3 * 1024 * 1024;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

function makeLimiter(perMinute) {
  const hits = new Map();
  return (ip) => {
    const t = Date.now();
    if (hits.size > 5000) {
      // keep memory bounded on a public server: drop clients with no hit in the last minute
      for (const [k, v] of hits) if (t - v[v.length - 1] >= 60_000) hits.delete(k);
    }
    const recent = (hits.get(ip) ?? []).filter((x) => t - x < 60_000);
    recent.push(t);
    hits.set(ip, recent);
    return recent.length > perMinute;
  };
}

/** Client IP. Behind Render's proxy the socket address is the proxy, so X-Forwarded-For is used. */
export function clientIp(req, trustProxy) {
  if (trustProxy) {
    const xff = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (xff) return xff;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

const send = (res, status, body) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(body));
};
const fail = (res, status, code, message, extra = {}) => send(res, status, { error: { code, message, ...extra } });

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('too large'), { code: 'TOO_LARGE' }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('bad json'), { code: 'BAD_JSON' }));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Builds the HTTP handler. `usda` and `vision` are injected so tests can use fakes.
 *  - corsOrigins: browser origins allowed to call the API (the native app does not need CORS).
 *    Empty = no CORS headers at all. "*" allows any origin.
 *  - trustProxy: read the client IP from X-Forwarded-For (true on Render).
 *  - globalAnalyzePerMinute: cap on photo analyses across ALL users, to protect the shared free quota.
 */
export function createHandler({ usda, vision, corsOrigins = [], trustProxy = false, globalAnalyzePerMinute = 30, log = () => {} }) {
  const searchLimited = makeLimiter(30);
  const analyzeLimited = makeLimiter(10);
  const globalAnalyzeLimited = makeLimiter(globalAnalyzePerMinute);

  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const ip = clientIp(req, trustProxy);

    const origin = req.headers.origin;
    if (origin && (corsOrigins.includes('*') || corsOrigins.includes(origin))) {
      res.setHeader('access-control-allow-origin', corsOrigins.includes('*') ? '*' : origin);
      res.setHeader('vary', 'Origin');
      res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
      res.setHeader('access-control-allow-headers', 'content-type');
      res.setHeader('access-control-max-age', '600');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    if (req.method === 'GET' && url.pathname === '/') {
      return send(res, 200, { service: 'macrozone-api', health: '/health' });
    }

    if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/health') {
      return send(res, 200, {
        ok: true,
        usdaConfigured: usda.isConfigured?.() ?? true,
        usdaBlocked: usda.isBlocked(),
        visionProvider: vision.name,
        visionConfigured: vision.isConfigured(),
        visionBlocked: vision.isBlocked(),
      });
    }

    if (req.method === 'GET' && url.pathname === '/api/usda/search') {
      if (searchLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      const q = (url.searchParams.get('q') ?? '').trim();
      if (q.length < 2 || q.length > 100) return fail(res, 400, 'BAD_QUERY', 'q must be 2-100 characters.');
      const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 5, 1), 10);
      try {
        return send(res, 200, { source: 'usda', results: await usda.searchFoods(q, { limit }) });
      } catch (e) {
        if (e instanceof UsdaError) return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec });
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.');
      }
    }

    if (req.method === 'POST' && url.pathname === '/api/analyze') {
      if (analyzeLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      const declared = Number(req.headers['content-length']);
      if (declared > MAX_BODY_BYTES) {
        // reject before reading the body; closing the connection stops the upload
        res.setHeader('connection', 'close');
        return fail(res, 413, 'IMAGE_TOO_LARGE', 'The image is too large. Photos are compressed before upload.');
      }
      if (globalAnalyzeLimited('all')) {
        return fail(res, 429, 'RATE_LIMITED', 'The scanner is busy. Please wait a minute.', { retryAfterSec: 60, manualEntry: true });
      }
      const t0 = Date.now();
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'IMAGE_TOO_LARGE', 'The image is too large. Photos are compressed before upload.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
      // Timing only (never the image): shows whether a slow scan is the upload, the AI, or the reply.
      log(`analyze: body ${Math.round((Number(req.headers['content-length']) || 0) / 1024)} KB read in ${Date.now() - t0}ms`);
      // The photo leaves the phone only with explicit consent for this request.
      if (body?.consent !== true) {
        return fail(res, 400, 'CONSENT_REQUIRED', 'The user must approve sending this photo for analysis.');
      }
      if (!ALLOWED_MIME.includes(body.mimeType)) return fail(res, 400, 'BAD_MIME', 'mimeType must be image/jpeg, image/png or image/webp.');
      if (typeof body.image !== 'string' || body.image.length < 100 || !BASE64.test(body.image)) {
        return fail(res, 400, 'BAD_IMAGE', 'image must be base64 data.');
      }
      try {
        // Held in memory for this request only: never written to disk, never logged.
        const analysis = await vision.analyzeMeal({ imageBase64: body.image, mimeType: body.mimeType });
        log(`analyze: done in ${Date.now() - t0}ms (${analysis.imageQuality}, ${analysis.items.length} items)`);
        return send(res, 200, { provider: vision.name, analysis });
      } catch (e) {
        if (e instanceof VisionError) {
          return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec, manualEntry: e.manualEntry });
        }
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.', { manualEntry: true });
      }
    }

    if (req.method === 'POST' && url.pathname === '/api/estimate') {
      if (analyzeLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      if (globalAnalyzeLimited('all')) {
        return fail(res, 429, 'RATE_LIMITED', 'The scanner is busy. Please wait a minute.', { retryAfterSec: 60, manualEntry: true });
      }
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'IMAGE_TOO_LARGE', 'The request is too large.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
      const name = typeof body?.name === 'string' ? body.name.trim() : '';
      if (name.length < 2 || name.length > 80) return fail(res, 400, 'BAD_NAME', 'name must be 2 to 80 characters.');
      if (typeof vision.estimateMeal !== 'function') return fail(res, 501, 'NOT_SUPPORTED', 'This AI provider cannot estimate from a name.', { manualEntry: true });
      try {
        const t0 = Date.now();
        const estimate = await vision.estimateMeal({ name });
        log(`estimate: done in ${Date.now() - t0}ms`);
        return send(res, 200, { provider: vision.name, estimate });
      } catch (e) {
        if (e instanceof VisionError) {
          return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec, manualEntry: e.manualEntry });
        }
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.', { manualEntry: true });
      }
    }

    if (req.method === 'POST' && url.pathname === '/api/parse-meal') {
      if (analyzeLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      if (globalAnalyzeLimited('all')) {
        return fail(res, 429, 'RATE_LIMITED', 'The scanner is busy. Please wait a minute.', { retryAfterSec: 60, manualEntry: true });
      }
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'IMAGE_TOO_LARGE', 'The request is too large.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (text.length < 2 || text.length > 400) return fail(res, 400, 'BAD_NAME', 'text must be 2 to 400 characters.');
      if (typeof vision.analyzeText !== 'function') return fail(res, 501, 'NOT_SUPPORTED', 'This AI provider cannot read a described meal.', { manualEntry: true });
      try {
        const t0 = Date.now();
        // The sentence is held in memory for this request only: never written to disk, never logged.
        const analysis = await vision.analyzeText({ text });
        log(`parse-meal: done in ${Date.now() - t0}ms (${analysis.items.length} items)`);
        return send(res, 200, { provider: vision.name, analysis });
      } catch (e) {
        if (e instanceof VisionError) {
          return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec, manualEntry: e.manualEntry });
        }
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.', { manualEntry: true });
      }
    }

    if (req.method === 'POST' && url.pathname === '/api/chat') {
      if (analyzeLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      if (globalAnalyzeLimited('all')) {
        return fail(res, 429, 'RATE_LIMITED', 'The assistant is busy. Please wait a minute.', { retryAfterSec: 60, manualEntry: true });
      }
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'IMAGE_TOO_LARGE', 'The request is too large.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (text.length < 1 || text.length > 400) return fail(res, 400, 'BAD_NAME', 'text must be 1 to 400 characters.');
      // Only the last few turns, only role + text, each capped: this is all the model ever sees of the conversation.
      const history = (Array.isArray(body?.history) ? body.history : [])
        .filter((m) => m && (m.role === 'user' || m.role === 'nomi') && typeof m.text === 'string' && m.text.trim())
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 400) }));
      const lang = typeof body?.lang === 'string' && /^[a-z]{2}$/.test(body.lang) ? body.lang : 'en';
      if (typeof vision.chatTurn !== 'function') return fail(res, 501, 'NOT_SUPPORTED', 'This AI provider cannot chat.', { manualEntry: true });
      try {
        const t0 = Date.now();
        // The messages are held in memory for this request only: never written to disk, never logged.
        const turn = await vision.chatTurn({ text, history, lang });
        log(`chat: done in ${Date.now() - t0}ms (${turn.kind})`);
        return send(res, 200, { provider: vision.name, ...turn });
      } catch (e) {
        if (e instanceof VisionError) {
          return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec, manualEntry: e.manualEntry });
        }
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.', { manualEntry: true });
      }
    }

    if (req.method === 'POST' && url.pathname === '/api/transcribe') {
      if (analyzeLimited(ip)) return fail(res, 429, 'LOCAL_RATE_LIMIT', 'Too many requests, slow down.');
      const declared = Number(req.headers['content-length']);
      if (declared > MAX_BODY_BYTES) {
        res.setHeader('connection', 'close');
        return fail(res, 413, 'AUDIO_TOO_LARGE', 'The recording is too long.');
      }
      if (globalAnalyzeLimited('all')) {
        return fail(res, 429, 'RATE_LIMITED', 'The assistant is busy. Please wait a minute.', { retryAfterSec: 60, manualEntry: true });
      }
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'AUDIO_TOO_LARGE', 'The recording is too long.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
      const audio = typeof body?.audioBase64 === 'string' ? body.audioBase64 : '';
      const mime = typeof body?.mimeType === 'string' ? body.mimeType : '';
      if (!audio || !ALLOWED_AUDIO_MIME.includes(mime)) return fail(res, 400, 'BAD_AUDIO', 'Send the recording as base64 with an audio mimeType.');
      if (audio.length > MAX_AUDIO_BASE64) return fail(res, 413, 'AUDIO_TOO_LARGE', 'The recording is too long.');
      if (!BASE64.test(audio)) return fail(res, 400, 'BAD_AUDIO', 'audioBase64 must be base64.');
      if (typeof vision.transcribe !== 'function') return fail(res, 501, 'NOT_SUPPORTED', 'This AI provider cannot transcribe audio.', { manualEntry: true });
      try {
        const t0 = Date.now();
        // The recording is held in memory for this request only: never written to disk, never logged.
        const out = await vision.transcribe({ audioBase64: audio, mimeType: mime });
        log(`transcribe: done in ${Date.now() - t0}ms (${out.text.length} chars)`);
        return send(res, 200, { provider: vision.name, ...out });
      } catch (e) {
        if (e instanceof VisionError) {
          return fail(res, e.status, e.code, e.message, { retryAfterSec: e.retryAfterSec, manualEntry: e.manualEntry });
        }
        return fail(res, 500, 'INTERNAL', 'Unexpected server error.', { manualEntry: true });
      }
    }

    return fail(res, 404, 'NOT_FOUND', 'Unknown route.');
  };
}
