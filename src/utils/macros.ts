import { normalizeDigits } from '@/i18n/format';
import { intlLocale, Lang } from '@/i18n/languages';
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
export const parseNumber = (value: string): number => Number(normalizeDigits(value));

export const formatTime = (iso: string, lang: Lang = 'en'): string =>
  new Date(iso).toLocaleTimeString(intlLocale(lang), { hour: 'numeric', minute: '2-digit' });

/** Summary of the meals passed in (callers pass today's meals) against the daily goals. */
export type SummaryLabels = { title: string; calories: string; protein: string; carbs: string; fat: string; meals: (n: number) => string; g: string };

const ENGLISH_SUMMARY: SummaryLabels = {
  title: 'Nomi Daily Summary',
  calories: 'Calories',
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  meals: (n) => `Meals: ${n} logged today`,
  g: 'g',
};

/** Plain-text daily summary for copy/share. Pass translated `labels` to match the app language. */
export const buildSummary = (meals: Meal[], goals: Totals, labels: SummaryLabels = ENGLISH_SUMMARY): string => {
  const t = getTotals(meals);
  const l = labels;
  return `${l.title}\n\n${l.calories}: ${t.calories} / ${goals.calories}\n${l.protein}: ${t.protein}${l.g} / ${goals.protein}${l.g}\n${l.carbs}: ${t.carbs}${l.g} / ${goals.carbs}${l.g}\n${l.fat}: ${t.fat}${l.g} / ${goals.fat}${l.g}\n\n${l.meals(meals.length)}`;
};

export const getGreeting = (date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};
