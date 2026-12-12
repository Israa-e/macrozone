import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import LoadingView from '@/components/LoadingView';
import ReminderToggle from '@/components/ReminderToggle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import { useGoals } from '@/hooks/useGoals';
import { useHealth } from '@/hooks/useHealth';
import { currentAndPrevious } from '@/health/weight';
import { DEFAULT_GOALS, Goals, resetGoals, saveGoals } from '@/storage/goals';
import { colors, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, StyleSheet, Text, View } from 'react-native';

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
      if (!form[k].trim() || !Number.isFinite(n)) e[k] = 'Enter a number.';
      else if (n < min || n > max) e[k] = `Between ${min} and ${max}.`;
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
      Alert.alert('Something went wrong', 'Could not save your goals. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert('Reset goals', 'Restore the default nutrition goals?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          try {
            await resetGoals();
            setForm(toForm(DEFAULT_GOALS));
            setErrors({});
            flashSaved();
          } catch {
            Alert.alert('Something went wrong', 'Could not reset your goals.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.section}>
        <Text style={typography.heading}>Daily goals</Text>
        <Card style={styles.form}>
          <Field
            label='Calories'
            suffix='kcal'
            keyboardType='numeric'
            value={form.calories}
            onChangeText={set('calories')}
            error={errors.calories}
            returnKeyType='next'
            onSubmitEditing={() => proteinRef.current?.focus()}
          />
          <View style={styles.row}>
            <View style={styles.col}>
              <Field
                ref={proteinRef}
                label='Protein'
                suffix='g'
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
                label='Carbs'
                suffix='g'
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
                label='Fat'
                suffix='g'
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
          <SuccessBanner message='Goals saved' />
        ) : (
          <Button title='Save goals' icon='checkmark' onPress={handleSave} loading={saving} />
        )}
        <Button title='Reset to defaults' variant='secondary' icon='refresh' onPress={handleReset} />
      </View>
  );
}

const ACTIVITY_LABEL = { sedentary: 'Sedentary', light: 'Lightly active', moderate: 'Moderately active', very: 'Very active', extra: 'Extra active' } as const;
const GOAL_LABEL = { lose: 'Lose weight', maintain: 'Maintain weight', gain: 'Gain weight' } as const;

function ProfileSection({ health }: { health: ReturnType<typeof useHealth> }) {
  const snap = health.snap;
  const profile = snap?.profile.status === 'ok' ? snap.profile.profile : null;

  if (health.status === 'loading') return <LoadingView />;

  if (!profile) {
    return (
      <View style={styles.section}>
        <Text style={typography.heading}>Profile</Text>
        <Card style={styles.form}>
          <Text style={typography.body}>
            Add your details to get a personalized calorie target and macro goals, and to track your weight.
          </Text>
          {snap?.profile.status === 'invalid' && (
            <Text style={[typography.caption, { color: colors.alert }]}>
              Your saved profile could not be read, so please enter it again. Your meals and weight history are not affected.
            </Text>
          )}
          {snap?.profile.status === 'future' && (
            <Text style={[typography.caption, { color: colors.alert }]}>Your profile was saved by a newer version of MacroZone. Update the app to edit it.</Text>
          )}
          <Button title='Set up profile' icon='person-outline' onPress={() => router.push('/profile')} />
          <Button title='Weight tracking' variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />
        </Card>
      </View>
    );
  }

  const resolved = snap?.resolved;
  const current = snap ? currentAndPrevious(snap.weights).current : null;
  const g = resolved?.goals;
  const tag = (mode?: 'auto' | 'manual') => (mode === 'manual' ? 'Manual' : 'Automatic');
  return (
    <View style={styles.section}>
      <Text style={typography.heading}>Profile</Text>
      <Card style={styles.form}>
        <Line label='Goal' value={GOAL_LABEL[profile.goal]} />
        <Line label='Activity' value={ACTIVITY_LABEL[profile.activity]} />
        <Line label='Current weight' value={current ? `${current.kg.toFixed(1)} kg` : 'Not set'} />
        {resolved?.plan && (
          <>
            <Line label='BMR' value={`${resolved.plan.bmr.toLocaleString()} kcal`} />
            <Line label='Maintenance' value={`${resolved.plan.maintenance.toLocaleString()} kcal`} />
          </>
        )}
        {g && (
          <>
            <Line strong label={`Calorie target · ${tag(resolved?.calorieSource)}`} value={`${g.calories.toLocaleString()} kcal`} />
            <Line label={`Macros · ${tag(resolved?.macroSource)}`} value={`P ${g.protein} · C ${g.carbs} · F ${g.fat} g`} />
          </>
        )}
        {resolved?.plan && resolved.plan.status === 'not_recommended' && profile.calorieMode === 'auto' && (
          <Text style={[typography.caption, { color: colors.alert }]}>
            A safe target for your selected goal can&apos;t be recommended, so maintenance calories are used. Open the profile for details.
          </Text>
        )}
        <Text style={typography.caption}>Estimates for general wellbeing, not medical advice. Your profile stays on this phone.</Text>
        <Button title='Edit profile & targets' icon='create-outline' onPress={() => router.push('/profile')} />
        <Button title='Weight tracking' variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />
      </Card>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[typography.body, { flex: 1 }, strong && { fontWeight: '700' }]}>{label}</Text>
      <Text style={[typography.body, { fontVariant: ['tabular-nums'], fontWeight: strong ? '700' : '600', color: strong ? colors.primary : colors.text }]}>{value}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const { goals, loaded } = useGoals();
  const health = useHealth();
  // With a profile, the daily goals are produced from it (automatic or manual), so the plain goals form would be a
  // second, conflicting place to edit them. Without a profile the original form works exactly as before.
  const hasProfile = health.snap?.profile.status === 'ok';

  return (
    <Screen>
      <ScreenHeader title='Settings' subtitle='Make MacroZone yours' />

      <ProfileSection health={health} />

      {hasProfile ? null : loaded && health.status !== 'loading' ? <GoalsForm key={JSON.stringify(goals)} initial={goals} /> : null}

      <View style={styles.section}>
        <Text style={typography.heading}>Reminders</Text>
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
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
