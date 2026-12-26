import { addMeal, Meal } from '@/storage/meals';
import { calorieRange, toMealInput } from './calc';
import { Ingredient } from './types';

/** Saves an AI-analysed meal (photo or described) to today's meals, keeping its ingredients so the numbers can be audited later. */
export async function saveAiMeal(name: string, ingredients: Ingredient[], fraction = 1): Promise<Meal> {
  const input = toMealInput(name.trim(), ingredients, fraction);
  const range = calorieRange(ingredients, fraction);
  return addMeal({
    ...input,
    source: 'ai-scan',
    eatenFraction: fraction,
    calorieRange: { min: Math.round(range.min), max: Math.round(range.max) },
    ingredients: ingredients.map((i) => ({
      name: i.name,
      nameAr: i.nameAr,
      grams: i.grams,
      gramsConfirmed: i.gramsConfirmed,
      per100g: i.per100g,
      food: i.food,
      origin: i.origin,
    })),
  });
}
