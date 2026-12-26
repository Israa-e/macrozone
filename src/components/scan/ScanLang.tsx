import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { TextStyle, ViewStyle } from 'react-native';
import { AppKey, translateApp } from '@/i18n/app';
import { BodyKey, translateBody } from '@/i18n/body';
import { translateIn } from '@/i18n/catalog';
import { formatFixed, formatInt, formatSigned, formatTrim } from '@/i18n/format';
import { HealthKey, translateHealth } from '@/i18n/health';
import { DEFAULT_LANG, isLang, isRtlLang, Lang } from '@/i18n/languages';
import { StringKey, translate } from '@/i18n/scan';
import type { Messages } from '@/i18n/types';
import { loadLang, saveLang } from '@/storage/language';
import { refreshMealReminders } from '@/utils/notifications';
import { GUIDE_DISTANCES_CM } from '@/body/guide';
import { fromCm } from '@/body/units';
import { getSystemUnits } from '@/hooks/useUnits';

type Vars = Record<string, string | number>;
export type GuideKey = keyof Messages['guide'];
export type UnitSymbol = 'kg' | 'lb' | 'cm' | 'in' | 'ft' | 'km' | 'mi' | 'c' | 'f';

type Ctx = {
  lang: Lang;
  rtl: boolean;
  setLang: (l: Lang) => void;
  /** Scanner strings. */
  t: (key: StringKey, vars?: Vars) => string;
  /** Profile / weight / calculator strings. */
  th: (key: HealthKey, vars?: Vars) => string;
  /** Home, meals, add-meal, settings, navigation. */
  ta: (key: AppKey, vars?: Vars) => string;
  /** Body measurement screens. */
  tb: (key: BodyKey, vars?: Vars) => string;
  /** Measurement guide text, by the key stored in body/guide.ts. Sentences that quote a distance get it in the chosen measurement system. */
  tg: (key: string, vars?: Vars) => string;
  /** Unit symbol in this language ("kg", "كغ", "किग्रा"). */
  unit: (u: UnitSymbol) => string;
  /** Numbers in this language: decimal separator follows the language, digits stay 0-9. */
  fixed: (n: number, digits?: number) => string;
  trim: (n: number, digits?: number) => string;
  signed: (n: number, digits?: number) => string;
  int: (n: number) => string;
  /** Layout helpers so every screen mirrors correctly in right-to-left languages without a global RTL restart. */
  row: ViewStyle;
  text: TextStyle;
};

const ScanLangContext = createContext<Ctx | null>(null);

/**
 * Every screen wraps itself in its own provider, so the language lives in one module-level store.
 * Without it a change on a pushed screen left the screens beneath it in the old language.
 */
let currentLang: Lang = DEFAULT_LANG;
let remindersRefreshed = false;
const listeners = new Set<() => void>();
const subscribeLang = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const getLang = () => currentLang;
function publishLang(l: Lang) {
  if (l === currentLang) return;
  currentLang = l;
  listeners.forEach((fn) => fn());
}

/** Fills `{n}`/`{unit}` for the few guide sentences that quote a distance (stored in cm). */
function withDistance(key: string, vars?: Vars): Vars | undefined {
  const cm = GUIDE_DISTANCES_CM[key];
  if (cm === undefined) return vars;
  const length = getSystemUnits().length;
  return { n: Math.round(fromCm(cm, length)), unit: translateBody(currentLang, length === 'in' ? 'in' : 'cm'), ...vars };
}

const UNIT_KEYS: Record<UnitSymbol, BodyKey> = { kg: 'kg', lb: 'lb', cm: 'cm', in: 'in', ft: 'ft', km: 'km', mi: 'mi', c: 'degC', f: 'degF' };

export function ScanLangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLang, getLang);

  useEffect(() => {
    loadLang()
      .then((v) => {
        if (!v || v === DEFAULT_LANG) return;
        publishLang(v);
        // Many screens mount their own provider: only the first one per app launch reschedules the reminders.
        if (!remindersRefreshed) refreshMealReminders(v);
        remindersRefreshed = true;
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((l: Lang) => {
    if (!isLang(l)) return;
    const changed = l !== currentLang;
    publishLang(l);
    saveLang(l).catch(() => {});
    if (changed) refreshMealReminders(l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const rtl = isRtlLang(lang);
    return {
      lang,
      rtl,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      th: (key, vars) => translateHealth(lang, key, vars),
      ta: (key, vars) => translateApp(lang, key, vars),
      tb: (key, vars) => translateBody(lang, key, vars),
      tg: (key, vars) => translateIn('guide', lang, key as GuideKey, withDistance(key, vars)),
      unit: (u) => translateBody(lang, UNIT_KEYS[u]),
      fixed: (n, digits = 1) => formatFixed(n, lang, digits),
      trim: (n, digits = 1) => formatTrim(n, lang, digits),
      signed: (n, digits = 1) => formatSigned(n, lang, digits),
      int: (n) => formatInt(n, lang),
      row: { flexDirection: rtl ? 'row-reverse' : 'row' },
      text: { textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' },
    };
  }, [lang, setLang]);

  return <ScanLangContext.Provider value={value}>{children}</ScanLangContext.Provider>;
}

export function useScanLang(): Ctx {
  const ctx = useContext(ScanLangContext);
  if (!ctx) throw new Error('useScanLang must be used inside ScanLangProvider');
  return ctx;
}
