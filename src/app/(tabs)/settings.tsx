import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import LoadingView from '@/components/LoadingView';
import ReminderToggle from '@/components/ReminderToggle';
import { TAB_BAR_SPACE } from '@/components/AppTabBar';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import { useGoals } from '@/hooks/useGoals';
import { useHealth } from '@/hooks/useHealth';
import { currentAndPrevious } from '@/health/weight';
import { DEFAULT_GOALS, Goals, resetGoals, saveGoals } from '@/storage/goals';
import { useScanLang } from '@/components/scan/ScanLang';
import Mascot from '@/components/art/Mascot';
import { colors, radius, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';

type Key = keyof Goals;
type Form = Record<Key, string>;
type Errors = Partial<Record<Key, string>>;

const RANGES: Record<Key, { min: number; max: number; label: string }> = {
  calories: { min: 500, max: 10000, label: 'Calories' },
  protein: { min: 1, max: 1000, label: 'Protein' },
  carbs: { min: 1, max: 1000, label: 'Carbs' },
  fat: { min: 1, max: 1000, label: 'Fat' },
};

const toForm = (g: Goals): Form => ({
  calories: String(g.calories),
  protein: String(g.protein),
  carbs: String(g.carbs),
  fat: String(g.fat),
});

function GoalsForm({ initial }: { initial: Goals }) {
  const { ta, row, text } = useScanLang();
  const [form, setForm] = useState<Form>(toForm(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const proteinRef = useRef<FieldInput>(null);
  const carbsRef = useRef<FieldInput>(null);
  const fatRef = useRef<FieldInput>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (key: Key) => (text: string) => {
    setForm((f) => ({ ...f, [key]: text }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSaved(false);
  };

  const validate = (): Errors => {
    const e: Errors = {};
    (Object.keys(RANGES) as Key[]).forEach((k) => {
      const { min, max } = RANGES[k];
      const n = parseNumber(form[k]);
      if (!form[k].trim() || !Number.isFinite(n)) e[k] = ta('set.enterNum');
      else if (n < min || n > max) e[k] = ta('set.between', { min, max });
    });
    return e;
  };

  const flashSaved = () => {
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2000);
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    try {
      const next: Goals = {
        calories: Math.round(parseNumber(form.calories)),
        protein: Math.round(parseNumber(form.protein)),
        carbs: Math.round(parseNumber(form.carbs)),
        fat: Math.round(parseNumber(form.fat)),
      };
      await saveGoals(next);
      setForm(toForm(next));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashSaved();
    } catch {
      Alert.alert(ta('set.wrong'), ta('set.saveFail'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert(ta('set.resetTitle'), ta('set.resetBody'), [
      { text: ta('common.cancel'), style: 'cancel' },
      {
        text: ta('set.resetConfirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await resetGoals();
            setForm(toForm(DEFAULT_GOALS));
            setErrors({});
            flashSaved();
          } catch {
            Alert.alert(ta('set.wrong'), ta('set.resetFail'));
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.goals')}</Text>
        <Card style={styles.form}>
          <Field
            label={ta('add.calories')}
            suffix={ta('common.kcal')}
            keyboardType='numeric'
            value={form.calories}
            onChangeText={set('calories')}
            error={errors.calories}
            returnKeyType='next'
            onSubmitEditing={() => proteinRef.current?.focus()}
          />
          <View style={[styles.row, row]}>
            <View style={styles.col}>
              <Field
                ref={proteinRef}
                label={ta('macro.protein')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.protein}
                onChangeText={set('protein')}
                error={errors.protein}
                returnKeyType='next'
                onSubmitEditing={() => carbsRef.current?.focus()}
              />
            </View>
            <View style={styles.col}>
              <Field
                ref={carbsRef}
                label={ta('macro.carbs')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.carbs}
                onChangeText={set('carbs')}
                error={errors.carbs}
                returnKeyType='next'
                onSubmitEditing={() => fatRef.current?.focus()}
              />
            </View>
            <View style={styles.col}>
              <Field
                ref={fatRef}
                label={ta('macro.fat')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.fat}
                onChangeText={set('fat')}
                error={errors.fat}
                returnKeyType='done'
                onSubmitEditing={handleSave}
              />
            </View>
          </View>
        </Card>
        {saved ? (
          <SuccessBanner message={ta('set.goalsSaved')} />
        ) : (
          <Button title={ta('set.saveGoals')} icon='checkmark' onPress={handleSave} loading={saving} />
        )}
        <Button title={ta('set.reset')} variant='secondary' icon='refresh' onPress={handleReset} />
      </View>
  );
}


function ProfileSection({ health }: { health: ReturnType<typeof useHealth> }) {
  const { ta, text } = useScanLang();
  const snap = health.snap;
  const profile = snap?.profile.status === 'ok' ? snap.profile.profile : null;

  if (health.status === 'loading') return <LoadingView />;

  if (!profile) {
    return (
      <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.profile')}</Text>
        <Card style={styles.form}>
          <Text style={[typography.body, text]}>{ta('set.profileBody')}</Text>
          {snap?.profile.status === 'invalid' && (
            <Text style={[typography.caption, text, { color: colors.alert }]}>{ta('set.invalid')}</Text>
          )}
          {snap?.profile.status === 'future' && (
            <Text style={[typography.caption, text, { color: colors.alert }]}>{ta('set.future')}</Text>
          )}
          <Button title={ta('set.setup')} icon='person-outline' onPress={() => router.push('/profile')} />
          <Button title={ta('set.weightTracking')} variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />
        </Card>
      </View>
    );
  }

  const resolved = snap?.resolved;
  const current = snap ? currentAndPrevious(snap.weights).current : null;
  const g = resolved?.goals;
  const tag = (mode?: 'auto' | 'manual') => (mode === 'manual' ? ta('set.srcManual') : ta('set.srcAuto'));
  return (
    <View style={styles.section}>
      <Text style={[typography.heading, text]}>{ta('set.profile')}</Text>
      <Card style={styles.form}>
        <Line label={ta('set.goalLine')} value={ta(`goal.${profile.goal}`)} />
        <Line label={ta('set.activity')} value={ta(`act.${profile.activity}`)} />
        <Line label={ta('set.curWeight')} value={current ? `${current.kg.toFixed(1)} ${ta('weight.kgUnit')}` : ta('set.notSet')} />
        {resolved?.plan && (
          <>
            <Line label={ta('set.bmr')} value={`${resolved.plan.bmr.toLocaleString('en-US')} ${ta('common.kcal')}`} />
            <Line label={ta('set.maint')} value={`${resolved.plan.maintenance.toLocaleString('en-US')} ${ta('common.kcal')}`} />
          </>
        )}
        {g && (
          <>
            <Line strong label={ta('set.calTarget', { src: tag(resolved?.calorieSource) })} value={`${g.calories.toLocaleString('en-US')} ${ta('common.kcal')}`} />
            <Line label={ta('set.macros', { src: tag(resolved?.macroSource) })} value={`P ${g.protein} · C ${g.carbs} · F ${g.fat}`} />
          </>
        )}
        {resolved?.plan && resolved.plan.status === 'not_recommended' && profile.calorieMode === 'auto' && (
          <Text style={[typography.caption, text, { color: colors.alert }]}>{ta('set.notRec')}</Text>
        )}
        <Text style={[typography.caption, text]}>{ta('set.disclaimer')}</Text>
        <Button title={ta('set.edit')} icon='create-outline' onPress={() => router.push('/profile')} />
        <Button title={ta('set.weightTracking')} variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />
      </Card>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { row, text } = useScanLang();
  return (
    <View style={[styles.line, row]}>
      <Text style={[typography.body, text, { flex: 1 }, strong && { fontWeight: '700' }]}>{label}</Text>
      <Text style={[typography.body, { fontVariant: ['tabular-nums'], fontWeight: strong ? '700' : '600', color: strong ? colors.primary : colors.text }]}>{value}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const { ta, text, lang, setLang } = useScanLang();
  const { goals, loaded } = useGoals();
  const health = useHealth();
  // With a profile, the daily goals are produced from it (automatic or manual), so the plain goals form would be a
  // second, conflicting place to edit them. Without a profile the original form works exactly as before.
  const hasProfile = health.snap?.profile.status === 'ok';

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <ScreenHeader title={ta('set.title')} subtitle={ta('set.subtitle')} right={<Mascot size={64} float mood='wink' />} />

      <ProfileSection health={health} />

      {hasProfile ? null : loaded && health.status !== 'loading' ? <GoalsForm key={JSON.stringify(goals)} initial={goals} /> : null}

      <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.language')}</Text>
        <Card style={styles.langCard}>
          <Text style={[typography.caption, text, { flex: 1 }]}>{ta('set.languageBody')}</Text>
          <View style={styles.seg}>
            {(['ar', 'en'] as const).map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} accessibilityRole='button' accessibilityState={{ selected: lang === l }} style={[styles.segItem, lang === l && styles.segOn]}>
                <Text style={[styles.segText, lang === l && styles.segTextOn]}>{l === 'ar' ? 'العربية' : 'English'}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      </View>
      <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.reminders')}</Text>
        <ReminderToggle />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  line: { alignItems: 'center', gap: spacing.md },
  seg: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.pill, padding: 3 },
  segItem: { paddingVertical: 8, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.primary },
  segText: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.textSecondary },
  segTextOn: { color: colors.onPrimary },
  langCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
