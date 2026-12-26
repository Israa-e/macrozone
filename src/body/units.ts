/**
 * The ONE measurement-system module. Everything is stored canonically (centimetres, kilograms) and converted only at the
 * edge, when a value is shown or typed. The user picks a single system in Settings; every screen reads it from `useUnits()`.
 *
 *   metric   : kg · cm · km · °C
 *   imperial : lb · ft + in (height) / in (body measurements) · mi · °F
 *
 * Pure functions, no React, no storage: this file is covered by tests/units.test.mjs.
 */
export type MeasurementSystem = 'metric' | 'imperial';
export type LengthUnit = 'cm' | 'in';
export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';
export type TemperatureUnit = 'c' | 'f';

/** What a system means for each kind of quantity. `height` is ft + in in imperial; `length` (body measurements) is in. */
export type Units = {
  system: MeasurementSystem;
  length: LengthUnit;
  weight: WeightUnit;
  distance: DistanceUnit;
  temperature: TemperatureUnit;
};

export const MEASUREMENT_SYSTEMS: readonly MeasurementSystem[] = ['metric', 'imperial'];
export const DEFAULT_SYSTEM: MeasurementSystem = 'metric';
export const isMeasurementSystem = (v: unknown): v is MeasurementSystem => v === 'metric' || v === 'imperial';

export const unitsFor = (system: MeasurementSystem): Units =>
  system === 'imperial'
    ? { system, length: 'in', weight: 'lb', distance: 'mi', temperature: 'f' }
    : { system, length: 'cm', weight: 'kg', distance: 'km', temperature: 'c' };

export const DEFAULT_UNITS: Units = unitsFor(DEFAULT_SYSTEM);

export const CM_PER_IN = 2.54;
export const IN_PER_FT = 12;
export const KG_PER_LB = 0.45359237;
export const KM_PER_MI = 1.609344;

export const isLengthUnit = (u: unknown): u is LengthUnit => u === 'cm' || u === 'in';
export const isWeightUnit = (u: unknown): u is WeightUnit => u === 'kg' || u === 'lb';

// ---------------------------------------------------------------- conversions (display <-> canonical)
export const toCm = (v: number, u: LengthUnit): number => (u === 'in' ? v * CM_PER_IN : v);
export const fromCm = (cm: number, u: LengthUnit): number => (u === 'in' ? cm / CM_PER_IN : cm);
export const toKg = (v: number, u: WeightUnit): number => (u === 'lb' ? v * KG_PER_LB : v);
export const fromKg = (kg: number, u: WeightUnit): number => (u === 'lb' ? kg / KG_PER_LB : kg);
export const toKm = (v: number, u: DistanceUnit): number => (u === 'mi' ? v * KM_PER_MI : v);
export const fromKm = (km: number, u: DistanceUnit): number => (u === 'mi' ? km / KM_PER_MI : km);
export const toCelsius = (v: number, u: TemperatureUnit): number => (u === 'f' ? ((v - 32) * 5) / 9 : v);
export const fromCelsius = (c: number, u: TemperatureUnit): number => (u === 'f' ? (c * 9) / 5 + 32 : c);

/** Height as feet + inches. `inch` has `decimals` places (default 0) and never reaches 12: 5 ft 11.6 in rounds up to 6 ft 0 in. */
export function cmToFeetInches(cm: number, decimals = 0): { ft: number; inch: number } {
  const f = 10 ** decimals;
  const total = Math.round((cm / CM_PER_IN) * f) / f;
  let ft = Math.floor(total / IN_PER_FT);
  let inch = Math.round((total - ft * IN_PER_FT) * f) / f;
  if (inch >= IN_PER_FT) {
    ft += 1;
    inch = 0;
  }
  return { ft, inch };
}
export const feetInchesToCm = (ft: number, inch: number): number => (ft * IN_PER_FT + inch) * CM_PER_IN;

// ---------------------------------------------------------------- rounding / text (language-neutral, "." decimals)
/** Rounds to `decimals` places without floating-point noise (1.005 -> 1.01). */
export const roundTo = (v: number, decimals: number): number => {
  const f = 10 ** decimals;
  return Math.round((v + Number.EPSILON) * f) / f;
};

/** A length as text in the unit, one decimal ("29.3"). */
export const lenText = (cm: number, u: LengthUnit): string => fromCm(cm, u).toFixed(1);
/** A weight as text in the unit, one decimal. */
export const weightText = (kg: number, u: WeightUnit): string => fromKg(kg, u).toFixed(1);

/** Re-expresses a number the user typed (e.g. "74,5") in another unit, so changing the unit keeps what was entered. */
export function convertTyped(text: string, from: LengthUnit, to: LengthUnit): string {
  if (from === to) return text;
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return text;
  return fromCm(toCm(Number(t), from), to).toFixed(1);
}
export function convertTypedWeight(text: string, from: WeightUnit, to: WeightUnit): string {
  if (from === to) return text;
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return text;
  return fromKg(toKg(Number(t), from), to).toFixed(1);
}

/** A limit shown in an error message, whole numbers ("16" in, not "15.7"). */
export const limitText = (cm: number, u: LengthUnit): string => String(Math.round(fromCm(cm, u)));

/**
 * Weight typed in `unit` -> kg to store. Metric keeps the typed value; imperial keeps two decimals of kg (not one), so a value
 * typed as 160 lb (72.57 kg) shows as 160.0 lb again instead of drifting to 160.1 lb.
 */
export const kgFromTyped = (n: number, unit: WeightUnit): number => (unit === 'kg' ? n : roundTo(toKg(n, unit), 2));
