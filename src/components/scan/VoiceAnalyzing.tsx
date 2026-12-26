import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Text from '@/components/Text';
import Button from '@/components/Button';
import { liveFoods } from '@/nutrition/liveFoods';
import { colors, radius, spacing, typography } from '@/styles/global';
import { useScanLang } from './ScanLang';

type Props = { text: string; onCancel: () => void };

/** Shown while the spoken sentence is turned into foods: the words the user said and the foods spotted so far. */
export default function VoiceAnalyzing({ text, onCancel }: Props) {
  const { t, lang, row, text: align, int } = useScanLang();
  const pulse = useSharedValue(0);
  const foods = liveFoods(text, lang);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never);
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.5 }] }));

  return (
    <View style={styles.wrap}>
      <View style={styles.orbBox} accessibilityRole='progressbar' accessibilityLabel={t('voice.analyzing')}>
        <Animated.View style={[styles.ring, ring]} />
        <View style={styles.orb}>
          <ActivityIndicator size='large' color={colors.onPrimary} />
        </View>
      </View>

      <Text style={[typography.heading, styles.center]}>{t('voice.analyzing')}</Text>

      <View style={styles.said}>
        <Text style={[typography.body, styles.saidText, align]}>{text}</Text>
      </View>

      {foods.length > 0 && (
        <View style={[styles.chips, row]}>
          {foods.map((f) => (
            <View key={f.key} style={[styles.chip, row]}>
              <View style={styles.dot} />
              <Text style={styles.chipText}>
                {f.label}
                {f.qty !== 1 ? ` ×${int(f.qty)}` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Button title={t('voice.cancel')} variant='secondary' onPress={onCancel} />
    </View>
  );
}

const ORB = 112;
const styles = StyleSheet.create({
  wrap: { gap: spacing.lg, alignItems: 'stretch' },
  center: { textAlign: 'center' },
  orbBox: { height: ORB * 1.6, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primaryBright },
  orb: { width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  said: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
  saidText: { fontSize: 17, lineHeight: 25, fontWeight: '600' },
  chips: { flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  chip: { alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  chipText: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
});
