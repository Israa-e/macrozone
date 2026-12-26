import { translateApp } from '@/i18n/app';
import { intlLocale, Lang } from '@/i18n/languages';
import { Meal } from '@/storage/meals';

/**
 * Meals store `createdAt` as a UTC ISO string. "Today" is always decided in the
 * device's local timezone, by comparing local calendar days (never by slicing the
 * ISO string, which would be the UTC date).
 */
const parse = (iso: string): Date | null => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

const sameLocalDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const isToday = (iso: string, now = new Date()): boolean => {
  const d = parse(iso);
  return d !== null && sameLocalDay(d, now);
};

export const filterToday = (meals: Meal[], now = new Date()): Meal[] =>
  meals.filter((m) => isToday(m.createdAt, now));

const localDayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const dayLabel = (d: Date | null, now = new Date(), lang: Lang = 'en'): string => {
  if (!d) return translateApp(lang, 'day.earlier');
  if (sameLocalDay(d, now)) return translateApp(lang, 'day.today');
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameLocalDay(d, yesterday)) return translateApp(lang, 'day.yesterday');
  return d.toLocaleDateString(intlLocale(lang), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
};

export type DayGroup = { key: string; label: string; meals: Meal[] };

/** Groups meals (already ordered newest first) by local calendar day. */
export const groupByDay = (meals: Meal[], now = new Date(), lang: Lang = 'en'): DayGroup[] => {
  const groups: DayGroup[] = [];
  for (const meal of meals) {
    const d = parse(meal.createdAt);
    const key = d ? localDayKey(d) : 'unknown';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.meals.push(meal);
    else groups.push({ key, label: dayLabel(d, now, lang), meals: [meal] });
  }
  return groups;
};
