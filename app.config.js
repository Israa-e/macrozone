// Dynamic Expo config. Everything lives in app.json; this file only adds a build-time safety check.
//
// EXPO_PUBLIC_API_URL is inlined into the JavaScript bundle when the app is built (`expo export`,
// EAS Build). An empty or wrong value would not fail the build: it would ship an app whose scanner
// cannot reach any server. So a production build refuses to start without a valid public HTTPS address.
// Development (`expo start`) is unaffected: it finds the local server by itself.
//
// Deliberate escape hatch, for building an app WITHOUT the scanner: MACROZONE_ALLOW_NO_BACKEND=1.

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0|.*\.local$)/i;

function checkApiUrl() {
  if (process.env.NODE_ENV !== 'production') return;
  if (process.env.MACROZONE_ALLOW_NO_BACKEND === '1') {
    console.warn('[MacroZone] Building WITHOUT a scanner backend (MACROZONE_ALLOW_NO_BACKEND=1).');
    return;
  }
  const url = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();
  const fail = (why) => {
    throw new Error(
      `\n[MacroZone] Production build stopped: EXPO_PUBLIC_API_URL ${why}.\n` +
        `Set it in .env.production to the public HTTPS address of the deployed API, e.g.\n` +
        `  EXPO_PUBLIC_API_URL=https://your-service.onrender.com\n` +
        `(or set MACROZONE_ALLOW_NO_BACKEND=1 to build an app without the meal scanner).\n`,
    );
  };
  if (!url) fail('is empty');
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail(`is not a valid URL ("${url}")`);
  }
  if (parsed.protocol !== 'https:') fail(`must start with https:// (got "${url}"); Android release builds block plain http`);
  if (PRIVATE_HOST.test(parsed.hostname)) fail(`points at a local or private address ("${parsed.hostname}")`);
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) fail(`must be just the origin, without a path or query ("${url}")`);
}

module.exports = ({ config }) => {
  checkApiUrl();
  return config;
};
