/**
 * Typical serving sizes (grams) used ONLY as an editable starting point. They are not
 * measurements from the photo: the user answers or edits every weight.
 */
import { searchLocalFoods } from './lookup';

type Serving = { small: number; medium: number; large: number };
const DEFAULT: Serving = { small: 70, medium: 100, large: 150 };

const SERVINGS: Record<string, Serving> = {
  'rice-white-cooked': { small: 120, medium: 180, large: 260 },
  'rice-brown-cooked': { small: 120, medium: 180, large: 260 },
  'bulgur-cooked': { small: 100, medium: 150, large: 220 },
  'pasta-cooked': { small: 120, medium: 180, large: 260 },
  'bread-pita': { small: 35, medium: 60, large: 100 },
  'bread-white': { small: 25, medium: 50, large: 80 },
  'potato-boiled': { small: 100, medium: 150, large: 250 },
  'chicken-breast-cooked': { small: 90, medium: 130, large: 190 },
  'chicken-thigh-cooked': { small: 80, medium: 120, large: 180 },
  'beef-cooked': { small: 80, medium: 120, large: 180 },
  'lamb-cooked': { small: 80, medium: 120, large: 180 },
  'egg-boiled': { small: 50, medium: 100, large: 150 },
  'yogurt-plain': { small: 80, medium: 150, large: 250 },
  'milk-whole': { small: 150, medium: 240, large: 360 },
  'cheese-white': { small: 25, medium: 40, large: 70 },
  'chickpeas-cooked': { small: 70, medium: 120, large: 180 },
  hummus: { small: 60, medium: 100, large: 160 },
  'lentils-cooked': { small: 100, medium: 150, large: 220 },
  'fava-cooked': { small: 120, medium: 180, large: 250 },
  falafel: { small: 50, medium: 90, large: 150 },
  tahini: { small: 10, medium: 20, large: 35 },
  'olive-oil': { small: 5, medium: 10, large: 20 },
  butter: { small: 5, medium: 10, large: 20 },
  ghee: { small: 5, medium: 10, large: 20 },
  olives: { small: 15, medium: 30, large: 60 },
  tomato: { small: 50, medium: 90, large: 150 },
  cucumber: { small: 40, medium: 80, large: 130 },
  onion: { small: 20, medium: 40, large: 80 },
  parsley: { small: 5, medium: 10, large: 25 },
  lettuce: { small: 30, medium: 60, large: 100 },
  'eggplant-cooked': { small: 60, medium: 100, large: 160 },
  zucchini: { small: 60, medium: 100, large: 160 },
  'lemon-juice': { small: 5, medium: 10, large: 20 },
  almonds: { small: 10, medium: 25, large: 45 },
  'pine-nuts': { small: 5, medium: 10, large: 20 },
  walnuts: { small: 10, medium: 25, large: 45 },
  'sesame-seeds': { small: 3, medium: 8, large: 15 },
  dates: { small: 25, medium: 50, large: 90 },
  banana: { small: 80, medium: 120, large: 160 },
  apple: { small: 110, medium: 180, large: 250 },
  orange: { small: 100, medium: 150, large: 220 },
  sugar: { small: 4, medium: 8, large: 16 },
  honey: { small: 7, medium: 14, large: 21 },
};

export type PortionHint = 'small' | 'medium' | 'large' | 'unknown';

export const servingFor = (foodId: string | undefined): Serving => (foodId && SERVINGS[foodId]) || DEFAULT;

/** Seasonings are a pinch, not a serving: a 70 g default for black pepper would add ~175 kcal. Bell/chili peppers are vegetables and are NOT matched. */
const SEASONING = /\b(black|white|ground) pepper\b|^pepper$|\bsalt\b|\bspices?\b|\bcumin\b|\bpaprika\b|\bcinnamon\b|\boregano\b|\bthyme\b|\bsumac\b|za'?atar|\bturmeric\b|فلفل أسود|ملح|بهارات|كمون|سماق/i;
const SEASONING_GRAMS: Serving = { small: 1, medium: 2, large: 4 };

/** Starting weight for a food name (English or Arabic) and a relative portion hint. */
export function defaultGrams(names: string[], hint: PortionHint): number {
  if (names.some((n) => SEASONING.test(n))) return SEASONING_GRAMS[hint === 'unknown' ? 'medium' : hint];
  for (const n of names) {
    const top = searchLocalFoods(n, 1)[0];
    if (top && top.score >= 60) {
      return servingFor(top.item.id)[hint === 'unknown' ? 'medium' : hint];
    }
  }
  return DEFAULT[hint === 'unknown' ? 'medium' : hint];
}

/** Scale factors for dish templates, whose ingredient weights are sized for a medium serving. */
export const HINT_SCALE: Record<PortionHint, number> = { small: 0.7, medium: 1, large: 1.4, unknown: 1 };
