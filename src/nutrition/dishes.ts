/**
 * Dish templates for composite regional dishes that USDA does not represent well.
 * Each dish is broken into ingredients with GUESSED typical weights for one serving.
 * Everything here is an estimate: the app must show it as "estimated" and ask the user
 * to confirm or correct every weight before saving.
 */
export type DishTemplate = {
  id: string;
  name: string;
  nameAr: string;
  aliases: string[];
  /** foodId refers to an entry of LOCAL_FOODS. */
  ingredients: { foodId: string; grams: number }[];
  note?: string;
};

export const DISH_TEMPLATES: DishTemplate[] = [
  {
    id: 'musakhan',
    name: 'Musakhan',
    nameAr: 'مسخن',
    aliases: ['musakhan', 'mosakhan', 'مسخن', 'مسخن فلسطيني'],
    ingredients: [
      { foodId: 'bread-pita', grams: 100 },
      { foodId: 'chicken-thigh-cooked', grams: 150 },
      { foodId: 'onion', grams: 150 },
      { foodId: 'olive-oil', grams: 20 },
      { foodId: 'pine-nuts', grams: 10 },
    ],
  },
  {
    id: 'maqluba',
    name: 'Maqluba',
    nameAr: 'مقلوبة',
    aliases: ['maqluba', 'maqlouba', 'makloubeh', 'مقلوبة', 'مقلوبه'],
    ingredients: [
      { foodId: 'rice-white-cooked', grams: 200 },
      { foodId: 'chicken-thigh-cooked', grams: 100 },
      { foodId: 'eggplant-cooked', grams: 80 },
      { foodId: 'potato-boiled', grams: 60 },
      { foodId: 'olive-oil', grams: 15 },
    ],
    note: 'Fried vegetables absorb extra oil; ask about oil.',
  },
  {
    id: 'mansaf',
    name: 'Mansaf',
    nameAr: 'منسف',
    aliases: ['mansaf', 'mensaf', 'منسف'],
    ingredients: [
      { foodId: 'rice-white-cooked', grams: 200 },
      { foodId: 'lamb-cooked', grams: 120 },
      { foodId: 'yogurt-plain', grams: 80 },
      { foodId: 'pine-nuts', grams: 10 },
      { foodId: 'ghee', grams: 10 },
    ],
    note: 'Jameed sauce is approximated with plain yogurt.',
  },
  {
    id: 'hummus-plate',
    name: 'Hummus plate with bread',
    nameAr: 'صحن حمص مع خبز',
    aliases: ['hummus plate', 'hummus with bread', 'صحن حمص', 'حمص مع خبز'],
    ingredients: [
      { foodId: 'hummus', grams: 150 },
      { foodId: 'olive-oil', grams: 10 },
      { foodId: 'bread-pita', grams: 60 },
    ],
  },
  {
    id: 'falafel-sandwich',
    name: 'Falafel sandwich',
    nameAr: 'سندويشة فلافل',
    aliases: ['falafel sandwich', 'falafel wrap', 'سندويشة فلافل', 'ساندويش فلافل', 'فلافل سندويش'],
    ingredients: [
      { foodId: 'falafel', grams: 90 },
      { foodId: 'bread-pita', grams: 80 },
      { foodId: 'tahini', grams: 20 },
      { foodId: 'tomato', grams: 30 },
      { foodId: 'parsley', grams: 5 },
    ],
  },
  {
    id: 'foul',
    name: 'Foul (fava bean plate)',
    nameAr: 'فول',
    aliases: ['foul plate', 'ful medames', 'فول مدمس', 'صحن فول'],
    ingredients: [
      { foodId: 'fava-cooked', grams: 200 },
      { foodId: 'olive-oil', grams: 10 },
      { foodId: 'lemon-juice', grams: 10 },
      { foodId: 'tomato', grams: 30 },
    ],
  },
  {
    id: 'shakshuka',
    name: 'Shakshuka',
    nameAr: 'شكشوكة',
    aliases: ['shakshuka', 'shakshouka', 'شكشوكة', 'شكشوكه', 'بيض بالبندورة'],
    ingredients: [
      { foodId: 'egg-boiled', grams: 100 },
      { foodId: 'tomato', grams: 150 },
      { foodId: 'onion', grams: 40 },
      { foodId: 'olive-oil', grams: 10 },
    ],
  },
  {
    id: 'fattoush',
    name: 'Fattoush',
    nameAr: 'فتوش',
    aliases: ['fattoush', 'fatoush', 'فتوش', 'سلطة فتوش'],
    ingredients: [
      { foodId: 'lettuce', grams: 80 },
      { foodId: 'tomato', grams: 80 },
      { foodId: 'cucumber', grams: 60 },
      { foodId: 'bread-pita', grams: 30 },
      { foodId: 'olive-oil', grams: 10 },
      { foodId: 'parsley', grams: 5 },
    ],
  },
  {
    id: 'tabbouleh',
    name: 'Tabbouleh',
    nameAr: 'تبولة',
    aliases: ['tabbouleh', 'tabouleh', 'tabouli', 'تبولة', 'تبوله', 'سلطة تبولة'],
    ingredients: [
      { foodId: 'parsley', grams: 80 },
      { foodId: 'tomato', grams: 80 },
      { foodId: 'bulgur-cooked', grams: 30 },
      { foodId: 'onion', grams: 10 },
      { foodId: 'olive-oil', grams: 10 },
      { foodId: 'lemon-juice', grams: 10 },
    ],
  },
];
