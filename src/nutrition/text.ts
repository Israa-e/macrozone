const DIACRITICS = /[ً-ٰٟـ]/g; // harakat, superscript alef, tatweel

/** Lowercases and folds Arabic spelling variants so "أرز" / "ارز" / "الأرز" compare equal. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKC')
    .replace(DIACRITICS, '')
    .replace(/[أإآ]/g, 'ا') // أ إ آ -> ا
    .replace(/ى/g, 'ي') // ى -> ي
    .replace(/ة/g, 'ه') // ة -> ه
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tokens with the Arabic definite article ("ال") stripped from longer words. */
export function tokenize(input: string): string[] {
  return normalizeText(input)
    .split(' ')
    .filter(Boolean)
    .map((t) => (t.length > 3 && t.startsWith('ال') ? t.slice(2) : t));
}

export const isArabic = (s: string): boolean => /[؀-ۿ]/.test(s);
