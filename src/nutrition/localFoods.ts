import { Per100g } from './types';

/**
 * LOCAL FALLBACK TABLE.
 * Approximate, typical per-100 g values for commonly eaten foods, used when USDA is
 * unreachable or has no good match (e.g. regional foods). These are NOT live USDA
 * records: they are rounded reference values, always shown as "approximate" and always
 * editable by the user. Cooked/prepared weights unless the name says otherwise.
 */
export type LocalFood = {
  id: string;
  name: string;
  nameAr: string;
  /** Extra English/Arabic spellings and synonyms used for matching. */
  aliases: string[];
  per100g: Per100g;
};

const f = (
  id: string,
  name: string,
  nameAr: string,
  aliases: string[],
  [calories, protein, carbs, fat]: [number, number, number, number],
): LocalFood => ({ id, name, nameAr, aliases, per100g: { calories, protein, carbs, fat } });

export const LOCAL_FOODS: LocalFood[] = [
  // grains & bread
  f('rice-white-cooked', 'White rice, cooked', 'أرز أبيض مطبوخ', ['rice', 'white rice', 'ارز', 'رز', 'ارز ابيض', 'رز ابيض'], [130, 2.7, 28.2, 0.3]),
  f('rice-brown-cooked', 'Brown rice, cooked', 'أرز بني مطبوخ', ['brown rice', 'ارز بني', 'رز بني'], [112, 2.3, 23.5, 0.8]),
  f('bulgur-cooked', 'Bulgur, cooked', 'برغل مطبوخ', ['bulgur', 'burghul', 'برغل'], [83, 3.1, 18.6, 0.2]),
  f('pasta-cooked', 'Pasta, cooked', 'معكرونة مطبوخة', ['pasta', 'macaroni', 'spaghetti', 'معكرونه', 'مكرونة', 'مكرونه', 'باستا'], [158, 5.8, 30.9, 0.9]),
  f('bread-pita', 'Pita / Arabic bread', 'خبز عربي', ['pita', 'pitta', 'arabic bread', 'flatbread', 'خبز', 'خبز عربي', 'خبز بيتا', 'شراك'], [275, 9.1, 55.7, 1.2]),
  f('bread-white', 'White bread', 'خبز أبيض', ['bread', 'toast', 'white bread', 'خبز ابيض', 'توست'], [265, 9, 49, 3.2]),
  f('potato-boiled', 'Potato, boiled', 'بطاطا مسلوقة', ['potato', 'potatoes', 'بطاطا', 'بطاطس', 'بطاطا مسلوقة'], [87, 1.9, 20.1, 0.1]),
  // meat, eggs, dairy
  f('chicken-breast-cooked', 'Chicken breast, cooked', 'صدر دجاج مطبوخ', ['chicken', 'chicken breast', 'دجاج', 'صدر دجاج', 'فراخ'], [165, 31, 0, 3.6]),
  f('chicken-thigh-cooked', 'Chicken thigh, cooked', 'فخذ دجاج مطبوخ', ['chicken thigh', 'chicken leg', 'فخذ دجاج', 'وراك دجاج'], [209, 26, 0, 10.9]),
  f('beef-cooked', 'Beef, cooked', 'لحم بقر مطبوخ', ['beef', 'meat', 'ground beef', 'minced meat', 'لحم', 'لحم بقر', 'لحمة', 'لحمه', 'لحم مفروم'], [250, 26, 0, 15]),
  f('lamb-cooked', 'Lamb, cooked', 'لحم غنم مطبوخ', ['lamb', 'mutton', 'لحم غنم', 'لحم خروف', 'خروف', 'ضاني'], [294, 25.6, 0, 20.9]),
  f('egg-boiled', 'Egg, boiled', 'بيض مسلوق', ['egg', 'eggs', 'boiled egg', 'بيض', 'بيضة', 'بيضه'], [155, 12.6, 1.1, 10.6]),
  f('yogurt-plain', 'Plain yogurt', 'لبن زبادي', ['yogurt', 'yoghurt', 'plain yogurt', 'لبن', 'زبادي', 'روب'], [61, 3.5, 4.7, 3.3]),
  f('milk-whole', 'Whole milk', 'حليب كامل الدسم', ['milk', 'whole milk', 'حليب', 'لبن حليب'], [61, 3.2, 4.8, 3.3]),
  f('cheese-white', 'White cheese (halloumi / akkawi / nabulsi type)', 'جبنة بيضاء', ['cheese', 'white cheese', 'halloumi', 'akkawi', 'nabulsi', 'جبنة', 'جبنه', 'جبنة بيضاء', 'حلوم', 'عكاوي', 'نابلسية'], [320, 21, 2, 25]),
  // legumes & dips
  f('chickpeas-cooked', 'Chickpeas, cooked', 'حمص حب مطبوخ', ['chickpeas', 'chickpea', 'garbanzo', 'حمص', 'حمص حب', 'حمص مسلوق'], [164, 8.9, 27.4, 2.6]),
  f('hummus', 'Hummus (dip)', 'حمص بالطحينة', ['hummus', 'houmous', 'hommus', 'حمص', 'حمص بالطحينة', 'حمص طحينة', 'حمّص'], [166, 7.9, 14.3, 9.6]),
  f('lentils-cooked', 'Lentils, cooked', 'عدس مطبوخ', ['lentils', 'lentil', 'عدس'], [116, 9, 20.1, 0.4]),
  f('fava-cooked', 'Fava beans (foul), cooked', 'فول مطبوخ', ['fava', 'fava beans', 'foul', 'ful', 'ful medames', 'فول', 'فول مدمس'], [110, 7.6, 19.7, 0.4]),
  f('falafel', 'Falafel', 'فلافل', ['falafel', 'felafel', 'فلافل', 'فلافل مقلي'], [333, 13.3, 31.8, 17.8]),
  f('tahini', 'Tahini', 'طحينة', ['tahini', 'tahina', 'sesame paste', 'طحينة', 'طحينه', 'طحينية'], [595, 17, 21.2, 53.8]),
  // fats
  f('olive-oil', 'Olive oil', 'زيت زيتون', ['olive oil', 'oil', 'زيت', 'زيت زيتون'], [884, 0, 0, 100]),
  f('butter', 'Butter', 'زبدة', ['butter', 'زبدة', 'زبده', 'سمن نباتي'], [717, 0.9, 0.1, 81.1]),
  f('ghee', 'Ghee', 'سمنة', ['ghee', 'clarified butter', 'سمنة', 'سمنه', 'سمن', 'سمن بلدي'], [876, 0.3, 0, 99.5]),
  f('olives', 'Olives', 'زيتون', ['olives', 'olive', 'زيتون'], [115, 0.8, 6.3, 10.7]),
  // vegetables & herbs
  f('tomato', 'Tomato', 'بندورة', ['tomato', 'tomatoes', 'بندورة', 'طماطم', 'بندوره'], [18, 0.9, 3.9, 0.2]),
  f('cucumber', 'Cucumber', 'خيار', ['cucumber', 'cucumbers', 'خيار'], [15, 0.7, 3.6, 0.1]),
  f('onion', 'Onion', 'بصل', ['onion', 'onions', 'بصل', 'بصله'], [40, 1.1, 9.3, 0.1]),
  f('parsley', 'Parsley', 'بقدونس', ['parsley', 'بقدونس', 'معدنوس'], [36, 3, 6.3, 0.8]),
  f('lettuce', 'Lettuce', 'خس', ['lettuce', 'salad greens', 'خس', 'سلطة خضراء'], [15, 1.4, 2.9, 0.2]),
  f('eggplant-cooked', 'Eggplant, cooked', 'باذنجان مطبوخ', ['eggplant', 'aubergine', 'باذنجان', 'باذنجان مقلي'], [35, 0.8, 8.7, 0.2]),
  f('zucchini', 'Zucchini', 'كوسا', ['zucchini', 'courgette', 'كوسا', 'كوسة'], [17, 1.2, 3.1, 0.3]),
  f('lemon-juice', 'Lemon juice', 'عصير ليمون', ['lemon', 'lemon juice', 'ليمون', 'عصير ليمون', 'حامض'], [22, 0.4, 6.9, 0.2]),
  // nuts, seeds, fruit, sweeteners
  f('almonds', 'Almonds', 'لوز', ['almonds', 'almond', 'لوز'], [579, 21.2, 21.6, 49.9]),
  f('pine-nuts', 'Pine nuts', 'صنوبر', ['pine nuts', 'pine nut', 'صنوبر'], [673, 13.7, 13.1, 68.4]),
  f('walnuts', 'Walnuts', 'جوز', ['walnuts', 'walnut', 'جوز', 'عين جمل'], [654, 15.2, 13.7, 65.2]),
  f('sesame-seeds', 'Sesame seeds', 'سمسم', ['sesame', 'sesame seeds', 'سمسم', 'سمسم محمص'], [573, 17.7, 23.4, 49.7]),
  f('dates', 'Dates', 'تمر', ['dates', 'date', 'تمر', 'تمرة'], [277, 1.8, 75, 0.2]),
  f('banana', 'Banana', 'موز', ['banana', 'موز', 'موزة'], [89, 1.1, 22.8, 0.3]),
  f('apple', 'Apple', 'تفاح', ['apple', 'تفاح', 'تفاحة'], [52, 0.3, 13.8, 0.2]),
  f('orange', 'Orange', 'برتقال', ['orange', 'برتقال', 'برتقالة'], [47, 0.9, 11.8, 0.1]),
  f('sugar', 'Sugar', 'سكر', ['sugar', 'سكر'], [387, 0, 100, 0]),
  f('honey', 'Honey', 'عسل', ['honey', 'عسل'], [304, 0.3, 82.4, 0]),
];

export const getLocalFood = (id: string): LocalFood | undefined => LOCAL_FOODS.find((x) => x.id === id);
