import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { loadProfile } from '@/storage/profile';

const KEY = 'setupDone';

/**
 * Whether the first-time "About you" questions were answered or skipped. One module-level store (like the intro flag),
 * so the root layout and the setup screen always agree. `null` = still reading.
 * Someone who already has a saved profile never sees the questions, and a read error never traps anyone in them.
 */
let done: boolean | null = null;
let started = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const getDone = () => done;
function publish(v: boolean) {
  if (done === v) return;
  done = v;
  listeners.forEach((fn) => fn());
}

async function read(): Promise<boolean> {
  if ((await AsyncStorage.getItem(KEY)) === '1') return true;
  const profile = await loadProfile();
  return profile.status !== 'missing';
}

export function useSetup() {
  const value = useSyncExternalStore(subscribe, getDone, getDone);

  useEffect(() => {
    if (started) return;
    started = true;
    read()
      .then(publish)
      .catch(() => publish(true));
  }, []);

  /** Called after the profile is saved, or when the person chooses to do it later. */
  const finish = useCallback(() => {
    publish(true);
    AsyncStorage.setItem(KEY, '1').catch(() => {});
  }, []);

  return { loaded: value !== null, done: value === true, finish };
}
