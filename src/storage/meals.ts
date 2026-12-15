import AsyncStorage from '@react-native-async-storage/async-storage';

/** One ingredient of an AI-scanned meal, kept so values can be audited and re-edited later. */
export type StoredIngredient = {
  name: string;
  nameAr?: string;
  grams: number;
  gramsConfirmed: boolean;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  /** Where the per-100 g values came from: a USDA record, the local table, an AI estimate, or the user. */
  food: { source: 'usda' | 'local' | 'user' | 'ai'; id: string; name: string; dataType?: string };
  origin: 'detected' | 'confirmed' | 'user';
};

export type Meal = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
  // Optional, added for AI-scanned meals. Meals saved before this existed have none of these.
  source?: 'manual' | 'ai-scan';
  ingredients?: StoredIngredient[];
  /** Share of the plate eaten (1 = all). Calories and macros above already include it. */
  eatenFraction?: number;
  calorieRange?: { min: number; max: number };
};

const MEALS_KEY = 'meals';

export const getMeals = async (): Promise<Meal[]> => {
  const data = await AsyncStorage.getItem(MEALS_KEY);
  return data ? JSON.parse(data) : [];
};

export const addMeal = async (
  meal: Omit<Meal, 'id' | 'createdAt'>,
): Promise<Meal> => {
  const meals = await getMeals();
  const newMeal: Meal = {
    ...meal,
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify([newMeal, ...meals]));
  return newMeal;
};

export const deleteMeal = async (id: string): Promise<void> => {
  const meals = await getMeals();
  const filtered = meals.filter((meal) => meal.id !== id);
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(filtered));
};

export const clearAllMeals = async (): Promise<void> => {
  await AsyncStorage.removeItem(MEALS_KEY);
};

export type MealEdit = Pick<Meal, 'name' | 'calories' | 'protein' | 'carbs' | 'fat'>;

/** Updates a meal's name and nutrition in place. Everything else (id, time, scan details) is kept. */
export const updateMeal = async (id: string, edit: MealEdit): Promise<void> => {
  const meals = await getMeals();
  const next = meals.map((meal) => (meal.id === id ? { ...meal, ...edit } : meal));
  await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(next));
};
