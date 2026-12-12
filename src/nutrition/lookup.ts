import { DISH_TEMPLATES, DishTemplate } from './dishes';
import { LOCAL_FOODS, LocalFood } from './localFoods';
import { normalizeText, tokenize } from './text';

/**
 * Preparation words the AI often adds ("grilled chicken breast"). They are ignored when matching so the
 * base food is still found; the cooking question and the user's review cover how it was prepared.
 */
const MODIFIERS = new Set(
  ['grilled', 'baked', 'roasted', 'fried', 'boiled', 'steamed', 'cooked', 'raw', 'fresh', 'sliced', 'chopped', 'plain', 'whole', 'homemade', 'مشوي', 'مشويه', 'مقلي', 'مسلوق', 'مطبوخ', 'محمص'].map((w) => normalizeText(w)),
);

const withoutModifiers = (tokens: string[]): string[] => {
  const kept = tokens.filter((t) => !MODIFIERS.has(t));
  return kept.length > 0 ? kept : tokens;
};

export type Match<T> = { item: T; score: number };

/**
 * Scores how well `query` matches one phrase:
 * 100 exact, 60-80 all query words present, 20-40 partial overlap, 0 none.
 */
export function scorePhrase(query: string, phrase: string): number {
  const q = normalizeText(query);
  const p = normalizeText(phrase);
  if (!q || !p) return 0;
  if (q === p) return 100;
  const qt = withoutModifiers(tokenize(query));
  const pt = tokenize(phrase);
  if (qt.length === 0 || pt.length === 0) return 0;
  const hit = qt.filter((t) => pt.includes(t)).length;
  if (hit === qt.length) return 60 + (qt.length / pt.length) * 20;
  const frac = hit / qt.length;
  return frac >= 0.5 ? 20 + frac * 20 : 0;
}

function search<T extends { name: string; nameAr: string; aliases: string[] }>(
  items: T[],
  query: string,
  limit: number,
): Match<T>[] {
  return items
    .map((item) => ({
      item,
      score: Math.max(...[item.name, item.nameAr, ...item.aliases].map((ph) => scorePhrase(query, ph))),
    }))
    .filter((m) => m.score >= 40)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export const searchLocalFoods = (query: string, limit = 5): Match<LocalFood>[] =>
  search(LOCAL_FOODS, query, limit);

export const searchDishes = (query: string, limit = 3): Match<DishTemplate>[] =>
  search(DISH_TEMPLATES, query, limit);

/** True when the top two matches are too close to pick one silently (e.g. Arabic "حمص"). */
export const isAmbiguous = <T,>(matches: Match<T>[]): boolean =>
  matches.length > 1 && matches[0].score - matches[1].score < 5;
