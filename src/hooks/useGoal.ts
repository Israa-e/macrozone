import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BodyGoal } from '@/body/goal';
import { loadGoal } from '@/storage/goal';

/** The saved body goal (separate from the measurement history). Reloads on focus. */
export function useGoal() {
  const [goal, setGoal] = useState<BodyGoal | null>(null);
  const [damaged, setDamaged] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      const r = await loadGoal();
      setGoal(r.status === 'ok' ? r.goal : null);
      setDamaged(r.status === 'damaged');
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { goal, damaged, loaded, reload };
}
