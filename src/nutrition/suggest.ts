import { expandDish, totalNutrients } from './calc';
import { isAmbiguous, searchDishes, searchLocalFoods } from './lookup';
import { servingFor } from './servings';
import { Nutrients, Per100g } from './types';

/**
 * A food the user may mean while typing a meal name by hand. Everything is expressed per 100 g plus a
 * typical serving, so one "amount in grams" field can rescale all four numbers.
 */
export type FoodSuggestion = {
  key: string;
  name: string;
  nameAr?: string;
  per100g: Per100g;
  /** Typical serving, an editable starting point (never measured). */
  grams: number;
  source: 'ai' | 'local' | 'dish';
  /** 0-100 match quality (local and dish only). */
  score: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Calories as a whole number, macros to one decimal. */
export function macrosFor(per100g: Per100g, grams: number): Nutrients {
  const k = Math.max(0, grams) / 100;
  return {
    calories: Math.round(per100g.calories * k),
    protein: round1(per100g.protein * k),
    carbs: round1(per100g.carbs * k),
    fat: round1(per100g.fat * k),
  };
}

/** Instant suggestions from the built-in tables: regional dishes and common foods, English or Arabic. */
export function localSuggestions(query: string, limit = 4): FoodSuggestion[] {
  const q = query.trim();
  if (q.length < 2) return [];

  const dishes: FoodSuggestion[] = searchDishes(q, 2).map(({ item, score }) => {
    const ings = expandDish(item);
    const grams = ings.reduce((s, i) => s + i.grams, 0);
    const t = totalNutrients(ings);
    const per = (n: number) => (grams > 0 ? round1((n / grams) * 100) : 0);
    return {
      key: `dish-${item.id}`,
      name: item.name,
      nameAr: item.nameAr,
      per100g: { calories: per(t.calories), protein: per(t.protein), carbs: per(t.carbs), fat: per(t.fat) },
      grams,
      source: 'dish',
      score,
    };
  });

  const foods: FoodSuggestion[] = searchLocalFoods(q, limit).map(({ item, score }) => ({
    key: `local-${item.id}`,
    name: item.name,
    nameAr: item.nameAr,
    per100g: item.per100g,
    grams: servingFor(item.id).medium,
    source: 'local',
    score,
  }));

  return [...dishes, ...foods].sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * The one local suggestion safe to fill in without asking: a strong match with no close runner-up.
 * Arabic "حمص" matches both chickpeas and hummus equally, so it is left for the user to choose.
 */
export function confidentSuggestion(list: FoodSuggestion[]): FoodSuggestion | null {
  const local = list.filter((s) => s.source !== 'ai');
  if (local.length === 0 || local[0].score < 80) return null;
  return isAmbiguous(local.map((item) => ({ item, score: item.score }))) ? null : local[0];
}

/** Answer of the server's /api/estimate: one typical serving of the typed meal, estimated by the AI. */
export type MealEstimate =
  | { isFood: false }
  | {
      isFood: true;
      nameEn: string;
      nameAr?: string;
      servingGrams: number;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      confidence: 'high' | 'medium' | 'low';
    };

export function aiSuggestion(e: MealEstimate, key: string): FoodSuggestion | null {
  if (!e.isFood || e.servingGrams <= 0) return null;
  const per = (n: number) => (n / e.servingGrams) * 100; // unrounded, so the serving reproduces the AI's own numbers
  return {
    key: `ai-${key}`,
    name: e.nameEn,
    nameAr: e.nameAr,
    per100g: { calories: per(e.calories), protein: per(e.protein), carbs: per(e.carbs), fat: per(e.fat) },
    grams: Math.round(e.servingGrams),
    source: 'ai',
    score: 0,
  };
}
