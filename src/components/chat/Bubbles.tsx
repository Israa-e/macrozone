import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing } from '@/styles/global';
import type { Photo } from '@/hooks/useChat';

/** Nomi's small avatar next to her messages. */
function Avatar() {
  return (
    <View style={styles.avatar}>
      <Mascot size={34} mood='happy' alive={false} />
    </View>
  );
}

/** Text bubble. Your messages are teal and on your side; Nomi's are white with her face next to them. */
export function TextBubble({ mine, text }: { mine: boolean; text: string }) {
  const { row, text: align } = useScanLang();
  if (mine) {
    return (
      <View style={[styles.line, row, { justifyContent: 'flex-end' }]}>
        <View style={[styles.bubble, styles.mine]}>
          <Text style={[styles.mineText, align]}>{text}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.line, row]}>
      <Avatar />
      <View style={[styles.bubble, styles.nomi]}>
        <Text style={[styles.nomiText, align]}>{text}</Text>
      </View>
    </View>
  );
}

/** The photo you sent. */
export function PhotoBubble({ photo }: { photo: Photo }) {
  const { row } = useScanLang();
  const ratio = Math.min(1.6, Math.max(0.7, photo.width / Math.max(1, photo.height)));
  return (
    <View style={[styles.line, row, { justifyContent: 'flex-end' }]}>
      <Image source={{ uri: photo.uri }} style={[styles.photo, { aspectRatio: ratio }]} contentFit='cover' accessibilityIgnoresInvertColors />
    </View>
  );
}

/** Asks before a photo leaves the phone: each photo needs a yes. */
export function ConsentBubble({ state, onYes, onNo }: { state: 'ask' | 'sent' | 'skipped'; onYes: () => void; onNo: () => void }) {
  const { t, row, text } = useScanLang();
  return (
    <View style={[styles.line, row]}>
      <Avatar />
      <View style={[styles.bubble, styles.nomi, { gap: spacing.sm }]}>
        <Text style={[styles.nomiText, text]}>{t('chat.photoAsk')}</Text>
        {state === 'ask' && (
          <View style={[styles.actions, row]}>
            <View style={styles.flex}>
              <Button title={t('chat.analyze')} icon='sparkles-outline' onPress={onYes} />
            </View>
            <View style={styles.flex}>
              <Button title={t('chat.skip')} variant='secondary' onPress={onNo} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

function Dot({ i }: { i: number }) {
  const v = useSharedValue(0.3);
  useEffect(() => {
    v.value = withDelay(i * 160, withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0.3, { duration: 380 })), -1));
  }, [i, v]);
  const style = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[styles.dot, style]} />;
}

/** Three pulsing dots while Nomi works. */
export function ThinkingBubble() {
  const { t, row } = useScanLang();
  return (
    <View style={[styles.line, row]} accessibilityLabel={t('chat.thinking')} accessibilityLiveRegion='polite'>
      <Avatar />
      <View style={[styles.bubble, styles.nomi, styles.dots]}>
        <Dot i={0} />
        <Dot i={1} />
        <Dot i={2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: 'flex-end', gap: spacing.sm, marginVertical: 4 },
  flex: { flex: 1 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '82%', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  nomi: { backgroundColor: colors.surface, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: colors.border },
  mineText: { color: colors.onPrimary, fontSize: 16, lineHeight: 24 },
  nomiText: { color: colors.text, fontSize: 16, lineHeight: 24 },
  photo: { width: 220, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted },
  actions: { gap: spacing.sm },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primaryBright },
});
