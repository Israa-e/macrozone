/** Goal measurements: pure logic. A goal is a set of target values kept apart from the dated measurement history. */
import { MEASURE_KEYS, MeasureValues, validateMeasureNumber } from './measurements';

export type BodyGoal = {
  version: 1;
  /** only the areas the user set; everything else is left out, never guessed */
  values: MeasureValues;
  updatedAt: string;
};

export const GOAL_VERSION = 1;

export function isValidGoal(g: unknown): g is BodyGoal {
  const x = g as BodyGoal;
  if (!x || typeof x !== 'object' || x.version !== GOAL_VERSION) return false;
  if (typeof x.updatedAt !== 'string' || Number.isNaN(Date.parse(x.updatedAt))) return false;
  if (!x.values || typeof x.values !== 'object' || Array.isArray(x.values)) return false;
  const entries = Object.entries(x.values);
  if (entries.length === 0) return false;
  return entries.every(([k, v]) => (MEASURE_KEYS as readonly string[]).includes(k) && validateMeasureNumber(k as never, v as number) === null);
}

/**
 * The measurements the goal avatar is built from: the goal's values where set, otherwise the CURRENT value of that area.
 * An area with neither stays missing (so the avatar keeps its default proportion and says so).
 */
export function goalValues(current: MeasureValues, goal: MeasureValues): MeasureValues {
  const out: MeasureValues = {};
  for (const k of MEASURE_KEYS) {
    const v = goal[k] ?? current[k];
    if (typeof v === 'number') out[k] = v;
  }
  return out;
}
