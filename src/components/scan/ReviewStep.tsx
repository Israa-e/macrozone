import { StyleSheet, Text, View } from 'react-native';
import IngredientRow from './IngredientRow';
import { useScanLang } from './ScanLang';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Field from '@/components/Field';
import { calorieRange, totalNutrients } from '@/nutrition/calc';
import { Ingredient } from '@/nutrition/types';
import { colors, spacing, typography } from '@/styles/global';

type Props = {
  name: string;
  onName: (s: string) => void;
  ingredients: Ingredient[];
  fraction: number;
  usdaOffline: boolean;
  saving: boolean;
  saveError: boolean;
  onChange: (next: Ingredient) => void;
  onRemove: (id: string) => void;
  onChangeFood: (id: string) => void;
  onAdd: () => void;
  onSave: () => void;
};

export default function ReviewStep(p: Props) {
  const { t, text, row } = useScanLang();
  const totals = totalNutrients(p.ingredients, p.fraction);
  const range = calorieRange(p.ingredients, p.fraction);
  const needsValues = p.ingredients.some((i) => i.needsValues);
  const nameMissing = p.name.trim() === '';
  const blocked = nameMissing || p.ingredients.length === 0 || needsValues;
  const hint = p.ingredients.length === 0 ? t('review.empty') : needsValues ? t('review.needsValues') : nameMissing ? t('review.nameRequired') : null;

  return (
    <View style={styles.wrap}>
      <Field label={t('review.name')} value={p.name} onChangeText={p.onName} />

      <Card style={styles.totals}>
        <Text style={[typography.label, text]}>{t('review.estimate')}</Text>
        <Text style={[styles.kcal, text]}>
          ≈ {Math.round(totals.calories)} {t('review.kcal')}
        </Text>
        <Text style={[typography.caption, text]}>{t('review.range', { min: Math.round(range.min), max: Math.round(range.max) })}</Text>
        <View style={[styles.macros, row]}>
          <Text style={typography.body}>{t('review.protein')} {Math.round(totals.protein)} g</Text>
          <Text style={typography.body}>{t('review.carbs')} {Math.round(totals.carbs)} g</Text>
          <Text style={typography.body}>{t('review.fat')} {Math.round(totals.fat)} g</Text>
        </View>
        {p.fraction !== 1 && <Text style={[typography.caption, text]}>{t('review.ate', { pct: Math.round(p.fraction * 100) })}</Text>}
      </Card>

      {p.usdaOffline && <Text style={[typography.caption, text]}>{t('usda.offline')}</Text>}

      {p.ingredients.map((ing) => (
        <IngredientRow
          key={ing.id}
          ing={ing}
          onChange={p.onChange}
          onRemove={() => p.onRemove(ing.id)}
          onChangeFood={() => p.onChangeFood(ing.id)}
        />
      ))}

      <Button title={t('review.add')} icon='add' variant='secondary' onPress={p.onAdd} />

      {hint && <Text style={[typography.caption, text, { color: colors.alert }]}>{hint}</Text>}
      {p.saveError && <Text style={[typography.caption, text, { color: colors.alert }]}>{t('review.saveFailed')}</Text>}
      <Button title={t('review.save')} icon='checkmark' onPress={p.onSave} disabled={blocked} loading={p.saving} />
      <Text style={[typography.caption, text]}>{t('review.saveHint')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  totals: { gap: spacing.xs },
  kcal: { fontSize: 34, fontWeight: '700', color: colors.primary },
  macros: { flexWrap: 'wrap', gap: spacing.lg, marginTop: spacing.sm },
});
