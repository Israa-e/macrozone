import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Totals } from '@/utils/macros';

export type Goals = Totals;

export const DEFAULT_GOALS: Goals = { calories: 2000, protein: 150, carbs: 250, fat: 65 };

const GOALS_KEY = 'goals';

const isValid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Returns saved goals; any missing or invalid field falls back to its default. */
export const getGoals = async (): Promise<Goals> => {
  const data = await AsyncStorage.getItem(GOALS_KEY);
  if (!data) return DEFAULT_GOALS;
  try {
    const saved = JSON.parse(data) as Partial<Goals>;
    return {
      calories: isValid(saved.calories) ? saved.calories : DEFAULT_GOALS.calories,
      protein: isValid(saved.protein) ? saved.protein : DEFAULT_GOALS.protein,
      carbs: isValid(saved.carbs) ? saved.carbs : DEFAULT_GOALS.carbs,
      fat: isValid(saved.fat) ? saved.fat : DEFAULT_GOALS.fat,
    };
  } catch {
    return DEFAULT_GOALS;
  }
};

export const saveGoals = async (goals: Goals): Promise<void> => {
  await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(goals));
};

export const resetGoals = async (): Promise<void> => {
  await AsyncStorage.removeItem(GOALS_KEY);
};
