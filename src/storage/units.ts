/**
 * The measurement-system choice (`metric` | `imperial`), kept on this device only (AsyncStorage key `measurementSystem`).
 * Measurements themselves stay in cm and kg; this only changes what is shown and typed.
 *
 * Older builds had two separate switches stored under `units` ({ length, weight }). They are read once, as a migration:
 * imperial if the person had picked pounds (or inches), otherwise metric. The old key is left in place.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SYSTEM, MeasurementSystem, isMeasurementSystem } from '@/body/units';

export const SYSTEM_KEY = 'measurementSystem';
export const LEGACY_UNITS_KEY = 'units';

export function systemFromLegacy(raw: unknown): MeasurementSystem {
  if (!raw || typeof raw !== 'object') return DEFAULT_SYSTEM;
  const p = raw as { length?: unknown; weight?: unknown };
  return p.weight === 'lb' || p.length === 'in' ? 'imperial' : 'metric';
}

export async function loadSystem(): Promise<MeasurementSystem> {
  try {
    const raw = await AsyncStorage.getItem(SYSTEM_KEY);
    if (isMeasurementSystem(raw)) return raw;
    const legacy = await AsyncStorage.getItem(LEGACY_UNITS_KEY);
    if (legacy) return systemFromLegacy(JSON.parse(legacy));
    return DEFAULT_SYSTEM;
  } catch {
    return DEFAULT_SYSTEM;
  }
}

export const saveSystem = (s: MeasurementSystem): Promise<void> => AsyncStorage.setItem(SYSTEM_KEY, s);
