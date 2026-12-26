import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { DEFAULT_UNITS, MeasurementSystem, Units, unitsFor } from '@/body/units';
import { loadSystem, saveSystem } from '@/storage/units';

// One shared value for every screen: changing the system in Settings updates all of them at once.
let current: Units = DEFAULT_UNITS;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const ensureLoaded = () => {
  loading ??= loadSystem().then((s) => {
    if (s !== current.system) {
      current = unitsFor(s);
      emit();
    }
  });
};

/** The current system outside React (for text built in plain functions). Hooks should use `useUnits`. */
export const getSystemUnits = (): Units => current;

/** Test hook: forget the cached value so the next mount reads storage again. */
export const __resetUnitsForTests = () => {
  current = DEFAULT_UNITS;
  loading = null;
};

/**
 * The measurement system chosen in Settings (the only place it can be changed), with what it means for each kind of value.
 * Values are always stored in cm and kg; screens convert with the helpers in `@/body/units` and the units' symbols.
 */
export function useUnits(): Units & { setSystem: (s: MeasurementSystem) => void } {
  const units = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => DEFAULT_UNITS,
  );
  useEffect(ensureLoaded, []);
  const setSystem = useCallback((s: MeasurementSystem) => {
    if (s === current.system) return;
    current = unitsFor(s);
    emit();
    saveSystem(s).catch(() => {});
  }, []);
  return useMemo(() => ({ ...units, setSystem }), [units, setSystem]);
}
