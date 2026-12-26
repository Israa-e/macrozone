import { MealAnalysis, DetectedItem } from './analysis';
import { expandDish, ingredientFromLocal, ingredientFromUsda } from './calc';
import { defaultGrams, HINT_SCALE } from './servings';
import { searchDishes, searchLocalFoods } from './lookup';
import { tokenize } from './text';
import { MealEstimate, aiSuggestion } from './suggest';
import { Ingredient, UsdaCandidate } from './types';

export type ResolveDeps = {
  /** Searches USDA via the MacroZone server. May throw (offline, quota). */
  searchUsda: (query: string) => Promise<UsdaCandidate[]>;
  /** AI estimate of one typical serving of a food, for foods no database knows. Optional; may throw. */
  estimate?: (name: string) => Promise<MealEstimate>;
};

/** At most this many foods are estimated per photo (each one is an AI request). */
export const MAX_ESTIMATES = 4;

export type ResolveResult = {
  ingredients: Ingredient[];
  /** False when USDA could not be used (offline / quota); local approximations were used instead. */
  usdaAvailable: boolean;
};

/** A USDA hit is only accepted when its description contains every word of the AI's food name. */
const STATE_WORDS = ['cooked', 'boiled', 'steamed', 'grilled', 'roasted', 'baked', 'fried', 'broiled', 'stewed'];
const UNPREPARED_WORDS = ['raw', 'dry', 'dried', 'uncooked', 'unprepared', 'dehydrated'];

/**
 * Picks a USDA record whose description contains every word of the AI's food name.
 * `wantCooked` comes from the local table (it knows chicken, rice and beans are eaten cooked): then a
 * raw/dry record is rejected, because dry chickpeas (~380 kcal/100 g) would badly overstate a plated meal.
 * Returning null falls back to the local table, clearly labelled as approximate.
 */
function bestUsda(item: DetectedItem, candidates: UsdaCandidate[], wantCooked: boolean): UsdaCandidate | null {
  const words = tokenize(item.nameEn).map((w) => w.replace(/s$/, ''));
  const stem = (d: string) => tokenize(d).map((w) => w.replace(/s$/, ''));
  const matching = candidates.filter((c) => {
    const desc = stem(c.description);
    return words.every((w) => desc.includes(w));
  });
  // Among records containing every word, prefer the most specific (fewest extra words): "Cheese, mozzarella"
  // over "Mozzarella cheese, tomato, and basil, with oil and vinegar", a prepared salad. Ties keep USDA's order.
  const mostSpecific = (list: UsdaCandidate[]) =>
    list.reduce<UsdaCandidate | null>((best, c) => (best === null || stem(c.description).length < stem(best.description).length ? c : best), null);
  if (!wantCooked) return mostSpecific(matching);
  const cooked = matching.filter((c) => {
    const d = stem(c.description);
    return d.some((w) => STATE_WORDS.includes(w)) && !d.some((w) => UNPREPARED_WORDS.includes(w) && !words.includes(w));
  });
  return mostSpecific(cooked);
}

const markFromAi = (ing: Ingredient, item: DetectedItem): Ingredient => ({
  ...ing,
  nameAr: ing.nameAr ?? item.nameAr,
  confidence: item.confidence,
  evidence: item.evidence,
});

/**
 * Fills in one ingredient's per-100 g values from an AI estimate of its name. Returns null when the AI
 * says it is not a food (the user enters the values); rejects when the service itself fails.
 */
export async function estimateIngredient(ing: Ingredient, estimate: (name: string) => Promise<MealEstimate>): Promise<Ingredient | null> {
  const s = aiSuggestion(await estimate(ing.name), ing.id);
  if (!s) return null;
  return { ...ing, per100g: s.per100g, food: { source: 'ai', id: `ai-${ing.id}`, name: s.name }, needsValues: false };
}

/**
 * Turns the AI's food list into editable ingredients. Order of preference for the numbers:
 *  1. dish template (regional composite dishes, all estimated),
 *  2. a real USDA record,
 *  3. the local approximate table,
 *  4. an AI estimate of a typical serving (clearly labelled, editable),
 *  5. nothing: the user must enter values.
 */
export async function resolveAnalysis(analysis: MealAnalysis, deps: ResolveDeps): Promise<ResolveResult> {
  const out: Ingredient[] = [];
  const unresolved: number[] = [];
  let usdaAvailable = true;

  for (let i = 0; i < analysis.items.length; i++) {
    const item = analysis.items[i];
    const id = `ai-${i}`;
    const names = [item.nameEn, ...(item.nameAr ? [item.nameAr] : [])];

    // 1. composite regional dishes
    const dish = names.map((n) => searchDishes(n, 1)[0]).find((m) => m && m.score >= (item.isCompositeDish ? 60 : 80));
    if (dish) {
      const scale = HINT_SCALE[item.portionHint];
      for (const ing of expandDish(dish.item)) {
        out.push(markFromAi({ ...ing, id: `${id}-${ing.id}`, grams: Math.round(ing.grams * scale) }, item));
      }
      continue;
    }

    const grams = item.grams ?? defaultGrams(names, item.portionHint);

    // the local table knows whether a food is normally eaten cooked; USDA is steered to match
    const local = names.map((n) => searchLocalFoods(n, 2)).find((m) => m.length > 0 && m[0].score >= 60);
    const wantCooked = Boolean(local && /cooked/i.test(local[0].item.name));

    // 2. USDA
    if (usdaAvailable) {
      try {
        const query = wantCooked && !/cooked/i.test(item.nameEn) ? `${item.nameEn} cooked` : item.nameEn;
        const hit = bestUsda(item, await deps.searchUsda(query), wantCooked);
        if (hit) {
          out.push(markFromAi(ingredientFromUsda(hit, grams, id), item));
          continue;
        }
      } catch {
        usdaAvailable = false; // do not keep calling a service that is offline or out of quota
      }
    }

    // 3. local approximate table
    if (local) {
      out.push(markFromAi(ingredientFromLocal(local[0].item, grams, id), item));
      continue;
    }

    // 4/5. unresolved: estimated below when possible, otherwise the user must supply values
    unresolved.push(out.length);
    out.push({
      id,
      name: item.nameEn,
      nameAr: item.nameAr,
      grams,
      gramsConfirmed: false,
      per100g: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      food: { source: 'user', id: `user-${id}`, name: item.nameEn },
      origin: 'detected',
      confidence: 'low',
      evidence: item.evidence,
      needsValues: true,
    });
  }

  // 4. foods nothing else knew: ask for an estimate (a few at a time, in parallel, so the wait stays short)
  if (deps.estimate && unresolved.length > 0) {
    const estimate = deps.estimate;
    await Promise.all(
      unresolved.slice(0, MAX_ESTIMATES).map(async (at) => {
        // the estimate service is offline or out of quota: the item keeps asking for values
        out[at] = (await estimateIngredient(out[at], estimate).catch(() => null)) ?? out[at];
      }),
    );
  }

  return { ingredients: out, usdaAvailable };
}
