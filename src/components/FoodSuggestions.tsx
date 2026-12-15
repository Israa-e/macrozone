import Badge from '@/components/scan/Badge';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { FoodSuggestion, macrosFor } from '@/nutrition/suggest';
import { colors, radius, spacing, typography } from '@/styles/global';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = {
  items: FoodSuggestion[];
  loading: boolean;
  selectedKey?: string;
  onPick: (s: FoodSuggestion) => void;
};

/** Tappable matches under the meal-name field. Each shows the numbers for its typical serving. */
export default function FoodSuggestions({ items, loading, selectedKey, onPick }: Props) {
  const { lang, t, ta, row, text } = useScanLang();
  if (items.length === 0 && !loading) return null;

  return (
    <View style={styles.wrap}>
      <Text style={[typography.label, text]}>{ta('add.suggest')}</Text>
      {items.map((s) => {
        const n = macrosFor(s.per100g, s.grams);
        const selected = s.key === selectedKey;
        const title = lang === 'ar' && s.nameAr ? s.nameAr : s.name;
        return (
          <Pressable
            key={s.key}
            accessibilityRole='button'
            accessibilityState={{ selected }}
            accessibilityLabel={`${title}, ${n.calories} ${ta('common.kcal')}`}
            onPress={() => onPick(s)}
            style={[styles.item, row, selected && styles.selected]}
          >
            <View style={styles.itemText}>
              <Text style={[typography.body, text]} numberOfLines={2}>
                {title}
              </Text>
              <View style={[styles.stats, row]}>
                <Text style={typography.caption}>
                  {s.grams} {ta('common.g')} · {n.calories} {ta('common.kcal')}
                </Text>
                <Macro color={colors.protein} value={n.protein} unit={ta('common.g')} />
                <Macro color={colors.carbs} value={n.carbs} unit={ta('common.g')} />
                <Macro color={colors.fat} value={n.fat} unit={ta('common.g')} />
              </View>
            </View>
            <Badge label={s.source === 'ai' ? ta('meal.aiEstimate') : t('src.local')} tone={s.source === 'ai' ? 'warn' : 'neutral'} />
          </Pressable>
        );
      })}
      {loading && <Text style={[typography.caption, text]}>{ta('add.searching')}</Text>}
    </View>
  );
}

function Macro({ color, value, unit }: { color: string; value: number; unit: string }) {
  return (
    <View style={styles.macro}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={typography.caption}>
        {value} {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  item: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primaryBright, backgroundColor: colors.primaryTint },
  itemText: { flex: 1, gap: 2 },
  stats: { flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm },
  macro: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
