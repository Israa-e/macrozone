import AsyncStorage from '@react-native-async-storage/async-storage';

/** Water intake for one local calendar day, counted in glasses (about 250 ml each). */
export type WaterDay = { day: string; glasses: number };

export const WATER_GOAL_GLASSES = 8;
export const MAX_GLASSES = 30;

const WATER_KEY = 'macrozone.water.v1';

/** Local calendar day as YYYY-MM-DD (never the UTC date). */
export const dayKey = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Glasses drunk today. A record from an earlier day, or damaged data, counts as zero. */
export const getWaterToday = async (now = new Date()): Promise<number> => {
  try {
    const raw = await AsyncStorage.getItem(WATER_KEY);
    if (!raw) return 0;
    const saved = JSON.parse(raw) as Partial<WaterDay>;
    const ok = saved.day === dayKey(now) && typeof saved.glasses === 'number' && Number.isFinite(saved.glasses);
    return ok ? Math.max(0, Math.min(MAX_GLASSES, Math.floor(saved.glasses as number))) : 0;
  } catch {
    return 0;
  }
};

export const setWaterToday = async (glasses: number, now = new Date()): Promise<number> => {
  const n = Math.max(0, Math.min(MAX_GLASSES, Math.floor(glasses)));
  await AsyncStorage.setItem(WATER_KEY, JSON.stringify({ day: dayKey(now), glasses: n } satisfies WaterDay));
  return n;
};
