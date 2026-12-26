import ar from './locales/ar';
import de from './locales/de';
import en from './locales/en';
import es from './locales/es';
import fr from './locales/fr';
import hi from './locales/hi';
import pt from './locales/pt';
import tr from './locales/tr';
import ur from './locales/ur';
import type { Lang } from './languages';
import type { Messages, Namespace, Vars } from './types';

export const CATALOGS: Record<Lang, Messages> = { ar, en, fr, es, de, tr, pt, hi, ur };

/** Replaces every `{name}` placeholder. A missing variable leaves the placeholder visible instead of crashing. */
export function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  let out = text;
  for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

/** Looks a string up in `lang`, falling back to English if a key is somehow missing (the tests make sure none is). */
export function translateIn<N extends Namespace>(ns: N, lang: Lang, key: keyof Messages[N], vars?: Vars): string {
  const table = CATALOGS[lang]?.[ns] as Record<string, string> | undefined;
  const text = table?.[key as string] ?? (CATALOGS.en[ns] as Record<string, string>)[key as string] ?? String(key);
  return fill(text, vars);
}

export const keysOf = <N extends Namespace>(ns: N): (keyof Messages[N])[] => Object.keys(CATALOGS.en[ns]) as (keyof Messages[N])[];
export const messageOf = (lang: Lang, ns: Namespace, key: string): string => (CATALOGS[lang][ns] as Record<string, string>)[key];
