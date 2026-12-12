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
