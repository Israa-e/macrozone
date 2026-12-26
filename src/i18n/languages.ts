/**
 * The supported languages, in the order they appear in the language list.
 *
 * To add a language:
 *  1. add one entry here (code, English name for search, native name, direction, Intl locale),
 *  2. add `src/i18n/locales/<code>.ts` (copy `en.ts`, translate every value; TypeScript and `npm test` fail while keys are missing),
 *  3. import it in `catalog.ts`.
 * Nothing else changes: the settings list, the language picker, RTL layout, number/date formatting and reminders all read this table.
 */
export const LANGUAGES = [
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', rtl: true, locale: 'ar' },
  { code: 'en', englishName: 'English', nativeName: 'English', rtl: false, locale: 'en-US' },
  { code: 'fr', englishName: 'French', nativeName: 'Français', rtl: false, locale: 'fr' },
  { code: 'es', englishName: 'Spanish', nativeName: 'Español', rtl: false, locale: 'es' },
  { code: 'de', englishName: 'German', nativeName: 'Deutsch', rtl: false, locale: 'de' },
  { code: 'tr', englishName: 'Turkish', nativeName: 'Türkçe', rtl: false, locale: 'tr' },
  { code: 'pt', englishName: 'Portuguese', nativeName: 'Português', rtl: false, locale: 'pt' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', rtl: false, locale: 'hi' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', rtl: true, locale: 'ur' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['code'];
export type LanguageInfo = (typeof LANGUAGES)[number];

export const DEFAULT_LANG: Lang = 'en';

export const isLang = (v: unknown): v is Lang => LANGUAGES.some((l) => l.code === v);
export const languageInfo = (lang: Lang): LanguageInfo => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[1];
export const isRtlLang = (lang: Lang): boolean => languageInfo(lang).rtl;

/**
 * BCP-47 tag for Intl. The `nu-latn` extension keeps Western digits (0-9) in every language, so numbers look and type the
 * same everywhere (the keyboard types Western digits too). Month/day names, separators and word order still follow the language.
 */
export const intlLocale = (lang: Lang): string => `${languageInfo(lang).locale}-u-nu-latn`;
