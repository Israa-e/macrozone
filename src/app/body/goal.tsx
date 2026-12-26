import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { BodyModel, shapeFrom } from '@/body/avatar';
import { goalValues } from '@/body/goal';
import {
  MEASURE_KEYS,
  MEASURE_LIMITS,
  MeasureKey,
  MeasureValues,
  snapshotAt,
  toDay,
  validateMeasureText,
} from '@/body/measurements';
import { LengthUnit, convertTyped, limitText } from '@/body/units';
import { ViewerBody } from '@/body/viewerProtocol';
import { useMeasure } from '@/hooks/useMeasure';
import AvatarViewport, { AvatarControls, useCamera, useSmoothShape } from '@/components/body/AvatarViewport';
import AvatarStage from '@/components/body/AvatarStage';
import { useViewerCamera } from '@/components/body/useViewerCamera';
import { goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import Field from '@/components/Field';
import Choice from '@/components/health/Choice';
import LoadingView from '@/components/LoadingView';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useBody } from '@/hooks/useBody';
import { useGoal } from '@/hooks/useGoal';
import { measureName } from '@/i18n/body';
import { clearGoal, saveGoal } from '@/storage/goal';
import { colors, spacing, typography } from '@/styles/global';

type Mode = 'current' | 'goal' | 'side';
const LRM = '‎';
const ERR = { required: 'err.required', number: 'err.number', positive: 'err.positive', range: 'err.range' } as const;

function Body() {
  const { lang, tb, rtl, row, text, int } = useScanLang();
  const { records, profile, status, retry } = useBody();
  const { goal, damaged, loaded, reload } = useGoal();
  const m = useMeasure();
  const { length } = m;
  const cam3 = useViewerCamera();
  const cam2 = useCamera();
  const [failed, setFailed] = useState(false);
  const [modelPick, setModelPick] = useState<BodyModel | null>(null);
  const [mode, setMode] = useState<Mode>('side');
  const [edits, setEdits] = useState<Partial<Record<MeasureKey, string>> | null>(null);
  const [errors, setErrors] = useState<Partial<Record<MeasureKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // the form shows the saved goal until the user edits it
  const goalTexts = useMemo<Partial<Record<MeasureKey, string>>>(
    () => (goal ? Object.fromEntries(MEASURE_KEYS.filter((k) => goal.values[k] !== undefined).map((k) => [k, m.len(goal.values[k] as number)])) : {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goal, length, m.lengthLabel, lang],
  );
  // switching cm <-> in keeps what the user already typed (converted), instead of reading it in the wrong unit
  const typedUnit = useRef<LengthUnit>(length);
  useEffect(() => {
    if (typedUnit.current === length) return;
    const from = typedUnit.current;
    typedUnit.current = length;
    setEdits((p) => (p ? Object.fromEntries(Object.entries(p).map(([k, v]) => [k, convertTyped(v ?? '', from, length)])) : p));
  }, [length]);
  const texts = edits ?? goalTexts;

  const model: BodyModel = modelPick ?? (profile?.sex === 'male' ? 'male' : 'female');
  const heightCm = profile?.heightCm ?? null;
  const currentValues = useMemo<MeasureValues>(() => {
    const snap = snapshotAt(records, toDay(new Date()));
    const v: MeasureValues = {};
    for (const k of MEASURE_KEYS) if (snap[k]) v[k] = snap[k]?.value;
    return v;
  }, [records]);
  const savedGoal = goal?.values;
  const goalShapeValues = useMemo(() => (savedGoal ? goalValues(currentValues, savedGoal) : null), [currentValues, savedGoal]);

  const currentShape = useMemo(() => shapeFrom(model, currentValues, heightCm), [model, currentValues, heightCm]);
  const goalShape = useMemo(() => (goalShapeValues ? shapeFrom(model, goalShapeValues, heightCm) : null), [model, goalShapeValues, heightCm]);

  const hasGoal = !!goalShape;
  const effective: Mode = hasGoal ? mode : 'current';
  const bodies = useMemo<ViewerBody[]>(() => {
    const cur: ViewerBody = { shape: currentShape, tone: 'neutral' };
    const gl: ViewerBody | null = goalShape ? { shape: goalShape, tone: 'goal' } : null;
    if (effective === 'goal' && gl) return [gl];
    if (effective === 'side' && gl) return [cur, gl];
    return [cur];
  }, [currentShape, goalShape, effective]);
  const layout = bodies.length > 1 ? 'side' : 'single';

  // 2D fallback (same bodies, same labels)
  const smoothCur = useSmoothShape(currentShape);
  const smoothGoal = useSmoothShape(goalShape ?? currentShape);
  const flat = bodies.length > 1
    ? [{ shape: smoothCur, label: tb('goal.current'), tone: 'fixed' as const }, { shape: smoothGoal, label: tb('goal.goal'), tone: 'measured' as const }]
    : [{ shape: effective === 'goal' ? smoothGoal : smoothCur, label: effective === 'goal' ? tb('goal.goal') : tb('goal.current'), tone: effective === 'goal' ? ('measured' as const) : ('fixed' as const) }];

  const animate = () => {
    if (!hasGoal) return;
    clearTimeout(timer.current);
    setMode('current');
    timer.current = setTimeout(() => setMode('goal'), 900);
  };

  const onFail = useCallback(() => setFailed(true), []);

  const onSave = async () => {
    const values: MeasureValues = {};
    const errs: Partial<Record<MeasureKey, string>> = {};
    for (const k of MEASURE_KEYS) {
      const t = texts[k]?.trim();
      if (!t) continue;
      const r = validateMeasureText(k, t, length);
      // A field left as shown keeps its exact stored cm: converting the shown inches back would drift it.
      const original = goal?.values[k];
      if (r.ok) values[k] = original !== undefined && t === goalTexts[k] ? original : r.value;
      else errs[k] = tb(ERR[r.error], { min: int(Number(limitText(MEASURE_LIMITS[k].min, length))), max: int(Number(limitText(MEASURE_LIMITS[k].max, length))), unit: m.lengthLabel });
    }
    setErrors(errs);
    setSaved(false);
    if (Object.keys(errs).length) return setFormError(tb('err.fixFirst'));
    if (Object.keys(values).length === 0) return setFormError(tb('goal.empty'));
    const res = await saveGoal(values);
    if (!res.ok) return setFormError(tb('err.save'));
    setFormError(null);
    setSaved(true);
    await reload();
    setEdits(null);
    setMode('side');
  };

  const onClear = async () => {
    await clearGoal();
    setEdits({});
    setErrors({});
    setSaved(false);
    setFormError(null);
    await reload();
  };

  if (status === 'loading' || !loaded) return <Screen><LoadingView /></Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={tb('err.load')} message='' actionLabel={tb('err.retry')} onAction={retry} />
      </Screen>
    );
  }

  const cam = failed ? cam2 : cam3;
  const diffRows = hasGoal && goalShapeValues ? MEASURE_KEYS.filter((k) => savedGoal?.[k] !== undefined) : [];
  const stageHeight = layout === 'side' ? 380 : 420;

  return (
    <Screen>
      <ScreenHeader title={tb('goal.title')} subtitle={tb('goal.subtitle')} rtl={rtl} onBack={goBack} backLabel={tb('back')} />

      <Choice
        options={[{ value: 'female', label: tb('av.modelFemale') }, { value: 'male', label: tb('av.modelMale') }]}
        value={model}
        onChange={setModelPick}
        label={tb('av.modelLabel')}
      />
      {hasGoal && (
        <Choice
          options={[{ value: 'current', label: tb('goal.current') }, { value: 'goal', label: tb('goal.goal') }, { value: 'side', label: tb('goal.sideBySide') }]}
          value={mode}
          onChange={(m) => { clearTimeout(timer.current); setMode(m); }}
          label={tb('goal.modeLabel')}
        />
      )}

      {records.length === 0 && (
        <Card style={styles.card}>
          <Text style={[typography.body, text]}>{tb('av.empty')}</Text>
          <Button title={tb('av.addMeasurements')} icon='add' variant='secondary' onPress={() => router.push('/body/session')} />
        </Card>
      )}

      <AvatarStage
        bodies={bodies}
        layout={layout}
        cam={cam3}
        height={stageHeight}
        detail={layout === 'side' ? 'low' : 'high'}
        onFail={onFail}
        failed={failed}
        fallback={<AvatarViewport shapes={flat} cam={cam2} detail={flat.length > 1 ? 'low' : 'high'} height={stageHeight} />}
      />
      {!failed && layout === 'side' && (
        <View style={[styles.labels, row]}>
          <Text style={[typography.label, styles.flex, styles.center]}>{tb('goal.current')}</Text>
          <Text style={[typography.label, styles.flex, styles.center]}>{tb('goal.goal')}</Text>
        </View>
      )}
      {!failed && layout === 'single' && <Text style={[typography.label, styles.center]}>{effective === 'goal' ? tb('goal.goal') : tb('goal.current')}</Text>}
      {failed && <Text style={[typography.caption, text]}>{tb('goal.fallbackNote')}</Text>}
      <Text style={[typography.caption, text]}>{tb('av.hint')}</Text>
      {!failed && <Text style={[typography.caption, text]}>{tb('goal.dragNote')}</Text>}
      <AvatarControls cam={cam} />
      {hasGoal && <Button title={tb('goal.animate')} icon='play' variant='secondary' onPress={animate} />}

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('goal.editTitle')}</Text>
        <Text style={[typography.caption, text]}>{tb('goal.editHelp')}</Text>
        {damaged && <Text style={[typography.caption, text, { color: colors.alert }]}>{tb('goal.damaged')}</Text>}
        {!hasGoal && !damaged && <Text style={[typography.caption, text]}>{tb('goal.none')}</Text>}
        {MEASURE_KEYS.map((k) => (
          <Field
            key={k}
            label={`${measureName(lang, k)} (${m.lengthLabel})`}
            value={texts[k] ?? ''}
            onChangeText={(v) => { setEdits((p) => ({ ...(p ?? goalTexts), [k]: v })); setSaved(false); }}
            keyboardType='decimal-pad'
            placeholder={currentValues[k] !== undefined ? tb('goal.currentHint', { v: m.lenU(currentValues[k]!) }) : tb('goal.currentNone')}
            error={errors[k]}
          />
        ))}
        {formError && <Text style={[typography.caption, { color: colors.alert }]} accessibilityLiveRegion='polite'>{formError}</Text>}
        {saved && <Text style={[typography.caption, { color: colors.primary }]} accessibilityLiveRegion='polite'>{tb('goal.saved')}</Text>}
        <Button title={tb('goal.save')} icon='checkmark' onPress={onSave} />
        {(hasGoal || damaged) && <Button title={tb('goal.clear')} icon='trash-outline' variant='secondary' onPress={onClear} />}
      </Card>

      {hasGoal && diffRows.length > 0 && (
        <Card style={styles.card}>
          <Text style={[typography.heading, text]}>{tb('goal.diffTitle')}</Text>
          {diffRows.map((k) => {
            const cur = currentValues[k];
            const g = savedGoal![k]!;
            return (
              <View key={k} style={[styles.line, row]}>
                <Text style={[typography.body, styles.flex, text]}>{measureName(lang, k)}</Text>
                <Text style={typography.body}>
                  {cur === undefined ? tb('goal.noCurrent') : `${LRM}${m.len(cur)}`} → {LRM}{m.lenU(g)}
                </Text>
              </View>
            );
          })}
        </Card>
      )}

      <Text style={[typography.caption, text]}>{tb('goal.estimate')}</Text>
      <Text style={[typography.caption, text]}>{profile ? tb('av.heightProfile', { n: currentShape.heightCm }) : tb('av.heightDefault')}</Text>
      <Text style={[typography.caption, text]}>{tb('av.weightNote')}</Text>
    </Screen>
  );
}

export default function GoalScreen() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  labels: { gap: spacing.sm },
  line: { alignItems: 'center', gap: spacing.md },
});
