import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { cmToFeetInches, fromKg, kgFromTyped } from '@/body/units';
import { heightLimitsFtIn, readHeight } from '@/health/entry';
import { useMeasure } from '@/hooks/useMeasure';
import { Keyboard, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Mascot from '@/components/art/Mascot';
import Card from '@/components/Card';
import Field from '@/components/Field';
import GradientBg from '@/components/GradientBg';
import Choice from '@/components/health/Choice';
import LoadingView from '@/components/LoadingView';
import EmptyState from '@/components/EmptyState';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import {
  ACTIVITIES,
  Activity,
  GOAL_TYPES,
  GoalType,
  LIMITS,
  Macros,
  SAFETY,
  SEXES,
  Sex,
  fitCarbs,
  isMacroConsistent,
  macroCalories,
  macroGap,
  planCalories,
  suggestMacros,
  validateBody,
} from '@/health/calc';
import { currentAndPrevious, validateKg } from '@/health/weight';
import { Goals } from '@/storage/goals';
import { HealthSnapshot, ProfileInput, saveProfileInput } from '@/storage/health';
import { useHealth } from '@/hooks/useHealth';
import { art, colors, radius, shadow, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';

type Errors = Partial<Record<'age' | 'weight' | 'height' | 'sex' | 'target' | 'calories' | 'protein' | 'carbs' | 'fat' | 'macros', string>>;

const num = (s: string) => (s.trim() === '' ? NaN : parseNumber(s));

function ProfileForm({ snap, goals }: { snap: HealthSnapshot; goals: Goals | null }) {
  const { th, tb, ta, rtl, row, text, int, fixed, trim, unit } = useScanLang();
  const m = useMeasure();
  const imperial = m.weight === 'lb';
  const existing = snap.profile.status === 'ok' ? snap.profile.profile : null;
  const latestKg = currentAndPrevious(snap.weights).current?.kg;

  const [sex, setSex] = useState<Sex | null>(existing?.sex ?? null);
  const [age, setAge] = useState(existing ? String(existing.age) : '');
  // Fields are typed in the system chosen in Settings; storage stays in kg and cm.
  const showWeight = (kg: number) => trim(fromKg(kg, m.weight), 1);
  const showCm = (cm: number) => trim(cm, 1);
  const initialFtIn = existing ? cmToFeetInches(existing.heightCm, 1) : null;
  const [weight, setWeight] = useState(latestKg !== undefined ? showWeight(latestKg) : '');
  const [height, setHeight] = useState(existing && !imperial ? showCm(existing.heightCm) : '');
  const [ft, setFt] = useState(initialFtIn && imperial ? String(initialFtIn.ft) : '');
  const [inch, setInch] = useState(initialFtIn && imperial ? trim(initialFtIn.inch, 1) : '');
  // What the form started with: a field left as shown keeps the exact stored value instead of a value converted back from rounded text.
  const [initial] = useState(() => ({ weight, height, ft, inch, target: existing?.targetWeightKg !== undefined ? showWeight(existing.targetWeightKg) : '' }));
  const [activity, setActivity] = useState<Activity>(existing?.activity ?? 'light');
  const [goal, setGoal] = useState<GoalType>(existing?.goal ?? 'maintain');
  const [target, setTarget] = useState(existing?.targetWeightKg !== undefined ? showWeight(existing.targetWeightKg) : '');
  const [calMode, setCalMode] = useState(existing?.calorieMode ?? 'auto');
  const [manualCal, setManualCal] = useState(existing?.manualCalories !== undefined ? String(existing.manualCalories) : '');
  const [macroMode, setMacroMode] = useState(existing?.macroMode ?? 'auto');
  const [mp, setMp] = useState(existing?.manualMacros ? String(existing.manualMacros.protein) : '');
  const [mc, setMc] = useState(existing?.manualMacros ? String(existing.manualMacros.carbs) : '');
  const [mf, setMf] = useState(existing?.manualMacros ? String(existing.manualMacros.fat) : '');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const submitting = useRef(false);

  // ---- live calculation (no storage involved: this is only a preview until the user saves)
  const weightKg = latestKg !== undefined && weight === initial.weight ? latestKg : kgFromTyped(num(weight), m.weight);
  const heightRead = imperial ? (existing && ft === initial.ft && inch === initial.inch ? { cm: existing.heightCm } : readHeight('ftin', '', ft, inch)) : null;
  const heightCm = imperial ? (heightRead && 'cm' in heightRead ? heightRead.cm : NaN) : existing && height === initial.height ? existing.heightCm : num(height);
  const targetKg = existing?.targetWeightKg !== undefined && target === initial.target ? existing.targetWeightKg : kgFromTyped(num(target), m.weight);
  const wMin = Math.ceil(fromKg(LIMITS.weightKg.min, m.weight));
  const wMax = Math.floor(fromKg(LIMITS.weightKg.max, m.weight));
  const body = { sex: sex ?? undefined, age: num(age), weightKg, heightCm };
  const bodyOk = sex !== null && Object.keys(validateBody(body)).length === 0 && Number.isInteger(body.age);
  const plan = bodyOk ? planCalories({ sex: sex as Sex, age: body.age, weightKg: body.weightKg, heightCm: body.heightCm }, activity, goal) : null;
  const manualCalValue = num(manualCal);
  const effectiveCalories = calMode === 'manual' ? (Number.isFinite(manualCalValue) ? manualCalValue : null) : (plan?.target ?? null);
  const autoMacros: Macros | null = effectiveCalories ? suggestMacros(effectiveCalories, goal) : null;
  const floor = sex === 'male' ? SAFETY.floorMale : SAFETY.floorFemale;

  const switchCalMode = (m: 'auto' | 'manual') => {
    if (m === 'manual' && manualCal.trim() === '') setManualCal(String(plan?.target ?? goals?.calories ?? ''));
    setCalMode(m);
    setErrors((e) => ({ ...e, calories: undefined, macros: undefined }));
  };
  const switchMacroMode = (m: 'auto' | 'manual') => {
    if (m === 'manual' && mp.trim() === '' && autoMacros) {
      setMp(String(autoMacros.protein));
      setMc(String(autoMacros.carbs));
      setMf(String(autoMacros.fat));
    }
    setMacroMode(m);
    setErrors((e) => ({ ...e, protein: undefined, carbs: undefined, fat: undefined, macros: undefined }));
  };

  const manualMacros: Macros = { protein: num(mp), carbs: num(mc), fat: num(mf) };
  const manualMacrosValid = [manualMacros.protein, manualMacros.carbs, manualMacros.fat].every((n) => Number.isFinite(n) && n >= LIMITS.macroGrams.min && n <= LIMITS.macroGrams.max);

  const clear = (k: keyof Errors) => setErrors((e) => ({ ...e, [k]: undefined }));

  const validate = (): Errors => {
    const e: Errors = {};
    const be = validateBody({ age: body.age, weightKg: body.weightKg, heightCm: body.heightCm });
    if (sex === null) e.sex = th('err.sex');
    if (be.age === 'underage') e.age = th('err.underage');
    else if (be.age || !Number.isInteger(body.age)) e.age = be.age === 'required' ? th('err.required') : th('err.age', { min: LIMITS.age.min, max: LIMITS.age.max });
    if (be.weightKg) e.weight = be.weightKg === 'required' ? th('err.required') : th('err.range', { min: int(wMin), max: int(wMax) });
    if (be.heightCm) {
      if (imperial) {
        const lim = heightLimitsFtIn();
        const bad = heightRead && 'error' in heightRead ? heightRead.error : null;
        const range = `${lim.min.ft} ${unit('ft')} ${lim.min.inch} ${unit('in')} – ${lim.max.ft} ${unit('ft')} ${lim.max.inch} ${unit('in')}`;
        e.height = bad === 'required' ? th('err.required') : bad === 'inches' ? ta('setup.errInches') : ta('setup.errHeight', { range });
      } else {
        e.height = be.heightCm === 'required' ? th('err.required') : th('err.range', { min: int(LIMITS.heightCm.min), max: int(LIMITS.heightCm.max) });
      }
    }
    if (goal !== 'maintain' && target.trim() !== '') {
      const t = targetKg;
      if (validateKg(t) !== null) e.target = th('err.range', { min: int(wMin), max: int(wMax) });
      else if (goal === 'lose' && t >= body.weightKg) e.target = th('err.targetLose');
      else if (goal === 'gain' && t <= body.weightKg) e.target = th('err.targetGain');
    }
    if (calMode === 'manual' && !(manualCalValue >= LIMITS.calories.min && manualCalValue <= LIMITS.calories.max)) {
      e.calories = th('err.range', { min: LIMITS.calories.min, max: LIMITS.calories.max });
    }
    if (macroMode === 'manual') {
      (['protein', 'carbs', 'fat'] as const).forEach((k) => {
        const v = manualMacros[k];
        if (!(v >= LIMITS.macroGrams.min && v <= LIMITS.macroGrams.max)) e[k] = th('err.range', { min: LIMITS.macroGrams.min, max: LIMITS.macroGrams.max });
      });
      if (manualMacrosValid && effectiveCalories && !isMacroConsistent(effectiveCalories, manualMacros)) {
        e.macros = th('err.macroMismatch', { kcal: macroCalories(manualMacros), target: effectiveCalories });
      }
    }
    return e;
  };

  const save = async () => {
    if (submitting.current) return;
    Keyboard.dismiss();
    const e = validate();
    setErrors(e);
    setSaveFailed(false);
    if (Object.keys(e).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    const input: ProfileInput = {
      sex: sex as Sex,
      age: body.age,
      heightCm: body.heightCm,
      weightKg: Math.round(body.weightKg * 100) / 100, // two decimals: 160 lb is kept as 72.57 kg, not nudged to 72.6
      activity,
      goal,
      calorieMode: calMode,
      macroMode,
      ...(goal !== 'maintain' && target.trim() !== '' && { targetWeightKg: Math.round(targetKg * 100) / 100 }),
      ...(calMode === 'manual' && { manualCalories: Math.round(manualCalValue) }),
      ...(macroMode === 'manual' && { manualMacros: { protein: Math.round(manualMacros.protein), carbs: Math.round(manualMacros.carbs), fat: Math.round(manualMacros.fat) } }),
    };
    submitting.current = true;
    setSaving(true);
    const r = await saveProfileInput(input);
    submitting.current = false;
    setSaving(false);
    if (!r.ok) {
      setSaveFailed(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  // Short note under each goal tile: the weekly pace the plan would use for it (computed, never invented).
  const goalNote = (g: GoalType): string | undefined => {
    if (g === 'maintain') return th('goal.steady');
    if (!bodyOk) return undefined;
    const alt = planCalories({ sex: sex as Sex, age: body.age, weightKg: body.weightKg, heightCm: body.heightCm }, activity, g);
    return alt.status === 'not_recommended' ? undefined : th('goal.perWeek', { n: `\u200E${g === 'gain' ? '+' : '-'}${fixed(Math.abs(fromKg(alt.weeklyKg, m.weight)), 1)}`, unit: m.weightLabel });
  };

  const planMessage = plan && plan.reason ? th(`plan.${plan.reason}` as 'plan.floor_applied') : null;

  return (
    <Screen>
      <ScreenHeader
        title={th('profile.title')}
        subtitle={th('profile.subtitle')}
        rtl={rtl}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        backLabel={th('common.back')}
      />

      {snap.profile.status === 'invalid' && <Notice tone='alert' text={th('profile.invalid')} />}
      {snap.profile.status === 'future' && <Notice tone='alert' text={th('profile.future')} />}
      <Card tone='teal' style={[styles.banner, row]}>
        <Mascot size={76} float />
        <Text style={[typography.caption, text, styles.flex, { color: colors.text }]}>{th('profile.disclaimer')}</Text>
      </Card>

      <TargetHero calories={effectiveCalories} macros={macroMode === 'manual' ? (manualMacrosValid ? manualMacros : null) : autoMacros} />

      <Section title={th('profile.details')}>
        <Text style={[typography.label, text]}>{th('profile.sex')}</Text>
        <Choice
          label={th('profile.sex')}
          options={SEXES.map((s) => ({ value: s, label: th(`sex.${s}` as 'sex.female') }))}
          value={sex}
          onChange={(v) => {
            setSex(v);
            clear('sex');
          }}
        />
        {!!errors.sex && <Text style={[styles.error, text]}>{errors.sex}</Text>}
        <Field label={th('profile.age')} suffix={th('profile.years')} keyboardType='number-pad' value={age} onChangeText={(v) => { setAge(v); clear('age'); }} error={errors.age} />
        {imperial ? (
          <>
            <Field label={th('profile.weight')} suffix={m.weightLabel} keyboardType='decimal-pad' value={weight} onChangeText={(v) => { setWeight(v); clear('weight'); }} error={errors.weight} />
            <View style={[styles.two, row]}>
              <View style={styles.flex}>
                <Field label={`${th('profile.height')} (${unit('ft')})`} suffix={unit('ft')} keyboardType='number-pad' value={ft} onChangeText={(v) => { setFt(v); clear('height'); }} error={errors.height} />
              </View>
              <View style={styles.flex}>
                <Field label={`${th('profile.height')} (${unit('in')})`} suffix={unit('in')} keyboardType='decimal-pad' value={inch} onChangeText={(v) => { setInch(v); clear('height'); }} />
              </View>
            </View>
          </>
        ) : (
          <View style={[styles.two, row]}>
            <View style={styles.flex}>
              <Field label={th('profile.weight')} suffix={m.weightLabel} keyboardType='decimal-pad' value={weight} onChangeText={(v) => { setWeight(v); clear('weight'); }} error={errors.weight} />
            </View>
            <View style={styles.flex}>
              <Field label={th('profile.height')} suffix={m.lengthLabel} keyboardType='decimal-pad' value={height} onChangeText={(v) => { setHeight(v); clear('height'); }} error={errors.height} />
            </View>
          </View>
        )}
        <Text style={[typography.caption, text]}>{th('profile.weightNote')}</Text>
      </Section>

      <Section title={th('profile.activity')}>
        <Choice
          layout='pills'
          label={th('profile.activity')}
          options={ACTIVITIES.map((a) => ({ value: a, label: th(`activity.${a}` as 'activity.light') }))}
          value={activity}
          onChange={setActivity}
        />
        <Text style={[typography.caption, text]}>{th(`activity.${activity}.d` as 'activity.light.d')}</Text>
      </Section>

      <Section title={th('profile.goal')}>
        <Choice
          layout='tiles'
          label={th('profile.goal')}
          options={GOAL_TYPES.map((g) => ({ value: g, label: th(`goal.${g}` as 'goal.lose'), icon: GOAL_ICON[g], sub: goalNote(g) }))}
          value={goal}
          onChange={setGoal}
        />
        {goal !== 'maintain' && (
          <>
            <Field label={th('profile.targetWeight')} suffix={m.weightLabel} keyboardType='decimal-pad' value={target} onChangeText={(v) => { setTarget(v); clear('target'); }} error={errors.target} />
            <Text style={[typography.caption, text]}>{th('profile.targetHint')}</Text>
          </>
        )}
      </Section>

      <Card style={styles.calc}>
        <Text style={[typography.heading, text]}>{th('calc.title')}</Text>
        {plan ? (
          <>
            <Stat label={th('calc.bmr')} hint={th('calc.bmrHint')} value={th('calc.perDay', { n: int(plan.bmr) })} />
            <Stat label={th('calc.maintenance')} hint={th('calc.maintenanceHint')} value={th('calc.perDay', { n: int(plan.maintenance) })} />
            <Stat strong label={th('calc.goal')} hint={goal !== 'maintain' && plan.status !== 'not_recommended' ? th('calc.rate', { n: fixed(Math.abs(fromKg(plan.weeklyKg, m.weight)), 2), unit: m.weightLabel }) : undefined} value={th('calc.perDay', { n: int(plan.target) })} />
            {planMessage && <Notice tone={plan.status === 'not_recommended' ? 'alert' : 'neutral'} text={planMessage} />}
          </>
        ) : (
          <Text style={[typography.body, text]}>{th('calc.needBody')}</Text>
        )}
      </Card>

      <Section title={th('targets.title')}>
        <Text style={[typography.label, text]}>{th('targets.calories')}</Text>
        <Choice options={[{ value: 'auto', label: th('targets.auto') }, { value: 'manual', label: th('targets.manual') }]} value={calMode} onChange={switchCalMode} label={th('targets.calories')} />
        {calMode === 'auto' ? (
          <Text style={[typography.caption, text]}>{th('targets.autoNote')}</Text>
        ) : (
          <>
            <Field label={th('targets.manualCalories')} suffix={th('common.kcal')} keyboardType='number-pad' value={manualCal} onChangeText={(v) => { setManualCal(v); clear('calories'); clear('macros'); }} error={errors.calories} />
            {manualCalValue > 0 && manualCalValue < floor && <Text style={[typography.caption, text, { color: colors.sand }]}>{th('targets.belowFloor', { n: floor })}</Text>}
            <Text style={[typography.caption, text]}>{th('targets.manualNote')}</Text>
          </>
        )}

        <Text style={[typography.label, text, { marginTop: spacing.sm }]}>{th('targets.macros')}</Text>
        <Choice options={[{ value: 'auto', label: th('targets.auto') }, { value: 'manual', label: th('targets.manual') }]} value={macroMode} onChange={switchMacroMode} label={th('targets.macros')} />
        {macroMode === 'auto' ? (
          <>
            <View style={[styles.three, row]}>
              {(['protein', 'carbs', 'fat'] as const).map((k) => (
                <View key={k} style={[styles.tile, { backgroundColor: MACRO_TINT[k].bg }]}>
                  <Text style={[styles.tileValue, { color: MACRO_TINT[k].fg }]}>{autoMacros ? `${int(autoMacros[k])} ${ta('common.g')}` : '—'}</Text>
                  <Text style={[typography.caption, { color: MACRO_TINT[k].fg, fontWeight: '700' }]}>{th(`targets.${k}` as 'targets.protein')}</Text>
                </View>
              ))}
            </View>
            <Text style={[typography.caption, text]}>{th('targets.macroAuto')}</Text>
          </>
        ) : (
          <>
            <View style={[styles.three, row]}>
              <View style={styles.flex}><Field label={th('targets.protein')} suffix={ta('common.g')} keyboardType='number-pad' value={mp} onChangeText={(v) => { setMp(v); clear('protein'); clear('macros'); }} error={errors.protein} /></View>
              <View style={styles.flex}><Field label={th('targets.carbs')} suffix={ta('common.g')} keyboardType='number-pad' value={mc} onChangeText={(v) => { setMc(v); clear('carbs'); clear('macros'); }} error={errors.carbs} /></View>
              <View style={styles.flex}><Field label={th('targets.fat')} suffix={ta('common.g')} keyboardType='number-pad' value={mf} onChangeText={(v) => { setMf(v); clear('fat'); clear('macros'); }} error={errors.fat} /></View>
            </View>
            {manualMacrosValid && effectiveCalories ? (
              <>
                <Text style={[typography.caption, text, !isMacroConsistent(effectiveCalories, manualMacros) && { color: colors.alert }]}>
                  {th('targets.macroSum', { kcal: macroCalories(manualMacros), target: effectiveCalories, gap: `${macroGap(effectiveCalories, manualMacros) >= 0 ? '+' : ''}${macroGap(effectiveCalories, manualMacros)}` })}
                </Text>
                {!isMacroConsistent(effectiveCalories, manualMacros) && (
                  <Button
                    title={th('targets.fit')}
                    variant='secondary'
                    icon='calculator-outline'
                    onPress={() => {
                      setMc(String(fitCarbs(effectiveCalories, manualMacros).carbs));
                      clear('macros');
                    }}
                  />
                )}
              </>
            ) : null}
            {!!errors.macros && <Text style={[styles.error, text]}>{errors.macros}</Text>}
            <Text style={[typography.caption, text]}>{th('targets.macroManual')}</Text>
          </>
        )}
      </Section>

      {!existing && goals && <Notice tone='neutral' text={th('profile.replaceNote', { n: int(goals.calories) })} />}
      {Object.values(errors).some(Boolean) && <Text style={[styles.error, text]}>{th('err.fixErrors')}</Text>}
      {saveFailed && <Text style={[styles.error, text]}>{th('profile.saveFailed')}</Text>}
      <Button title={th('profile.save')} icon='checkmark' onPress={save} loading={saving} />
      <Button title={tb('body.openBody')} variant='secondary' icon='body-outline' onPress={() => router.push('/body')} />
    </Screen>
  );
}

const GOAL_ICON = { lose: 'trending-down', maintain: 'arrow-forward', gain: 'trending-up' } as const;

const MACRO_TINT = {
  protein: { bg: colors.secondarySoft, fg: colors.secondaryText },
  carbs: { bg: colors.accentSoft, fg: colors.accentText },
  fat: { bg: colors.lavenderSoft, fg: colors.lavenderText },
} as const;

/** Dark teal summary of the daily target with the macro split as one stacked bar (a live preview, nothing is saved). */
function TargetHero({ calories, macros }: { calories: number | null; macros: Macros | null }) {
  const { th, ta, row, text, int } = useScanLang();
  const kcal = macros ? [macros.protein * 4, macros.carbs * 4, macros.fat * 9] : [0, 0, 0];
  const total = kcal.reduce((a, b) => a + b, 0);
  const parts = [
    { key: 'protein', color: colors.secondary, g: macros?.protein },
    { key: 'carbs', color: colors.accent, g: macros?.carbs },
    { key: 'fat', color: colors.lavender, g: macros?.fat },
  ] as const;
  return (
    <View style={styles.hero} accessible accessibilityLabel={`${th('profile.dailyTarget')}: ${calories ? int(calories) : '—'} ${th('common.kcal')}`}>
      <GradientBg from={colors.primaryDark} to={colors.primary} bubbles={[[92, 6, 28, art.teal, 0.22], [6, 104, 24, art.yellow, 0.12]]} />
      <View style={[styles.heroTop, row]}>
        <Text style={[styles.heroLabel, text]}>{th('profile.dailyTarget')}</Text>
        <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
          {calories ? int(calories) : '—'} {th('common.kcal')}
        </Text>
      </View>
      <View style={[styles.heroBar, { flexDirection: 'row' }]}>
        {total > 0 ? parts.map((p, i) => <View key={p.key} style={{ flex: kcal[i], backgroundColor: p.color }} />) : null}
      </View>
      <View style={[styles.heroLegend, row]}>
        {parts.map((p) => (
          <View key={p.key} style={[styles.legendItem, row]}>
            <View style={[styles.legendDot, { backgroundColor: p.color }]} />
            <Text style={styles.legendText} numberOfLines={1}>
              {th(`targets.${p.key}` as 'targets.protein')} {p.g !== undefined ? `${p.g}${ta('common.g')}` : '—'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { text } = useScanLang();
  return (
    <View style={styles.section}>
      <Text style={[typography.heading, text]}>{title}</Text>
      <Card style={styles.card}>{children}</Card>
    </View>
  );
}

function Stat({ label, hint, value, strong }: { label: string; hint?: string; value: string; strong?: boolean }) {
  const { row, text } = useScanLang();
  return (
    <View style={[styles.stat, row, strong && styles.statStrong]}>
      <View style={styles.flex}>
        <Text style={[typography.body, text, strong && { fontWeight: '700' }]}>{label}</Text>
        {hint && <Text style={[typography.caption, text]}>{hint}</Text>}
      </View>
      <Text style={[typography.body, styles.statValue, strong && { color: colors.primary, fontSize: 18 }]}>{value}</Text>
    </View>
  );
}

function Notice({ text: message, tone }: { text: string; tone: 'alert' | 'neutral' }) {
  const { text } = useScanLang();
  return (
    <View style={[styles.notice, tone === 'alert' && styles.noticeAlert]}>
      <Text style={[typography.caption, text, { color: tone === 'alert' ? colors.alert : colors.text }]}>{message}</Text>
    </View>
  );
}

function ProfileLoader() {
  const { snap, goals, status, retry } = useHealth();
  const { th } = useScanLang();
  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error' || !snap) {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={th('common.loadFailed')} message='' actionLabel={th('common.retry')} onAction={retry} />
      </Screen>
    );
  }
  // The form is mounted once the data is loaded, so its fields start from the saved values.
  return <ProfileForm key={snap.profile.status} snap={snap} goals={goals} />;
}

export default function ProfileScreen() {
  return (
    <ScanLangProvider>
      <ProfileLoader />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md, overflow: 'hidden', backgroundColor: colors.primary, ...shadow },
  heroTop: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  heroLabel: { color: colors.primarySoft, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  heroValue: { color: colors.onPrimary, fontSize: 30, lineHeight: 38, fontWeight: '800', fontVariant: ['tabular-nums'], flexShrink: 1 },
  heroBar: { height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' },
  heroLegend: { justifyContent: 'space-between', gap: spacing.sm },
  legendItem: { alignItems: 'center', gap: 6, flexShrink: 1 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.onPrimary, fontSize: 13, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  section: { gap: spacing.sm },
  banner: { alignItems: 'center', gap: spacing.md },
  card: { gap: spacing.md },
  calc: { gap: spacing.md, backgroundColor: colors.surface },
  two: { gap: spacing.md },
  three: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  chip: { minWidth: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, paddingHorizontal: 14 },
  chipText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  error: { color: colors.alert, fontSize: 12 },
  stat: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  statStrong: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.md },
  statValue: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  tile: { flex: 1, alignItems: 'center', backgroundColor: colors.sageLight, borderRadius: radius.md, paddingVertical: spacing.md, gap: 2 },
  tileValue: { fontSize: 18, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] },
  notice: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md },
  noticeAlert: { backgroundColor: colors.alertLight },
});
