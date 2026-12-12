import { UsdaError } from './usda.mjs';
import { VisionError } from './vision/gemini.mjs';

export const MAX_BODY_BYTES = 6 * 1024 * 1024; // ~4.5 MB of image once base64-encoded
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

function makeLimiter(perMinute) {
  const hits = new Map();
  return (ip) => {
    const t = Date.now();
    const recent = (hits.get(ip) ?? []).filter((x) => t - x < 60_000);
    recent.push(t);
    hits.set(ip, recent);
    return recent.length > perMinute;
  };
}

const send = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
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

/** Builds the HTTP handler. `usda` and `vision` are injected so tests can use fakes. */
export function createHandler({ usda, vision }) {
  const searchLimited = makeLimiter(30);
  const analyzeLimited = makeLimiter(10);

  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const ip = req.socket.remoteAddress ?? 'unknown';

    if (req.method === 'GET' && url.pathname === '/health') {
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
      let body;
      try {
        body = await readJson(req);
      } catch (e) {
        if (e.code === 'TOO_LARGE') return fail(res, 413, 'IMAGE_TOO_LARGE', 'The image is too large. Photos are compressed before upload.');
        return fail(res, 400, 'BAD_JSON', 'Request body must be JSON.');
      }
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
        return send(res, 200, { provider: vision.name, analysis });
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
