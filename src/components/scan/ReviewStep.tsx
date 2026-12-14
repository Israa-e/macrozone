import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import IngredientRow from './IngredientRow';
import { useScanLang } from './ScanLang';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Field from '@/components/Field';
import Mascot from '@/components/art/Mascot';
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

      <Card tone='teal' style={styles.totals}>
        <View style={[styles.totalTop, row]}>
          <View style={styles.flex}>
            <Text style={[typography.label, text]}>{t('review.estimate')}</Text>
            <Text style={[styles.kcal, text]}>
              ≈ {Math.round(totals.calories)} {t('review.kcal')}
            </Text>
            <Text style={[typography.caption, text]}>{t('review.range', { min: Math.round(range.min), max: Math.round(range.max) })}</Text>
          </View>
          <Mascot size={72} mood='wink' float />
        </View>
        <View style={[styles.macros, row]}>
          <MacroPill label={t('review.protein')} value={Math.round(totals.protein)} bg={colors.secondarySoft} fg={colors.secondaryText} />
          <MacroPill label={t('review.carbs')} value={Math.round(totals.carbs)} bg={colors.accentSoft} fg={colors.accentText} />
          <MacroPill label={t('review.fat')} value={Math.round(totals.fat)} bg={colors.lavenderSoft} fg={colors.lavenderText} />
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

function MacroPill({ label, value, bg, fg }: { label: string; value: number; bg: string; fg: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillLabel, { color: fg }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.pillValue, { color: fg }]}>{value} g</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  totalTop: { alignItems: 'center', gap: spacing.md },
  pill: { flex: 1, minWidth: 0, borderRadius: 16, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, alignItems: 'center' },
  pillLabel: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
  pillValue: { fontSize: 16, lineHeight: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  wrap: { gap: spacing.lg },
  totals: { gap: spacing.sm },
  kcal: { fontSize: 34, lineHeight: 42, fontWeight: '800', color: colors.primary },
  macros: { gap: spacing.sm, marginTop: spacing.sm },
});
