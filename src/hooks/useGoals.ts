import { DEFAULT_GOALS, getGoals, Goals } from '@/storage/goals';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Loads nutrition goals every time the screen gains focus. */
export function useGoals() {
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getGoals()
        .then(setGoals)
        .catch(() => setGoals(DEFAULT_GOALS))
        .finally(() => setLoaded(true));
    }, []),
  );

  return { goals, loaded };
}
