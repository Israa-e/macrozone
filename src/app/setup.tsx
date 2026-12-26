import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Mascot from '@/components/art/Mascot';
import GradientBg from '@/components/GradientBg';
import Choice from '@/components/health/Choice';
import PressableScale from '@/components/PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { ACTIVITIES, Activity, GOAL_TYPES, GoalType, LIMITS, SEXES, Sex, planCalories, suggestMacros } from '@/health/calc';
import { HeightMode, heightLimitsFtIn, parseWhole, readHeight, readWeight, weightLimitsLb } from '@/health/entry';
import { useSetup } from '@/hooks/useSetup';
import { useMeasure } from '@/hooks/useMeasure';
import { fromKg } from '@/body/units';
import { saveProfileInput } from '@/storage/health';
import { fontFamilyFor } from '@/styles/fonts';
import { art, colors, radius, shadow, spacing, typography } from '@/styles/global';

const STEPS = 6; // Welcome, sex, age, height + weight, activity, goal (+ optional target weight); then the plan
const LAST = STEPS; // index of the plan screen
const LRM = '‎';

const GOAL_ICON = { lose: 'trending-down', maintain: 'arrow-forward', gain: 'trending-up' } as const;
const MACRO_TINT = {
  protein: { bg: colors.secondarySoft, fg: colors.secondaryText },
  carbs: { bg: colors.accentSoft, fg: colors.accentText },
  fat: { bg: colors.lavenderSoft, fg: colors.lavenderText },
} as const;

/** First-time questions shown once after signing in (or choosing guest): a few steps, then the daily plan. */
export default function SetupScreen() {
  const { ta, th, rtl, row, text, int, fixed, unit } = useScanLang();
  const { finish } = useSetup();
  const m = useMeasure();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();

  const [step, setStep] = useState(0);
  const [sex, setSex] = useState<Sex | null>(null);
  const [age, setAge] = useState('');
  const [cmText, setCmText] = useState('');
  const [ftText, setFtText] = useState('');
  const [inText, setInText] = useState('');
  const [weightText, setWeightText] = useState('');
  const [activity, setActivity] = useState<Activity>('light');
  const [goal, setGoal] = useState<GoalType>('maintain');
  const [targetText, setTargetText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const submitting = useRef(false);

  // The one measurement system chosen in Settings decides how height and weight are typed (imperial = ft + in and lb).
  const mode: HeightMode = m.length === 'in' ? 'ftin' : 'cm';
  const wUnit = m.weight;

  // ---- what was typed, read in centimetres and kilograms
  const ageN = parseWhole(age);
  const ageError = age.trim() === '' ? null : Number.isNaN(ageN) ? th('err.required') : ageN < LIMITS.age.min ? th('err.underage') : ageN > LIMITS.age.max ? th('err.age', { min: int(LIMITS.age.min), max: int(LIMITS.age.max) }) : null;
  const ageOk = !Number.isNaN(ageN) && ageN >= LIMITS.age.min && ageN <= LIMITS.age.max;

  const height = readHeight(mode, cmText, ftText, inText);
  const weight = readWeight(wUnit, weightText);
  const heightTyped = mode === 'cm' ? cmText.trim() !== '' : ftText.trim() !== '' || inText.trim() !== '';
  const heightErrorKey = 'error' in height && heightTyped ? height.error : null;
  const weightErrorKey = 'error' in weight && weightText.trim() !== '' ? weight.error : null;
  const heightOk = 'cm' in height;
  const weightOk = 'kg' in weight;
  const cm = 'cm' in height ? Math.round(height.cm * 10) / 10 : NaN;
  const kg = 'kg' in weight ? Math.round(weight.kg * 100) / 100 : NaN; // two decimals, so a weight typed in lb is not nudged

  const ftinLimits = heightLimitsFtIn();
  const lbLimits = weightLimitsLb();
  const heightRange =
    mode === 'cm'
      ? `${LRM}${int(LIMITS.heightCm.min)}–${int(LIMITS.heightCm.max)} ${unit('cm')}`
      : `${LRM}${ftinLimits.min.ft} ${unit('ft')} ${ftinLimits.min.inch} ${unit('in')} – ${ftinLimits.max.ft} ${unit('ft')} ${ftinLimits.max.inch} ${unit('in')}`;
  const weightRange = wUnit === 'kg' ? `${LRM}${int(LIMITS.weightKg.min)}–${int(LIMITS.weightKg.max)} ${unit('kg')}` : `${LRM}${int(lbLimits.min)}–${int(lbLimits.max)} ${unit('lb')}`;
  const heightError = heightErrorKey === 'inches' ? `${ta('setup.errInches')} ${ta('setup.errHeight', { range: heightRange })}` : heightErrorKey ? ta('setup.errHeight', { range: heightRange }) : null;
  const weightError = weightErrorKey ? ta('setup.errWeight', { range: weightRange }) : null;

  // ---- target weight (optional, same weight unit)
  const targetTyped = targetText.trim() !== '';
  const target = goal !== 'maintain' && targetTyped ? readWeight(wUnit, targetText) : null;
  let targetError: string | null = null;
  if (target && 'error' in target) targetError = ta('setup.errWeight', { range: weightRange });
  else if (target && weightOk && goal === 'lose' && target.kg >= weight.kg) targetError = th('err.targetLose');
  else if (target && weightOk && goal === 'gain' && target.kg <= weight.kg) targetError = th('err.targetGain');
  const targetHint = ta('setup.targetHint');

  const bodyReady = sex !== null && ageOk && heightOk && weightOk;
  const plan = bodyReady ? planCalories({ sex: sex as Sex, age: ageN, heightCm: cm, weightKg: kg }, activity, goal) : null;
  const macros = plan ? suggestMacros(plan.target, goal) : null;

  const canNext = [true, sex !== null, ageOk, heightOk && weightOk, true, !targetError, !!plan][step];

  const goBack = () => {
    Keyboard.dismiss();
    setSaveFailed(false);
    setStep((s) => Math.max(0, s - 1));
  };
  useEffect(() => {
    // The phone's back button goes one question back instead of leaving the app; on the first screen it behaves as usual.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 0) return false;
      Keyboard.dismiss();
      setSaveFailed(false);
      setStep(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  const save = async () => {
    if (submitting.current || !plan || sex === null) return;
    submitting.current = true;
    setSaving(true);
    setSaveFailed(false);
    const r = await saveProfileInput({
      sex,
      age: ageN,
      heightCm: cm,
      weightKg: kg,
      activity,
      goal,
      calorieMode: 'auto',
      macroMode: 'auto',
      ...(target && 'kg' in target && !targetError && { targetWeightKg: Math.round(target.kg * 100) / 100 }),
    });
    submitting.current = false;
    setSaving(false);
    if (!r.ok) {
      setSaveFailed(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    finish(); // the root layout sees it and opens the app
  };

  const next = () => {
    if (!canNext || saving) return;
    Keyboard.dismiss();
    Haptics.selectionAsync().catch(() => {});
    if (step === LAST) save();
    else setStep(step + 1);
  };

  const skipTarget = () => {
    setTargetText('');
    setStep(LAST);
  };

  // ---- copy for each step
  const copy: { title: string; body: string }[] = [
    { title: ta('setup.welcome.title'), body: ta('setup.welcome.body') },
    { title: ta('setup.sex.title'), body: ta('setup.sex.body') },
    { title: ta('setup.age.title'), body: ta('setup.age.body') },
    { title: ta('setup.hw.title'), body: heightError || weightError ? ta('setup.hw.check') : ta('setup.hw.body') },
    { title: ta('setup.activity.title'), body: ta('setup.activity.body') },
    { title: ta('setup.goal.title'), body: ta('setup.goal.body') },
    { title: ta('setup.result.title'), body: ta('setup.result.body') },
  ];
  const ctaLabel = step === 0 ? ta('setup.go') : step === STEPS - 1 ? ta('setup.finish') : step === LAST ? ta('setup.start') : ta('auth.next');
  const ctaIcon = step === STEPS - 1 || step === LAST ? 'checkmark' : rtl ? 'arrow-back' : 'arrow-forward';

  // Weekly pace each goal would use, computed from the person's own numbers (never invented).
  const goalNote = (g: GoalType): string | undefined => {
    if (g === 'maintain') return th('goal.steady');
    if (!bodyReady) return undefined;
    const alt = planCalories({ sex: sex as Sex, age: ageN, heightCm: cm, weightKg: kg }, activity, g);
    return alt.status === 'not_recommended' ? undefined : th('goal.perWeek', { n: `${LRM}${g === 'gain' ? '+' : '-'}${fixed(Math.abs(fromKg(alt.weeklyKg, m.weight)), 1)}`, unit: m.weightLabel });
  };

  const typing = keyboard > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Android draws edge-to-edge, so the keyboard would cover the button: pad the screen by its height instead. */}
      <View style={[styles.flex, { paddingBottom: typing ? keyboard : Math.max(insets.bottom, spacing.lg) }]}>
        <View style={[styles.header, row]}>
          {step > 0 ? (
            <PressableScale accessibilityRole='button' accessibilityLabel={th('common.back')} onPress={goBack} style={[styles.circle, shadow]}>
              <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={22} color={colors.text} />
            </PressableScale>
          ) : (
            <View style={styles.circle} />
          )}
          <View style={styles.pill}>
            <Text style={styles.pillText}>{step === LAST ? ta('setup.plan') : ta('setup.step', { n: step + 1, total: STEPS })}</Text>
          </View>
        </View>

        <ProgressBar step={Math.min(step + 1, STEPS)} label={ta('setup.step', { n: Math.min(step + 1, STEPS), total: STEPS })} rtl={rtl} />

        <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps='handled' showsVerticalScrollIndicator={false}>
          {step === 0 ? (
            <View style={styles.welcome}>
              <Mascot size={typing ? 120 : 200} mood='wink' float />
              <Text style={[styles.welcomeTitle]}>{copy[0].title}</Text>
              <Text style={[styles.welcomeBody]}>{copy[0].body}</Text>
            </View>
          ) : (
            <>
              <View style={[styles.titleRow, row]}>
                <View style={styles.flex}>
                  <Text style={[styles.title, text]}>{copy[step].title}</Text>
                  <Text style={[styles.subtitle, text, (heightError || weightError) && step === 3 && { color: colors.alert }]}>{copy[step].body}</Text>
                </View>
                <Mascot size={typing ? 56 : 76} prop={step === 3 ? 'tape' : 'none'} mood={step === 6 ? 'wow' : 'happy'} float />
              </View>

              {step === 1 && (
                <Card>
                  <Choice
                    layout='tiles'
                    label={ta('setup.sex.title')}
                    options={SEXES.map((s) => ({ value: s, label: th(`sex.${s}` as 'sex.female'), icon: s === 'female' ? 'female' : 'male' }))}
                    value={sex}
                    onChange={(v) => {
                      Haptics.selectionAsync().catch(() => {});
                      setSex(v);
                    }}
                  />
                </Card>
              )}

              {step === 2 && (
                <Card>
                  <View style={[styles.stepper, row]}>
                    <RoundButton icon='remove' label={ta('setup.age.less')} onPress={() => setAge(String(Math.max(LIMITS.age.min, (ageOk ? ageN : 30) - 1)))} />
                    <View style={styles.flex}>
                      <NumberBox value={age} onChangeText={(v) => setAge(v.replace(/[^\d٠-٩۰-۹]/g, ''))} suffix={th('profile.years')} label={th('profile.age')} error={!!ageError} placeholder='25' maxLength={3} keyboard='number-pad' autoFocus onSubmit={next} />
                    </View>
                    <RoundButton icon='add' label={ta('setup.age.more')} onPress={() => setAge(String(Math.min(LIMITS.age.max, (ageOk ? ageN : 29) + 1)))} />
                  </View>
                  {!!ageError && <ErrorBox message={ageError} />}
                </Card>
              )}

              {step === 3 && (
                <>
                  <Card error={!!heightError}>
                    <Text style={[styles.cardTitle, text]}>{ta('setup.height')}</Text>
                    {mode === 'cm' ? (
                      <NumberBox value={cmText} onChangeText={setCmText} suffix={unit('cm')} label={ta('setup.height')} error={!!heightError} placeholder={`${int(LIMITS.heightCm.min)} – ${int(LIMITS.heightCm.max)}`} maxLength={6} keyboard='decimal-pad' />
                    ) : (
                      <View style={[styles.two, row]}>
                        <View style={styles.flex}>
                          <NumberBox value={ftText} onChangeText={setFtText} suffix={unit('ft')} label={unit('ft')} error={!!heightError && heightErrorKey !== 'inches'} placeholder='5' maxLength={1} keyboard='number-pad' />
                        </View>
                        <View style={styles.flex}>
                          <NumberBox value={inText} onChangeText={setInText} suffix={unit('in')} label={unit('in')} error={heightErrorKey === 'inches'} placeholder='7' maxLength={4} keyboard='decimal-pad' />
                        </View>
                      </View>
                    )}
                    {!!heightError && <ErrorBox message={heightError} />}
                  </Card>

                  <Card error={!!weightError}>
                    <Text style={[styles.cardTitle, text]}>{ta('setup.weight')}</Text>
                    <NumberBox value={weightText} onChangeText={setWeightText} suffix={m.weightLabel} label={ta('setup.weight')} error={!!weightError} placeholder={wUnit === 'kg' ? `${int(LIMITS.weightKg.min)} – ${int(LIMITS.weightKg.max)}` : `${int(lbLimits.min)} – ${int(lbLimits.max)}`} maxLength={6} keyboard='decimal-pad' onSubmit={next} />
                    {!!weightError && <ErrorBox message={weightError} />}
                  </Card>
                </>
              )}

              {step === 4 && (
                <Card>
                  <Choice
                    layout='stack'
                    label={ta('setup.activity.title')}
                    options={ACTIVITIES.map((a) => ({ value: a, label: th(`activity.${a}` as 'activity.light'), sub: th(`activity.${a}.d` as 'activity.light.d') }))}
                    value={activity}
                    onChange={setActivity}
                  />
                </Card>
              )}

              {step === 5 && (
                <>
                  <Card>
                    <Choice
                      layout='tiles'
                      label={ta('setup.goal.title')}
                      options={GOAL_TYPES.map((g) => ({ value: g, label: th(`goal.${g}` as 'goal.lose'), icon: GOAL_ICON[g], sub: goalNote(g) }))}
                      value={goal}
                      onChange={setGoal}
                    />
                  </Card>
                  {goal !== 'maintain' && (
                    <Card error={!!targetError}>
                      <View style={[styles.cardHead, row]}>
                        <View style={[styles.cardHeadLeft, row]}>
                          <Text style={[styles.cardTitle, text]}>{ta('setup.target')}</Text>
                          <View style={styles.optional}>
                            <Text style={styles.optionalText}>{ta('setup.optional')}</Text>
                          </View>
                        </View>
                      </View>
                      <NumberBox value={targetText} onChangeText={setTargetText} suffix={m.weightLabel} label={ta('setup.target')} error={!!targetError} placeholder={weightOk ? m.wtTrim(kg) : ''} maxLength={6} keyboard='decimal-pad' onSubmit={next} />
                      {targetError ? <ErrorBox message={targetError} /> : <Text style={[styles.hint, text]}>{targetHint}</Text>}
                      <Pressable accessibilityRole='button' onPress={skipTarget} hitSlop={8} style={styles.skip}>
                        <Text style={styles.skipText}>{ta('setup.skipTarget')}</Text>
                      </Pressable>
                    </Card>
                  )}
                </>
              )}

              {step === LAST && plan && macros && (
                <>
                  <View style={styles.hero} accessible accessibilityLabel={`${th('profile.dailyTarget')}: ${plan.target} ${th('common.kcal')}`}>
                    <GradientBg from={colors.primaryDark} to={colors.primary} bubbles={[[92, 6, 28, art.teal, 0.22], [6, 104, 24, art.yellow, 0.12]]} />
                    <Text style={[styles.heroLabel, text]}>{th('profile.dailyTarget')}</Text>
                    <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                      {int(plan.target)} {th('common.kcal')}
                    </Text>
                    {goal !== 'maintain' && plan.status !== 'not_recommended' && <Text style={[styles.heroNote, text]}>{th('calc.rate', { n: fixed(Math.abs(fromKg(plan.weeklyKg, m.weight)), 2), unit: m.weightLabel })}</Text>}
                  </View>
                  <View style={[styles.three, row]}>
                    {(['protein', 'carbs', 'fat'] as const).map((k) => (
                      <View key={k} style={[styles.macro, { backgroundColor: MACRO_TINT[k].bg }]}>
                        <Text style={[styles.macroValue, { color: MACRO_TINT[k].fg }]}>{`${int(macros[k])} ${ta('common.g')}`}</Text>
                        <Text style={[typography.caption, { color: MACRO_TINT[k].fg, fontWeight: '700' }]}>{th(`targets.${k}` as 'targets.protein')}</Text>
                      </View>
                    ))}
                  </View>
                  <Card>
                    <View style={[styles.stat, row]}>
                      <Text style={[typography.body, styles.flex, text]}>{th('calc.bmr')}</Text>
                      <Text style={styles.statValue}>{th('calc.perDay', { n: int(plan.bmr) })}</Text>
                    </View>
                    <View style={[styles.stat, row]}>
                      <Text style={[typography.body, styles.flex, text]}>{th('calc.maintenance')}</Text>
                      <Text style={styles.statValue}>{th('calc.perDay', { n: int(plan.maintenance) })}</Text>
                    </View>
                    {plan.reason && <Text style={[typography.caption, text]}>{th(`plan.${plan.reason}` as 'plan.floor_applied')}</Text>}
                    <Text style={[typography.caption, text]}>{ta('setup.disclaimer')}</Text>
                  </Card>
                  {saveFailed && <Text style={[styles.errorText, text]}>{th('profile.saveFailed')}</Text>}
                </>
              )}
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {!typing && (
            <View style={[styles.privacy, row]}>
              <Ionicons name='lock-closed-outline' size={14} color={colors.textSecondary} />
              <Text style={styles.privacyText}>{ta('setup.privacy')}</Text>
            </View>
          )}
          <PressableScale
            accessibilityRole='button'
            accessibilityLabel={ctaLabel}
            accessibilityState={{ disabled: !canNext || saving, busy: saving }}
            disabled={!canNext || saving}
            onPress={next}
            style={[styles.cta, row, canNext ? [styles.ctaOn, ctaShadow] : styles.ctaOff]}
          >
            <Text style={[styles.ctaText, !canNext && { color: colors.textSecondary }]}>{saving ? '…' : ctaLabel}</Text>
            {canNext && !saving && <Ionicons name={ctaIcon} size={20} color={colors.onPrimary} />}
          </PressableScale>
          {step === 0 && (
            <Pressable accessibilityRole='button' onPress={finish} hitSlop={8} style={styles.later}>
              <Text style={styles.laterText}>{ta('setup.later')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------------------------

const ctaShadow = Platform.select({
  ios: { shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  default: { elevation: 4, shadowColor: colors.primary },
});

/** The height of the on-screen keyboard (0 when hidden). */
function useKeyboardHeight(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}

function Card({ children, error }: { children: ReactNode; error?: boolean }) {
  return <View style={[styles.card, shadow, error && styles.cardError]}>{children}</View>;
}

function ErrorBox({ message }: { message: string }) {
  const { text } = useScanLang();
  return (
    <View style={styles.errorBox} accessibilityRole='alert' accessibilityLiveRegion='polite'>
      <Ionicons name='alert-circle-outline' size={16} color={colors.alert} style={styles.errorIcon} />
      <Text style={[styles.errorMsg, text, styles.flex]}>{message}</Text>
    </View>
  );
}

function ProgressBar({ step, label, rtl }: { step: number; label: string; rtl: boolean }) {
  const p = useSharedValue(step / STEPS);
  useEffect(() => {
    p.set(withTiming(step / STEPS, { duration: 300, easing: Easing.bezier(0.2, 0, 0, 1) }));
  }, [step, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.get() * 100}%` }));
  return (
    <View style={[styles.track, { flexDirection: rtl ? 'row-reverse' : 'row' }]} accessibilityRole='progressbar' accessibilityLabel={label} accessibilityValue={{ min: 0, max: STEPS, now: step }}>
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

/** A big number field with its unit on the side. `flash` briefly highlights the value after a unit switch converted it. */
function NumberBox({
  value,
  onChangeText,
  suffix,
  label,
  placeholder,
  error,
  keyboard,
  maxLength,
  flash = 0,
  autoFocus,
  onSubmit,
}: {
  value: string;
  onChangeText: (v: string) => void;
  suffix: string;
  label: string;
  placeholder?: string;
  error?: boolean;
  keyboard: 'number-pad' | 'decimal-pad';
  maxLength?: number;
  flash?: number;
  autoFocus?: boolean;
  onSubmit?: () => void;
}) {
  const { row, text, rtl } = useScanLang();
  const [focused, setFocused] = useState(false);
  const glow = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    glow.set(1);
    glow.set(withTiming(0, { duration: 700 }));
  }, [flash, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));
  return (
    <View style={[styles.box, row, focused && styles.boxFocused, !!error && styles.boxError]}>
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, styles.glow, glowStyle]} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboard}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmit}
        accessibilityLabel={label}
        cursorColor={colors.primary}
        selectionColor={colors.primaryBright}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.boxInput, text, { fontFamily: fontFamilyFor(rtl, '800') }]}
      />
      <Text style={styles.boxSuffix}>{suffix}</Text>
    </View>
  );
}

/** Segmented pill for choosing a unit. The whole control is 44 high so it is easy to tap. */
function RoundButton({ icon, label, onPress }: { icon: 'add' | 'remove'; label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole='button' accessibilityLabel={label} onPress={onPress} style={styles.round}>
      <Ionicons name={icon} size={24} color={colors.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, minWidth: 0 },
  header: { alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md },
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  pill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  pillText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 8, marginHorizontal: spacing.xl, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
  titleRow: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  title: { fontSize: 28, lineHeight: 38, fontWeight: '800', letterSpacing: -0.25, color: colors.text },
  subtitle: { fontSize: 14, lineHeight: 22, fontWeight: '600', color: colors.textSecondary },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  welcomeTitle: { fontSize: 32, lineHeight: 42, fontWeight: '800', letterSpacing: -0.5, color: colors.text, textAlign: 'center' },
  welcomeBody: { fontSize: 16, lineHeight: 26, fontWeight: '600', color: colors.textSecondary, textAlign: 'center', maxWidth: 320 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20, gap: spacing.md },
  cardError: { borderWidth: 1, borderColor: colors.secondarySoft },
  cardHead: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  cardHeadLeft: { alignItems: 'center', gap: spacing.sm },
  cardTitle: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: colors.text },
  hint: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  two: { gap: spacing.md },
  stepper: { alignItems: 'center', gap: spacing.md },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  box: { minHeight: 58, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: spacing.lg, alignItems: 'center', gap: spacing.sm, overflow: 'hidden' },
  boxFocused: { borderColor: colors.primary },
  boxError: { borderColor: colors.secondary, backgroundColor: colors.secondarySoft },
  glow: { backgroundColor: colors.accentSoft },
  boxInput: { flex: 1, minWidth: 0, fontSize: 22, lineHeight: 30, color: colors.text, paddingVertical: spacing.sm, fontVariant: ['tabular-nums'] },
  boxSuffix: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.textSecondary },
  optional: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.border },
  optionalText: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.textSecondary },
  skip: { alignSelf: 'center', paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  skipText: { fontSize: 14, lineHeight: 22, fontWeight: '700', color: colors.primary },
  errorBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', borderRadius: radius.sm, backgroundColor: colors.secondarySoft, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  errorIcon: { marginTop: 2 },
  errorMsg: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.alert },
  errorText: { color: colors.alert, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  hero: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.xs, overflow: 'hidden', backgroundColor: colors.primary, ...shadow },
  heroLabel: { color: colors.primarySoft, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  heroValue: { color: colors.onPrimary, fontSize: 40, lineHeight: 52, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroNote: { color: colors.primarySoft, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  three: { gap: spacing.sm },
  macro: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.md, gap: 2 },
  macroValue: { fontSize: 18, lineHeight: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stat: { alignItems: 'center', gap: spacing.md },
  statValue: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
  footer: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  privacy: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  privacyText: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.textSecondary },
  cta: { minHeight: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  ctaOn: { backgroundColor: colors.primary },
  ctaOff: { backgroundColor: colors.border },
  ctaText: { color: colors.onPrimary, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  later: { alignSelf: 'center', paddingVertical: spacing.xs, paddingHorizontal: spacing.lg },
  laterText: { fontSize: 15, lineHeight: 22, fontWeight: '700', color: colors.textSecondary },
});
