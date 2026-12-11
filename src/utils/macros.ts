import { Meal } from '@/storage/meals';

export type Totals = { calories: number; protein: number; carbs: number; fat: number };

export const GOALS: Totals = { calories: 2000, protein: 150, carbs: 250, fat: 65 };

export const getTotals = (meals: Meal[]): Totals =>
  meals.reduce<Totals>(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

export const buildSummary = (meals: Meal[]): string => {
  const t = getTotals(meals);
  return `MacroZone Daily Summary\n\nCalories: ${t.calories}\nProtein: ${t.protein}g\nCarbs: ${t.carbs}g\nFat: ${t.fat}g\n\nMeals: ${meals.length} logged today`;
};

export const getGreeting = (date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};
