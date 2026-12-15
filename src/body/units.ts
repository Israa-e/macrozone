/** Units the user can type and read values in. Everything is stored in centimetres and kilograms: units only change what is shown or typed. */
export type LengthUnit = 'cm' | 'in';
export type WeightUnit = 'kg' | 'lb';
export type Units = { length: LengthUnit; weight: WeightUnit };

export const DEFAULT_UNITS: Units = { length: 'cm', weight: 'kg' };
export const CM_PER_IN = 2.54;
export const KG_PER_LB = 0.45359237;

export const isLengthUnit = (u: unknown): u is LengthUnit => u === 'cm' || u === 'in';
export const isWeightUnit = (u: unknown): u is WeightUnit => u === 'kg' || u === 'lb';

export const toCm = (v: number, u: LengthUnit): number => (u === 'in' ? v * CM_PER_IN : v);
export const fromCm = (cm: number, u: LengthUnit): number => (u === 'in' ? cm / CM_PER_IN : cm);
export const toKg = (v: number, u: WeightUnit): number => (u === 'lb' ? v * KG_PER_LB : v);
export const fromKg = (kg: number, u: WeightUnit): number => (u === 'lb' ? kg / KG_PER_LB : kg);

/** A length as text in the unit, one decimal ("29.3"). */
export const lenText = (cm: number, u: LengthUnit): string => fromCm(cm, u).toFixed(1);
/** A weight as text in the unit, one decimal. */
export const weightText = (kg: number, u: WeightUnit): string => fromKg(kg, u).toFixed(1);

/** Re-expresses a number the user typed (e.g. "74,5") in another unit, so toggling the unit keeps what was entered. */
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
