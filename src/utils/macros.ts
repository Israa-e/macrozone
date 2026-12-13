import { Meal } from '@/storage/meals';

export type Totals = { calories: number; protein: number; carbs: number; fat: number };

const round1 = (n: number) => Math.round(n * 10) / 10;

export const getTotals = (meals: Meal[]): Totals => {
  const sum = meals.reduce<Totals>(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  // Avoid floating point noise such as 0.30000000000000004
  return {
    calories: round1(sum.calories),
    protein: round1(sum.protein),
    carbs: round1(sum.carbs),
    fat: round1(sum.fat),
  };
};

/** Parses user input, accepting a comma as the decimal separator. */
export const parseNumber = (value: string): number => Number(value.trim().replace(',', '.'));

export const formatTime = (iso: string, lang: 'en' | 'ar' = 'en'): string =>
  new Date(iso).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { hour: 'numeric', minute: '2-digit' });

/** Summary of the meals passed in (callers pass today's meals) against the daily goals. */
export const buildSummary = (meals: Meal[], goals: Totals): string => {
  const t = getTotals(meals);
  return `MacroZone Daily Summary\n\nCalories: ${t.calories} / ${goals.calories}\nProtein: ${t.protein}g / ${goals.protein}g\nCarbs: ${t.carbs}g / ${goals.carbs}g\nFat: ${t.fat}g / ${goals.fat}g\n\nMeals: ${meals.length} logged today`;
};

export const getGreeting = (date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};
