import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Text from '@/components/Text';
import Button from '@/components/Button';
import { Lang, languageInfo } from '@/i18n/languages';
import { liveFoods } from '@/nutrition/liveFoods';
import { getSpeech, speechLocale } from '@/services/speech';
import { colors, radius, spacing, typography } from '@/styles/global';
import { useScanLang } from './ScanLang';

type Props = {
  /** Called with everything that was heard once the user taps Done. */
  onDone: (text: string) => void;
  onCancel: () => void;
  /** Shown above the orb, e.g. "That didn't sound like food". */
  notice?: string;
};

type Phase = 'starting' | 'listening' | 'ended' | 'denied' | 'unavailable' | 'noSpeech' | 'error';

const BARS = [0.45, 0.8, 1, 0.7, 0.9, 0.55, 0.35];

function Bar({ vol, k }: { vol: { value: number }; k: number }) {
  const style = useAnimatedStyle(() => ({ height: 6 + vol.value * 38 * k }));
  return <Animated.View style={[styles.bar, style]} />;
}

/** Live voice entry: pulsing orb that follows the voice, the words as they are heard, and the foods spotted so far. */
export default function VoiceMode({ onDone, onCancel, notice }: Props) {
  const { t, lang, row, text, int } = useScanLang();
  const speech = useMemo(() => getSpeech(), []);
  const [phase, setPhase] = useState<Phase>(speech ? 'starting' : 'unavailable');
  // The language being spoken can differ from the app language (an English app, an Arabic speaker): the recogniser only hears one.
  const [sLang, setSLang] = useState<Lang>(lang);
  const restarting = useRef(false);
  const interimRef = useRef('');
  const quiet = useRef(0);
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const vol = useSharedValue(0);
  const pulse = useSharedValue(0);
  const stopping = useRef(false);
  const heard = useRef('');
  const phaseRef = useRef<Phase>('starting');

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const said = `${finalText} ${interim}`.trim();
  useEffect(() => {
    heard.current = said;
  }, [said]);
  const foods = useMemo(() => liveFoods(said, lang), [said, lang]);

  const finish = useCallback(() => {
    const spoken = heard.current.trim();
    if (spoken) onDone(spoken);
    else setPhase('noSpeech');
  }, [onDone]);

  /** Asks for permission, then starts listening. Every state change happens after the first await. */
  const begin = useCallback(async (spoken: Lang = sLang) => {
    if (!speech) return;
    stopping.current = false;
    try {
      const perm = await speech.requestPermissionsAsync();
      if (!perm.granted) return setPhase('denied');
      speech.start({ lang: speechLocale(spoken), interimResults: true, continuous: true, addsPunctuation: false, volumeChangeEventOptions: { enabled: true, intervalMillis: 120 } });
    } catch {
      setPhase('error');
    }
  }, [speech, sLang]);

  /**
   * The recogniser stops by itself after a pause (or a quiet stretch). Only the Done button ends the session, so keep
   * the words heard so far and start listening again.
   */
  const relisten = useCallback(() => {
    restarting.current = true;
    if (interimRef.current) {
      const kept = interimRef.current;
      interimRef.current = '';
      setFinalText((f) => `${f} ${kept}`.trim());
      setInterim('');
    }
    setTimeout(() => begin(), 250);
  }, [begin]);

  const pickLang = (l: Lang) => {
    if (l === sLang || !speech) return;
    restarting.current = true;
    try {
      speech.abort();
    } catch {
      // already stopped
    }
    setSLang(l);
    quiet.current = 0;
    interimRef.current = '';
    setFinalText('');
    setInterim('');
    setPhase('starting');
    begin(l);
  };

  const retry = () => {
    quiet.current = 0;
    interimRef.current = '';
    setFinalText('');
    setInterim('');
    setPhase('starting');
    begin();
  };

  useEffect(() => {
    if (!speech) return;
    const subs = [
      speech.addListener('start', () => {
        restarting.current = false;
        setPhase('listening');
      }),
      speech.addListener('result', (e) => {
        const r = e.results?.[0]?.transcript ?? '';
        quiet.current = 0;
        if (e.isFinal) {
          interimRef.current = '';
          setFinalText((f) => `${f} ${r}`.trim());
          setInterim('');
        } else {
          interimRef.current = r;
          setInterim(r);
        }
      }),
      speech.addListener('volumechange', (e) => {
        vol.value = withTiming(Math.max(0, Math.min(1, (e.value + 2) / 12)), { duration: 110 });
      }),
      speech.addListener('error', (e) => {
        if (e.error === 'aborted' || restarting.current) return;
        vol.value = 0;
        if (e.error === 'not-allowed') setPhase('denied');
        else if (e.error === 'no-speech') {
          if (stopping.current) {
            if (heard.current.trim()) finish();
            else setPhase('noSpeech');
          } else if (heard.current.trim() || ++quiet.current < 3) relisten();
          else setPhase('noSpeech');
        }
        else if (e.error === 'service-not-allowed' || e.error === 'language-not-supported') setPhase('unavailable');
        else setPhase('error');
      }),
      speech.addListener('end', () => {
        vol.value = 0;
        if (restarting.current) return;
        if (stopping.current) setPhase((p) => (p === 'listening' || p === 'starting' ? 'ended' : p));
        else if (phaseRef.current === 'listening') relisten();
      }),
    ];
    // begin() only changes state after its first await (permission prompt), never synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    begin();
    return () => {
      subs.forEach((s) => s.remove());
      try {
        speech.abort();
      } catch {
        // already stopped
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech]);

  // 'ended' only happens after recognition stopped: hand over what was heard (or ask again if nothing was).
  useEffect(() => {
    if (phase === 'ended') finish();
  }, [phase, finish]);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never);
  }, [pulse]);

  const ring = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.55 + vol.value * 0.25 }] }));
  const orb = useAnimatedStyle(() => ({ transform: [{ scale: 1 + vol.value * 0.1 }] }));

  const done = () => {
    if (!speech || stopping.current) return;
    stopping.current = true;
    try {
      speech.stop();
    } catch {
      finish();
    }
  };

  const listening = phase === 'starting' || phase === 'listening';
  const problem: string | null =
    phase === 'denied' ? t('voice.denied') : phase === 'unavailable' ? t('voice.unavailable') : phase === 'noSpeech' ? t('voice.noSpeech') : phase === 'error' ? t('voice.error') : null;

  return (
    <View style={styles.wrap}>
      <View style={styles.pill}>
        <View style={[styles.pillDot, { backgroundColor: listening ? colors.mint : colors.border }]} />
        <Text style={styles.pillText}>{t('voice.detecting')}</Text>
      </View>

      <View style={[styles.langs, row]}>
        {([...new Set<Lang>([lang, 'ar', 'en'])] as Lang[]).map((l) => (
          <Pressable key={l} onPress={() => pickLang(l)} accessibilityRole='button' accessibilityState={{ selected: l === sLang }} style={[styles.langChip, l === sLang && styles.langOn]}>
            <Text style={[styles.langText, l === sLang && styles.langTextOn]}>{languageInfo(l).nativeName}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.orbBox} accessible accessibilityLabel={t('voice.listening')} accessibilityLiveRegion='polite'>
        <Animated.View style={[styles.ring, ring]} />
        <Animated.View style={[styles.orb, orb]}>
          <View style={styles.bars}>
            {BARS.map((k, i) => (
              <Bar key={i} vol={vol} k={k} />
            ))}
          </View>
        </Animated.View>
      </View>

      <Text style={[typography.heading, styles.status]}>{listening ? t('voice.listening') : problem ?? ''}</Text>

      {notice ? <Text style={[typography.caption, styles.status, { color: colors.alert }]}>{notice}</Text> : null}

      <View style={styles.said} accessibilityLiveRegion='polite'>
        {finalText || interim ? (
          <Text style={[typography.body, styles.saidText, text]}>
            {finalText}
            {finalText && interim ? ' ' : ''}
            <Text style={[typography.body, { color: colors.textSecondary }]}>{interim}</Text>
          </Text>
        ) : (
          <Text style={[typography.caption, styles.status]}>{t('voice.hint')}</Text>
        )}
      </View>

      {foods.length > 0 && (
        <View style={[styles.chips, row]}>
          {foods.map((f) => (
            <View key={f.key} style={[styles.chip, row, !f.known && styles.chipUnknown]}>
              <View style={[styles.chipDot, { backgroundColor: f.known ? colors.primary : colors.textSecondary }]} />
              <Text style={styles.chipText}>
                {f.label}
                {f.qty !== 1 ? ` ×${int(f.qty)}` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}

      {listening ? (
        <>
          <Text style={[typography.caption, styles.status]}>{t('voice.tapDone')}</Text>
          <View style={[styles.controls, row]}>
            <Pressable onPress={onCancel} accessibilityRole='button' accessibilityLabel={t('voice.cancel')} hitSlop={8} style={styles.side}>
              <Ionicons name='close' size={22} color={colors.textSecondary} />
            </Pressable>
            <Pressable onPress={done} accessibilityRole='button' accessibilityLabel={t('voice.stop')} style={styles.stop}>
              <View style={styles.stopSquare} />
            </Pressable>
            <View style={styles.spacer} />
          </View>
        </>
      ) : (
        <View style={styles.actions}>
          {phase !== 'denied' && phase !== 'unavailable' && <Button title={t('voice.retry')} icon='refresh' onPress={retry} />}
          <Button title={t('voice.cancel')} variant='secondary' onPress={onCancel} />
        </View>
      )}

      <Text style={[typography.caption, styles.status]}>{t('voice.privacy')}</Text>
    </View>
  );
}

const ORB = 132;
const styles = StyleSheet.create({
  wrap: { gap: spacing.md, alignItems: 'stretch' },
  pill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  langs: { justifyContent: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  langChip: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: colors.surface },
  langOn: { backgroundColor: colors.primary },
  langText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  langTextOn: { color: colors.onPrimary },
  orbBox: { height: ORB * 1.7, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primaryBright },
  orb: { width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  bars: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 48 },
  bar: { width: 5, borderRadius: 3, backgroundColor: colors.onPrimary },
  status: { textAlign: 'center' },
  said: { minHeight: 64, justifyContent: 'center' },
  saidText: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  chips: { flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  chip: { alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipUnknown: { backgroundColor: colors.surface },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  controls: { alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  spacer: { width: 48, height: 48 },
  side: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  stop: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stopSquare: { width: 22, height: 22, borderRadius: 5, backgroundColor: colors.onPrimary },
  actions: { gap: spacing.md },
});
