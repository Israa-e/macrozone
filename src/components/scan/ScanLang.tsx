import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TextStyle, ViewStyle } from 'react-native';
import { BodyKey, translateBody } from '@/i18n/body';
import { HealthKey, translateHealth } from '@/i18n/health';
import { Lang, StringKey, translate } from '@/i18n/scan';

const LANG_KEY = 'scanLang';

type Ctx = {
  lang: Lang;
  rtl: boolean;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  /** Profile / weight screens share the scanner's language choice. */
  th: (key: HealthKey, vars?: Record<string, string | number>) => string;
  /** Body measurement screens. */
  tb: (key: BodyKey, vars?: Record<string, string | number>) => string;
  /** Layout helpers so the scanner mirrors correctly in Arabic without a global RTL restart. */
  row: ViewStyle;
  text: TextStyle;
};

const ScanLangContext = createContext<Ctx | null>(null);

export function ScanLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((v) => v === 'ar' && setLangState('ar'))
      .catch(() => {});
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  }, []);

  const value = useMemo<Ctx>(() => {
    const rtl = lang === 'ar';
    return {
      lang,
      rtl,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      th: (key, vars) => translateHealth(lang, key, vars),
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
