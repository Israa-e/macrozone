import { HealthSnapshot, loadHealth } from '@/storage/health';
import { getGoals, Goals } from '@/storage/goals';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { LoadStatus } from './useMeals';

/** Profile, weight history and the (synced) daily goals. Reloads whenever the screen gains focus. */
export function useHealth() {
  const [snap, setSnap] = useState<HealthSnapshot | null>(null);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');

  const reload = useCallback(async () => {
    try {
      const s = await loadHealth();
      setSnap(s);
      setGoals(await getGoals());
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

  return { snap, goals, status, reload, retry };
}
