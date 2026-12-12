import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * The ONE place that decides which backend the app talks to. Users never see or set this.
 *
 *  - Production builds: `EXPO_PUBLIC_API_URL`, read from `.env.production` at build time.
 *    It is the public address of the deployed server (not a secret). If it is empty the scanner
 *    reports itself as unavailable; manual meal entry keeps working. There is no fallback to a LAN address.
 *  - Development (`__DEV__`): the dev machine running `npm run server` on port 8787. The address is
 *    derived from the Metro host, so no configuration is needed on a phone or emulator.
 *    Optional override: `EXPO_PUBLIC_DEV_API_URL` (e.g. in `.env.development.local`).
 *
 * API keys (Gemini, USDA) live only on the server and must never be added here or to any
 * `EXPO_PUBLIC_*` variable: those are bundled into the app and readable by anyone.
 */
const DEV_SERVER_PORT = 8787;

const clean = (url: string | undefined): string => (url ?? '').trim().replace(/\/+$/, '');

function devApiUrl(): string {
  const override = clean(process.env.EXPO_PUBLIC_DEV_API_URL);
  if (override) return override;
  if (Platform.OS === 'web') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return `http://${host}:${DEV_SERVER_PORT}`;
  }
  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.5:8081"
  const host = hostUri?.split(':')[0];
  return host ? `http://${host}:${DEV_SERVER_PORT}` : '';
}

/** Base URL without a trailing slash, or '' when the scanner backend is not configured. */
export function getApiBaseUrl(): string {
  return __DEV__ ? devApiUrl() : clean(process.env.EXPO_PUBLIC_API_URL);
}
