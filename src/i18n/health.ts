import { keysOf, translateIn } from './catalog';
import { formatSigned } from './format';
import { intlLocale, Lang } from './languages';
import type { Messages, Vars } from './types';

/** Profile, weight and calculator strings (namespace `health`). Placeholders look like {name}. */
export type HealthKey = keyof Messages['health'];

export const translateHealth = (lang: Lang, key: HealthKey, vars?: Vars): string => translateIn('health', lang, key, vars);

export const HEALTH_KEYS = keysOf('health');

/** Date and time in the user's language, always with Western digits so numbers look the same everywhere. */
export const formatWhen = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleString(intlLocale(lang), { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Date and time apart, so a narrow history row can put the time under the date instead of wrapping mid-date. */
export const formatDate = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleDateString(intlLocale(lang), { month: 'short', day: 'numeric', year: 'numeric' });

export const formatTime = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleTimeString(intlLocale(lang), { hour: 'numeric', minute: '2-digit' });

export const formatDay = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleDateString(intlLocale(lang), { month: 'short', day: 'numeric' });

/** "+0.4" / "-1.2" / "0.0": signed, one decimal, plain minus, the language's decimal separator. */
export const formatDelta = (n: number, lang: Lang = 'en'): string => formatSigned(n, lang, 1);
