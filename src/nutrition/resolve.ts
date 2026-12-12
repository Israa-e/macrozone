import { MealAnalysis, DetectedItem } from './analysis';
import { expandDish, ingredientFromLocal, ingredientFromUsda } from './calc';
import { defaultGrams, HINT_SCALE } from './servings';
import { searchDishes, searchLocalFoods } from './lookup';
import { tokenize } from './text';
import { Ingredient, UsdaCandidate } from './types';

export type ResolveDeps = {
  /** Searches USDA via the MacroZone server. May throw (offline, quota). */
  searchUsda: (query: string) => Promise<UsdaCandidate[]>;
};

export type ResolveResult = {
  ingredients: Ingredient[];
  /** False when USDA could not be used (offline / quota); local approximations were used instead. */
  usdaAvailable: boolean;
};

/** A USDA hit is only accepted when its description contains every word of the AI's food name. */
function bestUsda(item: DetectedItem, candidates: UsdaCandidate[]): UsdaCandidate | null {
  const words = tokenize(item.nameEn).map((w) => w.replace(/s$/, ''));
  const hit = candidates.find((c) => {
    const desc = tokenize(c.description).map((w) => w.replace(/s$/, ''));
    return words.every((w) => desc.includes(w));
  });
  return hit ?? null;
}

const markFromAi = (ing: Ingredient, item: DetectedItem): Ingredient => ({
  ...ing,
  nameAr: ing.nameAr ?? item.nameAr,
  confidence: item.confidence,
  evidence: item.evidence,
});

/**
 * Turns the AI's food list into editable ingredients. Order of preference for the numbers:
 *  1. dish template (regional composite dishes, all estimated),
 *  2. a real USDA record,
 *  3. the local approximate table,
 *  4. nothing: the user must enter values (never an AI-invented value).
 */
export async function resolveAnalysis(analysis: MealAnalysis, deps: ResolveDeps): Promise<ResolveResult> {
  const out: Ingredient[] = [];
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

    const grams = defaultGrams(names, item.portionHint);

    // 2. USDA
    if (usdaAvailable) {
      try {
        const hit = bestUsda(item, await deps.searchUsda(item.nameEn));
        if (hit) {
          out.push(markFromAi(ingredientFromUsda(hit, grams, id), item));
          continue;
        }
      } catch {
        usdaAvailable = false; // do not keep calling a service that is offline or out of quota
      }
    }

    // 3. local approximate table
    const local = names.map((n) => searchLocalFoods(n, 2)).find((m) => m.length > 0 && m[0].score >= 60);
    if (local) {
      out.push(markFromAi(ingredientFromLocal(local[0].item, grams, id), item));
      continue;
    }

    // 4. unresolved: user must supply values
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

  return { ingredients: out, usdaAvailable };
}
