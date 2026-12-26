import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useRef, useState } from 'react';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { DEFAULT_REMINDER_TIMES, ReminderTime, loadReminderTimes } from '@/storage/reminders';
import { REMINDERS_KEY } from '@/utils/notifications';

export type ReminderState = { enabled: boolean; times: ReminderTime[]; loaded: boolean };

/** Whether daily reminders are on and at which times; reloads whenever the screen gains focus. `set` updates it right away. */
export function useReminderState() {
  const [state, setState] = useState<ReminderState>({ enabled: false, times: DEFAULT_REMINDER_TIMES, loaded: false });
  // Number of the user's own changes still being saved. While it is above zero a reload must not put the old stored value
  // back on screen.
  const pending = useRef(0);
  const load = useCallback(async () => {
    try {
      const [flag, times] = await Promise.all([AsyncStorage.getItem(REMINDERS_KEY), loadReminderTimes()]);
      if (pending.current > 0) return;
      setState({ enabled: flag === 'true', times, loaded: true });
    } catch {
      setState((s) => ({ ...s, loaded: true }));
    }
  }, []);
  useFocusLoad(load);
  /** Runs one of the user's own changes; reloads are held back until it has finished. */
  const track = useCallback(async <T,>(task: () => Promise<T>): Promise<T> => {
    pending.current++;
    try {
      return await task();
    } finally {
      pending.current--;
    }
  }, []);
  return { ...state, track, set: (patch: Partial<ReminderState>) => setState((s) => ({ ...s, ...patch })) };
}
