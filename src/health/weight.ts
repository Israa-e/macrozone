/** Weight history maths. Pure functions. Dates are UTC ISO strings; "days" are decided in local time. */
import type { GoalType } from './calc';

export type WeightEntry = { id: string; kg: number; at: string };

export const WEIGHT_LIMITS = { min: 25, max: 400 } as const;
const DAY_MS = 24 * 3600 * 1000;

export const roundKg = (n: number): number => Math.round(n * 10) / 10;
/** What is saved for a weight: two decimals, so a value typed in pounds (160 lb = 72.57 kg) is shown as 160.0 lb again instead of drifting to 160.1. Display still uses one decimal. */
export const storedKg = (n: number): number => Math.round(n * 100) / 100;

export type WeightError = 'required' | 'range';
export function validateKg(n: number): WeightError | null {
  if (!Number.isFinite(n)) return 'required';
  if (n < WEIGHT_LIMITS.min || n > WEIGHT_LIMITS.max) return 'range';
  return null;
}

const time = (iso: string): number => new Date(iso).getTime();
const sameLocalDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isValidEntry = (e: unknown): e is WeightEntry => {
  const x = e as WeightEntry;
  return (
    !!x &&
    typeof x.id === 'string' &&
    x.id.length > 0 &&
    typeof x.kg === 'number' &&
    validateKg(x.kg) === null &&
    typeof x.at === 'string' &&
    !Number.isNaN(time(x.at))
  );
};

/** Newest first. */
export const sortNewestFirst = (entries: WeightEntry[]): WeightEntry[] =>
  [...entries].sort((a, b) => time(b.at) - time(a.at));

/**
 * A new entry is a duplicate when the same weight is already logged on the same local day
 * (typically a double tap). `ignoreId` lets an edit be compared with the other entries only.
 */
export function isDuplicate(entries: WeightEntry[], kg: number, atIso: string, ignoreId?: string): boolean {
  const day = new Date(atIso);
  return entries.some((e) => e.id !== ignoreId && sameLocalDay(new Date(e.at), day) && Math.abs(e.kg - kg) < 0.05);
}

/** Current = newest entry, previous = the one before it. */
export function currentAndPrevious(entries: WeightEntry[]): { current: WeightEntry | null; previous: WeightEntry | null } {
  const s = sortNewestFirst(entries);
  return { current: s[0] ?? null, previous: s[1] ?? null };
}

/** Latest minus first measurement, or null with fewer than two entries. */
export function totalChange(entries: WeightEntry[]): number | null {
  if (entries.length < 2) return null;
  const s = sortNewestFirst(entries);
  return roundKg(s[0].kg - s[s.length - 1].kg);
}

export type Trend = { change: number; spanDays: number };

/**
 * Change over roughly the last `days` days: the latest entry compared with the last entry at or
 * before the cut-off, or, if history is shorter than the window, with the oldest entry inside it.
 * `spanDays` is the real time between the two, so the UI can say "over 4 days" honestly.
 */
export function trend(entries: WeightEntry[], now: Date, days: number): Trend | null {
  const s = sortNewestFirst(entries).filter((e) => time(e.at) <= now.getTime());
  if (s.length < 2) return null;
  const latest = s[0];
  const cutoff = now.getTime() - days * DAY_MS;
  const baseline = s.slice(1).find((e) => time(e.at) <= cutoff) ?? s[s.length - 1];
  if (baseline.id === latest.id) return null;
  return {
    change: roundKg(latest.kg - baseline.kg),
    spanDays: Math.max(0, Math.round(((time(latest.at) - time(baseline.at)) / DAY_MS) * 10) / 10),
  };
}

/** Entries from the last `days` days (all entries when days is null), oldest first, for the chart. */
export function inRange(entries: WeightEntry[], now: Date, days: number | null): WeightEntry[] {
  const cutoff = days === null ? -Infinity : now.getTime() - days * DAY_MS;
  return sortNewestFirst(entries)
    .filter((e) => time(e.at) >= cutoff && time(e.at) <= now.getTime())
    .reverse();
}

export type GoalProgress =
  | { kind: 'toward'; pct: number; remainingKg: number; reached: boolean } // lose/gain with a target weight
  | { kind: 'hold'; deltaKg: number; withinBand: boolean } // maintain
  | { kind: 'change'; deltaKg: number }; // lose/gain without a target weight

export const MAINTAIN_BAND_KG = 1;

/** Progress from the weight when the goal was set (`startKg`) toward `targetKg`. */
export function goalProgress(goal: GoalType, startKg: number, currentKg: number, targetKg?: number): GoalProgress {
  const delta = roundKg(currentKg - startKg);
  if (goal === 'maintain') return { kind: 'hold', deltaKg: delta, withinBand: Math.abs(delta) <= MAINTAIN_BAND_KG };
  if (targetKg === undefined || !Number.isFinite(targetKg)) return { kind: 'change', deltaKg: delta };
  const direction = targetKg >= startKg ? 1 : -1;
  const total = Math.abs(targetKg - startKg);
  if (total < 0.1) return { kind: 'change', deltaKg: delta };
  const done = (currentKg - startKg) * direction;
  const remaining = Math.max(0, (targetKg - currentKg) * direction);
  return {
    kind: 'toward',
    pct: Math.min(1, Math.max(0, done / total)),
    remainingKg: roundKg(remaining),
    reached: remaining <= 0.05,
  };
}
