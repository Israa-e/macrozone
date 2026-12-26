import { searchDishes, searchLocalFoods } from './lookup';
import { normalizeText } from './text';

/** One food heard so far in a spoken sentence. */
export type LiveFood = { key: string; label: string; qty: number; /** true when the food is in the built-in table */ known: boolean };

const NUMBER_WORDS: Record<string, number> = {
  one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5,
  // Arabic, after normalizeText (hamza/ta marbuta folded)
  واحد: 1, واحده: 1, اثنين: 2, اثنان: 2, اتنين: 2, ثنتين: 2, ثلاث: 3, ثلاثه: 3, تلات: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثمانيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10, نص: 0.5, نصف: 0.5,
  // dual forms: "بيضتين" etc. are matched by the food name, the quantity comes from the dual suffix below
};

/** Words that carry no food: verbs, articles, meal times, fillers (English and Arabic, normalized). */
const FILLER = new Set(
  [
    'i', 'had', 'have', 'ate', 'eat', 'eaten', 'drank', 'drink', 'for', 'my', 'some', 'of', 'the', 'then', 'also', 'plus', 'just', 'about', 'around', 'like', 'today', 'this', 'morning',
    'breakfast', 'lunch', 'dinner', 'snack', 'supper', 'brunch', 'cup', 'cups', 'piece', 'pieces', 'slice', 'slices', 'bowl', 'plate', 'glass', 'spoon', 'spoons', 'tablespoon', 'teaspoon',
    'اكلت', 'شربت', 'تناولت', 'على', 'في', 'من', 'مع', 'ثم', 'كمان', 'اليوم', 'الفطور', 'فطور', 'الغدا', 'غدا', 'الغداء', 'غداء', 'العشا', 'عشا', 'العشاء', 'عشاء', 'وجبه', 'كاس', 'كوب', 'طبق', 'صحن', 'قطعه', 'قطع', 'شريحه', 'ملعقه',
  ].map(normalizeText),
);

/** Splits "eggs and toast with butter, then coffee" into food phrases. */
const SPLIT = /\s+(?:and|with|plus|then|also|و|مع|ثم)\s+|[,،;.]+|\s+و(?=\S)/giu;

const singular = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

/**
 * A rough, instant read of what has been said so far, for the live chips while the user is still talking.
 * The final list always comes from the server; this only gives immediate feedback.
 */
export function liveFoods(transcript: string, lang: 'ar' | 'en' | string = 'en'): LiveFood[] {
  const out: LiveFood[] = [];
  const parts = transcript.split(SPLIT).map((p) => p.trim()).filter(Boolean);
  parts.forEach((part, at) => {
    const words = normalizeText(part).split(' ').filter(Boolean);
    let qty = 1;
    const kept: string[] = [];
    for (const raw of words) {
      const digit = /^\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : undefined;
      const num = digit ?? NUMBER_WORDS[raw];
      if (num !== undefined && kept.length === 0) {
        qty = num;
        continue;
      }
      if (FILLER.has(raw)) continue;
      kept.push(raw);
    }
    if (kept.length === 0) return;
    // Arabic dual ("بيضتين", "تفاحتين") means two
    if (kept.length === 1 && /تين$|ين$/.test(kept[0]) && qty === 1 && kept[0].length > 4) qty = 2;
    const phrase = kept.join(' ');
    const tries = [phrase, kept.map(singular).join(' ')];
    let label = phrase;
    let known = false;
    let best = 0;
    for (const q of tries) {
      const d = searchDishes(q, 1)[0];
      const f = searchLocalFoods(q, 1)[0];
      for (const m of [d, f]) {
        if (m && m.score >= 60 && m.score > best) {
          best = m.score;
          known = true;
          label = lang === 'ar' ? m.item.nameAr || m.item.name : m.item.name;
        }
      }
    }
    out.push({ key: `${at}-${phrase}`, label, qty, known });
  });
  return out;
}
