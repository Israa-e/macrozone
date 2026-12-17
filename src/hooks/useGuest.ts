import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

const KEY = 'guestMode';

/** One module-level store (like the onboarding flag), so the root layout, sign in and settings always agree. `null` = still reading. */
let guest: boolean | null = null;
let started = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const getGuest = () => guest;
function publish(v: boolean) {
  if (guest === v) return;
  guest = v;
  listeners.forEach((fn) => fn());
}

/**
 * Using Nomi without an account. All data already lives on the phone, so a guest only skips signing in: nothing is
 * uploaded to an account and it is not backed up. Signing in later (or signing out) ends guest mode.
 */
export function useGuest() {
  const value = useSyncExternalStore(subscribe, getGuest, getGuest);

  useEffect(() => {
    if (started) return;
    started = true;
    AsyncStorage.getItem(KEY)
      .then((v) => publish(v === '1'))
      .catch(() => publish(false));
  }, []);

  const enter = useCallback(() => {
    publish(true);
    AsyncStorage.setItem(KEY, '1').catch(() => {});
  }, []);

  const leave = useCallback(() => {
    publish(false);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return { loaded: value !== null, isGuest: value === true, enter, leave };
}
