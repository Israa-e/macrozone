import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ComponentType, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressArt, ScanArt, WelcomeArt } from '@/components/auth/OnboardingArt';
import PressableScale from '@/components/PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { useOnboarding } from '@/hooks/useOnboarding';
import { AppKey } from '@/i18n/app';
import { colors, radius, shadow, spacing, typography } from '@/styles/global';

type Slide = { title: AppKey; body: AppKey; Art: ComponentType };

const SLIDES: Slide[] = [
  { title: 'auth.ob1.title', body: 'auth.ob1.body', Art: WelcomeArt },
  { title: 'auth.ob2.title', body: 'auth.ob2.body', Art: ScanArt },
  { title: 'auth.ob3.title', body: 'auth.ob3.body', Art: ProgressArt },
];

export default function Onboarding() {
  const { ta, lang, rtl, setLang, row } = useScanLang();
  const { done, finish } = useOnboarding();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);

  // Already seen it (or just tapped "Get started"): the (auth) layout blocks this screen and opens sign in.
  if (done) return null;

  const last = index === SLIDES.length - 1;
  const next = () => {
    Haptics.selectionAsync().catch(() => {});
    if (last) finish();
    else list.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.top, row]}>
        <View style={[styles.brand, row]}>
          <View style={styles.brandDot} />
          <Text style={styles.brandText}>{ta('auth.brand')}</Text>
        </View>
        <View style={[styles.actions, row]}>
          <Pressable accessibilityRole='button' onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')} hitSlop={10}>
            <Text style={styles.link}>{ta('common.lang')}</Text>
          </Pressable>
          {!last && (
            <Pressable accessibilityRole='button' onPress={finish} hitSlop={10}>
              <Text style={styles.link}>{ta('auth.skip')}</Text>
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        inverted={rtl}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <item.Art />
            <View style={styles.copy}>
              <Text style={[typography.title, styles.heading]}>{ta(item.title)}</Text>
              <Text style={[typography.body, styles.body]}>{ta(item.body)}</Text>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityElementsHidden>
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <PressableScale accessibilityRole='button' accessibilityLabel={last ? ta('auth.start') : ta('auth.next')} onPress={next} style={[styles.cta, row, shadow]}>
          <Text style={styles.ctaText}>{last ? ta('auth.start') : ta('auth.next')}</Text>
          <Ionicons name={last ? 'checkmark' : rtl ? 'arrow-back' : 'arrow-forward'} size={20} color={colors.onAccent} />
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  brand: { alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primaryTint, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  brandText: { color: colors.primary, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  actions: { alignItems: 'center', gap: spacing.lg },
  link: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, paddingHorizontal: spacing.xl },
  copy: { alignItems: 'center', gap: spacing.md },
  heading: { textAlign: 'center', fontSize: 30, lineHeight: 40 },
  body: { textAlign: 'center', color: colors.textSecondary, maxWidth: 320 },
  footer: { gap: spacing.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { width: 28, backgroundColor: colors.primary },
  cta: { minHeight: 58, borderRadius: radius.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  ctaText: { color: colors.onAccent, fontSize: 17, lineHeight: 24, fontWeight: '800' },
});
