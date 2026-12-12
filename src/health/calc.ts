/**
 * Calorie and macro maths. Pure functions only (no React, no storage) so they can be tested directly.
 * These are population estimates, not medical advice.
 */
export type Sex = 'female' | 'male';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'very' | 'extra';
export type GoalType = 'lose' | 'maintain' | 'gain';

export const SEXES: Sex[] = ['female', 'male'];
export const ACTIVITIES: Activity[] = ['sedentary', 'light', 'moderate', 'very', 'extra'];
export const GOAL_TYPES: GoalType[] = ['lose', 'maintain', 'gain'];

export const ACTIVITY_MULTIPLIER: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
};

/** Mifflin-St Jeor is validated for adults, so younger ages are refused rather than guessed. */
export const LIMITS = {
  age: { min: 18, max: 100 },
  weightKg: { min: 30, max: 300 },
  heightCm: { min: 120, max: 230 },
  calories: { min: 500, max: 10000 }, // same range as the existing Settings goals form
  macroGrams: { min: 1, max: 1000 },
} as const;

export type Body = { sex: Sex; age: number; weightKg: number; heightCm: number };
export type BodyField = 'age' | 'weightKg' | 'heightCm';
export type BodyError = 'required' | 'range' | 'underage';

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Returns an error code per invalid field. Empty object = valid. */
export function validateBody(b: Partial<Body>): Partial<Record<BodyField, BodyError>> {
  const errors: Partial<Record<BodyField, BodyError>> = {};
  (['age', 'weightKg', 'heightCm'] as BodyField[]).forEach((f) => {
    const v = b[f];
    if (!isNum(v)) errors[f] = 'required';
    else if (f === 'age' && v < LIMITS.age.min) errors[f] = 'underage';
    else if (v < LIMITS[f].min || v > LIMITS[f].max) errors[f] = 'range';
  });
  return errors;
}

/** Mifflin-St Jeor: 10 x kg + 6.25 x cm - 5 x age, then +5 (male) or -161 (female). Not rounded. */
export function bmr(b: Body): number {
  return 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === 'male' ? 5 : -161);
}

/** Total daily energy expenditure = BMR x activity multiplier. Not rounded. */
export const tdee = (b: Body, activity: Activity): number => bmr(b) * ACTIVITY_MULTIPLIER[activity];

export const bmi = (weightKg: number, heightCm: number): number => weightKg / (heightCm / 100) ** 2;

export type PlanStatus = 'ok' | 'limited' | 'not_recommended';
export type PlanReason = 'underweight' | 'bmi_high' | 'floor_applied' | 'floor_blocks';

export type CaloriePlan = {
  bmr: number; // rounded
  maintenance: number; // rounded TDEE
  target: number; // suggested daily calories for the goal
  deltaPerDay: number; // target - maintenance
  weeklyKg: number; // approx. weight change per week at that target (~7700 kcal per kg)
  status: PlanStatus;
  reason?: PlanReason;
};

/** Conservative limits. Deficit max 500 kcal/day or 20% of maintenance, surplus max 300 kcal/day or 10%. */
export const SAFETY = {
  maxDeficit: 500,
  deficitFraction: 0.2,
  maxSurplus: 300,
  surplusFraction: 0.1,
  minDeficit: 100, // a smaller deficit is not worth recommending: fall back to maintenance
  floorFemale: 1200,
  floorMale: 1500,
  kcalPerKg: 7700,
  underweightBmi: 18.5,
  highBmiForGain: 30,
} as const;

/**
 * Suggested daily calories for a goal. Never below max(1200 female / 1500 male, BMR).
 * When a safe target for the goal cannot be given, `status` is "not_recommended", `target` equals
 * maintenance and `reason` says why, so the UI can explain instead of silently changing the goal.
 */
export function planCalories(b: Body, activity: Activity, goal: GoalType): CaloriePlan {
  const rawBmr = bmr(b);
  const rawTdee = rawBmr * ACTIVITY_MULTIPLIER[activity];
  const maintenance = Math.round(rawTdee);
  const base = { bmr: Math.round(rawBmr), maintenance };
  const body = bmi(b.weightKg, b.heightCm);
  const done = (target: number, status: PlanStatus, reason?: PlanReason): CaloriePlan => ({
    ...base,
    target,
    deltaPerDay: target - maintenance,
    weeklyKg: Math.round((((target - maintenance) * 7) / SAFETY.kcalPerKg) * 100) / 100,
    status,
    ...(reason && { reason }),
  });

  if (goal === 'maintain') return done(maintenance, 'ok');

  if (goal === 'lose') {
    if (body < SAFETY.underweightBmi) return done(maintenance, 'not_recommended', 'underweight');
    const deficit = Math.min(SAFETY.maxDeficit, Math.round(rawTdee * SAFETY.deficitFraction));
    const raw = Math.round(rawTdee - deficit);
    const floor = Math.max(b.sex === 'female' ? SAFETY.floorFemale : SAFETY.floorMale, Math.round(rawBmr));
    const target = Math.max(raw, floor);
    if (maintenance - target < SAFETY.minDeficit) return done(maintenance, 'not_recommended', 'floor_blocks');
    return done(target, target > raw ? 'limited' : 'ok', target > raw ? 'floor_applied' : undefined);
  }

  // gain
  if (body >= SAFETY.highBmiForGain) return done(maintenance, 'not_recommended', 'bmi_high');
  const surplus = Math.min(SAFETY.maxSurplus, Math.round(rawTdee * SAFETY.surplusFraction));
  return done(Math.round(rawTdee + surplus), 'ok');
}

// ---------------------------------------------------------------------------------------------
// Macros

export type Macros = { protein: number; carbs: number; fat: number };

/** Share of calories for protein and fat; carbohydrates take the remainder. */
export const MACRO_SPLIT: Record<GoalType, { protein: number; fat: number }> = {
  lose: { protein: 0.3, fat: 0.3 },
  maintain: { protein: 0.25, fat: 0.3 },
  gain: { protein: 0.25, fat: 0.25 },
};

export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

/** Calories contained in a macro set: 4 x protein + 4 x carbs + 9 x fat. */
export const macroCalories = (m: Macros): number =>
  m.protein * KCAL_PER_GRAM.protein + m.carbs * KCAL_PER_GRAM.carbs + m.fat * KCAL_PER_GRAM.fat;

/** Whole-gram macro targets whose calories add up to `calories` (rounding error only, a few kcal). */
export function suggestMacros(calories: number, goal: GoalType): Macros {
  const split = MACRO_SPLIT[goal];
  const protein = Math.round((calories * split.protein) / KCAL_PER_GRAM.protein);
  const fat = Math.round((calories * split.fat) / KCAL_PER_GRAM.fat);
  const carbs = Math.max(0, Math.round((calories - protein * KCAL_PER_GRAM.protein - fat * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.carbs));
  return { protein, carbs, fat };
}

/** Difference between the calories the macros contain and the calorie target (positive = macros exceed it). */
export const macroGap = (calories: number, m: Macros): number => macroCalories(m) - calories;

export const MACRO_TOLERANCE = 0.05; // manual macros may differ from the calorie target by up to 5%

export const isMacroConsistent = (calories: number, m: Macros, tolerance = MACRO_TOLERANCE): boolean =>
  calories > 0 && Math.abs(macroGap(calories, m)) <= calories * tolerance;

/** Keeps protein and fat and sets carbohydrates so the macros match the calorie target. */
export const fitCarbs = (calories: number, m: Macros): Macros => ({
  ...m,
  carbs: Math.max(0, Math.round((calories - m.protein * KCAL_PER_GRAM.protein - m.fat * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.carbs)),
});
