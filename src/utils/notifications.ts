import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { translateApp } from '@/i18n/app';
import type { Lang } from '@/i18n/scan';

/** AsyncStorage flag: the user switched daily reminders on. */
export const REMINDERS_KEY = 'remindersEnabled';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export const requestPermissions = async (): Promise<boolean> => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

/** The text is fixed when a reminder is scheduled, so it is scheduled in the app's current language. */
export const scheduleMealReminders = async (lang: Lang) => {
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: translateApp(lang, 'notif.title'),
      body: translateApp(lang, 'notif.lunch'),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 12,
      minute: 0,
    },
  });

  await Notifications.scheduleNotificationAsync({
    content: {
      title: translateApp(lang, 'notif.title'),
      body: translateApp(lang, 'notif.dinner'),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 18,
      minute: 0,
    },
  });
};

export const cancelMealReminders = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

/**
 * Called when the app language changes (and at startup): if reminders are on, schedule them again in the new language so
 * they never stay in the old one. Does nothing when reminders are off or notifications are not allowed.
 */
export const refreshMealReminders = async (lang: Lang) => {
  try {
    if ((await AsyncStorage.getItem(REMINDERS_KEY)) !== 'true') return;
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    await scheduleMealReminders(lang);
  } catch {
    // A failed refresh keeps the previously scheduled reminders; nothing to tell the user.
  }
};
