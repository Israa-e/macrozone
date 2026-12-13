import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { art, colors, radius } from '@/styles/global';

export type FoodKind = 'fruit' | 'salad' | 'protein' | 'bread' | 'egg' | 'drink' | 'rice' | 'plate';

// English and Arabic keywords, so Arabic meal names get the right picture too.
const RULES: [FoodKind, RegExp][] = [
  ['egg', /egg|omelet|omelette|بيض|عجة/i],
  ['drink', /coffee|tea|juice|milk|smoothie|latte|shake|water|cola|soda|قهوة|شاي|عصير|حليب|لبن|سموذي|ماء|مياه/i],
  ['fruit', /apple|banana|orange|fruit|berry|berries|grape|mango|melon|date|تفاح|موز|برتقال|فاكهة|عنب|مانجو|بطيخ|تمر|فراولة/i],
  ['salad', /salad|veg|broccoli|lettuce|cucumber|soup|spinach|سلطة|خضار|خضروات|شوربة|بروكلي|سبانخ/i],
  ['protein', /chicken|beef|meat|steak|fish|salmon|tuna|turkey|kebab|shawarma|burger|lamb|shrimp|دجاج|فراخ|لحم|سمك|تونة|كباب|شاورما|برجر|ضأن|جمبري/i],
  ['bread', /bread|toast|sandwich|pasta|pizza|wrap|bagel|cake|cookie|pancake|waffle|خبز|توست|ساندويتش|ساندوتش|باستا|مكرونة|بيتزا|كعك|فطيرة|كيك/i],
  ['rice', /rice|oat|cereal|porridge|noodle|quinoa|رز|أرز|ارز|شوفان|حبوب|نودلز|فول|حمص/i],
];

export function foodKind(name: string): FoodKind {
  for (const [kind, re] of RULES) if (re.test(name)) return kind;
  return 'plate';
}

const TINT: Record<FoodKind, string> = {
  fruit: colors.secondarySoft,
  salad: colors.mintSoft,
  protein: colors.accentSoft,
  bread: colors.accentSoft,
  egg: colors.accentSoft,
  drink: colors.waterSoft,
  rice: colors.lavenderSoft,
  plate: colors.primarySoft,
};

function Art({ kind }: { kind: FoodKind }) {
  switch (kind) {
    case 'fruit':
      return (
        <>
          <Path d='M32 22 C18 16 10 30 14 42 C18 54 28 58 32 55 C36 58 46 54 50 42 C54 30 46 16 32 22 Z' fill={art.coral} />
          <Path d='M32 21 C32 15 34 11 38 8' stroke={art.brown} strokeWidth='3' strokeLinecap='round' fill='none' />
          <Path d='M35 13 C38 5 48 4 52 6 C50 14 42 18 35 13 Z' fill={art.leaf} />
          <Ellipse cx='22' cy='36' rx='3' ry='6' fill={art.white} opacity={0.4} />
        </>
      );
    case 'salad':
      return (
        <>
          <Path d='M10 32 H54 C54 46 44 54 32 54 C20 54 10 46 10 32 Z' fill={art.teal} />
          <Circle cx='22' cy='28' r='9' fill={art.leaf} />
          <Circle cx='34' cy='24' r='10' fill={art.mint} />
          <Circle cx='45' cy='29' r='7' fill={art.coral} />
          <Circle cx='28' cy='22' r='2.5' fill={art.yellow} />
        </>
      );
    case 'protein':
      return (
        <>
          <Path d='M14 40 C10 26 22 14 36 16 C48 18 52 30 46 40 C40 50 20 52 14 40 Z' fill={art.orange} />
          <Rect x='40' y='38' width='14' height='7' rx='3.5' transform='rotate(40 47 41)' fill={art.cream2} />
          <Circle cx='53' cy='50' r='4' fill={art.cream2} />
          <Ellipse cx='26' cy='26' rx='7' ry='3.5' transform='rotate(-30 26 26)' fill={art.white} opacity={0.4} />
        </>
      );
    case 'bread':
      return (
        <>
          <Path d='M12 28 C10 16 22 12 32 12 C42 12 54 16 52 28 C52 30 50 31 50 31 V50 C50 53 48 54 46 54 H18 C16 54 14 53 14 50 V31 C14 31 12 30 12 28 Z' fill='#E9A95C' />
          <Path d='M18 28 C18 22 26 20 32 20 C38 20 46 22 46 28 V48 H18 Z' fill='#FFD9A3' />
          <Circle cx='28' cy='34' r='1.8' fill='#E9A95C' />
          <Circle cx='38' cy='40' r='1.8' fill='#E9A95C' />
        </>
      );
    case 'egg':
      return (
        <>
          <Path d='M10 34 C8 20 22 12 34 16 C48 14 58 26 52 40 C46 54 14 54 10 34 Z' fill={art.white} />
          <Circle cx='32' cy='33' r='10' fill={art.yellow} />
          <Circle cx='29' cy='30' r='3' fill={art.white} opacity={0.5} />
        </>
      );
    case 'drink':
      return (
        <>
          <Path d='M18 18 H46 L43 52 C43 54 41 56 39 56 H25 C23 56 21 54 21 52 Z' fill={art.white} stroke={art.teal} strokeWidth='3' />
          <Path d='M20 30 H44 L42.5 52 C42.5 53 41 54 39 54 H25 C23 54 21.5 53 21.5 52 Z' fill='#7CCBFA' />
          <Path d='M36 18 L42 6' stroke={art.coral} strokeWidth='4' strokeLinecap='round' />
        </>
      );
    case 'rice':
      return (
        <>
          <Path d='M10 32 H54 C54 46 44 54 32 54 C20 54 10 46 10 32 Z' fill={art.lavender} />
          <Path d='M12 32 C12 18 22 12 32 12 C42 12 52 18 52 32 Z' fill={art.white} />
          {[22, 30, 38, 28, 36, 44].map((x, i) => (
            <Ellipse key={i} cx={x} cy={i < 3 ? 24 : 30} rx='3' ry='1.6' transform={`rotate(${i * 25} ${x} ${i < 3 ? 24 : 30})`} fill={art.cream2} />
          ))}
        </>
      );
    default:
      return (
        <>
          <Ellipse cx='32' cy='36' rx='24' ry='16' fill={art.white} stroke={art.tealLight} strokeWidth='3' />
          <Ellipse cx='32' cy='36' rx='14' ry='9' fill={art.cream2} />
          <Circle cx='28' cy='34' r='4' fill={art.coral} />
          <Circle cx='37' cy='37' r='3.5' fill={art.leaf} />
          <Circle cx='33' cy='30' r='3' fill={art.yellow} />
        </>
      );
  }
}

/** Small illustrated tile for a meal card, picked from the meal's name. */
export default function FoodThumb({ name, size = 52 }: { name: string; size?: number }) {
  const kind = foodKind(name);
  return (
    <View
      style={[styles.tile, { width: size, height: size, backgroundColor: TINT[kind] }]}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
    >
      <Svg width={size * 0.8} height={size * 0.8} viewBox='0 0 64 64'>
        <Art kind={kind} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
