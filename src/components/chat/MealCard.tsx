import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Mascot from '@/components/art/Mascot';
import MacroPills from '@/components/scan/MacroPills';
import { useScanLang } from '@/components/scan/ScanLang';
import { calorieRange, totalNutrients } from '@/nutrition/calc';
import { Ingredient } from '@/nutrition/types';
import { colors, radius, shadow, spacing } from '@/styles/global';

type Props = {
  name: string;
  ingredients: Ingredient[];
  status: 'open' | 'saving' | 'added' | 'dismissed';
  onAdd: () => void;
  onNotRight: () => void;
};

/** What Nomi found: total calories, macros and the foods with their weights, with a button that adds it to today's meals. */
export default function MealCard({ name, ingredients, status, onAdd, onNotRight }: Props) {
  const { t, row, text, int } = useScanLang();
  const totals = totalNutrients(ingredients, 1);
  const range = calorieRange(ingredients, 1);
  const needsValues = ingredients.some((i) => i.needsValues);
  const done = status === 'added';

  return (
    <View style={[styles.line, row]}>
      <View style={styles.avatar}>
        <Mascot size={34} mood={done ? 'wink' : 'wow'} alive={false} />
      </View>
      <View style={[styles.card, (done || status === 'dismissed') && { opacity: 0.75 }]}>
        <Text style={[styles.found, text]}>{t('chat.found')}</Text>
        <Text style={[styles.name, text]} numberOfLines={2}>{name}</Text>
        <Text style={[styles.kcal, text]}>
          ≈ {int(Math.round(totals.calories))} {t('review.kcal')}
        </Text>
        <Text style={[styles.range, text]}>{t('review.range', { min: int(Math.round(range.min)), max: int(Math.round(range.max)) })}</Text>
        <View style={styles.gap}>
          <MacroPills totals={totals} />
        </View>
        <View style={[styles.chips, row]}>
          {ingredients.map((i) => (
            <View key={i.id} style={styles.chip}>
              <Text style={styles.chipText} numberOfLines={1}>
                {i.name} · {int(Math.round(i.grams))} g
              </Text>
            </View>
          ))}
        </View>
        <Text style={[styles.caption, text]}>{needsValues ? t('review.needsValues') : t('chat.estimate')}</Text>
        {done ? (
          <View style={[styles.addedRow, row]}>
            <Ionicons name='checkmark-circle' size={20} color={colors.success} />
            <Text style={styles.addedText}>{t('chat.added')}</Text>
          </View>
        ) : status === 'dismissed' ? null : (
          <View style={[styles.actions, row]}>
            <View style={styles.flex2}>
              <Button title={t('chat.add')} icon='add-circle-outline' onPress={onAdd} loading={status === 'saving'} disabled={needsValues} />
            </View>
            <View style={styles.flex1}>
              <Button title={t('chat.notRight')} variant='ghost' onPress={onNotRight} disabled={status === 'saving'} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: 'flex-end', gap: spacing.sm, marginVertical: 4 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderBottomLeftRadius: 6, padding: spacing.lg, gap: 4, ...shadow },
  found: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  name: { color: colors.text, fontSize: 18, lineHeight: 26, fontWeight: '800' },
  kcal: { color: colors.primary, fontSize: 26, lineHeight: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  range: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },
  gap: { marginTop: spacing.sm },
  chips: { flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  chip: { backgroundColor: colors.primaryTint, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, maxWidth: '100%' },
  chipText: { color: colors.primary, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: spacing.sm },
  actions: { gap: spacing.sm, marginTop: spacing.md },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  addedRow: { alignItems: 'center', gap: 6, marginTop: spacing.md },
  addedText: { color: colors.success, fontWeight: '800', fontSize: 15, lineHeight: 22 },
});
