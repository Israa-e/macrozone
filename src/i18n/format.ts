import { intlLocale, Lang } from './languages';

const cache = new Map<string, Intl.NumberFormat>();

function numberFormat(lang: Lang, min: number, max: number, grouping: boolean): Intl.NumberFormat | null {
  const key = `${lang}|${min}|${max}|${grouping}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.NumberFormat(intlLocale(lang), { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: grouping });
    } catch {
      return null;
    }
    cache.set(key, f);
  }
  return f;
}

/**
 * A number the way the language writes it: decimal comma in French/German/Spanish/Portuguese/Turkish, point in English/Hindi,
 * Arabic decimal separator in Arabic/Urdu; always Western digits (see `intlLocale`). `min`/`max` are decimal places.
 * Never throws: falls back to a plain `toFixed` if Intl is missing.
 */
export function formatNumber(value: number, lang: Lang, { min = 0, max = min, grouping = false }: { min?: number; max?: number; grouping?: boolean } = {}): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Math.round(value * 10 ** max) / 10 ** max;
  const f = numberFormat(lang, min, max, grouping);
  return f ? f.format(Object.is(rounded, -0) ? 0 : rounded) : rounded.toFixed(max);
}

/** Fixed decimals ("72.0" / "72,0"). */
export const formatFixed = (value: number, lang: Lang, digits = 1): string => formatNumber(value, lang, { min: digits, max: digits });

/** Up to `digits` decimals, no trailing zeros ("72", "72.5"). For limits, hints and ranges. */
export const formatTrim = (value: number, lang: Lang, digits = 1): string => formatNumber(value, lang, { min: 0, max: digits });

/** "+0.4" / "-1.2" / "0.0": signed, with a plain minus so it reads the same in every language. */
export function formatSigned(value: number, lang: Lang, digits = 1): string {
  const body = formatFixed(Math.abs(value), lang, digits);
  const rounded = Math.round(Math.abs(value) * 10 ** digits) / 10 ** digits;
  if (rounded === 0) return formatFixed(0, lang, digits);
  return `${value > 0 ? '+' : '-'}${body}`;
}

/** Whole number with thousands separators ("1,200" / "1.200" / "1 200"). */
export const formatInt = (value: number, lang: Lang): string => formatNumber(value, lang, { min: 0, max: 0, grouping: true });

/** Turns Arabic-Indic, Persian and Devanagari digits (some keyboards type them) into 0-9 and any decimal comma/Arabic comma into ".". */
export function normalizeDigits(text: string): string {
  return text
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[٫,]/g, '.');
}

/** Parses what a person typed in any language: "72.5", "72,5", "٧٢٫٥". NaN for anything that is not a plain non-negative number. */
export function parseLocalizedNumber(text: string): number {
  const digits = normalizeDigits(text);
  return /^\d+(\.\d+)?$|^\.\d+$/.test(digits) ? Number(digits) : NaN;
}
