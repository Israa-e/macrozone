import Button from '@/components/Button';
import Field, { FieldInput } from '@/components/Field';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { addMeal } from '@/storage/meals';
import { colors, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Errors = Partial<Record<'name' | 'calories' | 'protein' | 'carbs' | 'fat', string>>;

const MAX_CALORIES = 10000;

const isInvalidNumber = (v: string) =>
  v.trim() !== '' && (!Number.isFinite(parseNumber(v)) || parseNumber(v) < 0);

export default function AddMealScreen() {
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
    if (!name.trim()) e.name = 'Give your meal a name.';
    if (!calories.trim()) e.calories = 'Enter the calories.';
    else if (isInvalidNumber(calories)) e.calories = 'Enter a valid positive number.';
    else if (parseNumber(calories) > MAX_CALORIES) e.calories = `That seems too high (max ${MAX_CALORIES}).`;
    if (isInvalidNumber(protein)) e.protein = 'Invalid number.';
    if (isInvalidNumber(carbs)) e.carbs = 'Invalid number.';
    if (isInvalidNumber(fat)) e.fat = 'Invalid number.';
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
    <Screen>
      <ScreenHeader title='Add meal' subtitle='Log what you ate' />

      <View style={styles.form}>
        <Field
          label='Meal name'
          placeholder='e.g. Chicken salad'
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
          label='Calories'
          placeholder='0'
          suffix='kcal'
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
        <View style={styles.row}>
          <View style={styles.col}>
            <Field
              ref={proteinRef}
              label='Protein'
              placeholder='0'
              suffix='g'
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
              label='Carbs'
              placeholder='0'
              suffix='g'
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
              label='Fat'
              placeholder='0'
              suffix='g'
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
        <Text style={typography.caption}>Protein, carbs and fat are optional.</Text>
      </View>

      {saved ? (
        <View style={styles.success}>
          <Ionicons name='checkmark-circle' size={20} color={colors.primary} />
          <Text style={styles.successText}>Meal saved</Text>
        </View>
      ) : (
        <Button title='Save meal' icon='checkmark' onPress={handleAddMeal} loading={saving} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  success: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.sageLight,
    borderRadius: 14,
  },
  successText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
