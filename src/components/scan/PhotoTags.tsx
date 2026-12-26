import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Text from '@/components/Text';
import { Ingredient } from '@/nutrition/types';
import { colors, radius } from '@/styles/global';
import ScanFrame from './ScanFrame';
import { useScanLang } from './ScanLang';

const MAX_TAGS = 6;
const DOT = { high: colors.mint, medium: colors.accent, low: colors.secondary } as const;

type Props = { uri: string; ingredients: Ingredient[] };

/**
 * The analysed photo with a tag per food the AI found and how sure it was (high / medium / low).
 * The AI gives no position or percentage, so the tags are listed over the photo instead of pinned to the food.
 */
export default function PhotoTags({ uri, ingredients }: Props) {
  const { t, lang, row, rtl } = useScanLang();
  const tags = ingredients.filter((i) => i.origin !== 'user' && !i.needsValues).slice(0, MAX_TAGS);

  return (
    <ScanFrame aspectRatio={1.5}>
      <Image source={{ uri }} style={styles.img} contentFit='cover' accessibilityLabel={t('tag.title')} />
      <View style={[styles.tags, row, { justifyContent: rtl ? 'flex-end' : 'flex-start' }]} pointerEvents='none'>
        {tags.map((i, n) => {
          const level = t(`tag.${i.confidence}` as 'tag.high');
          const name = lang === 'ar' ? i.nameAr ?? i.name : i.name;
          return (
            <Animated.View key={i.id} entering={FadeInDown.delay(n * 120).duration(260)} style={[styles.tag, row]} accessible accessibilityLabel={`${name}, ${level}`}>
              <View style={[styles.dot, { backgroundColor: DOT[i.confidence] }]} />
              <Text style={styles.name} numberOfLines={1}>{name}</Text>
              <Text style={styles.level} numberOfLines={1}>{level}</Text>
            </Animated.View>
          );
        })}
      </View>
    </ScanFrame>
  );
}

const styles = StyleSheet.create({
  img: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  tags: { position: 'absolute', left: 8, right: 8, bottom: 8, flexWrap: 'wrap', gap: 6 },
  tag: { alignItems: 'center', gap: 6, maxWidth: '100%', backgroundColor: 'rgba(24,32,40,0.78)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { color: colors.onPrimary, fontSize: 12, lineHeight: 16, fontWeight: '700', flexShrink: 1 },
  level: { color: 'rgba(255,255,255,0.72)', fontSize: 11, lineHeight: 16, fontWeight: '600' },
});
