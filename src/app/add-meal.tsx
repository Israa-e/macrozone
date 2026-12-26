import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import FoodSuggestions from '@/components/FoodSuggestions';
import SuccessBanner from '@/components/SuccessBanner';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useFoodSuggestions } from '@/hooks/useFoodSuggestions';
import { FoodSuggestion, macrosFor } from '@/nutrition/suggest';
import { addMeal } from '@/storage/meals';
import MealPromos from '@/components/MealPromos';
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
  const [grams, setGrams] = useState('');
  const [picked, setPicked] = useState<FoodSuggestion | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const redirectTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const { suggestions, auto, loading } = useFoodSuggestions(name);
  /**
   * Who last filled the numbers: nobody, the app on its own ('auto'), the user tapping a suggestion ('pick'),
   * or the user typing a number ('manual'). The app only ever overwrites numbers it filled itself.
   */
  const fill = useRef<'none' | 'auto' | 'pick' | 'manual'>('none');
  const autoKey = useRef<string | null>(null);

  const setNutrients = (n: { calories: number; protein: number; carbs: number; fat: number }) => {
    setCalories(String(n.calories));
    setProtein(String(n.protein));
    setCarbs(String(n.carbs));
    setFat(String(n.fat));
    setErrors((p) => ({ ...p, calories: undefined, protein: undefined, carbs: undefined, fat: undefined }));
  };

  const applySuggestion = (s: FoodSuggestion, mode: 'auto' | 'pick') => {
    fill.current = mode;
    setPicked(s);
    setGrams(String(s.grams));
    setNutrients(macrosFor(s.per100g, s.grams));
  };

  const clearAuto = () => {
    fill.current = 'none';
    autoKey.current = null;
    setPicked(null);
    setGrams('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
  };

  useEffect(() => {
    if (fill.current === 'pick' || fill.current === 'manual') return;
    if (auto) {
      if (autoKey.current !== auto.key || fill.current !== 'auto') {
        autoKey.current = auto.key;
        applySuggestion(auto, 'auto');
      }
    } else if (fill.current === 'auto' && !loading) clearAuto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, loading]);

  const onGramsChange = (t: string) => {
    setGrams(t);
    const g = parseNumber(t);
    if (picked && Number.isFinite(g) && g > 0 && g <= 5000) setNutrients(macrosFor(picked.per100g, g));
  };

  /** Typing a number yourself ends automatic filling: the numbers are yours from now on. */
  const onNutrientEdit = () => {
    fill.current = 'manual';
    setPicked(null);
  };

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
      clearAuto();
      redirectTimer.current = setTimeout(() => {
        setSaved(false);
        leave();
      }, 800);
    } finally {
      setSaving(false);
    }
  };

  const clearError = (k: keyof Errors) => setErrors((p) => ({ ...p, [k]: undefined }));

  return (
    <Screen enter={false}>
      <ScreenHeader title={ta('add.title')} subtitle={ta('add.subtitle')} onBack={leave} />

      <MealPromos avoidFab={false} />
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
        <FoodSuggestions items={suggestions} loading={loading} selectedKey={picked?.key} onPick={(s) => applySuggestion(s, 'pick')} />
        {picked && (
          <>
            <Field
              label={ta('add.grams')}
              placeholder='0'
              suffix={ta('common.g')}
              keyboardType='decimal-pad'
              value={grams}
              onChangeText={onGramsChange}
            />
            <Text style={[typography.caption, text]}>{ta('add.autoNote')}</Text>
          </>
        )}
        <Field
          ref={caloriesRef}
          label={ta('add.calories')}
          placeholder='0'
          suffix={ta('common.kcal')}
          keyboardType='numeric'
          value={calories}
          onChangeText={(t) => {
            setCalories(t);
            onNutrientEdit();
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
                onNutrientEdit();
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
                onNutrientEdit();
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
                onNutrientEdit();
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
