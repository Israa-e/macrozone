import { MealAnalysis, QuestionTopic } from './analysis';
import { getLocalFood } from './localFoods';
import { ingredientFromLocal } from './calc';
import { servingFor } from './servings';
import { Ingredient } from './types';

/** Everything a question can change. The photo is never re-read: answers drive the numbers. */
export type ScanState = { ingredients: Ingredient[]; eatenFraction: number };

export type Question = {
  topic: QuestionTopic;
  /** The detected item the question is about, when specific. */
  itemNameEn?: string;
  /** Id of the ingredient a portion answer applies to. */
  targetId?: string;
  optionIds: string[];
  /** If set, a typed number is accepted as an alternative to the options. */
  custom?: 'grams' | 'percent';
};

const PRIORITY: QuestionTopic[] = ['portion', 'oil_fat', 'cooking_method', 'sauce', 'hidden_ingredients', 'ate_all'];
const MAX_QUESTIONS = 4;

const OPTIONS: Record<QuestionTopic, { ids: string[]; custom?: Question['custom'] }> = {
  portion: { ids: ['small', 'medium', 'large'], custom: 'grams' },
  oil_fat: { ids: ['none', 'oil_tsp', 'oil_tbsp', 'oil_lots', 'butter_tbsp', 'ghee_tbsp'], custom: 'grams' },
  cooking_method: { ids: ['grilled_baked', 'boiled_steamed', 'fried', 'raw'] },
  sauce: { ids: ['none', 'tahini', 'yogurt', 'oil_dressing', 'other'] },
  hidden_ingredients: { ids: ['no', 'yes'] },
  ate_all: { ids: ['all', 'three_quarters', 'half', 'quarter'], custom: 'percent' },
};

const FAT_IDS = ['olive-oil', 'butter', 'ghee'];
/** A fat the AI inferred may be matched to USDA (opaque id, e.g. "Oil, olive, salad or cooking"), so also recognise it by name. */
const FAT_NAME = /^(olive oil|oil,|oil$|butter,|butter$|ghee|clarified butter|vegetable oil|cooking oil)/i;
const isFat = (i: Ingredient) => FAT_IDS.includes(i.food.id) || FAT_NAME.test(i.name.trim());

/**
 * One question per topic the AI flagged, in order of calorie impact, at most four. The
 * user is asked only what could materially change the result.
 */
export function buildQuestionQueue(analysis: MealAnalysis, ingredients: Ingredient[]): Question[] {
  const flagged = new Map<QuestionTopic, string | undefined>();
  for (const u of analysis.uncertainties) if (!flagged.has(u.topic)) flagged.set(u.topic, u.itemNameEn);

  const queue: Question[] = [];
  for (const topic of PRIORITY) {
    if (!flagged.has(topic) || queue.length >= MAX_QUESTIONS) continue;
    const itemNameEn = flagged.get(topic);
    const q: Question = { topic, itemNameEn, optionIds: OPTIONS[topic].ids, custom: OPTIONS[topic].custom };
    if (topic === 'portion') {
      const target = pickPortionTarget(ingredients, itemNameEn);
      if (!target) continue;
      q.targetId = target.id;
    }
    queue.push(q);
  }
  return queue;
}

/** The named item if it exists, otherwise the ingredient contributing the most calories. */
function pickPortionTarget(ings: Ingredient[], itemNameEn?: string): Ingredient | undefined {
  if (itemNameEn) {
    const key = itemNameEn.toLowerCase();
    const named = ings.find((i) => i.name.toLowerCase().includes(key) || key.includes(i.name.toLowerCase()));
    if (named) return named;
  }
  return [...ings].sort(
    (a, b) => (b.per100g.calories * b.grams) / 100 - (a.per100g.calories * a.grams) / 100,
  )[0];
}

const withoutAdded = (ings: Ingredient[], prefix: string) => ings.filter((i) => !i.id.startsWith(prefix));

function addLocal(ings: Ingredient[], foodId: string, grams: number, id: string, gramsConfirmed: boolean): Ingredient[] {
  const food = getLocalFood(foodId);
  if (!food) return ings;
  const ing = {
    ...ingredientFromLocal(food, grams, id),
    origin: 'confirmed' as const,
    gramsConfirmed,
    confidence: 'high' as const,
  };
  return [...ings, ing];
}

export type Answer = { optionId?: string; custom?: number };

/**
 * Applies one answer and returns the new state. Choosing a size class keeps weights marked
 * "estimated"; only a typed number counts as user-confirmed. Returns the flag telling the UI
 * to open "add ingredient" for answers that need a food we cannot guess.
 */
export function applyAnswer(state: ScanState, q: Question, a: Answer): { state: ScanState; promptAdd: boolean } {
  let { ingredients, eatenFraction } = state;
  let promptAdd = false;
  const opt = a.optionId;
  const custom = typeof a.custom === 'number' && Number.isFinite(a.custom) && a.custom >= 0 ? a.custom : undefined;

  switch (q.topic) {
    case 'portion': {
      const target = ingredients.find((i) => i.id === q.targetId);
      if (!target) break;
      let grams: number | undefined;
      let confirmed = false;
      if (custom !== undefined) {
        grams = custom;
        confirmed = true;
      } else if (opt === 'small' || opt === 'medium' || opt === 'large') {
        // known local food: its typical serving for that size; otherwise scale the current guess
        grams =
          target.food.source === 'local'
            ? servingFor(target.food.id)[opt]
            : Math.round(target.grams * (opt === 'small' ? 0.7 : opt === 'large' ? 1.4 : 1));
      }
      if (grams !== undefined) {
        ingredients = ingredients.map((i) =>
          i.id === target.id ? { ...i, grams, gramsConfirmed: confirmed, origin: 'confirmed' } : i,
        );
      }
      break;
    }
    case 'oil_fat': {
      ingredients = withoutAdded(ingredients, 'added-fat');
      // an AI-inferred fat the user now answered about is replaced by their answer
      if (opt !== undefined) ingredients = ingredients.filter((i) => !(isFat(i) && i.origin === 'detected'));
      if (custom !== undefined && custom > 0) ingredients = addLocal(ingredients, 'olive-oil', custom, 'added-fat', true);
      else if (opt === 'oil_tsp') ingredients = addLocal(ingredients, 'olive-oil', 5, 'added-fat', true);
      else if (opt === 'oil_tbsp') ingredients = addLocal(ingredients, 'olive-oil', 14, 'added-fat', true);
      else if (opt === 'oil_lots') ingredients = addLocal(ingredients, 'olive-oil', 28, 'added-fat', true);
      else if (opt === 'butter_tbsp') ingredients = addLocal(ingredients, 'butter', 14, 'added-fat', true);
      else if (opt === 'ghee_tbsp') ingredients = addLocal(ingredients, 'ghee', 14, 'added-fat', true);
      break;
    }
    case 'cooking_method': {
      ingredients = withoutAdded(ingredients, 'added-fry');
      const hasFat = ingredients.some((i) => isFat(i));
      // frying absorbs oil; only an estimate, and not added when fat is already counted
      if (opt === 'fried' && !hasFat) ingredients = addLocal(ingredients, 'olive-oil', 10, 'added-fry', false);
      break;
    }
    case 'sauce': {
      ingredients = withoutAdded(ingredients, 'added-sauce');
      if (opt === 'tahini') ingredients = addLocal(ingredients, 'tahini', 20, 'added-sauce', false);
      else if (opt === 'yogurt') ingredients = addLocal(ingredients, 'yogurt-plain', 40, 'added-sauce', false);
      else if (opt === 'oil_dressing') ingredients = addLocal(ingredients, 'olive-oil', 10, 'added-sauce', false);
      else if (opt === 'other') promptAdd = true;
      break;
    }
    case 'hidden_ingredients':
      promptAdd = opt === 'yes';
      break;
    case 'ate_all': {
      if (custom !== undefined) eatenFraction = Math.min(1, Math.max(0, custom / 100));
      else if (opt === 'all') eatenFraction = 1;
      else if (opt === 'three_quarters') eatenFraction = 0.75;
      else if (opt === 'half') eatenFraction = 0.5;
      else if (opt === 'quarter') eatenFraction = 0.25;
      break;
    }
  }
  return { state: { ingredients, eatenFraction }, promptAdd };
}
