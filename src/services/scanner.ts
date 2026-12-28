import { getApiBaseUrl } from '@/config/api';
import { AnalyzeResponse, ServerError, ServerErrorCode } from '@/nutrition/analysis';
import { MealEstimate } from '@/nutrition/suggest';
import { UsdaCandidate } from '@/nutrition/types';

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

async function request<T>(path: string, init: RequestInit, timeoutMs: number, outerSignal?: AbortSignal): Promise<T> {
  const base = getApiBaseUrl();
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
    // non-JSON answer (e.g. a hosting proxy's error page while the server starts); handled below
  }
  if (!res.ok) {
    // A proxy error page instead of our JSON means the backend is down or still waking up.
    if (body === null && res.status >= 500) throw new ScannerError('NETWORK', 'The server is unavailable.', true);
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
    100_000, // a sleeping free Render instance needs ~1 min to wake, plus the AI call itself
    signal,
  );
}

/** Finds the foods in a sentence the user spoke. Only the transcript text is sent, never audio. */
export function analyzeMealText(text: string, signal?: AbortSignal): Promise<AnalyzeResponse> {
  return request<AnalyzeResponse>(
    '/api/parse-meal',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) },
    70_000, // a sleeping free Render instance needs ~1 min to wake
    signal,
  );
}

export type ChatTurn = { kind: 'meal'; analysis: AnalyzeResponse['analysis'] } | { kind: 'reply'; reply: string };

/** One chat turn: Nomi either answers in words or finds the foods you said you ate. Only the last few text messages are sent, never photos or audio. */
export function chatTurn(text: string, history: { role: 'user' | 'nomi'; text: string }[], lang: string, signal?: AbortSignal): Promise<ChatTurn> {
  return request<ChatTurn>(
    '/api/chat',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, history, lang }) },
    70_000, // a sleeping free Render instance needs ~1 min to wake
    signal,
  );
}

/** Turns a short recording into text in whatever language was spoken. Only call after the user agreed to send audio. */
export function transcribeAudio(audioBase64: string, mimeType: 'audio/mp4', signal?: AbortSignal): Promise<{ text: string; language?: string }> {
  return request<{ text: string; language?: string }>(
    '/api/transcribe',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audioBase64, mimeType }) },
    70_000, // a sleeping free Render instance needs ~1 min to wake
    signal,
  );
}

/** AI estimate of one typical serving of a typed meal name (calories and macros). */
export async function estimateMeal(name: string, signal?: AbortSignal): Promise<MealEstimate> {
  const r = await request<{ estimate: MealEstimate }>(
    '/api/estimate',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) },
    70_000, // a sleeping free Render instance needs ~1 min to wake
    signal,
  );
  return r.estimate;
}

export async function searchUsda(query: string): Promise<UsdaCandidate[]> {
  const r = await request<{ results: UsdaCandidate[] }>(`/api/usda/search?q=${encodeURIComponent(query)}&limit=5`, { method: 'GET' }, 15_000);
  return r.results;
}

/**
 * Free hosting can put the server to sleep when idle; the first request then takes a while.
 * Called when the scanner opens so the server is awake by the time a photo is ready. Fire and forget.
 */
export function warmUpServer(): void {
  const base = getApiBaseUrl();
  if (!base) return;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 70_000);
  fetch(`${base}/health`, { signal: ctl.signal })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
}
