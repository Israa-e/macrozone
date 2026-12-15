import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Badge from './Badge';
import { useScanLang } from './ScanLang';
import Card from '@/components/Card';
import Field from '@/components/Field';
import { ingredientNutrients, withUserEdit } from '@/nutrition/calc';
import { estimateIngredient } from '@/nutrition/resolve';
import { Ingredient } from '@/nutrition/types';
import { estimateMeal } from '@/services/scanner';
import { colors, radius, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';

type Props = {
  ing: Ingredient;
  onChange: (next: Ingredient) => void;
  onRemove: () => void;
  onChangeFood: () => void;
};

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const validNum = (s: string) => s.trim() !== '' && Number.isFinite(parseNumber(s)) && parseNumber(s) >= 0;

export default function IngredientRow({ ing, onChange, onRemove, onChangeFood }: Props) {
  const { t, lang, row, text } = useScanLang();
  const [open, setOpen] = useState(Boolean(ing.needsValues));
  const [gramsText, setGramsText] = useState(fmt(ing.grams));
  const [vals, setVals] = useState({
    calories: fmt(ing.per100g.calories),
    protein: fmt(ing.per100g.protein),
    carbs: fmt(ing.per100g.carbs),
    fat: fmt(ing.per100g.fat),
  });

  const [ask, setAsk] = useState<'idle' | 'busy' | 'none' | 'fail'>('idle');
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  const askAi = async () => {
    if (ask === 'busy') return;
    setAsk('busy');
    try {
      const next = await estimateIngredient(ing, (n) => estimateMeal(n));
      if (!alive.current) return;
      if (next) {
        setVals({ calories: fmt(next.per100g.calories), protein: fmt(next.per100g.protein), carbs: fmt(next.per100g.carbs), fat: fmt(next.per100g.fat) });
        onChange(next);
      }
      setAsk(next ? 'idle' : 'none');
    } catch {
      if (alive.current) setAsk('fail');
    }
  };

  const name = lang === 'ar' && ing.nameAr ? ing.nameAr : ing.name;
  const kcal = Math.round(ingredientNutrients(ing).calories);

  const provenance =
    ing.origin === 'user' ? t('badge.user') : ing.origin === 'confirmed' ? t('badge.confirmed') : ing.evidence === 'inferred' ? t('badge.inferred') : t('badge.visible');
  const provenanceTone = ing.origin === 'detected' && ing.evidence === 'inferred' ? 'warn' : ing.origin === 'detected' ? 'neutral' : 'good';

  const setGrams = (s: string) => {
    setGramsText(s);
    if (validNum(s)) onChange(withUserEdit(ing, { grams: parseNumber(s) }));
  };

  const setVal = (key: keyof typeof vals) => (s: string) => {
    const next = { ...vals, [key]: s };
    setVals(next);
    if (Object.values(next).every(validNum)) {
      onChange({
        ...withUserEdit(ing, {
          per100g: {
            calories: parseNumber(next.calories),
            protein: parseNumber(next.protein),
            carbs: parseNumber(next.carbs),
            fat: parseNumber(next.fat),
          },
        }),
        needsValues: false,
      });
    }
  };

  return (
    <Card style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole='button' accessibilityLabel={name} style={[styles.head, row]}>
        <View style={styles.headText}>
          <Text style={[typography.heading, text]} numberOfLines={2}>
            {name}
          </Text>
          <Text style={[typography.caption, text]}>
            {fmt(ing.grams)} g · {ing.needsValues ? t('ing.needsValues') : `${kcal} ${t('review.kcal')}`}
          </Text>
        </View>
        <View style={[styles.gramPill, row]}>
          <Text style={styles.gramText}>{fmt(ing.grams)}g</Text>
          <Ionicons name={open ? 'chevron-up' : 'create-outline'} size={16} color={colors.lavenderText} />
        </View>
      </Pressable>

      <View style={[styles.badges, row]}>
        <Badge label={provenance} tone={provenanceTone} />
        <Badge label={ing.needsValues ? t('ing.needsValues') : t(`src.${ing.food.source}` as 'src.usda')} tone={ing.needsValues || ing.food.source === 'ai' ? 'warn' : ing.food.source === 'usda' ? 'good' : 'neutral'} />
        <Badge label={ing.gramsConfirmed ? t('ing.confWeight') : t('ing.estWeight')} tone={ing.gramsConfirmed ? 'good' : 'warn'} />
      </View>

      {open && (
        <View style={styles.edit}>
          {ing.needsValues && (
            <Pressable onPress={askAi} disabled={ask === 'busy'} accessibilityRole='button' accessibilityState={{ busy: ask === 'busy' }} style={[styles.ai, row]}>
              {ask === 'busy' ? <ActivityIndicator size='small' color={colors.primary} /> : <Ionicons name='sparkles' size={18} color={colors.primary} />}
              <Text style={styles.actionText}>{ask === 'busy' ? t('ing.askAiBusy') : t('ing.askAi')}</Text>
            </Pressable>
          )}
          {(ask === 'none' || ask === 'fail') && ing.needsValues && (
            <Text style={[typography.caption, text, { color: colors.alert }]}>{ask === 'none' ? t('ing.askAiNone') : t('ing.askAiFail')}</Text>
          )}
          <Field label={t('ing.grams')} keyboardType='decimal-pad' value={gramsText} onChangeText={setGrams} error={validNum(gramsText) ? undefined : '!'} />
          <Text style={[typography.label, text]}>{t('ing.per100')}</Text>
          <View style={[styles.grid, row]}>
            <View style={styles.cell}>
              <Field label={t('ing.calories')} keyboardType='decimal-pad' value={vals.calories} onChangeText={setVal('calories')} />
            </View>
            <View style={styles.cell}>
              <Field label={t('review.protein')} keyboardType='decimal-pad' value={vals.protein} onChangeText={setVal('protein')} />
            </View>
          </View>
          <View style={[styles.grid, row]}>
            <View style={styles.cell}>
              <Field label={t('review.carbs')} keyboardType='decimal-pad' value={vals.carbs} onChangeText={setVal('carbs')} />
            </View>
            <View style={styles.cell}>
              <Field label={t('review.fat')} keyboardType='decimal-pad' value={vals.fat} onChangeText={setVal('fat')} />
            </View>
          </View>
          <Text style={[typography.caption, text]}>{ing.food.source === 'ai' ? t('ing.aiNote') : ing.food.name}</Text>
          <View style={[styles.actions, row]}>
            <Pressable onPress={onChangeFood} accessibilityRole='button' style={styles.action}>
              <Ionicons name='swap-horizontal' size={16} color={colors.primary} />
              <Text style={styles.actionText}>{t('ing.change')}</Text>
            </Pressable>
            <Pressable onPress={onRemove} accessibilityRole='button' accessibilityLabel={`${t('ing.remove')} ${name}`} style={styles.action}>
              <Ionicons name='trash-outline' size={16} color={colors.alert} />
              <Text style={[styles.actionText, { color: colors.alert }]}>{t('ing.remove')}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg },
  head: { alignItems: 'center', gap: spacing.md },
  gramPill: { alignItems: 'center', gap: 6, backgroundColor: colors.lavenderSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  gramText: { color: colors.lavenderText, fontSize: 14, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  headText: { flex: 1, gap: 2 },
  badges: { flexWrap: 'wrap', gap: 6 },
  edit: { gap: spacing.md, marginTop: spacing.sm },
  grid: { gap: spacing.md },
  cell: { flex: 1 },
  ai: { alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.primarySoft, paddingHorizontal: 16 },
  actions: { gap: spacing.lg, marginTop: spacing.xs },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  actionText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
