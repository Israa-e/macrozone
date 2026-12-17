import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

const KEY = 'onboardingDone';

/** One module-level store (like the language), so the root layout and the onboarding screen always agree. `null` = still reading. */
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

export function useOnboarding() {
  const value = useSyncExternalStore(subscribe, getDone, getDone);

  useEffect(() => {
    if (started) return;
    started = true;
    AsyncStorage.getItem(KEY)
      .then((v) => publish(v === '1'))
      .catch(() => publish(false));
  }, []);

  const finish = useCallback(() => {
    publish(true);
    AsyncStorage.setItem(KEY, '1').catch(() => {});
  }, []);

  /** Dev helper: forget that the intro was seen. */
  const reset = useCallback(() => {
    publish(false);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return { loaded: value !== null, done: value === true, finish, reset };
}
