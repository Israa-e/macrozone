/**
 * The body goal, stored only on this device (AsyncStorage key `bodyGoal`).
 * Separate from `bodyMeasurements`: saving, changing or clearing a goal never reads or writes the history.
 * Unreadable data is copied once to `bodyGoal.damaged-backup` before anything is overwritten.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BodyGoal, GOAL_VERSION, isValidGoal } from '@/body/goal';
import { MEASURE_KEYS, MeasureValues, cleanValues } from '@/body/measurements';

export const GOAL_KEY = 'bodyGoal';
export const GOAL_BACKUP_KEY = 'bodyGoal.damaged-backup';

export type GoalLoad = { status: 'none' } | { status: 'ok'; goal: BodyGoal } | { status: 'damaged' };

export async function loadGoal(): Promise<GoalLoad> {
  const raw = await AsyncStorage.getItem(GOAL_KEY);
  if (!raw) return { status: 'none' };
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidGoal(parsed) ? { status: 'ok', goal: parsed } : { status: 'damaged' };
  } catch {
    return { status: 'damaged' };
  }
}

export type GoalResult = { ok: true; goal: BodyGoal } | { ok: false; error: 'empty' | 'invalid' | 'storage' };

export async function saveGoal(input: MeasureValues, now: Date = new Date()): Promise<GoalResult> {
  const present = MEASURE_KEYS.filter((k) => input[k] !== undefined);
  if (present.length === 0) return { ok: false, error: 'empty' };
  const values = cleanValues(input);
  if (Object.keys(values).length !== present.length) return { ok: false, error: 'invalid' };
  try {
    const raw = await AsyncStorage.getItem(GOAL_KEY);
    if (raw && (await loadGoal()).status === 'damaged' && !(await AsyncStorage.getItem(GOAL_BACKUP_KEY))) {
      await AsyncStorage.setItem(GOAL_BACKUP_KEY, raw);
    }
    const goal: BodyGoal = { version: GOAL_VERSION, values, updatedAt: now.toISOString() };
    await AsyncStorage.setItem(GOAL_KEY, JSON.stringify(goal));
    return { ok: true, goal };
  } catch {
    return { ok: false, error: 'storage' };
  }
}

export const clearGoal = (): Promise<void> => AsyncStorage.removeItem(GOAL_KEY);
