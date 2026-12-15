import { DishTemplate } from './dishes';
import { getLocalFood, LocalFood } from './localFoods';
import { Ingredient, NutrientRange, Nutrients, UsdaCandidate } from './types';

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Uncertainty is a stated assumption, not a measurement. Weights are never read from
 * pixels, so an unconfirmed weight is a wide guess; a confirmed one is still a typical
 * eyeballed/measured quantity. Approximate (non-USDA) values widen the range further.
 */
export const UNCERTAINTY = {
  gramsUnconfirmed: 0.3,
  gramsConfirmed: 0.1,
  localValue: 0.1,
  userValue: 0.05,
  /** an AI estimate of a food no database knows: honest about how rough it is */
  aiValue: 0.35,
} as const;

export function ingredientNutrients(ing: Ingredient): Nutrients {
  const k = Math.max(0, ing.grams) / 100;
  return {
    calories: round1(ing.per100g.calories * k),
    protein: round1(ing.per100g.protein * k),
    carbs: round1(ing.per100g.carbs * k),
    fat: round1(ing.per100g.fat * k),
  };
}

/** `fraction` is the share of the plate the user actually ate (1 = all of it). */
export function totalNutrients(ings: Ingredient[], fraction = 1): Nutrients {
  const sum = ings.reduce<Nutrients>(
    (acc, ing) => {
      const n = ingredientNutrients(ing);
      return {
        calories: acc.calories + n.calories,
        protein: acc.protein + n.protein,
        carbs: acc.carbs + n.carbs,
        fat: acc.fat + n.fat,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return {
    calories: round1(sum.calories * fraction),
    protein: round1(sum.protein * fraction),
    carbs: round1(sum.carbs * fraction),
    fat: round1(sum.fat * fraction),
  };
}

function relativeUncertainty(ing: Ingredient): number {
  const g = ing.gramsConfirmed ? UNCERTAINTY.gramsConfirmed : UNCERTAINTY.gramsUnconfirmed;
  const v =
    ing.food.source === 'usda' ? 0 : ing.food.source === 'user' ? UNCERTAINTY.userValue : ing.food.source === 'ai' ? UNCERTAINTY.aiValue : UNCERTAINTY.localValue;
  return g + v;
}

/** Calorie range for the whole meal, from the per-ingredient assumptions above. */
export function calorieRange(ings: Ingredient[], fraction = 1): NutrientRange {
  let min = 0;
  let max = 0;
  for (const ing of ings) {
    const cal = ingredientNutrients(ing).calories;
    const u = relativeUncertainty(ing);
    min += cal * (1 - u);
    max += cal * (1 + u);
  }
  return { min: Math.round(min * fraction), max: Math.round(max * fraction) };
}

/** Share (0-1) of calories that still rest on guessed weights; drives "what to ask next". */
export function unconfirmedShare(ings: Ingredient[]): number {
  const total = totalNutrients(ings).calories;
  if (total <= 0) return 0;
  const guessed = ings
    .filter((i) => !i.gramsConfirmed)
    .reduce((s, i) => s + ingredientNutrients(i).calories, 0);
  return round1(guessed / total);
}

export function ingredientFromLocal(food: LocalFood, grams: number, id: string): Ingredient {
  return {
    id,
    name: food.name,
    nameAr: food.nameAr,
    grams,
    gramsConfirmed: false,
    per100g: food.per100g,
    food: { source: 'local', id: food.id, name: food.name },
    origin: 'detected',
    confidence: 'medium',
  };
}

export function ingredientFromUsda(c: UsdaCandidate, grams: number, id: string): Ingredient {
  return {
    id,
    name: c.description,
    grams,
    gramsConfirmed: false,
    per100g: c.per100g,
    food: { source: 'usda', id: String(c.fdcId), name: c.description, dataType: c.dataType },
    origin: 'detected',
    confidence: 'medium',
  };
}

/** Expands a dish template into editable, unconfirmed (estimated) ingredients. */
export function expandDish(dish: DishTemplate): Ingredient[] {
  return dish.ingredients.map((line, i) => {
    const food = getLocalFood(line.foodId);
    if (!food) throw new Error(`Dish "${dish.id}" references unknown food "${line.foodId}"`);
    return { ...ingredientFromLocal(food, line.grams, `${dish.id}-${i}`), confidence: 'low' as const };
  });
}

/** Applies a user edit; an edited weight or value counts as user-confirmed. */
export function withUserEdit(
  ing: Ingredient,
  edit: { grams?: number; per100g?: Ingredient['per100g'] },
): Ingredient {
  const next: Ingredient = { ...ing, origin: 'confirmed' };
  if (edit.grams !== undefined) {
    next.grams = Math.max(0, edit.grams);
    next.gramsConfirmed = true;
  }
  if (edit.per100g) {
    next.per100g = edit.per100g;
    next.food = { source: 'user', id: `user-${ing.id}`, name: ing.name };
  }
  return next;
}

/** Fields compatible with the existing addMeal() storage call. */
export function toMealInput(name: string, ings: Ingredient[], fraction = 1) {
  const t = totalNutrients(ings, fraction);
  return { name, calories: Math.round(t.calories), protein: t.protein, carbs: t.carbs, fat: t.fat };
}
