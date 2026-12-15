/** Nutrients per 100 g of a food. */
export type Per100g = { calories: number; protein: number; carbs: number; fat: number };

/**
 * Where a nutrition value came from. In the photo scan the AI only proposes foods and questions: the numbers come
 * from USDA, the local table, or the user. Only when none of those has the food is an "ai" estimate used (the
 * same estimate as for a typed meal name). It is always labelled as an estimate, and the user can edit it.
 */
export type FoodSource = 'usda' | 'local' | 'user' | 'ai';

export type FoodRef = {
  source: FoodSource;
  /** USDA fdcId, local food id, or a user-generated id. */
  id: string;
  name: string;
  /** USDA data type (Foundation, SR Legacy, ...) when source is usda. */
  dataType?: string;
};

/** detected = guessed from the photo; confirmed = user answered/accepted; user = added by hand. */
export type IngredientOrigin = 'detected' | 'confirmed' | 'user';

export type Confidence = 'high' | 'medium' | 'low';

export type Ingredient = {
  id: string;
  name: string;
  nameAr?: string;
  grams: number;
  /** True once the user has accepted or typed the weight. Weights are never read from pixels. */
  gramsConfirmed: boolean;
  per100g: Per100g;
  food: FoodRef;
  origin: IngredientOrigin;
  confidence: Confidence;
  /** visible = seen in the photo; inferred = probably present but not visible. Only set for AI-detected items. */
  evidence?: 'visible' | 'inferred';
  /** No database record matched and no estimate was possible: the user must enter the values before saving. */
  needsValues?: boolean;
};

export type Nutrients = { calories: number; protein: number; carbs: number; fat: number };

export type NutrientRange = { min: number; max: number };

/** A USDA search hit as returned by the MacroZone server. */
export type UsdaCandidate = {
  fdcId: number;
  description: string;
  dataType: string;
  per100g: Per100g;
};
