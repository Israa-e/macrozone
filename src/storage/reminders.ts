import AsyncStorage from '@react-native-async-storage/async-storage';
import { intlLocale } from '@/i18n/languages';
import type { Lang } from '@/i18n/languages';

/** AsyncStorage key for the user's daily reminder times (a JSON list of { hour, minute }). */
export const REMINDER_TIMES_KEY = 'reminderTimes';
/** Most reminders a user can set. Keeps the scheduled list (and the notification shade) small. */
export const MAX_REMINDERS = 6;

export type ReminderTime = { hour: number; minute: number };

/** What the app has always sent: lunch and dinner. Used until the user changes the list. */
export const DEFAULT_REMINDER_TIMES: ReminderTime[] = [
  { hour: 12, minute: 0 },
  { hour: 18, minute: 0 },
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Stable key for a time, e.g. 1830. Used for notification ids and to spot duplicates. */
export const timeKey = (t: ReminderTime) => `${pad(t.hour)}${pad(t.minute)}`;

export const sameTime = (a: ReminderTime, b: ReminderTime) => a.hour === b.hour && a.minute === b.minute;

const valid = (t: unknown): t is ReminderTime => {
  if (!t || typeof t !== 'object') return false;
  const { hour, minute } = t as Record<string, unknown>;
  return Number.isInteger(hour) && Number.isInteger(minute) && (hour as number) >= 0 && (hour as number) <= 23 && (minute as number) >= 0 && (minute as number) <= 59;
};

/**
 * Cleans a list of times: drops anything that is not a real time, removes duplicates, sorts from early to late and keeps at
 * most MAX_REMINDERS. Anything that is not a list gives an empty list.
 */
export function normalizeTimes(input: unknown): ReminderTime[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: ReminderTime[] = [];
  for (const t of input) {
    if (!valid(t) || seen.has(timeKey(t))) continue;
    seen.add(timeKey(t));
    out.push({ hour: t.hour, minute: t.minute });
  }
  out.sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
  return out.slice(0, MAX_REMINDERS);
}

/** The saved times, or the defaults when nothing valid is saved (first run, or damaged data). Never throws. */
export async function loadReminderTimes(): Promise<ReminderTime[]> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_TIMES_KEY);
    if (raw) {
      const times = normalizeTimes(JSON.parse(raw));
      if (times.length > 0) return times;
    }
  } catch {
    // Damaged data falls back to the defaults.
  }
  return DEFAULT_REMINDER_TIMES.map((t) => ({ ...t }));
}

/** Saves the (cleaned) list and returns what was stored. Throws when the list has no valid time. */
export async function saveReminderTimes(times: ReminderTime[]): Promise<ReminderTime[]> {
  const clean = normalizeTimes(times);
  if (clean.length === 0) throw new Error('At least one reminder time is required');
  await AsyncStorage.setItem(REMINDER_TIMES_KEY, JSON.stringify(clean));
  return clean;
}

/** "12:00 PM", "18:00" or the language's own style; digits stay Western in every language. */
export function formatReminderTime(t: ReminderTime, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(intlLocale(lang), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, t.hour, t.minute));
  } catch {
    return `${pad(t.hour)}:${pad(t.minute)}`;
  }
}

/** All times in one line, early to late, for a settings summary. */
export const formatReminderList = (times: ReminderTime[], lang: Lang) => times.map((t) => formatReminderTime(t, lang)).join(' · ');
