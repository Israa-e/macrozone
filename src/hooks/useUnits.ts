import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_UNITS, LengthUnit, Units, WeightUnit } from '@/body/units';
import { loadUnits, saveUnits } from '@/storage/units';

// One shared value for every screen: changing the unit in one place updates all the others at once.
let current: Units = DEFAULT_UNITS;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const ensureLoaded = () => {
  loading ??= loadUnits().then((u) => {
    current = u;
    emit();
  });
};

/** cm / in and kg / lb choice, remembered on this device. Values are always stored in cm and kg. */
export function useUnits() {
  const units = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => DEFAULT_UNITS,
  );
  useEffect(ensureLoaded, []);
  const update = useCallback((next: Units) => {
    current = next;
    emit();
    saveUnits(next).catch(() => {});
  }, []);
  const setLength = useCallback((length: LengthUnit) => update({ ...current, length }), [update]);
  const setWeight = useCallback((weight: WeightUnit) => update({ ...current, weight }), [update]);
  return { length: units.length, weight: units.weight, setLength, setWeight };
}
