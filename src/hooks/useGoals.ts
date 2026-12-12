import { DEFAULT_GOALS, getGoals, Goals } from '@/storage/goals';
import { syncGoals } from '@/storage/health';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Loads nutrition goals every time the screen gains focus. */
export function useGoals() {
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      // With a profile, goals are re-derived first so Home never shows stale targets. Without one,
      // syncGoals() does nothing and the saved goals are used exactly as before.
      syncGoals()
        .catch(() => null)
        .then(() => getGoals())
        .then(setGoals)
        .catch(() => setGoals(DEFAULT_GOALS))
        .finally(() => setLoaded(true));
    }, []),
  );

  return { goals, loaded };
}
