import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import SuccessBanner from '@/components/SuccessBanner';
import { TAB_BAR_SPACE } from '@/components/AppTabBar';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { addMeal } from '@/storage/meals';
import ScanPromo from '@/components/ScanPromo';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';

type Errors = Partial<Record<'name' | 'calories' | 'protein' | 'carbs' | 'fat', string>>;

const MAX_CALORIES = 10000;

const isInvalidNumber = (v: string) =>
  v.trim() !== '' && (!Number.isFinite(parseNumber(v)) || parseNumber(v) < 0);

export default function AddMealScreen() {
  const { ta, row, text } = useScanLang();
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const redirectTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  const caloriesRef = useRef<FieldInput>(null);
  const proteinRef = useRef<FieldInput>(null);
  const carbsRef = useRef<FieldInput>(null);
  const fatRef = useRef<FieldInput>(null);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!name.trim()) e.name = ta('add.errName');
    if (!calories.trim()) e.calories = ta('add.errCal');
    else if (isInvalidNumber(calories)) e.calories = ta('add.errNum');
    else if (parseNumber(calories) > MAX_CALORIES) e.calories = ta('add.errHigh', { n: MAX_CALORIES });
    if (isInvalidNumber(protein)) e.protein = ta('add.errInvalid');
    if (isInvalidNumber(carbs)) e.carbs = ta('add.errInvalid');
    if (isInvalidNumber(fat)) e.fat = ta('add.errInvalid');
    return e;
  };

  const handleAddMeal = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setSaving(true);
    try {
      await addMeal({
        name: name.trim(),
        calories: parseNumber(calories),
        protein: parseNumber(protein) || 0,
        carbs: parseNumber(carbs) || 0,
        fat: parseNumber(fat) || 0,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSaved(true);
      setName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
      redirectTimer.current = setTimeout(() => {
        setSaved(false);
        router.push('/');
      }, 800);
    } finally {
      setSaving(false);
    }
  };

  const clearError = (k: keyof Errors) => setErrors((p) => ({ ...p, [k]: undefined }));

  return (
    <Screen bottomInset={TAB_BAR_SPACE} enter={false}>
      <ScreenHeader title={ta('add.title')} subtitle={ta('add.subtitle')} />

      <ScanPromo avoidFab={false} />
      <Text style={[typography.caption, text, styles.hint]}>{ta('add.scanBody')}</Text>

      <Text style={[typography.heading, text]}>{ta('add.manual')}</Text>
      <Card style={styles.form}>
        <Field
          label={ta('add.name')}
          placeholder={ta('add.namePh')}
          value={name}
          onChangeText={(t) => {
            setName(t);
            clearError('name');
          }}
          error={errors.name}
          returnKeyType='next'
          onSubmitEditing={() => caloriesRef.current?.focus()}
          autoCapitalize='sentences'
          maxLength={60}
        />
        <Field
          ref={caloriesRef}
          label={ta('add.calories')}
          placeholder='0'
          suffix={ta('common.kcal')}
          keyboardType='numeric'
          value={calories}
          onChangeText={(t) => {
            setCalories(t);
            clearError('calories');
          }}
          error={errors.calories}
          returnKeyType='next'
          onSubmitEditing={() => proteinRef.current?.focus()}
        />
        <View style={[styles.row, row]}>
          <View style={styles.col}>
            <Field
              ref={proteinRef}
              label={ta('macro.protein')} dot={colors.protein}
              placeholder='0'
              suffix={ta('common.g')}
              keyboardType='decimal-pad'
              value={protein}
              onChangeText={(t) => {
                setProtein(t);
                clearError('protein');
              }}
              error={errors.protein}
              returnKeyType='next'
              onSubmitEditing={() => carbsRef.current?.focus()}
            />
          </View>
          <View style={styles.col}>
            <Field
              ref={carbsRef}
              label={ta('macro.carbs')} dot={colors.carbs}
              placeholder='0'
              suffix={ta('common.g')}
              keyboardType='decimal-pad'
              value={carbs}
              onChangeText={(t) => {
                setCarbs(t);
                clearError('carbs');
              }}
              error={errors.carbs}
              returnKeyType='next'
              onSubmitEditing={() => fatRef.current?.focus()}
            />
          </View>
          <View style={styles.col}>
            <Field
              ref={fatRef}
              label={ta('macro.fat')} dot={colors.fat}
              placeholder='0'
              suffix={ta('common.g')}
              keyboardType='decimal-pad'
              value={fat}
              onChangeText={(t) => {
                setFat(t);
                clearError('fat');
              }}
              error={errors.fat}
              returnKeyType='done'
              onSubmitEditing={handleAddMeal}
            />
          </View>
        </View>
        <Text style={[typography.caption, text]}>{ta('add.optional')}</Text>
      </Card>

      {saved ? (
        <SuccessBanner message={ta('add.savedMsg')} />
      ) : (
        <Button title={ta('add.save')} icon='checkmark' onPress={handleAddMeal} loading={saving} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -spacing.md },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
});
