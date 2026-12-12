/** Profile data model: validation, versioned migration and goal resolution. Pure (no storage, no React). */
import {
  ACTIVITIES,
  Activity,
  CaloriePlan,
  GOAL_TYPES,
  GoalType,
  LIMITS,
  Macros,
  SEXES,
  Sex,
  planCalories,
  suggestMacros,
  validateBody,
} from './calc';
import { validateKg } from './weight';

export const PROFILE_VERSION = 1;

export type TargetMode = 'auto' | 'manual';

export type Profile = {
  version: typeof PROFILE_VERSION;
  sex: Sex; // used only in the calorie formula
  age: number;
  heightCm: number;
  activity: Activity;
  goal: GoalType;
  targetWeightKg?: number;
  /** Weight and time when the current goal was chosen; progress is measured from here. */
  goalStartWeightKg?: number;
  goalStartedAt?: string;
  calorieMode: TargetMode;
  manualCalories?: number;
  macroMode: TargetMode;
  manualMacros?: Macros;
  updatedAt: string;
};

export type Goals = { calories: number; protein: number; carbs: number; fat: number };

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const inRange = (n: unknown, min: number, max: number): n is number => isNum(n) && n >= min && n <= max;

export type ParseResult =
  | { status: 'ok'; profile: Profile; migrated: boolean }
  | { status: 'invalid' } // unreadable or failing validation
  | { status: 'future' }; // written by a newer app version: never overwritten silently

/**
 * Reads a stored profile. Version 0 means "no version field" and is upgraded to version 1.
 * Missing optional parts fall back to safe defaults; broken required fields make the profile invalid.
 */
export function parseProfile(raw: unknown): ParseResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { status: 'invalid' };
  const r = raw as Record<string, unknown>;
  const version = r.version === undefined ? 0 : r.version;
  if (!isNum(version) || version < 0) return { status: 'invalid' };
  if (version > PROFILE_VERSION) return { status: 'future' };

  if (!SEXES.includes(r.sex as Sex) || !ACTIVITIES.includes(r.activity as Activity) || !GOAL_TYPES.includes(r.goal as GoalType)) {
    return { status: 'invalid' };
  }
  // weight is not part of the profile (it lives in the weight history); a placeholder keeps validateBody happy
  const bodyErrors = validateBody({ age: r.age as number, heightCm: r.heightCm as number, weightKg: LIMITS.weightKg.min });
  if (bodyErrors.age || bodyErrors.heightCm) return { status: 'invalid' };

  const manualCalories = inRange(r.manualCalories, LIMITS.calories.min, LIMITS.calories.max) ? r.manualCalories : undefined;
  const mm = r.manualMacros as Partial<Macros> | undefined;
  const manualMacros =
    mm && inRange(mm.protein, LIMITS.macroGrams.min, LIMITS.macroGrams.max) && inRange(mm.carbs, LIMITS.macroGrams.min, LIMITS.macroGrams.max) && inRange(mm.fat, LIMITS.macroGrams.min, LIMITS.macroGrams.max)
      ? { protein: mm.protein, carbs: mm.carbs, fat: mm.fat }
      : undefined;

  const profile: Profile = {
    version: PROFILE_VERSION,
    sex: r.sex as Sex,
    age: r.age as number,
    heightCm: r.heightCm as number,
    activity: r.activity as Activity,
    goal: r.goal as GoalType,
    // a manual mode without its manual value cannot be honoured: fall back to automatic
    calorieMode: r.calorieMode === 'manual' && manualCalories !== undefined ? 'manual' : 'auto',
    macroMode: r.macroMode === 'manual' && manualMacros !== undefined ? 'manual' : 'auto',
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date(0).toISOString(),
  };
  if (manualCalories !== undefined) profile.manualCalories = manualCalories;
  if (manualMacros) profile.manualMacros = manualMacros;
  if (isNum(r.targetWeightKg) && validateKg(r.targetWeightKg) === null) profile.targetWeightKg = r.targetWeightKg;
  if (isNum(r.goalStartWeightKg) && validateKg(r.goalStartWeightKg) === null) profile.goalStartWeightKg = r.goalStartWeightKg;
  if (typeof r.goalStartedAt === 'string' && !Number.isNaN(new Date(r.goalStartedAt).getTime())) profile.goalStartedAt = r.goalStartedAt;
  return { status: 'ok', profile, migrated: version < PROFILE_VERSION };
}

export type Resolved = {
  goals: Goals;
  /** Null when the weight is unknown (manual targets still work without it). */
  plan: CaloriePlan | null;
  calorieSource: TargetMode;
  macroSource: TargetMode;
};

/**
 * Turns a profile (+ current weight) into the daily goals stored by the existing goals system.
 *  - Calories: the manual value when chosen, otherwise the automatic suggestion.
 *  - Macros: the manual values when chosen, otherwise suggested from the calorie target.
 * Returns null when automatic calories are needed but cannot be computed (no valid weight).
 */
export function resolveGoals(profile: Profile, weightKg: number | null | undefined): Resolved | null {
  const body = { sex: profile.sex, age: profile.age, heightCm: profile.heightCm, weightKg: weightKg ?? NaN };
  const plan = Object.keys(validateBody(body)).length === 0 ? planCalories(body, profile.activity, profile.goal) : null;

  const manualCal = profile.calorieMode === 'manual' && profile.manualCalories !== undefined;
  const calories = manualCal ? (profile.manualCalories as number) : plan?.target;
  if (calories === undefined) return null;

  const manualMac = profile.macroMode === 'manual' && profile.manualMacros !== undefined;
  const macros = manualMac ? (profile.manualMacros as Macros) : suggestMacros(calories, profile.goal);
  return {
    goals: { calories, ...macros },
    plan,
    calorieSource: manualCal ? 'manual' : 'auto',
    macroSource: manualMac ? 'manual' : 'auto',
  };
}

export const sameGoals = (a: Goals, b: Goals): boolean =>
  a.calories === b.calories && a.protein === b.protein && a.carbs === b.carbs && a.fat === b.fat;
