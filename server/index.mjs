// MacroZone server (development). Plain Node, no dependencies.
// Run:  node server/index.mjs     (Node 20.12+; reads server/.env if present)
import http from 'node:http';
import { createHandler } from './app.mjs';
import { createUsdaClient } from './usda.mjs';
import { createVisionProvider } from './vision/index.mjs';

try {
  process.loadEnvFile(new URL('./.env', import.meta.url));
} catch {
  // no .env file: rely on real environment variables
}

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const usda = createUsdaClient({ apiKey: process.env.USDA_API_KEY });
const vision = createVisionProvider();

http.createServer(createHandler({ usda, vision })).listen(PORT, HOST, () => {
  console.log(
    `MacroZone server on http://${HOST}:${PORT} | USDA key ${process.env.USDA_API_KEY ? 'set' : 'MISSING'} | vision ${vision.name} ${vision.isConfigured() ? 'configured' : 'NOT configured (needs GEMINI_API_KEY and GEMINI_MODEL)'}`,
  );
});
