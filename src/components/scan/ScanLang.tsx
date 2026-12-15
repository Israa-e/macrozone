import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { TextStyle, ViewStyle } from 'react-native';
import { AppKey, translateApp } from '@/i18n/app';
import { BodyKey, translateBody } from '@/i18n/body';
import { HealthKey, translateHealth } from '@/i18n/health';
import { Lang, StringKey, translate } from '@/i18n/scan';
import { refreshMealReminders } from '@/utils/notifications';

const LANG_KEY = 'scanLang';

type Ctx = {
  lang: Lang;
  rtl: boolean;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  /** Profile / weight screens share the scanner's language choice. */
  th: (key: HealthKey, vars?: Record<string, string | number>) => string;
  /** Home, meals, add-meal, settings, navigation. */
  ta: (key: AppKey, vars?: Record<string, string | number>) => string;
  /** Body measurement screens. */
  tb: (key: BodyKey, vars?: Record<string, string | number>) => string;
  /** Layout helpers so the scanner mirrors correctly in Arabic without a global RTL restart. */
  row: ViewStyle;
  text: TextStyle;
};

const ScanLangContext = createContext<Ctx | null>(null);

/**
 * Every screen wraps itself in its own provider, so the language lives in one module-level store.
 * Without it a toggle on a pushed screen left the screens beneath it in the old language.
 */
let currentLang: Lang = 'en';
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

export function ScanLangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLang, getLang);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((v) => {
        if (v !== 'ar') return;
        publishLang('ar');
        // Many screens mount their own provider: only the first one per app launch reschedules the reminders.
        if (!remindersRefreshed) refreshMealReminders('ar');
        remindersRefreshed = true;
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((l: Lang) => {
    const changed = l !== currentLang;
    publishLang(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
    if (changed) refreshMealReminders(l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const rtl = lang === 'ar';
    return {
      lang,
      rtl,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      th: (key, vars) => translateHealth(lang, key, vars),
      ta: (key, vars) => translateApp(lang, key, vars),
      tb: (key, vars) => translateBody(lang, key, vars),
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
