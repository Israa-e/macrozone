import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnalyzeResponse, ServerError, ServerErrorCode } from '@/nutrition/analysis';
import { UsdaCandidate } from '@/nutrition/types';

const URL_KEY = 'scannerServerUrl';
// The server address is not a secret (API keys live only on the server). It can be preset
// at build time and is editable in Settings.
const DEFAULT_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

export type ClientErrorCode = ServerErrorCode | 'NO_SERVER' | 'CANCELED';

export class ScannerError extends Error {
  code: ClientErrorCode;
  manualEntry: boolean;
  retryAfterSec?: number;
  constructor(code: ClientErrorCode, message: string, manualEntry = false, retryAfterSec?: number) {
    super(message);
    this.code = code;
    this.manualEntry = manualEntry;
    this.retryAfterSec = retryAfterSec;
  }
}

export const normalizeServerUrl = (raw: string): string => raw.trim().replace(/\/+$/, '');
export const isValidServerUrl = (raw: string): boolean => /^https?:\/\/[^\s/]+(:\d+)?(\/\S*)?$/i.test(normalizeServerUrl(raw));

export async function getServerUrl(): Promise<string> {
  return (await AsyncStorage.getItem(URL_KEY)) ?? DEFAULT_URL;
}

export async function setServerUrl(url: string): Promise<void> {
  const clean = normalizeServerUrl(url);
  if (clean) await AsyncStorage.setItem(URL_KEY, clean);
  else await AsyncStorage.removeItem(URL_KEY);
}

async function request<T>(path: string, init: RequestInit, timeoutMs: number, outerSignal?: AbortSignal): Promise<T> {
  const base = normalizeServerUrl(await getServerUrl());
  if (!base) throw new ScannerError('NO_SERVER', 'No scanner server is set.', true);

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  const onOuterAbort = () => ctl.abort();
  outerSignal?.addEventListener('abort', onOuterAbort);
  let res: Response;
  try {
    res = await fetch(base + path, { ...init, signal: ctl.signal });
  } catch {
    if (outerSignal?.aborted) throw new ScannerError('CANCELED', 'Canceled.');
    throw new ScannerError(ctl.signal.aborted ? 'TIMEOUT' : 'NETWORK', 'Could not reach the server.', true);
  } finally {
    clearTimeout(timer);
    outerSignal?.removeEventListener('abort', onOuterAbort);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // non-JSON answer; handled by status below
  }
  if (!res.ok) {
    const err = (body as ServerError | null)?.error;
    throw new ScannerError(err?.code ?? 'INTERNAL', err?.message ?? `Server error (${res.status}).`, err?.manualEntry ?? true, err?.retryAfterSec);
  }
  return body as T;
}

/** Sends one compressed photo. Only call after the user has approved sending it. */
export function analyzePhoto(image: { base64: string; mimeType: string }, signal?: AbortSignal): Promise<AnalyzeResponse> {
  return request<AnalyzeResponse>(
    '/api/analyze',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image: image.base64, mimeType: image.mimeType, consent: true }),
    },
    60_000,
    signal,
  );
}

export async function searchUsda(query: string): Promise<UsdaCandidate[]> {
  const r = await request<{ results: UsdaCandidate[] }>(`/api/usda/search?q=${encodeURIComponent(query)}&limit=5`, { method: 'GET' }, 15_000);
  return r.results;
}
