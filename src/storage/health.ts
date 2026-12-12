/**
 * Keeps the profile, the weight history and the existing daily goals consistent.
 * The `goals` key stays the single source for the numbers the app shows (Home, Share, All Meals);
 * the profile only decides how those numbers are produced (automatic or manual).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Activity,
  GoalType,
  Macros,
  LIMITS,
  Sex,
  validateBody,
} from '@/health/calc';
import { Profile, PROFILE_VERSION, Resolved, TargetMode, resolveGoals, sameGoals } from '@/health/profile';
import { WeightEntry, currentAndPrevious, validateKg } from '@/health/weight';
import { getGoals, saveGoals } from './goals';
import { loadProfile, saveProfile, ProfileLoad } from './profile';
import { addWeight, deleteWeight, getWeights, updateWeight, WeightResult } from './weights';

const GOALS_BEFORE_PROFILE_KEY = 'goals.before-profile';

/** Recomputes the goals from the profile and the newest weight. Writes only when something changed. */
export async function syncGoals(): Promise<Resolved | null> {
  const load = await loadProfile();
  if (load.status !== 'ok') return null;
  const weights = await getWeights();
  const resolved = resolveGoals(load.profile, currentAndPrevious(weights).current?.kg);
  if (!resolved) return null;
  if (!sameGoals(resolved.goals, await getGoals())) await saveGoals(resolved.goals);
  return resolved;
}

export type HealthSnapshot = {
  profile: ProfileLoad;
  weights: WeightEntry[];
  resolved: Resolved | null;
};

/** Everything the screens need, after making sure the goals match the profile. */
export async function loadHealth(): Promise<HealthSnapshot> {
  const profile = await loadProfile();
  const weights = await getWeights();
  let resolved: Resolved | null = null;
  if (profile.status === 'ok') {
    try {
      resolved = await syncGoals();
    } catch {
      resolved = resolveGoals(profile.profile, currentAndPrevious(weights).current?.kg);
    }
  }
  return { profile, weights, resolved };
}

export type ProfileInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: GoalType;
  targetWeightKg?: number;
  calorieMode: TargetMode;
  manualCalories?: number;
  macroMode: TargetMode;
  manualMacros?: Macros;
};

export type SaveError = 'invalid' | 'storage';

/**
 * Saves the profile. A changed weight is added to the weight history (old measurements stay).
 * The first time a profile is created, the user's existing goals are copied to a backup key.
 */
export async function saveProfileInput(input: ProfileInput, now: Date = new Date()): Promise<{ ok: true } | { ok: false; error: SaveError }> {
  if (Object.keys(validateBody(input)).length > 0 || validateKg(input.weightKg) !== null) return { ok: false, error: 'invalid' };
  if (input.calorieMode === 'manual' && !(typeof input.manualCalories === 'number' && input.manualCalories >= LIMITS.calories.min && input.manualCalories <= LIMITS.calories.max)) {
    return { ok: false, error: 'invalid' };
  }
  try {
    const previous = await loadProfile();

    if (previous.status === 'missing') {
      const legacy = await AsyncStorage.getItem('goals');
      if (legacy && !(await AsyncStorage.getItem(GOALS_BEFORE_PROFILE_KEY))) {
        await AsyncStorage.setItem(GOALS_BEFORE_PROFILE_KEY, legacy);
      }
    }

    const latest = currentAndPrevious(await getWeights()).current;
    if (!latest || Math.abs(latest.kg - input.weightKg) >= 0.05) await addWeight(input.weightKg, now);

    const prevProfile = previous.status === 'ok' ? previous.profile : null;
    const restartProgress = !prevProfile || prevProfile.goal !== input.goal || prevProfile.goalStartWeightKg === undefined;
    const profile: Profile = {
      version: PROFILE_VERSION,
      sex: input.sex,
      age: input.age,
      heightCm: input.heightCm,
      activity: input.activity,
      goal: input.goal,
      calorieMode: input.calorieMode,
      macroMode: input.macroMode,
      updatedAt: now.toISOString(),
      goalStartWeightKg: restartProgress ? input.weightKg : prevProfile?.goalStartWeightKg,
      goalStartedAt: restartProgress ? now.toISOString() : prevProfile?.goalStartedAt,
    };
    if (input.goal !== 'maintain' && input.targetWeightKg !== undefined) profile.targetWeightKg = input.targetWeightKg;
    if (input.manualCalories !== undefined) profile.manualCalories = input.manualCalories;
    if (input.manualMacros) profile.manualMacros = input.manualMacros;
    await saveProfile(profile);
    await syncGoals();
    return { ok: true };
  } catch {
    return { ok: false, error: 'storage' };
  }
}

/** Weight changes re-run the goal calculation (automatic targets depend on the newest weight). */
const afterWeightChange = async <T extends WeightResult | void>(r: T): Promise<T> => {
  try {
    await syncGoals();
  } catch {
    // the entry itself is saved; loadHealth() re-syncs the goals next time a screen opens
  }
  return r;
};

export const addWeightEntry = async (kg: number, now?: Date) => afterWeightChange(await addWeight(kg, now));
export const editWeightEntry = async (id: string, kg: number) => afterWeightChange(await updateWeight(id, kg));
export const removeWeightEntry = async (id: string) => afterWeightChange(await deleteWeight(id));
