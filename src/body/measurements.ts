/** Body measurement data model and maths. Pure functions (no storage, no React). All lengths are centimetres. */
import { LengthUnit, toCm } from './units';
import { normalizeDigits } from '@/i18n/format';

export const MEASURE_KEYS = [
  'waist',
  'hips',
  'chest',
  'shoulders',
  'armL',
  'armR',
  'thighL',
  'thighR',
  'neck',
  'calfL',
  'calfR',
  'inseam',
] as const;
export type MeasureKey = (typeof MEASURE_KEYS)[number];

/** Plausible range per area (cm): a circumference, except shoulders (width) and inseam (length). Anything outside is refused as a typing mistake. */
export const MEASURE_LIMITS: Record<MeasureKey, { min: number; max: number }> = {
  waist: { min: 40, max: 250 },
  hips: { min: 50, max: 250 },
  chest: { min: 50, max: 250 },
  /** point-to-point width across the shoulders, not a circumference */
  shoulders: { min: 30, max: 70 },
  armL: { min: 12, max: 80 },
  armR: { min: 12, max: 80 },
  thighL: { min: 25, max: 120 },
  thighR: { min: 25, max: 120 },
  neck: { min: 20, max: 70 },
  calfL: { min: 17, max: 70 },
  calfR: { min: 17, max: 70 },
  /** floor to crotch along the inside of the leg: a length, not a circumference */
  inseam: { min: 40, max: 120 },
};

export const THIGH_LOCATION_MAX = 80;

export type MeasureValues = Partial<Record<MeasureKey, number>>;

/** One measurement session. `date` is the local calendar day (YYYY-MM-DD) chosen by the user. */
export type BodyRecord = {
  id: string;
  date: string;
  values: MeasureValues;
  /** Free text describing where on the thigh the tape was placed, so it can be repeated. */
  thighLocation?: string;
  createdAt: string;
  updatedAt: string;
};

const DAY_MS = 24 * 3600 * 1000;

export const roundCm = (n: number): number => Math.round(n * 10) / 10;

export type MeasureError = 'required' | 'number' | 'positive' | 'range';

/** Validates the text typed for one area, in cm or inches. Accepts "74.5" and "74,5". The value returned is in cm. */
export function validateMeasureText(key: MeasureKey, text: string, unit: LengthUnit = 'cm'): { ok: true; value: number } | { ok: false; error: MeasureError } {
  const t = normalizeDigits(text);
  if (t === '') return { ok: false, error: 'required' };
  if (!/^-?\d+(\.\d+)?$/.test(t)) return { ok: false, error: 'number' };
  const typed = Number(t);
  if (!Number.isFinite(typed)) return { ok: false, error: 'number' };
  if (typed <= 0) return { ok: false, error: 'positive' };
  const n = toCm(typed, unit); // always stored in cm
  const { min, max } = MEASURE_LIMITS[key];
  if (n < min || n > max) return { ok: false, error: 'range' };
  return { ok: true, value: roundCm(n) };
}

export const validateMeasureNumber = (key: MeasureKey, n: number): MeasureError | null => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'number';
  if (n <= 0) return 'positive';
  const { min, max } = MEASURE_LIMITS[key];
  return n < min || n > max ? 'range' : null;
};

// ------------------------------------------------------------------ dates
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses YYYY-MM-DD as a LOCAL date at noon (never shifts day with the time zone). Null when not a real date. */
export function parseDay(day: string): Date | null {
  const m = DATE_RE.exec(day);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d, 12, 0, 0);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

export const toDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDays = (day: string, n: number): string => {
  const d = parseDay(day);
  if (!d) return day;
  d.setDate(d.getDate() + n);
  return toDay(d);
};

export type DateError = 'invalid' | 'future' | 'old';
export function validateDay(day: string, now: Date = new Date()): DateError | null {
  const d = parseDay(day);
  if (!d) return 'invalid';
  if (day > toDay(now)) return 'future';
  if (d.getFullYear() < 1900) return 'old';
  return null;
}

const dayMs = (day: string): number => parseDay(day)?.getTime() ?? NaN;
export const daysBetween = (a: string, b: string): number => Math.round((dayMs(b) - dayMs(a)) / DAY_MS);

// ------------------------------------------------------------------ records
export const isValidRecord = (r: unknown): r is BodyRecord => {
  const x = r as BodyRecord;
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !x.id) return false;
  if (typeof x.date !== 'string' || parseDay(x.date) === null) return false;
  if (typeof x.createdAt !== 'string' || Number.isNaN(Date.parse(x.createdAt))) return false;
  if (typeof x.updatedAt !== 'string' || Number.isNaN(Date.parse(x.updatedAt))) return false;
  if (!x.values || typeof x.values !== 'object' || Array.isArray(x.values)) return false;
  for (const [k, v] of Object.entries(x.values)) {
    if (!(MEASURE_KEYS as readonly string[]).includes(k)) return false;
    if (validateMeasureNumber(k as MeasureKey, v as number) !== null) return false;
  }
  if (Object.keys(x.values).length === 0) return false;
  if (x.thighLocation !== undefined && (typeof x.thighLocation !== 'string' || x.thighLocation.length > THIGH_LOCATION_MAX)) return false;
  return true;
};

/** Newest first: by date, then by creation time (so two sessions on one day keep their order). */
export const sortNewestFirst = (records: BodyRecord[]): BodyRecord[] =>
  [...records].sort((a, b) => (a.date === b.date ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : a.date < b.date ? 1 : -1));

/** Keeps only the entered (valid) values. Missing areas stay missing, never 0. */
export function cleanValues(values: MeasureValues): MeasureValues {
  const out: MeasureValues = {};
  for (const k of MEASURE_KEYS) {
    const v = values[k];
    if (v !== undefined && validateMeasureNumber(k, v) === null) out[k] = roundCm(v);
  }
  return out;
}

// ------------------------------------------------------------------ latest / previous / change
export type PointOf = { value: number; date: string; id: string };

/** All recorded values of one area, oldest first. Records without the area are skipped (not zero). */
export function seriesOf(records: BodyRecord[], key: MeasureKey): PointOf[] {
  return sortNewestFirst(records)
    .filter((r) => r.values[key] !== undefined)
    .map((r) => ({ value: r.values[key] as number, date: r.date, id: r.id }))
    .reverse();
}

export type Change = {
  latest: PointOf | null;
  previous: PointOf | null;
  /** latest - previous in cm (1 decimal), null without a previous value. */
  diffCm: number | null;
  /** Percentage of the previous value; null without a previous value. */
  pct: number | null;
  direction: 'up' | 'down' | 'same' | null;
};

export function changeOf(records: BodyRecord[], key: MeasureKey): Change {
  const s = seriesOf(records, key);
  const latest = s[s.length - 1] ?? null;
  const previous = s[s.length - 2] ?? null;
  if (!latest || !previous) return { latest, previous: null, diffCm: null, pct: null, direction: null };
  const diffCm = roundCm(latest.value - previous.value);
  return {
    latest,
    previous,
    diffCm,
    pct: previous.value > 0 ? Math.round(((latest.value - previous.value) / previous.value) * 1000) / 10 : null,
    direction: diffCm > 0 ? 'up' : diffCm < 0 ? 'down' : 'same',
  };
}

export const latestDate = (records: BodyRecord[]): string | null => sortNewestFirst(records)[0]?.date ?? null;

/** How many of the areas have at least one recorded value. */
export function completion(records: BodyRecord[]): { done: number; total: number; missing: MeasureKey[] } {
  const missing = MEASURE_KEYS.filter((k) => !records.some((r) => r.values[k] !== undefined));
  return { done: MEASURE_KEYS.length - missing.length, total: MEASURE_KEYS.length, missing: [...missing] };
}

// ------------------------------------------------------------------ filters
export type RangeKey = '7' | '30' | '90' | '180' | 'all';
export const RANGE_DAYS: Record<RangeKey, number | null> = { '7': 7, '30': 30, '90': 90, '180': 180, all: null };

/** Records inside the window ending today (inclusive). Records dated in the future are never shown. */
export function filterRange(records: BodyRecord[], range: RangeKey, now: Date = new Date()): BodyRecord[] {
  const days = RANGE_DAYS[range];
  const today = toDay(now);
  const from = days === null ? '0000-00-00' : addDays(today, -days);
  return records.filter((r) => r.date >= from && r.date <= today);
}

// ------------------------------------------------------------------ comparing two dates
export type Snapshot = Partial<Record<MeasureKey, { value: number; date: string }>>;

/**
 * The state of the body "as of" a day: for every area the newest value recorded on or before that day.
 * Each value keeps its own date, so the UI can say when it was really measured. Missing areas stay missing.
 */
export function snapshotAt(records: BodyRecord[], day: string): Snapshot {
  const out: Snapshot = {};
  const sorted = sortNewestFirst(records).filter((r) => r.date <= day);
  for (const k of MEASURE_KEYS) {
    const r = sorted.find((x) => x.values[k] !== undefined);
    if (r) out[k] = { value: r.values[k] as number, date: r.date };
  }
  return out;
}

export type CompareRow = { key: MeasureKey; from: number | null; to: number | null; diffCm: number | null; direction: 'up' | 'down' | 'same' | null };

/** Row per area. The difference exists only when BOTH dates have a value. */
export function compareSnapshots(a: Snapshot, b: Snapshot): CompareRow[] {
  return MEASURE_KEYS.map((key) => {
    const from = a[key]?.value ?? null;
    const to = b[key]?.value ?? null;
    if (from === null || to === null) return { key, from, to, diffCm: null, direction: null };
    const diffCm = roundCm(to - from);
    return { key, from, to, diffCm, direction: diffCm > 0 ? 'up' : diffCm < 0 ? 'down' : 'same' };
  });
}

/** Distinct record days, newest first. */
export const recordDays = (records: BodyRecord[]): string[] => [...new Set(sortNewestFirst(records).map((r) => r.date))];

/** "+2.0" / "-1.5" / "0.0": plain signs so numbers read the same in both languages. */
export const formatCmDelta = (n: number): string => (n > 0 ? `+${n.toFixed(1)}` : n < 0 ? `-${Math.abs(n).toFixed(1)}` : '0.0');
