import type { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { Lang } from '@/i18n/languages';

type SpeechModule = typeof ExpoSpeechRecognitionModule;

/**
 * The speech module is native code: it only exists in a development / release build, not in Expo Go.
 * It is loaded lazily so the rest of the scanner keeps working (and the voice button stays hidden) when it is missing.
 */
export function getSpeech(): SpeechModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech-recognition').ExpoSpeechRecognitionModule as SpeechModule;
    return mod.isRecognitionAvailable() ? mod : null;
  } catch {
    return null;
  }
}

const LOCALES: Record<Lang, string> = {
  ar: 'ar-SA',
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
  de: 'de-DE',
  tr: 'tr-TR',
  pt: 'pt-PT',
  hi: 'hi-IN',
  ur: 'ur-PK',
};

/** BCP-47 locale the recogniser should listen for, from the app language. */
export const speechLocale = (lang: Lang): string => LOCALES[lang];
