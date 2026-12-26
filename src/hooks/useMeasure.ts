import { useScanLang } from '@/components/scan/ScanLang';
import { cmToFeetInches, fromCm, fromKg, roundTo } from '@/body/units';
import { useUnits } from '@/hooks/useUnits';

/**
 * Formats stored values (cm, kg) in the measurement system chosen in Settings, in the language chosen in Settings:
 * the right unit, the right decimal separator, western digits. Screens never convert or format a measurement by hand.
 * Must be used inside ScanLangProvider.
 */
export function useMeasure() {
  const { length, weight, system } = useUnits();
  const { fixed, trim, signed, int, unit } = useScanLang();
  const lengthLabel = unit(length);
  const weightLabel = unit(weight);
  return {
    system,
    length,
    weight,
    /** Unit symbols in the current language. */
    lengthLabel,
    weightLabel,
    /** Body measurement: "29.3" (no unit). */
    len: (cm: number, digits = 1) => fixed(fromCm(cm, length), digits),
    /** Body measurement with its unit: "29.3 in". */
    lenU: (cm: number, digits = 1) => `${fixed(fromCm(cm, length), digits)} ${lengthLabel}`,
    lenDelta: (cm: number) => signed(fromCm(cm, length), 1),
    /** A body-measurement amount stored in cm, as a number in the displayed unit. */
    lenValue: (cm: number) => fromCm(cm, length),
    /** Weight: "72.5" (no unit) and with unit. */
    wt: (kg: number, digits = 1) => fixed(fromKg(kg, weight), digits),
    wtU: (kg: number, digits = 1) => `${fixed(fromKg(kg, weight), digits)} ${weightLabel}`,
    wtDelta: (kg: number) => signed(fromKg(kg, weight), 1),
    wtValue: (kg: number) => fromKg(kg, weight),
    /** A rounded distance/limit that is part of a sentence: whole numbers, trailing zeros dropped ("2.2"). */
    wtTrim: (kg: number) => trim(fromKg(kg, weight), 1),
    lenTrim: (cm: number) => trim(fromCm(cm, length), 1),
    /** Height: "175 cm" in metric, "5 ft 9 in" in imperial. */
    height: (cm: number) => {
      if (length === 'cm') return `${int(Math.round(cm))} ${unit('cm')}`;
      const { ft, inch } = cmToFeetInches(cm, 0);
      return `${int(ft)} ${unit('ft')} ${int(roundTo(inch, 0))} ${unit('in')}`;
    },
  };
}

export type Measure = ReturnType<typeof useMeasure>;
