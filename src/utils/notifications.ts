import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { translateApp } from '@/i18n/app';
import type { Lang } from '@/i18n/scan';
import { ReminderTime, loadReminderTimes, saveReminderTimes, timeKey } from '@/storage/reminders';

/** AsyncStorage flag: the user switched daily reminders on. */
export const REMINDERS_KEY = 'remindersEnabled';

/** Android notification channel for the daily meal reminders. */
export const REMINDER_CHANNEL_ID = 'meal-reminders';
/** One id per time: scheduling again replaces the existing reminder instead of adding a second one. */
export const reminderId = (t: ReminderTime) => `meal-reminder-${timeKey(t)}`;

/** Lunch text around midday, dinner text in the evening, a neutral text at any other hour the user picks. */
export function reminderBodyKey(t: ReminderTime): 'notif.lunch' | 'notif.dinner' | 'notif.generic' {
  if (t.hour >= 11 && t.hour < 16) return 'notif.lunch';
  if (t.hour >= 17 && t.hour < 23) return 'notif.dinner';
  return 'notif.generic';
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Every operation that changes reminders runs one after another. Language switches, the toggle and the startup refresh can
 * overlap, and interleaved cancel/schedule calls would otherwise leave duplicates, or reminders that stay scheduled after
 * the user turned them off.
 */
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
}

/**
 * Android 8+ needs a channel for every notification, and Android 13+ only shows the notification permission prompt once the
 * app has created one, so this runs before the permission request and before scheduling. Name and description are the only
 * settings Android lets an existing channel change, which is why this also runs after a language switch.
 */
async function ensureReminderChannel(lang: Lang) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: translateApp(lang, 'notif.channel'),
    description: translateApp(lang, 'notif.channelDesc'),
    // DEFAULT: shows in the shade with the normal sound, without a heads-up pop-up. A meal reminder should not interrupt.
    importance: AndroidImportance.DEFAULT,
    enableVibrate: true,
    showBadge: false,
  });
}

/** The text is fixed when a reminder is scheduled, so it is scheduled in the app's current language, at the saved times. */
async function scheduleMealReminders(lang: Lang) {
  await ensureReminderChannel(lang);
  const times = await loadReminderTimes();
  // The app owns every scheduled notification, so this also clears reminders scheduled by older versions (random ids).
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const t of times) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminderId(t),
      content: { title: translateApp(lang, 'notif.title'), body: translateApp(lang, reminderBodyKey(t)) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, channelId: REMINDER_CHANNEL_ID },
    });
  }
}

/**
 * Turns reminders on: creates the channel, asks for permission and schedules in `lang`. Returns false (and changes nothing)
 * when the user does not allow notifications. The "on" flag is only saved once the reminders really are scheduled.
 */
export function enableMealReminders(lang: Lang): Promise<boolean> {
  return serial(async () => {
    await ensureReminderChannel(lang);
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return false;
    await scheduleMealReminders(lang);
    await AsyncStorage.setItem(REMINDERS_KEY, 'true');
    return true;
  });
}

/** Turns reminders off: cancels everything that is scheduled and saves the "off" flag. */
export function disableMealReminders(): Promise<void> {
  return serial(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.setItem(REMINDERS_KEY, 'false');
  });
}

/**
 * Called when the app language changes (and once at startup): if reminders are on, schedule them again in the new language so
 * they never stay in the old one. It never changes the user's choice: it does nothing when reminders are off or notifications
 * are not allowed, and it does not touch the saved flag.
 */
export function refreshMealReminders(lang: Lang): Promise<void> {
  return serial(async () => {
    try {
      if ((await AsyncStorage.getItem(REMINDERS_KEY)) !== 'true') return;
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') return;
      await scheduleMealReminders(lang);
    } catch {
      // A failed refresh keeps whatever was scheduled before; nothing to tell the user.
    }
  });
}

/**
 * Saves the user's reminder times and, when reminders are on (and allowed), schedules them again. When reminders are off the
 * times are only saved and used next time they are switched on. Returns the cleaned list that was stored.
 */
export function setReminderTimes(times: ReminderTime[], lang: Lang): Promise<ReminderTime[]> {
  return serial(async () => {
    const saved = await saveReminderTimes(times);
    if ((await AsyncStorage.getItem(REMINDERS_KEY)) === 'true') {
      const { status } = await Notifications.getPermissionsAsync();
      if (status === 'granted') await scheduleMealReminders(lang);
    }
    return saved;
  });
}
