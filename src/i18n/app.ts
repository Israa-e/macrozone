import { keysOf, translateIn } from './catalog';
import { intlLocale, Lang } from './languages';
import type { Messages, Vars } from './types';

/** Home, meals, add-meal, settings, navigation and shared UI (namespace `app`). Placeholders look like {name}. */
export type AppKey = keyof Messages['app'];

export const translateApp = (lang: Lang, key: AppKey, vars?: Vars): string => translateIn('app', lang, key, vars);

export const APP_KEYS = keysOf('app');

/** Weekday + date in the chosen language, with Western digits like the rest of the app. */
export const formatToday = (d: Date, lang: Lang): string =>
  d.toLocaleDateString(intlLocale(lang), { weekday: 'long', month: 'long', day: 'numeric' });
