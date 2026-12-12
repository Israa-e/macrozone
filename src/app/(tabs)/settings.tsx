import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import LoadingView from '@/components/LoadingView';
import ReminderToggle from '@/components/ReminderToggle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import { useGoals } from '@/hooks/useGoals';
import { getServerUrl, isValidServerUrl, normalizeServerUrl, setServerUrl } from '@/services/scanner';
import { DEFAULT_GOALS, Goals, resetGoals, saveGoals } from '@/storage/goals';
import { spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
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

function ScannerServer() {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getServerUrl().then(setUrl).catch(() => {});
  }, []);

  const save = async () => {
    Keyboard.dismiss();
    if (url.trim() !== '' && !isValidServerUrl(url)) return setError('Enter a full address like http://192.168.1.20:8787');
    await setServerUrl(normalizeServerUrl(url));
    setError(undefined);
    setSaved(true);
  };

  return (
    <View style={styles.section}>
      <Text style={typography.heading}>Meal scanner server</Text>
      <Card style={styles.form}>
        <Field
          label='Server address'
          placeholder='http://192.168.1.20:8787'
          autoCapitalize='none'
          autoCorrect={false}
          keyboardType='url'
          value={url}
          onChangeText={(v) => {
            setUrl(v);
            setSaved(false);
            setError(undefined);
          }}
          error={error}
        />
        <Text style={typography.caption}>API keys stay on that server and are never stored in the app.</Text>
      </Card>
      {saved ? <SuccessBanner message='Server saved' /> : <Button title='Save server' icon='checkmark' onPress={save} />}
    </View>
  );
}

export default function SettingsScreen() {
  const { goals, loaded } = useGoals();

  return (
    <Screen>
      <ScreenHeader title='Settings' subtitle='Make MacroZone yours' />

      {loaded ? <GoalsForm key={JSON.stringify(goals)} initial={goals} /> : <LoadingView />}

      <View style={styles.section}>
        <Text style={typography.heading}>Reminders</Text>
        <ReminderToggle />
      </View>

      <ScannerServer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
});
