/**
 * Typing height and weight in the unit the person prefers (cm or ft + in, kg or lb). Pure functions, no React.
 * Everything is converted to centimetres and kilograms before it is validated or stored.
 */
import { CM_PER_IN, KG_PER_LB } from '@/body/units';
import { LIMITS } from './calc';

export type HeightMode = 'cm' | 'ftin';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** "74,5", "٧٤٫٥" and "74.5" all mean the same number. Returns NaN for anything that is not a plain non-negative number. */
export function parseDecimal(text: string): number {
  const t = text
    .trim()
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[,٫]/g, '.');
  return /^(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : NaN;
}

/** A whole-number field (feet, inches, age). NaN when empty or not a whole number. */
export function parseWhole(text: string): number {
  const n = parseDecimal(text);
  return Number.isInteger(n) ? n : NaN;
}

/** A height in whole inches, split into feet and inches (170 cm -> 5 ft 7 in). */
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const total = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(total / 12), inch: total % 12 };
}

export const ftInToCm = (ft: number, inch: number): number => (ft * 12 + inch) * CM_PER_IN;

/** Weight text with one decimal, without a trailing ".0" ("68.5", "70"). */
export const trimNumber = (n: number): string => String(Math.round(n * 10) / 10);

export const kgToLb = (kg: number): number => kg / KG_PER_LB;
export const lbToKg = (lb: number): number => lb * KG_PER_LB;

/** The limits as whole numbers that really are valid in each unit (the lower one rounds up, the upper one down). */
export const heightLimitsFtIn = () => ({
  min: cmToFtInCeil(LIMITS.heightCm.min),
  max: cmToFtInFloor(LIMITS.heightCm.max),
});
export const weightLimitsLb = () => ({ min: Math.ceil(kgToLb(LIMITS.weightKg.min)), max: Math.floor(kgToLb(LIMITS.weightKg.max)) });

function split(totalInches: number) {
  return { ft: Math.floor(totalInches / 12), inch: totalInches % 12 };
}
const cmToFtInCeil = (cm: number) => split(Math.ceil(cm / CM_PER_IN - 1e-9));
const cmToFtInFloor = (cm: number) => split(Math.floor(cm / CM_PER_IN + 1e-9));

export type HeightResult = { cm: number } | { error: 'required' | 'inches' | 'range' };

/** Reads what was typed for the height. In ft + in mode the inches may be left empty (= 0) but must be below 12. */
export function readHeight(mode: HeightMode, cmText: string, ftText: string, inText: string): HeightResult {
  let cm: number;
  if (mode === 'cm') {
    if (cmText.trim() === '') return { error: 'required' };
    cm = parseDecimal(cmText);
    if (Number.isNaN(cm)) return { error: 'range' };
  } else {
    if (ftText.trim() === '') return { error: 'required' };
    const ft = parseWhole(ftText);
    const inch = inText.trim() === '' ? 0 : parseDecimal(inText);
    if (Number.isNaN(ft)) return { error: 'range' };
    if (Number.isNaN(inch) || inch >= 12) return { error: 'inches' };
    cm = ftInToCm(ft, inch);
  }
  return cm >= LIMITS.heightCm.min && cm <= LIMITS.heightCm.max ? { cm } : { error: 'range' };
}

export type WeightResult = { kg: number } | { error: 'required' | 'range' };

/** Reads a typed weight (kg or lb), validated against the app's kg limits. */
export function readWeight(unit: 'kg' | 'lb', text: string, limits: { min: number; max: number } = LIMITS.weightKg): WeightResult {
  if (text.trim() === '') return { error: 'required' };
  const n = parseDecimal(text);
  if (Number.isNaN(n)) return { error: 'range' };
  const kg = unit === 'lb' ? lbToKg(n) : n;
  return kg >= limits.min - 1e-9 && kg <= limits.max + 1e-9 ? { kg } : { error: 'range' };
}
