import type { Lang } from './scan';

type Entry = { en: string; ar: string };

/** Profile, calorie and weight screens. Placeholders look like {name}. */
const H = {
  'common.back': { en: 'Back', ar: 'رجوع' },
  'common.kg': { en: 'kg', ar: 'كغ' },
  'common.kcal': { en: 'kcal', ar: 'سعرة' },
  'common.lang': { en: 'العربية', ar: 'English' },
  'common.retry': { en: 'Try again', ar: 'حاول مرة أخرى' },
  'common.loadFailed': { en: "Couldn't read your saved data.", ar: 'تعذّرت قراءة بياناتك المحفوظة.' },

  'profile.title': { en: 'Your profile', ar: 'ملفك الشخصي' },
  'profile.subtitle': { en: 'Personalize your daily targets', ar: 'خصّص أهدافك اليومية' },
  'profile.disclaimer': {
    en: 'These are estimates for general wellbeing, not medical advice. If you have a health condition, are pregnant or breastfeeding, or are under 18, talk to a doctor or dietitian. Your profile stays on this phone and is never sent to any service.',
    ar: 'هذه تقديرات للصحة العامة وليست نصيحة طبية. إذا كانت لديك حالة صحية، أو كنتِ حاملًا أو مرضعة، أو كان عمرك أقل من 18 عامًا، فاستشر طبيبًا أو أخصائي تغذية. يبقى ملفك على هذا الهاتف ولا يُرسل إلى أي خدمة.',
  },
  'profile.details': { en: 'About you', ar: 'عنك' },
  'profile.sex': { en: 'Sex (used only in the calorie formula)', ar: 'الجنس (يُستخدم فقط في معادلة السعرات)' },
  'sex.female': { en: 'Female', ar: 'أنثى' },
  'sex.male': { en: 'Male', ar: 'ذكر' },
  'profile.age': { en: 'Age', ar: 'العمر' },
  'profile.years': { en: 'years', ar: 'سنة' },
  'profile.weight': { en: 'Current weight', ar: 'الوزن الحالي' },
  'profile.weightNote': { en: 'Saving a new weight adds an entry to your weight history. Old entries are kept.', ar: 'حفظ وزن جديد يضيف قياسًا إلى سجل الوزن، والقياسات القديمة تبقى كما هي.' },
  'profile.height': { en: 'Height', ar: 'الطول' },
  'profile.activity': { en: 'Activity level', ar: 'مستوى النشاط' },
  'activity.sedentary': { en: 'Sedentary', ar: 'قليل الحركة' },
  'activity.sedentary.d': { en: 'Desk job, little exercise', ar: 'عمل مكتبي وتمارين قليلة' },
  'activity.light': { en: 'Lightly active', ar: 'نشاط خفيف' },
  'activity.light.d': { en: 'Light exercise 1-3 days a week', ar: 'تمارين خفيفة 1-3 أيام أسبوعيًا' },
  'activity.moderate': { en: 'Moderately active', ar: 'نشاط متوسط' },
  'activity.moderate.d': { en: 'Moderate exercise 3-5 days a week', ar: 'تمارين متوسطة 3-5 أيام أسبوعيًا' },
  'activity.very': { en: 'Very active', ar: 'نشاط عالٍ' },
  'activity.very.d': { en: 'Hard exercise 6-7 days a week', ar: 'تمارين شاقة 6-7 أيام أسبوعيًا' },
  'activity.extra': { en: 'Extra active', ar: 'نشاط مرتفع جدًا' },
  'activity.extra.d': { en: 'Physical job or training twice a day', ar: 'عمل بدني أو تدريب مرتين يوميًا' },
  'profile.goal': { en: 'Your goal', ar: 'هدفك' },
  'goal.lose': { en: 'Lose weight', ar: 'إنقاص الوزن' },
  'goal.maintain': { en: 'Maintain weight', ar: 'الحفاظ على الوزن' },
  'goal.gain': { en: 'Gain weight', ar: 'زيادة الوزن' },
  'profile.targetWeight': { en: 'Target weight (optional)', ar: 'الوزن المستهدف (اختياري)' },
  'profile.targetHint': { en: 'Used only to show your progress.', ar: 'يُستخدم فقط لعرض تقدمك.' },

  'err.required': { en: 'Enter a number.', ar: 'أدخل رقمًا.' },
  'err.sex': { en: 'Choose female or male.', ar: 'اختر أنثى أو ذكرًا.' },
  'err.age': { en: 'Enter an age between {min} and {max}.', ar: 'أدخل عمرًا بين {min} و{max}.' },
  'err.underage': { en: 'This calculator is for adults (18+). Please ask a doctor or dietitian for a plan.', ar: 'هذه الحاسبة للبالغين (18 عامًا فأكثر). اطلب خطة من طبيب أو أخصائي تغذية.' },
  'err.range': { en: 'Enter a value between {min} and {max}.', ar: 'أدخل قيمة بين {min} و{max}.' },
  'err.targetLose': { en: 'Your target must be below your current weight.', ar: 'يجب أن يكون الهدف أقل من وزنك الحالي.' },
  'err.targetGain': { en: 'Your target must be above your current weight.', ar: 'يجب أن يكون الهدف أعلى من وزنك الحالي.' },
  'err.fixErrors': { en: 'Please fix the highlighted fields.', ar: 'يرجى تصحيح الحقول المظللة.' },
  'err.macroMismatch': { en: 'Your macros add up to {kcal} kcal, which is too far from your {target} kcal target. Adjust them or tap "Adjust carbs".', ar: 'مجموع المغذيات {kcal} سعرة وهو بعيد عن هدفك {target} سعرة. عدّلها أو اضغط «اضبط الكربوهيدرات».' },

  'calc.title': { en: 'Your calorie estimate', ar: 'تقدير سعراتك' },
  'calc.bmr': { en: 'BMR', ar: 'معدل الأيض الأساسي (BMR)' },
  'calc.bmrHint': { en: 'Calories your body uses at rest', ar: 'السعرات التي يستهلكها جسمك أثناء الراحة' },
  'calc.maintenance': { en: 'Maintenance', ar: 'سعرات الثبات' },
  'calc.maintenanceHint': { en: 'BMR × activity: keeps your weight steady', ar: 'BMR × النشاط: تُبقي وزنك ثابتًا' },
  'calc.goal': { en: 'Suggested for your goal', ar: 'المقترح لهدفك' },
  'calc.perDay': { en: '{n} kcal / day', ar: '{n} سعرة / يوم' },
  'calc.rate': { en: 'About {n} kg per week', ar: 'حوالي {n} كغ أسبوعيًا' },
  'calc.needBody': { en: 'Fill in your details above to see your estimate.', ar: 'أدخل بياناتك أعلاه لرؤية التقدير.' },
  'plan.floor_applied': { en: 'Raised to a safe minimum so the deficit stays modest.', ar: 'تم رفعه إلى حد أدنى آمن حتى يبقى العجز معتدلًا.' },
  'plan.floor_blocks': { en: "A safe calorie target for weight loss can't be recommended for your details: it would fall below a safe minimum. Maintenance calories are shown instead. Please talk to a doctor or dietitian.", ar: 'لا يمكن اقتراح هدف سعرات آمن لإنقاص الوزن لبياناتك لأنه سيقل عن الحد الأدنى الآمن. نعرض سعرات الثبات بدلًا منه. يُرجى استشارة طبيب أو أخصائي تغذية.' },
  'plan.underweight': { en: "Your weight is already low for your height, so a weight-loss target isn't recommended. Maintenance calories are shown instead. Please talk to a doctor or dietitian.", ar: 'وزنك منخفض أصلًا بالنسبة لطولك، لذلك لا يُنصح بهدف لإنقاص الوزن. نعرض سعرات الثبات بدلًا منه. يُرجى استشارة طبيب أو أخصائي تغذية.' },
  'plan.bmi_high': { en: "A weight-gain target isn't suggested at your current weight and height. Maintenance calories are shown instead. Please talk to a doctor or dietitian.", ar: 'لا يُقترح هدف لزيادة الوزن عند وزنك وطولك الحاليين. نعرض سعرات الثبات بدلًا منه. يُرجى استشارة طبيب أو أخصائي تغذية.' },

  'targets.title': { en: 'Daily targets', ar: 'أهدافك اليومية' },
  'targets.calories': { en: 'Calorie target', ar: 'هدف السعرات' },
  'targets.auto': { en: 'Automatic', ar: 'تلقائي' },
  'targets.manual': { en: 'Manual', ar: 'يدوي' },
  'targets.autoNote': { en: 'Calculated from your profile and weight. It updates when they change.', ar: 'تُحسب من ملفك ووزنك وتتحدث عندما يتغيران.' },
  'targets.manualNote': { en: "You chose this number. It won't change when your profile or weight changes.", ar: 'اخترت هذا الرقم بنفسك ولن يتغير عند تغيّر ملفك أو وزنك.' },
  'targets.manualCalories': { en: 'Your calorie target', ar: 'هدفك من السعرات' },
  'targets.belowFloor': { en: 'Below {n} kcal a day is usually too low without medical supervision.', ar: 'أقل من {n} سعرة يوميًا منخفض عادةً دون إشراف طبي.' },
  'targets.macros': { en: 'Macros', ar: 'المغذيات الكبرى' },
  'targets.macroAuto': { en: 'Suggested from your calorie target and goal.', ar: 'مقترحة من هدف السعرات وهدفك.' },
  'targets.macroManual': { en: 'You set these yourself.', ar: 'حددتها بنفسك.' },
  'targets.protein': { en: 'Protein', ar: 'بروتين' },
  'targets.carbs': { en: 'Carbs', ar: 'كربوهيدرات' },
  'targets.fat': { en: 'Fat', ar: 'دهون' },
  'targets.macroSum': { en: 'These add up to {kcal} kcal; your target is {target} ({gap}).', ar: 'مجموعها {kcal} سعرة وهدفك {target} ({gap}).' },
  'targets.fit': { en: 'Adjust carbs', ar: 'اضبط الكربوهيدرات' },
  'profile.replaceNote': { en: 'Your current daily goals ({n} kcal) will be replaced by this target. A copy is kept, and you can use a manual target at any time.', ar: 'ستُستبدل أهدافك اليومية الحالية ({n} سعرة) بهذا الهدف. نحتفظ بنسخة منها، ويمكنك استخدام هدف يدوي في أي وقت.' },
  'profile.save': { en: 'Save profile', ar: 'حفظ الملف' },
  'profile.saved': { en: 'Profile saved', ar: 'تم حفظ الملف' },
  'profile.saveFailed': { en: "Couldn't save your profile. Please try again.", ar: 'تعذّر حفظ ملفك. حاول مرة أخرى.' },
  'profile.invalid': { en: "We couldn't read your saved profile, so please enter it again. Your meals and weight history are not affected.", ar: 'تعذّرت قراءة ملفك المحفوظ، يرجى إدخاله من جديد. وجباتك وسجل وزنك لم يتأثرا.' },
  'profile.future': { en: 'Your profile was saved by a newer version of Nomi. Update the app to edit it.', ar: 'حُفظ ملفك بنسخة أحدث من نومي. حدّث التطبيق لتعديله.' },

  'weight.title': { en: 'Weight', ar: 'الوزن' },
  'weight.subtitle': { en: 'Track your progress over time', ar: 'تابع تقدمك مع الوقت' },
  'weight.current': { en: 'Current', ar: 'الحالي' },
  'weight.previous': { en: 'Previous', ar: 'السابق' },
  'weight.total': { en: 'Total change', ar: 'التغيّر الكلي' },
  'weight.none': { en: '—', ar: '—' },
  'weight.addTitle': { en: 'Add a measurement', ar: 'إضافة قياس' },
  'weight.addField': { en: 'Weight', ar: 'الوزن' },
  'weight.addNote': { en: 'The current date and time are added automatically.', ar: 'يُضاف التاريخ والوقت الحاليان تلقائيًا.' },
  'weight.add': { en: 'Add', ar: 'إضافة' },
  'weight.added': { en: 'Weight added', ar: 'تمت إضافة الوزن' },
  'weight.duplicate': { en: 'You already logged this weight today.', ar: 'سجّلت هذا الوزن اليوم بالفعل.' },
  'weight.failed': { en: "Couldn't save. Please try again.", ar: 'تعذّر الحفظ. حاول مرة أخرى.' },
  'weight.trends': { en: 'Trends', ar: 'الاتجاهات' },
  'weight.week': { en: 'Last 7 days', ar: 'آخر 7 أيام' },
  'weight.month': { en: 'Last 30 days', ar: 'آخر 30 يومًا' },
  'weight.overOneDay': { en: 'over 1 day', ar: 'خلال يوم واحد' },
  'weight.overDays': { en: 'over {n} days', ar: 'خلال {n} يومًا' },
  'weight.notEnough': { en: 'Add more measurements to see a trend.', ar: 'أضف قياسات أكثر لعرض الاتجاه.' },
  'weight.chart': { en: 'History', ar: 'السجل البياني' },
  'weight.range7': { en: 'Week', ar: 'أسبوع' },
  'weight.range30': { en: 'Month', ar: 'شهر' },
  'weight.range90': { en: '3 months', ar: '3 أشهر' },
  'weight.goal': { en: 'Goal', ar: 'الهدف' },
  'weight.celebrateTitle': { en: 'You reached your goal!', ar: 'وصلت إلى هدفك!' },
  'weight.celebrateBody': { en: 'Consistent meals and mindful tracking paid off.', ar: 'انتظامك في الوجبات والتتبع أتى ثماره.' },
  'goal.perWeek': { en: '{n} kg/wk', ar: '{n} كغ/أسبوع' },
  'goal.steady': { en: 'Steady', ar: 'ثابت' },
  'profile.dailyTarget': { en: 'Daily target', ar: 'الهدف اليومي' },
  'weight.rangeAll': { en: 'All', ar: 'الكل' },
  'weight.chartEmpty': { en: 'Add at least two measurements to see the chart.', ar: 'أضف قياسين على الأقل لعرض الرسم.' },
  'weight.history': { en: 'All measurements', ar: 'كل القياسات' },
  'weight.empty': { en: 'No measurements yet. Add your first one above.', ar: 'لا توجد قياسات بعد. أضف أول قياس بالأعلى.' },
  'weight.edit': { en: 'Edit', ar: 'تعديل' },
  'weight.delete': { en: 'Delete', ar: 'حذف' },
  'weight.save': { en: 'Save', ar: 'حفظ' },
  'weight.cancel': { en: 'Cancel', ar: 'إلغاء' },
  'weight.deleteTitle': { en: 'Delete measurement', ar: 'حذف القياس' },
  'weight.deleteBody': { en: 'Delete {kg} kg from {when}?', ar: 'حذف {kg} كغ المسجّل في {when}؟' },
  'weight.setupTitle': { en: 'Set up your profile', ar: 'أنشئ ملفك الشخصي' },
  'weight.setupBody': { en: 'Add your details to get a calorie target and track progress toward a goal.', ar: 'أضف بياناتك للحصول على هدف سعرات ومتابعة التقدم نحو هدفك.' },
  'weight.setupButton': { en: 'Set up profile', ar: 'إنشاء الملف' },
  'progress.title': { en: 'Goal progress', ar: 'التقدم نحو الهدف' },
  'progress.toGo': { en: '{n} kg to go', ar: 'تبقّى {n} كغ' },
  'progress.reached': { en: 'Goal reached', ar: 'تم الوصول إلى الهدف' },
  'progress.holdOk': { en: 'Within 1 kg of your starting weight', ar: 'ضمن 1 كغ من وزنك عند البداية' },
  'progress.holdOff': { en: '{n} kg from your starting weight', ar: 'يبعد {n} كغ عن وزنك عند البداية' },
  'progress.change': { en: '{n} kg since you started', ar: '{n} كغ منذ بدأت' },
  'progress.from': { en: 'Started at {a} kg', ar: 'بدأت من {a} كغ' },
  'progress.target': { en: 'Target {b} kg', ar: 'الهدف {b} كغ' },
} as const satisfies Record<string, Entry>;

export type HealthKey = keyof typeof H;

export function translateHealth(lang: Lang, key: HealthKey, vars?: Record<string, string | number>): string {
  let text: string = H[key][lang];
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}

export const HEALTH_KEYS = Object.keys(H) as HealthKey[];
export const getHealthEntry = (key: HealthKey): Entry => H[key];

/** Date and time in the user's language, always with Western digits so numbers look the same everywhere. */
export const formatWhen = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const formatDay = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { month: 'short', day: 'numeric' });

/** "+0.4" / "-1.2" / "0": signed, one decimal, plain minus so it reads the same in both languages. */
export const formatDelta = (n: number): string => (n > 0 ? `+${n.toFixed(1)}` : n < 0 ? `-${Math.abs(n).toFixed(1)}` : '0.0');
