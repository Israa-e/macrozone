import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BodyRecord } from '@/body/measurements';
import { bodyDataStatus, getBodyRecords } from '@/storage/body';
import { HealthSnapshot, loadHealth } from '@/storage/health';
import type { LoadStatus } from './useMeals';

/** Body measurement records plus the profile and weight history (height and weight live there). Reloads on focus. */
export function useBody() {
  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [data, setData] = useState<'ok' | 'damaged' | 'future'>('ok');
  const [status, setStatus] = useState<LoadStatus>('loading');

  const reload = useCallback(async () => {
    try {
      const [r, h, d] = await Promise.all([getBodyRecords(), loadHealth(), bodyDataStatus()]);
      setRecords(r);
      setHealth(h);
      setData(d);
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

  const profile = health?.profile.status === 'ok' ? health.profile.profile : null;
  return { records, health, profile, weights: health?.weights ?? [], data, status, reload, retry };
}
