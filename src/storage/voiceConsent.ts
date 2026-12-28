import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'voice.cloudConsent';

/** Whether the user agreed to send their voice recordings to the AI service (this is what lets Nomi detect any language). */
export const getVoiceConsent = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(KEY)) === 'yes';
  } catch {
    return false;
  }
};

export const setVoiceConsent = (on: boolean): Promise<void> => (on ? AsyncStorage.setItem(KEY, 'yes') : AsyncStorage.removeItem(KEY));
