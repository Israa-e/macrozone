/**
 * Measurement guide content (English + Arabic) and the data that drives each illustration.
 * The illustrations are drawn by the same body model as the 3D avatar (see components/body/BodyIllustration),
 * so the tape is always placed at the anatomically correct height on the figure.
 */
import { LEVEL, PartId, ViewName } from './avatar';
import { MeasureKey } from './measurements';

export type L = { en: string; ar: string };

export const GUIDE_IDS = ['waist', 'hips', 'chest', 'shoulders', 'arm', 'thigh', 'neck', 'calf', 'inseam', 'height', 'weight'] as const;
export type GuideId = (typeof GUIDE_IDS)[number];

export type Breathing = 'exhale' | 'normal' | 'na';

export type Marker = {
  n: number;
  part: PartId;
  /** fraction of body height */
  level: number;
  label: L;
};

export type Illustration = {
  kind: 'tape' | 'height' | 'scale';
  /** one figure per view (front, side or back) */
  views: ViewName[];
  /** where the tape goes (kind 'tape'); with `to` the tape runs lengthwise from `level` down to `to` instead of around the body */
  tape?: { part: PartId; level: number; to?: number; label: L };
  markers: Marker[];
  /** shows the feminine/masculine model switch, for areas where the body profile changes what the tape touches */
  profileSwitch?: boolean;
};

export type Guide = {
  id: GuideId;
  /** the measurement fields this guide explains (empty for height / weight, which live in the profile and weight history) */
  keys: MeasureKey[];
  name: L;
  breathing: Breathing;
  breathingNote: L;
  posture: L[];
  steps: L[];
  placement: L;
  mistakes: L[];
  tip: L;
  extra?: { title: L; items: L[] }[];
  illustration: Illustration;
};

const l = (en: string, ar: string): L => ({ en, ar });

export const GUIDES: Guide[] = [
  {
    id: 'waist',
    keys: ['waist'],
    name: l('Waist', 'محيط الخصر'),
    breathing: 'exhale',
    breathingNote: l('Breathe normally. Take the reading at the end of a normal breath out.', 'تنفّس بشكل طبيعي. خذ القراءة في نهاية الزفير الطبيعي.'),
    posture: [
      l('Stand upright, feet about shoulder-width apart.', 'قف بشكل مستقيم وقدماك متباعدتان بعرض الكتفين.'),
      l('Relax your belly. Do not pull it in.', 'أرخِ بطنك ولا تشدّه إلى الداخل.'),
      l('Arms relaxed at your sides.', 'اترك ذراعيك مسترخيتين على جانبيك.'),
    ],
    steps: [
      l('Find the lowest rib you can feel with your fingers.', 'ابحث بأصابعك عن أسفل ضلع تشعر به.'),
      l('Find the top of your hip bone on the same side.', 'ابحث عن أعلى عظمة الورك في الجهة نفسها.'),
      l('Find the point halfway between the two. This is where you measure.', 'حدّد النقطة التي تقع في منتصف المسافة بينهما. هنا تقيس.'),
      l('Wrap the tape around this point so it is level (horizontal) all the way round.', 'لفّ الشريط حول هذه النقطة بحيث يكون أفقيًا ومستويًا من كل الجهات.'),
      l('Keep it snug, but not pressing into the skin.', 'اجعله مشدودًا برفق دون أن يضغط على الجلد.'),
      l('Breathe out normally, then read the number.', 'ازفر بشكل طبيعي ثم اقرأ الرقم.'),
    ],
    placement: l('Horizontally around the midpoint between the lowest rib and the top of the hip bone.', 'بشكل أفقي حول منتصف المسافة بين أسفل ضلع وأعلى عظمة الورك.'),
    mistakes: [
      l('Measuring at the narrowest visible point without finding the body landmarks.', 'القياس عند أضيق نقطة ظاهرة دون تحديد العلامات في الجسم.'),
      l('Holding your breath.', 'حبس النفس.'),
      l('Pulling the tape too tight.', 'شدّ الشريط أكثر من اللازم.'),
      l('Measuring over thick clothing.', 'القياس فوق ملابس سميكة.'),
      l('Pulling your stomach in.', 'شدّ البطن إلى الداخل.'),
    ],
    tip: l('Measure at the same time of day, ideally in the morning before eating, and use a mirror to check the tape is level.', 'قِس في الوقت نفسه من اليوم، ويفضّل صباحًا قبل الأكل، واستعمل مرآة لتتأكد أن الشريط مستوٍ.'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'torso', level: LEVEL.waist, label: l('Tape', 'الشريط') },
      markers: [
        { n: 1, part: 'torso', level: LEVEL.ribLow, label: l('Lowest rib', 'أسفل ضلع') },
        { n: 2, part: 'torso', level: LEVEL.hipBone, label: l('Top of the hip bone', 'أعلى عظمة الورك') },
      ],
    },
  },
  {
    id: 'hips',
    keys: ['hips'],
    name: l('Hips', 'محيط الورك'),
    breathing: 'normal',
    breathingNote: l('Breathe normally. No need to hold your breath.', 'تنفّس بشكل طبيعي ولا داعي لحبس النفس.'),
    posture: [
      l('Stand with your feet together.', 'قف وقدماك متلاصقتان.'),
      l('Spread your weight evenly on both feet.', 'وزّع وزنك بالتساوي على القدمين.'),
      l('Stand relaxed, without tensing your buttocks.', 'قف باسترخاء دون شدّ عضلات المؤخرة.'),
    ],
    steps: [
      l('Look from the side (or use a mirror) to find the widest part of your buttocks.', 'انظر من الجانب (أو استعمل مرآة) لتحدّد أعرض نقطة في المؤخرة.'),
      l('Wrap the tape around the body at that level.', 'لفّ الشريط حول الجسم عند هذا المستوى.'),
      l('Check that the tape is horizontal all the way round, front and back.', 'تأكد أن الشريط أفقي من كل الجهات، من الأمام والخلف.'),
      l('Keep it snug without squeezing, then read the number.', 'اجعله مشدودًا برفق دون ضغط ثم اقرأ الرقم.'),
    ],
    placement: l('Around the widest part of the buttocks, level all the way round.', 'حول أعرض جزء من المؤخرة، بشكل أفقي ومستوٍ من كل الجهات.'),
    mistakes: [
      l('Measuring around the hip bones instead of the widest part of the buttocks.', 'القياس حول عظمتي الورك بدل أعرض نقطة في المؤخرة.'),
      l('Tilting the tape (higher at the back or the front).', 'إمالة الشريط (أعلى من الخلف أو من الأمام).'),
      l('Changing your posture between measurements.', 'تغيير وقفتك بين القياسات.'),
    ],
    tip: l('Ask someone to help, or check the side view in a mirror, so the tape stays level.', 'اطلب مساعدة شخص، أو تأكد من المنظر الجانبي في المرآة ليبقى الشريط مستويًا.'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'torso', level: LEVEL.hips, label: l('Tape', 'الشريط') },
      markers: [{ n: 1, part: 'torso', level: LEVEL.hips, label: l('Widest part of the buttocks', 'أعرض نقطة في المؤخرة') }],
    },
  },
  {
    id: 'chest',
    keys: ['chest'],
    name: l('Chest / Bust', 'محيط الصدر'),
    breathing: 'normal',
    breathingNote: l('Breathe normally. Do not take a deep breath in.', 'تنفّس بشكل طبيعي ولا تأخذ شهيقًا عميقًا.'),
    posture: [
      l('Stand naturally with your shoulders relaxed.', 'قف بشكل طبيعي وكتفاك مسترخيان.'),
      l('Lift your arms just enough to pass the tape around, then lower them.', 'ارفع ذراعيك قليلًا لتمرير الشريط ثم أنزلهما.'),
    ],
    steps: [
      l('Wrap the tape around the fullest part of your chest or bust.', 'لفّ الشريط حول أعرض جزء من الصدر.'),
      l('Pass it across your back at the same height. It must stay horizontal.', 'مرّره على الظهر بالارتفاع نفسه، ويجب أن يبقى أفقيًا.'),
      l('Keep it snug. Do not squeeze the breast tissue.', 'اجعله مشدودًا برفق ولا تضغط على أنسجة الصدر.'),
      l('Breathe normally, then read the number.', 'تنفّس بشكل طبيعي ثم اقرأ الرقم.'),
    ],
    placement: l('Around the fullest part of the chest / bust, and straight across the back.', 'حول أعرض جزء من الصدر، وبشكل مستقيم عبر الظهر.'),
    mistakes: [
      l('Letting the tape slip lower at the back.', 'ترك الشريط ينزلق إلى الأسفل من الخلف.'),
      l('Pulling so tight that the tissue is compressed.', 'الشدّ بقوة حتى تنضغط الأنسجة.'),
      l('Taking a deep breath in while measuring.', 'أخذ شهيق عميق أثناء القياس.'),
      l('Changing clothing conditions between measurements.', 'تغيير الملابس بين القياسات.'),
    ],
    tip: l('Use the same clothing conditions every time.', 'استعمل ظروف الملابس نفسها في كل مرة.'),
    extra: [
      {
        title: l('If you wear a bra', 'إذا كنتِ ترتدين حمالة صدر'),
        items: [l('Always use the same type of bra, or always measure without one. Do not switch between measurements.', 'استعملي دائمًا النوع نفسه من حمالة الصدر، أو قيسي دائمًا من دونها. لا تبدّلي بين القياسات.')],
      },
    ],
    illustration: {
      kind: 'tape',
      views: ['front', 'back'],
      tape: { part: 'torso', level: LEVEL.chest, label: l('Tape', 'الشريط') },
      markers: [{ n: 1, part: 'torso', level: LEVEL.chest, label: l('Fullest part of the chest / bust', 'أعرض جزء من الصدر') }],
      profileSwitch: true,
    },
  },
  {
    id: 'arm',
    keys: ['armL', 'armR'],
    name: l('Upper arm', 'محيط أعلى الذراع'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Let your arm hang relaxed at your side.', 'اترك ذراعك تتدلّى باسترخاء بجانبك.'),
      l('Do not tense or flex the muscle.', 'لا تشدّ العضلة ولا تثنِ الذراع.'),
    ],
    steps: [
      l('Find the tip of your shoulder (the bony point at the top of the arm).', 'حدّد طرف الكتف (النقطة العظمية في أعلى الذراع).'),
      l('Find the point of your elbow.', 'حدّد نقطة الكوع.'),
      l('Find the midpoint between the two. Mark it lightly if you can.', 'حدّد منتصف المسافة بينهما، ويمكنك وضع علامة خفيفة.'),
      l('Wrap the tape around the arm at this midpoint, level all the way round.', 'لفّ الشريط حول الذراع عند هذه النقطة بشكل مستوٍ.'),
      l('Keep it snug without pressing into the skin, then read the number.', 'اجعله مشدودًا برفق دون ضغط على الجلد ثم اقرأ الرقم.'),
    ],
    placement: l('Around the arm, halfway between the tip of the shoulder and the elbow.', 'حول الذراع، في منتصف المسافة بين طرف الكتف والكوع.'),
    mistakes: [
      l('Flexing the muscle.', 'شدّ العضلة.'),
      l('Measuring at a different height each time.', 'القياس على ارتفاع مختلف في كل مرة.'),
      l('A tilted or twisted tape.', 'شريط مائل أو ملتوٍ.'),
    ],
    tip: l('Measure each arm separately. Do not assume both arms are the same size.', 'قِس كل ذراع على حدة ولا تفترض أن الذراعين متساويتان.'),
    extra: [{ title: l('Left and right', 'اليمين واليسار'), items: [l('Record the left and right arm separately. You can record only one side if you prefer.', 'سجّل الذراع اليسرى واليمنى كلًّا على حدة. ويمكنك تسجيل جهة واحدة فقط إن أردت.')] }],
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'armR', level: LEVEL.armMid, label: l('Tape', 'الشريط') },
      markers: [
        { n: 1, part: 'armR', level: 0.8, label: l('Tip of the shoulder', 'طرف الكتف') },
        { n: 2, part: 'armR', level: LEVEL.elbow, label: l('Elbow', 'الكوع') },
      ],
    },
  },
  {
    id: 'thigh',
    keys: ['thighL', 'thighR'],
    name: l('Thigh', 'محيط الفخذ'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Stand with your feet slightly apart.', 'قف وقدماك متباعدتان قليلًا.'),
      l('Keep your leg muscles relaxed and your weight even.', 'أرخِ عضلات الساق ووزّع وزنك بالتساوي.'),
    ],
    steps: [
      l('Choose a clear spot you can find again, for example halfway between the crease of the hip and the top of the knee cap.', 'اختر موضعًا واضحًا يمكنك إيجاده مرة أخرى، مثل منتصف المسافة بين ثنية الورك وأعلى الركبة.'),
      l('Wrap the tape around the thigh at that spot, level all the way round.', 'لفّ الشريط حول الفخذ عند هذا الموضع بشكل مستوٍ.'),
      l('Keep it snug without squeezing, then read the number.', 'اجعله مشدودًا برفق دون ضغط ثم اقرأ الرقم.'),
      l('Write down where you measured, so you use the same spot next time.', 'اكتب مكان القياس لتستعمل الموضع نفسه في المرة القادمة.'),
    ],
    placement: l('Around the thigh at a clear, repeatable spot (for example halfway between the hip crease and the knee cap).', 'حول الفخذ عند موضع واضح يمكن تكراره (مثل منتصف المسافة بين ثنية الورك والركبة).'),
    mistakes: [
      l('Choosing a different spot each time.', 'اختيار موضع مختلف في كل مرة.'),
      l('Tensing the muscle.', 'شدّ العضلة.'),
      l('A tape that slopes down toward the knee.', 'شريط مائل نحو الركبة.'),
    ],
    tip: l('Note the spot in the app (for example "15 cm above the knee cap"). It is saved with your measurement.', 'دوّن الموضع في التطبيق (مثل «15 سم فوق الركبة») وسيُحفظ مع قياسك.'),
    extra: [{ title: l('Left and right', 'اليمين واليسار'), items: [l('Record the left and right thigh separately.', 'سجّل الفخذ الأيسر والأيمن كلًّا على حدة.')] }],
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'legR', level: LEVEL.thigh, label: l('Tape', 'الشريط') },
      markers: [
        { n: 1, part: 'legR', level: LEVEL.crotch, label: l('Crease of the hip', 'ثنية الورك') },
        { n: 2, part: 'legR', level: LEVEL.knee + 0.015, label: l('Top of the knee cap', 'أعلى الركبة') },
      ],
    },
  },
  {
    id: 'shoulders',
    keys: ['shoulders'],
    name: l('Shoulder width', 'عرض الكتفين'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Stand upright with your arms relaxed at your sides.', 'قف بشكل مستقيم وذراعاك مسترخيتان على الجانبين.'),
      l('Do not lift or roll your shoulders.', 'لا ترفع كتفيك ولا تدوّرهما.'),
    ],
    steps: [
      l('Find the bony tip of each shoulder (the outer edge of the top of the arm).', 'حدّد الطرف العظمي لكل كتف (الحافة الخارجية في أعلى الذراع).'),
      l('Ask someone to hold the tape straight across your back from one tip to the other.', 'اطلب من شخص آخر مدّ الشريط بشكل مستقيم عبر ظهرك من طرف إلى الآخر.'),
      l('Read the straight-line distance. This is a width, not a loop around the body.', 'اقرأ المسافة المستقيمة. هذا عرض وليس محيطًا حول الجسم.'),
    ],
    placement: l('Straight across the upper back, from the tip of one shoulder to the tip of the other.', 'بشكل مستقيم عبر أعلى الظهر، من طرف أحد الكتفين إلى طرف الآخر.'),
    mistakes: [
      l('Wrapping the tape around the body like a circumference.', 'لفّ الشريط حول الجسم كأنه محيط.'),
      l('Following the curve of the back instead of a straight line.', 'اتباع انحناء الظهر بدل الخط المستقيم.'),
      l('Hunching or lifting the shoulders.', 'تقويس الكتفين أو رفعهما.'),
    ],
    tip: l('This is the hardest measurement to take alone. Ask someone to help, or skip it.', 'هذا أصعب قياس تأخذه وحدك. اطلب المساعدة أو تخطَّه.'),
    illustration: {
      kind: 'tape',
      views: ['back'],
      tape: { part: 'torso', level: 0.8, label: l('Tape', 'الشريط') },
      markers: [{ n: 1, part: 'torso', level: 0.8, label: l('Tip of each shoulder', 'طرف كل كتف') }],
    },
  },
  {
    id: 'neck',
    keys: ['neck'],
    name: l('Neck', 'محيط الرقبة'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Stand upright and look straight ahead.', 'قف بشكل مستقيم وانظر إلى الأمام.'),
      l('Relax your shoulders. Do not lift them.', 'أرخِ كتفيك ولا ترفعهما.'),
    ],
    steps: [
      l('Place the tape around the middle of the neck, just below the voice box (Adam\'s apple).', 'ضع الشريط حول منتصف الرقبة، أسفل الحنجرة (تفاحة آدم) مباشرة.'),
      l('Keep the tape level at the front and the back.', 'اجعل الشريط مستويًا من الأمام والخلف.'),
      l('Keep it snug without compressing the neck, then read the number.', 'اجعله مشدودًا برفق دون ضغط على الرقبة ثم اقرأ الرقم.'),
    ],
    placement: l('Around the middle of the neck, just below the voice box, in the same spot every time.', 'حول منتصف الرقبة أسفل الحنجرة مباشرة، في الموضع نفسه كل مرة.'),
    mistakes: [
      l('Tilting the head down or up.', 'إمالة الرأس إلى الأسفل أو الأعلى.'),
      l('Pulling the tape tight.', 'شدّ الشريط بقوة.'),
      l('Measuring at a different height each time.', 'القياس على ارتفاع مختلف في كل مرة.'),
    ],
    tip: l('Look at a fixed point on the wall in front of you while measuring.', 'انظر إلى نقطة ثابتة على الجدار أمامك أثناء القياس.'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'neck', level: 0.857, label: l('Tape', 'الشريط') },
      markers: [{ n: 1, part: 'neck', level: 0.86, label: l('Middle of the neck, below the voice box', 'منتصف الرقبة أسفل الحنجرة') }],
    },
  },
  {
    id: 'calf',
    keys: ['calfL', 'calfR'],
    name: l('Calf', 'محيط الساق'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Stand naturally with your weight even on both feet, or sit with the leg relaxed.', 'قف بشكل طبيعي ووزنك موزّع على القدمين، أو اجلس والساق مسترخية.'),
    ],
    steps: [
      l('Find the widest part of the calf. You can feel it by running your hand along the calf.', 'حدّد أعرض جزء من ربلة الساق. يمكنك الإحساس به بتمرير يدك على الساق.'),
      l('Wrap the tape around the calf at that point.', 'لفّ الشريط حول الساق عند هذه النقطة.'),
      l('Keep the tape horizontal and snug, then read the number.', 'اجعل الشريط أفقيًا ومشدودًا برفق ثم اقرأ الرقم.'),
      l('Repeat at the same spot each time.', 'كرّر القياس عند الموضع نفسه كل مرة.'),
    ],
    placement: l('Around the widest part of the calf, level all the way round.', 'حول أعرض جزء من ربلة الساق بشكل مستوٍ.'),
    mistakes: [
      l('Measuring just above the ankle.', 'القياس فوق الكاحل مباشرة.'),
      l('A tilted tape.', 'شريط مائل.'),
      l('Standing on tiptoe, which tightens the muscle.', 'الوقوف على أطراف الأصابع مما يشدّ العضلة.'),
    ],
    tip: l('Take the first measurement carefully, then use the same spot next time (you can measure the distance from the floor).', 'خذ القياس الأول بعناية ثم استعمل الموضع نفسه لاحقًا (يمكنك قياس بُعده عن الأرض).'),
    extra: [{ title: l('Left and right', 'اليمين واليسار'), items: [l('Record the left and right calf separately.', 'سجّل الساق اليسرى واليمنى كلًّا على حدة.')] }],
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'legR', level: LEVEL.calf, label: l('Tape', 'الشريط') },
      markers: [{ n: 1, part: 'legR', level: LEVEL.calf, label: l('Widest part of the calf', 'أعرض جزء من الساق') }],
    },
  },
  {
    id: 'inseam',
    keys: ['inseam'],
    name: l('Inseam (inside leg)', 'طول الساق الداخلي (Inseam)'),
    breathing: 'normal',
    breathingNote: l('Breathe normally.', 'تنفّس بشكل طبيعي.'),
    posture: [
      l('Stand barefoot with your feet about 20 cm apart and your weight even.', 'قف حافي القدمين وقدماك متباعدتان نحو 20 سم ووزنك موزّع بالتساوي.'),
      l('Keep your legs straight, not tensed.', 'أبقِ ساقيك مستقيمتين دون شدّ.'),
    ],
    steps: [
      l('Ask someone to help, or hold the tape yourself against the floor.', 'اطلب مساعدة شخص، أو ثبّت الشريط بنفسك على الأرض.'),
      l('Place the end of the tape on the floor, against the inside of your ankle.', 'ضع طرف الشريط على الأرض عند الجهة الداخلية من الكاحل.'),
      l('Run the tape straight up the inside of the leg until it reaches the crotch (the top of the inner thigh).', 'مرّر الشريط عموديًا على الجهة الداخلية للساق حتى يصل إلى أعلى الفخذ الداخلي.'),
      l('Read the number where the tape meets the crotch. A book held level against the crotch makes this easier.', 'اقرأ الرقم عند التقاء الشريط بأعلى الفخذ. يساعدك كتاب مستوٍ تسنده إلى الأعلى.'),
    ],
    placement: l('From the floor, along the inside of the leg, up to the crotch.', 'من الأرض على الجهة الداخلية للساق حتى أعلى الفخذ.'),
    mistakes: [
      l('Measuring along the outside of the leg (that is the outseam, not the inseam).', 'القياس على الجهة الخارجية للساق (هذا الـ outseam وليس الـ inseam).'),
      l('Wearing shoes.', 'ارتداء حذاء.'),
      l('Leaning to one side, or a tape that is not vertical.', 'الميل إلى جانب واحد أو شريط غير عمودي.'),
    ],
    tip: l('A pair of trousers that fit you well can be measured instead: lay them flat and measure the inside seam from the crotch to the hem.', 'يمكنك قياس بنطال مناسب لك: افرده على سطح مستوٍ وقِس الدرزة الداخلية من الفخذ إلى الحاشية.'),
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'legR', level: LEVEL.crotch, to: LEVEL.ankle, label: l('Measuring tape', 'شريط القياس') },
      markers: [
        { n: 1, part: 'legR', level: LEVEL.crotch, label: l('Crotch (top of the inner thigh)', 'أعلى الفخذ الداخلي') },
        { n: 2, part: 'legR', level: LEVEL.ankle, label: l('Floor, at the inside of the ankle', 'الأرض عند الجهة الداخلية للكاحل') },
      ],
    },
  },
  {
    id: 'height',
    keys: [],
    name: l('Height', 'الطول'),
    breathing: 'normal',
    breathingNote: l('Breathe normally. Stand tall.', 'تنفّس بشكل طبيعي وقف منتصب القامة.'),
    posture: [
      l('Stand barefoot with your back against a flat wall.', 'قف حافي القدمين وظهرك إلى جدار مستوٍ.'),
      l('Heels together, legs straight.', 'اجمع كعبيك وأبقِ ساقيك مستقيمتين.'),
      l('Look straight ahead with your head level.', 'انظر إلى الأمام ورأسك مستوٍ.'),
    ],
    steps: [
      l('Stand against the wall as described above.', 'قف عند الجدار كما هو موضّح أعلاه.'),
      l('Place a flat object (a book or ruler) horizontally on top of your head, touching the wall.', 'ضع جسمًا مسطحًا (كتابًا أو مسطرة) أفقيًا فوق رأسك بحيث يلامس الجدار.'),
      l('Mark the wall under the flat object.', 'ضع علامة على الجدار أسفل الجسم المسطح.'),
      l('Step away and measure from the floor to the mark.', 'ابتعد وقِس من الأرض إلى العلامة.'),
    ],
    placement: l('From the floor up to the mark made by a flat object resting on top of the head.', 'من الأرض إلى العلامة التي يضعها جسم مسطح فوق الرأس.'),
    mistakes: [
      l('Wearing shoes or thick socks.', 'ارتداء حذاء أو جوارب سميكة.'),
      l('Tilting the head up or down.', 'إمالة الرأس إلى الأعلى أو الأسفل.'),
      l('Using a book that is not level, or measuring on a carpet.', 'استعمال جسم غير مستوٍ أو القياس على سجادة.'),
    ],
    tip: l('Ask someone to help. Your height is saved in your profile and used for the 3D avatar.', 'اطلب مساعدة شخص. يُحفظ طولك في ملفك الشخصي ويُستخدم في المجسّم ثلاثي الأبعاد.'),
    illustration: {
      kind: 'height',
      views: ['side'],
      markers: [{ n: 1, part: 'head', level: 1, label: l('Flat object on top of the head', 'جسم مسطح فوق الرأس') }],
    },
  },
  {
    id: 'weight',
    keys: [],
    name: l('Weight', 'الوزن'),
    breathing: 'na',
    breathingNote: l('Breathing does not matter. Stand still on the scale.', 'التنفّس لا يؤثر. قف ثابتًا على الميزان.'),
    posture: [
      l('Stand still in the middle of the scale, weight even on both feet.', 'قف ثابتًا في منتصف الميزان ووزنك موزّع على القدمين.'),
      l('Place the scale on a hard, flat floor.', 'ضع الميزان على أرضية صلبة ومستوية.'),
    ],
    steps: [
      l('Use the same scale whenever possible.', 'استعمل الميزان نفسه قدر الإمكان.'),
      l('Weigh yourself in the morning, after using the bathroom and before eating or drinking.', 'زِن نفسك صباحًا بعد دخول الحمّام وقبل الأكل والشرب.'),
      l('Wear similar light clothing each time.', 'ارتدِ ملابس خفيفة متشابهة في كل مرة.'),
      l('Wait for the number to settle, then record it with the date and time.', 'انتظر حتى يثبت الرقم ثم سجّله مع التاريخ والوقت.'),
    ],
    placement: l('Standing still on the middle of the scale.', 'واقفًا بثبات في منتصف الميزان.'),
    mistakes: [
      l('Weighing at different times of day.', 'الوزن في أوقات مختلفة من اليوم.'),
      l('Using different scales.', 'استعمال موازين مختلفة.'),
      l('Moving or leaning on something while weighing.', 'التحرك أو الاستناد إلى شيء أثناء الوزن.'),
    ],
    tip: l('Look at the trend over weeks, not a single day. Weight changes naturally during the day.', 'انظر إلى الاتجاه خلال أسابيع لا إلى يوم واحد. فالوزن يتغيّر طبيعيًا خلال اليوم.'),
    illustration: {
      kind: 'scale',
      views: ['front'],
      markers: [{ n: 1, part: 'footL', level: 0, label: l('Middle of the scale', 'منتصف الميزان') }],
    },
  },
];

export const guideById = (id: string): Guide | undefined => GUIDES.find((g) => g.id === id);

/** Which guide explains a measurement field. */
export const guideForKey = (key: MeasureKey): Guide => {
  const g = GUIDES.find((x) => x.keys.includes(key));
  if (!g) throw new Error(`no guide for ${key}`);
  return g;
};

export const PREP: { title: L; items: L[] } = {
  title: l('Before you start', 'قبل أن تبدأ'),
  items: [
    l('Use a soft, flexible measuring tape (not a metal one).', 'استعمل شريط قياس لينًا ومرنًا (وليس معدنيًا).'),
    l('Wear light clothing, or none. Do not measure over thick clothes.', 'ارتدِ ملابس خفيفة. لا تقِس فوق ملابس سميكة.'),
    l('Stand relaxed and breathe normally.', 'قف باسترخاء وتنفّس بشكل طبيعي.'),
    l('Keep the tape snug, never tight. It should not dig into the skin.', 'اجعل الشريط مشدودًا برفق دون أن يضغط على الجلد.'),
    l('Keep the tape level (horizontal) all the way round the body.', 'أبقِ الشريط أفقيًا ومستويًا حول الجسم.'),
    l('Measure at the same time of day and in the same way each time.', 'قِس في الوقت نفسه من اليوم وبالطريقة نفسها كل مرة.'),
    l('Every measurement is optional. Skip any you do not want to record.', 'كل قياس اختياري. يمكنك تخطي أي قياس لا ترغب بتسجيله.'),
  ],
};

export const BREATHING_LABEL: Record<Breathing, L> = {
  exhale: l('At the end of a normal exhale', 'في نهاية الزفير الطبيعي'),
  normal: l('Breathing normally', 'مع التنفس الطبيعي'),
  na: l('Not relevant', 'لا ينطبق'),
};
