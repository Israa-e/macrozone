/**
 * The app language, kept on this device only (AsyncStorage key `scanLang`: the key the English/Arabic switch has always used,
 * so a language chosen in an older version is still there after the update). A stored value is never trusted: anything that
 * is not a supported language code reads as "nothing saved".
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLang, Lang } from '@/i18n/languages';

export const LANG_KEY = 'scanLang';

/** The saved language, or null when nothing (valid) is saved. */
export async function loadLang(): Promise<Lang | null> {
  try {
    const v = await AsyncStorage.getItem(LANG_KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

export const saveLang = (lang: Lang): Promise<void> => AsyncStorage.setItem(LANG_KEY, lang);
