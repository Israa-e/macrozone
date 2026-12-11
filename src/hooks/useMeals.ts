import { getMeals, Meal } from '@/storage/meals';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type LoadStatus = 'loading' | 'ready' | 'error';

/** Loads meals from storage every time the screen gains focus. */
export function useMeals() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');

  const reload = useCallback(async () => {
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

  return { meals, status, reload, retry };
}
