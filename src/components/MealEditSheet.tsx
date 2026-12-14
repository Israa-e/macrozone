import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import BottomSheet from './BottomSheet';
import Button from './Button';
import Field from './Field';
import { useScanLang } from '@/components/scan/ScanLang';
import { MealEdit, updateMeal } from '@/storage/meals';
import { colors, spacing } from '@/styles/global';
import { parseNumber } from '@/utils/macros';

type Props = {
  visible: boolean;
  meal: MealEdit & { id: string };
  onClose: () => void;
  onSaved: () => void;
};

type Errors = Partial<Record<'name' | 'calories' | 'protein' | 'carbs' | 'fat', string>>;
const MAX_CALORIES = 10000;
const bad = (v: string) => v.trim() !== '' && (!Number.isFinite(parseNumber(v)) || parseNumber(v) < 0);

/** Bottom sheet for correcting a logged meal's name, calories and macros. */
export default function MealEditSheet({ visible, meal, onClose, onSaved }: Props) {
  const { ta } = useScanLang();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={ta('meal.edit')}>
      {/* Mounted only while open, so every opening starts from the stored values and abandoned edits are discarded. */}
      {visible ? <EditForm meal={meal} onClose={onClose} onSaved={onSaved} /> : null}
    </BottomSheet>
  );
}

function EditForm({ meal, onClose, onSaved }: Omit<Props, 'visible'>) {
  const { ta, row } = useScanLang();
  const [name, setName] = useState(meal.name);
  const [calories, setCalories] = useState(String(meal.calories));
  const [protein, setProtein] = useState(String(meal.protein));
  const [carbs, setCarbs] = useState(String(meal.carbs));
  const [fat, setFat] = useState(String(meal.fat));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const e: Errors = {};
    if (!name.trim()) e.name = ta('add.errName');
    if (!calories.trim()) e.calories = ta('add.errCal');
    else if (bad(calories)) e.calories = ta('add.errNum');
    else if (parseNumber(calories) > MAX_CALORIES) e.calories = ta('add.errHigh', { n: MAX_CALORIES });
    if (bad(protein)) e.protein = ta('add.errInvalid');
    if (bad(carbs)) e.carbs = ta('add.errInvalid');
    if (bad(fat)) e.fat = ta('add.errInvalid');
    setErrors(e);
    if (Object.keys(e).length) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    try {
      await updateMeal(meal.id, {
        name: name.trim(),
        calories: parseNumber(calories),
        protein: parseNumber(protein) || 0,
        carbs: parseNumber(carbs) || 0,
        fat: parseNumber(fat) || 0,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Field label={ta('add.name')} value={name} onChangeText={setName} error={errors.name} maxLength={60} />
      <Field label={ta('add.calories')} suffix={ta('common.kcal')} keyboardType='numeric' value={calories} onChangeText={setCalories} error={errors.calories} />
      <View style={[styles.row, row]}>
        <View style={styles.col}><Field label={ta('macro.protein')} dot={colors.protein} suffix={ta('common.g')} keyboardType='decimal-pad' value={protein} onChangeText={setProtein} error={errors.protein} /></View>
        <View style={styles.col}><Field label={ta('macro.carbs')} dot={colors.carbs} suffix={ta('common.g')} keyboardType='decimal-pad' value={carbs} onChangeText={setCarbs} error={errors.carbs} /></View>
        <View style={styles.col}><Field label={ta('macro.fat')} dot={colors.fat} suffix={ta('common.g')} keyboardType='decimal-pad' value={fat} onChangeText={setFat} error={errors.fat} /></View>
      </View>
      <Button title={ta('common.save')} icon='checkmark' onPress={save} loading={saving} />
      <Button title={ta('common.cancel')} variant='ghost' onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1, minWidth: 0 },
});
