/** The unit choice (cm / in, kg / lb), kept on this device only (AsyncStorage key `units`). Measurements themselves stay in cm and kg. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_UNITS, Units, isLengthUnit, isWeightUnit } from '@/body/units';

export const UNITS_KEY = 'units';

export async function loadUnits(): Promise<Units> {
  try {
    const raw = await AsyncStorage.getItem(UNITS_KEY);
    if (!raw) return DEFAULT_UNITS;
    const p = JSON.parse(raw) as Partial<Units>;
    return { length: isLengthUnit(p.length) ? p.length : DEFAULT_UNITS.length, weight: isWeightUnit(p.weight) ? p.weight : DEFAULT_UNITS.weight };
  } catch {
    return DEFAULT_UNITS;
  }
}

export const saveUnits = (u: Units): Promise<void> => AsyncStorage.setItem(UNITS_KEY, JSON.stringify(u));
