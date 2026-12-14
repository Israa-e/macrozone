// MacroZone API server. Plain Node, no dependencies.
// Local:  node server/index.mjs   (reads server/.env if present)
// Render: node index.mjs          (configuration comes from Render environment variables)
import http from 'node:http';
import { createHandler } from './app.mjs';
import { createUsdaClient } from './usda.mjs';
import { createVisionProvider } from './vision/index.mjs';

try {
  process.loadEnvFile(new URL('./.env', import.meta.url));
} catch {
  // no .env file (production): rely on real environment variables
}

// Render sets PORT and requires binding to 0.0.0.0.
const PORT = Number(process.env.PORT) || 8787;
const HOST = '0.0.0.0';
const list = (v) => (v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

const usda = createUsdaClient({ apiKey: process.env.USDA_API_KEY });
const vision = createVisionProvider();
const handler = createHandler({
  usda,
  vision,
  corsOrigins: list(process.env.CORS_ORIGINS),
  // Render always runs behind its own proxy; set TRUST_PROXY=true elsewhere if you also use one.
  trustProxy: Boolean(process.env.RENDER) || process.env.TRUST_PROXY === 'true',
  globalAnalyzePerMinute: Number(process.env.GLOBAL_ANALYZE_PER_MINUTE) || 30,
  log: (m) => console.log(m),
});

const server = http.createServer((req, res) => {
  handler(req, res).catch(() => {
    // last-resort guard: never crash the process or leak details on an unexpected error
    if (!res.headersSent) {
      res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: { code: 'INTERNAL', message: 'Unexpected server error.' } }));
  });
});
// slow or stalled uploads must not hold connections open
server.requestTimeout = 60_000;
server.headersTimeout = 20_000;
server.keepAliveTimeout = 65_000; // longer than Render's proxy idle timeout

server.listen(PORT, HOST, () => {
  // Status only. Keys, request bodies and photos are never logged.
  console.log(
    `MacroZone server listening on ${HOST}:${PORT} | USDA key ${process.env.USDA_API_KEY ? 'set' : 'MISSING'} | vision ${vision.name} ${vision.isConfigured() ? 'configured' : 'NOT configured (needs GEMINI_API_KEY and GEMINI_MODEL)'}`,
  );
});

// Render stops instances with SIGTERM: finish in-flight requests, then exit.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
