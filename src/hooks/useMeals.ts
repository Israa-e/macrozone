import { getMeals, Meal } from '@/storage/meals';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type LoadStatus = 'loading' | 'ready' | 'error';

/** Loads meals from storage every time the screen gains focus. */
export function useMeals() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  // "Now" is state, refreshed on every load, so day-based logic (today's totals, date
  // header, history grouping) rolls over at midnight instead of freezing at first render.
  const [now, setNow] = useState(() => new Date());

  const reload = useCallback(async () => {
    setNow(new Date());
    try {
      setMeals(await getMeals());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  const retry = useCallback(() => {
    setStatus('loading');
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { meals, status, now, reload, retry };
}
