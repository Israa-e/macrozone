// What the vision model may return. Deliberately has NO nutrition numbers and NO grams:
// the model only names foods, rates its own confidence, and flags what it cannot tell.
// Calories and macros come from USDA / the local table, never from the AI.

export const QUESTION_TOPICS = ['cooking_method', 'oil_fat', 'portion', 'sauce', 'hidden_ingredients', 'ate_all'];
const QUALITY = ['clear', 'unclear', 'not_food'];
const CONFIDENCE = ['high', 'medium', 'low'];
const EVIDENCE = ['visible', 'inferred'];
const PORTION = ['small', 'medium', 'large', 'unknown'];
const MAX_ITEMS = 12;
const MAX_UNCERTAINTIES = 8;

/** JSON schema sent to the provider as the structured-output request. */
export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    image_quality: { type: 'string', enum: QUALITY },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name_en: { type: 'string' },
          name_ar: { type: 'string' },
          confidence: { type: 'string', enum: CONFIDENCE },
          evidence: { type: 'string', enum: EVIDENCE },
          portion_hint: { type: 'string', enum: PORTION },
          is_composite_dish: { type: 'boolean' },
        },
        required: ['name_en', 'confidence', 'evidence', 'portion_hint', 'is_composite_dish'],
      },
    },
    uncertainties: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string', enum: QUESTION_TOPICS },
          item_name_en: { type: 'string' },
        },
        required: ['topic'],
      },
    },
  },
  required: ['image_quality', 'items', 'uncertainties'],
};

export class ModelOutputError extends Error {}

const str = (v, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const oneOf = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);

/**
 * Validates untrusted model output and rebuilds it field by field. Anything not in the
 * schema (including any nutrition numbers or injected instructions) is dropped.
 */
export function validateAnalysis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new ModelOutputError('not an object');
  const imageQuality = oneOf(raw.image_quality, QUALITY, undefined);
  if (!imageQuality) throw new ModelOutputError('missing image_quality');
  if (!Array.isArray(raw.items)) throw new ModelOutputError('items must be an array');

  const items = [];
  for (const it of raw.items.slice(0, MAX_ITEMS)) {
    const nameEn = str(it?.name_en);
    if (!nameEn) continue;
    items.push({
      nameEn,
      nameAr: str(it.name_ar),
      confidence: oneOf(it.confidence, CONFIDENCE, 'low'),
      evidence: oneOf(it.evidence, EVIDENCE, 'inferred'),
      portionHint: oneOf(it.portion_hint, PORTION, 'unknown'),
      isCompositeDish: it.is_composite_dish === true,
    });
  }

  const seen = new Set();
  const uncertainties = [];
  for (const u of Array.isArray(raw.uncertainties) ? raw.uncertainties.slice(0, MAX_UNCERTAINTIES) : []) {
    if (!QUESTION_TOPICS.includes(u?.topic)) continue;
    const itemNameEn = str(u.item_name_en);
    const key = `${u.topic}|${itemNameEn ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uncertainties.push({ topic: u.topic, itemNameEn });
  }

  return { imageQuality, items: imageQuality === 'not_food' ? [] : items, uncertainties };
}

// --- Estimate from a typed meal name -------------------------------------------------------------
// Unlike photo analysis, here the user explicitly asked for numbers from a name, so the model may
// return them. They are validated hard and always shown to the user as an editable AI estimate.

export const ESTIMATE_SCHEMA = {
  type: 'object',
  properties: {
    is_food: { type: 'boolean' },
    name_en: { type: 'string' },
    name_ar: { type: 'string' },
    serving_grams: { type: 'number' },
    calories: { type: 'number' },
    protein: { type: 'number' },
    carbs: { type: 'number' },
    fat: { type: 'number' },
    confidence: { type: 'string', enum: CONFIDENCE },
  },
  required: ['is_food', 'name_en', 'serving_grams', 'calories', 'protein', 'carbs', 'fat', 'confidence'],
};

const num = (v, min, max) => {
  const n = typeof v === 'number' ? v : Number.NaN;
  if (!Number.isFinite(n) || n < min || n > max) throw new ModelOutputError('number out of range');
  return Math.round(n * 10) / 10;
};

export function validateEstimate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new ModelOutputError('not an object');
  if (raw.is_food === false) return { isFood: false };
  const nameEn = str(raw.name_en);
  if (!nameEn) throw new ModelOutputError('missing name');
  const grams = num(raw.serving_grams, 1, 3000);
  const calories = Math.round(num(raw.calories, 0, 5000));
  const protein = num(raw.protein, 0, 500);
  const carbs = num(raw.carbs, 0, 800);
  const fat = num(raw.fat, 0, 400);
  // Physical sanity: macros cannot weigh more than the serving, and the 4/4/9 energy of the macros
  // must be in the same ballpark as the stated calories (alcohol and fibre leave room for error).
  if (protein + carbs + fat > grams * 1.05) throw new ModelOutputError('macros exceed serving weight');
  const macroKcal = protein * 4 + carbs * 4 + fat * 9;
  if (calories > 30 && (macroKcal < calories * 0.5 || macroKcal > calories * 1.5)) throw new ModelOutputError('calories do not match macros');
  return {
    isFood: true,
    nameEn,
    nameAr: str(raw.name_ar),
    servingGrams: grams,
    calories,
    protein,
    carbs,
    fat,
    confidence: oneOf(raw.confidence, CONFIDENCE, 'low'),
  };
}

// --- Foods from a spoken / typed sentence -----------------------------------------------------------
// The user described the meal in their own words, so unlike a photo the quantity is stated by them.
// The model may return `grams` only when it can derive it from what was said ("2 eggs", "200 g rice");
// it is validated, never shown as measured, and the user edits it in the review step.

const MAX_TEXT_ITEMS = 12;

export const TEXT_SCHEMA = {
  type: 'object',
  properties: {
    is_food: { type: 'boolean' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name_en: { type: 'string' },
          name_ar: { type: 'string' },
          grams: { type: 'number' },
          confidence: { type: 'string', enum: CONFIDENCE },
          is_composite_dish: { type: 'boolean' },
        },
        required: ['name_en', 'confidence', 'is_composite_dish'],
      },
    },
  },
  required: ['is_food', 'items'],
};

/** Same shape as a photo analysis, so the app runs one pipeline: resolve numbers, ask questions, review. */
export function validateTextAnalysis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new ModelOutputError('not an object');
  if (!Array.isArray(raw.items)) throw new ModelOutputError('items must be an array');
  const items = [];
  for (const it of raw.items.slice(0, MAX_TEXT_ITEMS)) {
    const nameEn = str(it?.name_en);
    if (!nameEn) continue;
    const g = typeof it.grams === 'number' && Number.isFinite(it.grams) && it.grams >= 1 && it.grams <= 3000 ? Math.round(it.grams) : undefined;
    items.push({
      nameEn,
      nameAr: str(it.name_ar),
      confidence: oneOf(it.confidence, CONFIDENCE, 'low'),
      evidence: 'visible',
      portionHint: 'unknown',
      isCompositeDish: it.is_composite_dish === true,
      grams: g,
    });
  }
  const notFood = raw.is_food === false || items.length === 0;
  return { imageQuality: notFood ? 'not_food' : 'clear', items: notFood ? [] : items, uncertainties: [] };
}

export const CHAT_SCHEMA = {
  type: 'object',
  properties: {
    intent: { type: 'string', enum: ['log_meal', 'chat'] },
    reply: { type: 'string' },
    items: TEXT_SCHEMA.properties.items,
  },
  required: ['intent', 'reply', 'items'],
};

export const MAX_REPLY = 700;

/**
 * One chat turn: either the foods the user says they ate (same shape as a photo analysis, so the app runs one pipeline),
 * or a short text reply. A "log_meal" with no usable foods falls back to the reply, or to not_food when there is none.
 */
export function validateChatTurn(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new ModelOutputError('not an object');
  // The brand is always the Latin "Nomi": models sometimes transliterate it, so put it right here.
  const reply = str(raw.reply, MAX_REPLY)?.replace(/نومي|نومی|नोमी/g, 'Nomi');
  if (raw.intent === 'log_meal' && Array.isArray(raw.items)) {
    const analysis = validateTextAnalysis({ is_food: true, items: raw.items });
    if (analysis.items.length > 0) return { kind: 'meal', analysis };
  }
  if (!reply) throw new ModelOutputError('empty reply');
  return { kind: 'reply', reply };
}

export const TRANSCRIBE_SCHEMA = {
  type: 'object',
  properties: { text: { type: 'string' }, language: { type: 'string' } },
  required: ['text', 'language'],
};

/** Longest transcript kept: the same limit the meal and chat routes accept. */
export const MAX_TRANSCRIPT = 400;

/** What was said, as plain text. Empty text means nothing intelligible was heard. */
export function validateTranscript(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new ModelOutputError('not an object');
  if (typeof raw.text !== 'string') throw new ModelOutputError('text must be a string');
  const lang = typeof raw.language === 'string' && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(raw.language.trim()) ? raw.language.trim().toLowerCase() : undefined;
  return { text: raw.text.trim().replace(/\s+/g, ' ').slice(0, MAX_TRANSCRIPT), language: lang };
}
