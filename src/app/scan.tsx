import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Mascot from '@/components/art/Mascot';
import { ScanScene } from '@/components/art/Scenes';
import PhotoTags from '@/components/scan/PhotoTags';
import ScanFrame from '@/components/scan/ScanFrame';
import FoodSearch, { FoodPick } from '@/components/scan/FoodSearch';
import QuestionCard from '@/components/scan/QuestionCard';
import MacroPills from '@/components/scan/MacroPills';
import ReviewStep from '@/components/scan/ReviewStep';
import VoiceMode from '@/components/scan/VoiceMode';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import { totalNutrients, calorieRange, toMealInput } from '@/nutrition/calc';
import { MealAnalysis } from '@/nutrition/analysis';
import { Answer, applyAnswer, buildQuestionQueue, Question } from '@/nutrition/questions';
import { resolveAnalysis } from '@/nutrition/resolve';
import { Ingredient } from '@/nutrition/types';
import { compressForUpload, pickPhoto } from '@/services/photo';
import { analyzeMealText, analyzePhoto, estimateMeal, ScannerError, searchUsda, warmUpServer } from '@/services/scanner';
import { getSpeech } from '@/services/speech';
import { addMeal } from '@/storage/meals';
import { colors, radius, spacing, typography } from '@/styles/global';

type Photo = { uri: string; width: number; height: number };
type Step =
  | { name: 'capture'; denied?: { canAskAgain: boolean } }
  | { name: 'consent' }
  | { name: 'analyzing' }
  | { name: 'quality'; kind: 'unclear' | 'not_food' }
  | { name: 'voice'; notice?: string }
  | { name: 'error'; code: string; manualEntry: boolean; source: 'photo' | 'voice' }
  | { name: 'questions' }
  | { name: 'review' };

type Picker = { mode: 'add' } | { mode: 'replace'; id: string } | null;

function ScanFlow() {
  const { t, lang, row, text } = useScanLang();
  const [step, setStep] = useState<Step>({ name: 'capture' });
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [fraction, setFraction] = useState(1);
  const [queue, setQueue] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [usdaOffline, setUsdaOffline] = useState(false);
  const [mealName, setMealName] = useState('');
  const [picker, setPicker] = useState<Picker>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const addCounter = useRef(0);
  const voiceText = useRef('');
  const [canVoice] = useState(() => getSpeech() !== null);

  useEffect(() => {
    warmUpServer();
    return () => abortRef.current?.abort();
  }, []);

  const choose = async (source: 'camera' | 'library') => {
    // The system picker can reject (for example a second launch while one is already open, or the activity is killed): treat that like a cancel instead of an uncaught error.
    const r = await pickPhoto(source).catch((): { status: 'canceled' } => ({ status: 'canceled' }));
    if (r.status === 'denied') return setStep({ name: 'capture', denied: { canAskAgain: r.canAskAgain } });
    if (r.status === 'canceled') return;
    setPhoto({ uri: r.uri, width: r.width, height: r.height });
    setAgreed(false);
    setStep({ name: 'consent' });
  };

  /** Shared by photo and voice: turns the AI's food list into editable ingredients and picks the next step. */
  const ingest = async (a: MealAnalysis, ctrl: AbortController, source: 'photo' | 'voice') => {
    setAnalysis(a);
    // A blurry/dark photo may come back with no items at all: that is "unclear" (retake), not "no food".
    if (a.imageQuality === 'unclear' && a.items.length === 0) return setStep({ name: 'quality', kind: 'unclear' });
    if (a.imageQuality === 'not_food' || a.items.length === 0) {
      return setStep(source === 'voice' ? { name: 'voice', notice: t('voice.notFood') } : { name: 'quality', kind: 'not_food' });
    }
    const resolved = await resolveAnalysis(a, { searchUsda, estimate: (name) => estimateMeal(name, ctrl.signal) });
    if (ctrl.signal.aborted) return;
    setIngredients(resolved.ingredients);
    setUsdaOffline(!resolved.usdaAvailable);
    setMealName(a.items[0]?.nameEn ?? '');
    setFraction(1);
    const q = buildQuestionQueue(a, resolved.ingredients);
    setQueue(q);
    setQIndex(0);
    if (a.imageQuality === 'unclear') return setStep({ name: 'quality', kind: 'unclear' });
    setStep(q.length ? { name: 'questions' } : { name: 'review' });
  };

  const failWith = (e: unknown, ctrl: AbortController, source: 'photo' | 'voice') => {
    if (ctrl.signal.aborted) return;
    const err = e instanceof ScannerError ? e : null;
    setStep({ name: 'error', code: err?.code ?? 'INTERNAL', manualEntry: err?.manualEntry ?? false, source });
  };

  const analyze = async () => {
    if (!photo || !agreed) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setStep({ name: 'analyzing' });
    try {
      const img = await compressForUpload(photo);
      const res = await analyzePhoto(img, ctrl.signal);
      if (ctrl.signal.aborted) return;
      await ingest(res.analysis, ctrl, 'photo');
    } catch (e) {
      failWith(e, ctrl, 'photo');
    }
  };

  /** The user said what they ate: only the transcript text goes to the server. */
  const analyzeVoice = async (spoken: string) => {
    voiceText.current = spoken;
    setPhoto(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setStep({ name: 'analyzing' });
    try {
      const res = await analyzeMealText(spoken, ctrl.signal);
      if (ctrl.signal.aborted) return;
      await ingest(res.analysis, ctrl, 'voice');
    } catch (e) {
      failWith(e, ctrl, 'voice');
    }
  };

  const cancelAnalyze = () => {
    abortRef.current?.abort();
    setStep(photo ? { name: 'consent' } : { name: 'capture' });
  };

  const advance = useCallback(
    (next: number) => {
      if (next >= queue.length) setStep({ name: 'review' });
      else setQIndex(next);
    },
    [queue.length],
  );

  const answer = (a: Answer) => {
    const q = queue[qIndex];
    const r = applyAnswer({ ingredients, eatenFraction: fraction }, q, a);
    setIngredients(r.state.ingredients);
    setFraction(r.state.eatenFraction);
    if (r.promptAdd) {
      setPicker({ mode: 'add' });
    }
    advance(qIndex + 1);
  };

  const onPick = (p: FoodPick) => {
    const base = {
      name: p.name,
      nameAr: p.nameAr,
      per100g: p.per100g,
      food: p.food,
      needsValues: p.needsValues,
    };
    if (picker?.mode === 'replace') {
      const id = picker.id;
      setIngredients((list) =>
        list.map((i) => (i.id === id ? { ...i, ...base, origin: 'confirmed' as const, evidence: undefined } : i)),
      );
    } else {
      addCounter.current += 1;
      setIngredients((list) => [
        ...list,
        { id: `user-add-${addCounter.current}`, ...base, grams: p.defaultGrams, gramsConfirmed: false, origin: 'user', confidence: 'high' },
      ]);
    }
    setPicker(null);
  };

  // A ref (not state) so a fast double tap can never start two saves before the button re-renders disabled.
  const savingRef = useRef(false);
  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      const input = toMealInput(mealName.trim(), ingredients, fraction);
      const range = calorieRange(ingredients, fraction);
      await addMeal({
        ...input,
        source: 'ai-scan',
        eatenFraction: fraction,
        calorieRange: { min: Math.round(range.min), max: Math.round(range.max) },
        ingredients: ingredients.map((i) => ({
          name: i.name,
          nameAr: i.nameAr,
          grams: i.grams,
          gramsConfirmed: i.gramsConfirmed,
          per100g: i.per100g,
          food: i.food,
          origin: i.origin,
        })),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace('/');
    } catch {
      savingRef.current = false;
      setSaveError(true);
      setSaving(false);
    }
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const manual = () => router.replace('/add-meal');

  const header = (
    <View style={[styles.header, row]}>
      <Text style={[typography.title, styles.headerTitle, text]}>{step.name === 'review' ? t('review.title') : step.name === 'voice' ? t('voice.title') : t('scan.title')}</Text>
      <Pressable onPress={close} accessibilityRole='button' accessibilityLabel={t('scan.close')} hitSlop={10} style={styles.chip}>
        <Ionicons name='close' size={20} color={colors.primary} />
      </Pressable>
    </View>
  );

  let body: React.ReactNode = null;

  if (picker) {
    body = <FoodSearch mode={picker.mode} onPick={onPick} onCancel={() => setPicker(null)} />;
  } else if (step.name === 'capture') {
    body = (
      <>
        <ScanFrame aspectRatio={1.25}>
          <View style={styles.hero}>
            <ScanScene size={170} />
          </View>
        </ScanFrame>
        <Text style={[typography.body, text]}>{t('scan.subtitle')}</Text>
        <Text style={[typography.caption, text]}>{t('scan.disclaimer')}</Text>
        {step.denied && (
          <Card style={styles.gap}>
            <Text style={[typography.body, text, { color: colors.alert }]}>{t('perm.cameraDenied')}</Text>
            {!step.denied.canAskAgain && <Button title={t('perm.openSettings')} variant='secondary' onPress={() => Linking.openSettings()} />}
          </Card>
        )}
        <Button title={t('scan.takePhoto')} icon='camera' onPress={() => choose('camera')} />
        <Button title={t('scan.chooseGallery')} icon='images' variant='secondary' onPress={() => choose('library')} />
        {canVoice && <Button title={t('voice.open')} icon='mic' variant='secondary' onPress={() => setStep({ name: 'voice' })} />}
        <Button title={t('scan.manual')} variant='secondary' onPress={manual} />
      </>
    );
  } else if (step.name === 'voice') {
    body = <VoiceMode key={step.notice ?? 'voice'} notice={step.notice} onDone={analyzeVoice} onCancel={() => setStep({ name: 'capture' })} />;
  } else if (step.name === 'consent' && photo) {
    body = (
      <>
        <ScanFrame>
          <Image source={{ uri: photo.uri }} style={styles.fillImg} contentFit='cover' accessibilityLabel={t('consent.preview')} />
        </ScanFrame>
        <Card style={styles.gap}>
          <Text style={[typography.heading, text]}>{t('consent.title')}</Text>
          <Text style={[typography.body, text]}>{t('consent.body')}</Text>
          <View style={[styles.consentRow, row]}>
            <Switch value={agreed} onValueChange={setAgreed} accessibilityLabel={t('consent.agree')} trackColor={{ true: colors.primaryBright, false: colors.border }} thumbColor={colors.surface} />
            <Text style={[typography.body, styles.flex, text]}>{t('consent.agree')}</Text>
          </View>
        </Card>
        <Button title={t('consent.analyze')} icon='sparkles' onPress={analyze} disabled={!agreed} />
        <View style={[styles.split, row]}>
          <View style={styles.flex}><Button title={t('scan.retake')} variant='secondary' onPress={() => choose('camera')} /></View>
          <View style={styles.flex}><Button title={t('scan.chooseAnother')} variant='secondary' onPress={() => choose('library')} /></View>
        </View>
      </>
    );
  } else if (step.name === 'analyzing') {
    body = (
      <>
        <ScanFrame scanning>
          {photo ? <Image source={{ uri: photo.uri }} style={styles.fillImg} contentFit='cover' accessibilityLabel={t('consent.preview')} /> : <Mascot size={120} prop='camera' float />}
        </ScanFrame>
        <Card tone='lavender' style={[styles.gap, styles.center]} >
          <View accessibilityRole='progressbar' accessibilityLabel={t('analyzing.title')} style={styles.center}>
            <Mascot size={88} prop='camera' mood='wow' float style={styles.mid} />
          </View>
          <Text style={[typography.heading, { textAlign: 'center' }]}>{t('analyzing.title')}</Text>
          <Text style={[typography.caption, { textAlign: 'center' }]}>{t('analyzing.sub')}</Text>
        </Card>
        <Button title={t('analyzing.cancel')} variant='secondary' onPress={cancelAnalyze} />
      </>
    );
  } else if (step.name === 'quality') {
    body = (
      <Card style={[styles.gap, styles.center]}>
        <Mascot size={96} mood='wow' style={styles.mid} />
        <Text style={[typography.body, text]}>{step.kind === 'unclear' ? ((analysis?.items.length ?? 0) > 0 ? t('quality.unclear') : t('quality.unclearNone')) : t('quality.notFood')}</Text>
        {step.kind === 'unclear' && (analysis?.items.length ?? 0) > 0 && <Button title={t('quality.continue')} onPress={() => setStep(queue.length ? { name: 'questions' } : { name: 'review' })} />}
        <Button title={t('scan.retake')} variant='secondary' onPress={() => choose('camera')} />
        <Button title={t('scan.chooseAnother')} variant='secondary' onPress={() => choose('library')} />
        <Button title={t('scan.manual')} variant='secondary' onPress={manual} />
      </Card>
    );
  } else if (step.name === 'error') {
    const known = ['QUOTA_EXHAUSTED', 'RATE_LIMITED', 'NETWORK', 'TIMEOUT', 'NO_SERVER'].includes(step.code);
    // Quota / rate limits: never offer an immediate retry, which would only burn more quota.
    const noRetry = step.code === 'QUOTA_EXHAUSTED' || step.code === 'RATE_LIMITED' || step.code === 'NO_SERVER';
    body = (
      <Card style={[styles.gap, styles.center]}>
        <Mascot size={96} mood='wow' style={styles.mid} />
        <Text style={[typography.heading, text]}>{t('err.title')}</Text>
        <Text style={[typography.body, text]}>{known ? t(`err.${step.code}` as 'err.NETWORK') : t('err.generic')}</Text>
        <Button title={t('scan.manual')} onPress={manual} />
        {!noRetry && <Button title={t('err.retry')} icon='refresh' variant='secondary' onPress={() => (step.source === 'voice' ? analyzeVoice(voiceText.current) : analyze())} />}
      </Card>
    );
  } else if (step.name === 'questions' && queue[qIndex]) {
    const q = queue[qIndex];
    const totals = totalNutrients(ingredients, fraction);
    body = (
      <>
        {photo && <PhotoTags uri={photo.uri} ingredients={ingredients} />}
        <QuestionCard
          key={qIndex}
          question={q}
          index={qIndex}
          total={queue.length}
          itemName={lang === 'ar' ? analysis?.items.find((i) => i.nameEn === q.itemNameEn)?.nameAr ?? q.itemNameEn : q.itemNameEn}
          onAnswer={answer}
          onSkip={() => advance(qIndex + 1)}
        />
        <Card style={styles.gap}>
          <Text style={[typography.caption, text]}>{t('review.estimate')}</Text>
          <Text style={[typography.heading, text]}>
            ≈ {Math.round(totals.calories)} {t('review.kcal')}
          </Text>
          <MacroPills totals={totals} />
        </Card>
      </>
    );
  } else if (step.name === 'review') {
    body = (
      <>
      {photo && <PhotoTags uri={photo.uri} ingredients={ingredients} />}
      <ReviewStep
        name={mealName}
        onName={setMealName}
        ingredients={ingredients}
        fraction={fraction}
        usdaOffline={usdaOffline}
        saving={saving}
        saveError={saveError}
        onChange={(next) => setIngredients((l) => l.map((i) => (i.id === next.id ? next : i)))}
        onRemove={(id) => setIngredients((l) => l.filter((i) => i.id !== id))}
        onChangeFood={(id) => setPicker({ mode: 'replace', id })}
        onAdd={() => setPicker({ mode: 'add' })}
        onSave={save}
      />
      </>
    );
  }

  return (
    <Screen>
      {header}
      {body}
    </Screen>
  );
}

export default function ScanScreen() {
  return (
    <ScanLangProvider>
      <ScanFlow />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm },
  headerTitle: { flex: 1 },
  chip: { minWidth: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, paddingHorizontal: 12 },
  chipText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  fillImg: { width: '100%', height: '100%' },
  hero: { alignItems: 'center', justifyContent: 'center' },
  gap: { gap: spacing.md },
  center: { alignItems: 'stretch' },
  mid: { alignSelf: 'center' },
  consentRow: { alignItems: 'center', gap: spacing.md },
  split: { gap: spacing.md },
  flex: { flex: 1 },
});
