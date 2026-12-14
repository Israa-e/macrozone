import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { useScanLang } from './ScanLang';
import Badge from './Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Field from '@/components/Field';
import { servingFor } from '@/nutrition/servings';
import { searchLocalFoods } from '@/nutrition/lookup';
import { isArabic } from '@/nutrition/text';
import { FoodRef, Per100g, UsdaCandidate } from '@/nutrition/types';
import { searchUsda } from '@/services/scanner';
import { colors, spacing, typography } from '@/styles/global';

export type FoodPick = {
  name: string;
  nameAr?: string;
  per100g: Per100g;
  food: FoodRef;
  defaultGrams: number;
  needsValues?: boolean;
};

type Props = { mode: 'add' | 'replace'; onPick: (p: FoodPick) => void; onCancel: () => void };

export default function FoodSearch({ mode, onPick, onCancel }: Props) {
  const { t, row, text } = useScanLang();
  const [query, setQuery] = useState('');
  const [usda, setUsda] = useState<UsdaCandidate[]>([]);
  const [usdaMsg, setUsdaMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const local = query.trim().length >= 2 ? searchLocalFoods(query, 6) : [];

  const runUsda = async () => {
    // USDA is searched in English only. Arabic input is mapped through the local alias table.
    const q = isArabic(query) ? searchLocalFoods(query, 1)[0]?.item.name : query.trim();
    if (!q) {
      setUsdaMsg(t('search.noResults'));
      return;
    }
    setBusy(true);
    setUsdaMsg(null);
    try {
      setUsda(await searchUsda(q));
    } catch {
      setUsda([]);
      setUsdaMsg(t('search.usdaFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.card}>
      <Text style={[typography.heading, text]}>{mode === 'add' ? t('search.title') : t('search.replace')}</Text>
      <Field label={t('search.placeholder')} value={query} onChangeText={setQuery} autoCapitalize='none' autoCorrect={false} />

      {local.map(({ item }) => (
        <Pressable
          key={item.id}
          accessibilityRole='button'
          accessibilityLabel={item.name}
          onPress={() =>
            onPick({
              name: item.name,
              nameAr: item.nameAr,
              per100g: item.per100g,
              food: { source: 'local', id: item.id, name: item.name },
              defaultGrams: servingFor(item.id).medium,
            })
          }
          style={[styles.result, row]}
        >
          <View style={styles.resultText}>
            <Text style={[typography.body, text]}>{item.name}</Text>
            <Text style={[typography.caption, text]}>
              {item.nameAr} · {item.per100g.calories} {t('review.kcal')} / 100 g
            </Text>
          </View>
          <Badge label={t('src.local')} />
        </Pressable>
      ))}

      {usda.map((c) => (
        <Pressable
          key={c.fdcId}
          accessibilityRole='button'
          accessibilityLabel={c.description}
          onPress={() =>
            onPick({
              name: c.description,
              per100g: c.per100g,
              food: { source: 'usda', id: String(c.fdcId), name: c.description, dataType: c.dataType },
              defaultGrams: 100,
            })
          }
          style={[styles.result, row]}
        >
          <View style={styles.resultText}>
            <Text style={[typography.body, text]} numberOfLines={2}>
              {c.description}
            </Text>
            <Text style={[typography.caption, text]}>
              {c.per100g.calories} {t('review.kcal')} / 100 g
            </Text>
          </View>
          <Badge label={t('src.usda')} tone='good' />
        </Pressable>
      ))}

      {query.trim().length >= 2 && local.length === 0 && usda.length === 0 && !usdaMsg && (
        <Text style={[typography.caption, text]}>{t('search.noResults')}</Text>
      )}
      {usdaMsg && <Text style={[typography.caption, text, { color: colors.alert }]}>{usdaMsg}</Text>}

      <View style={styles.buttons}>
        <Button title={t('search.usda')} variant='secondary' icon='search' onPress={runUsda} loading={busy} disabled={query.trim().length < 2} />
        <Button
          title={t('search.custom')}
          variant='secondary'
          icon='create-outline'
          onPress={() =>
            onPick({
              name: query.trim() || '—',
              per100g: { calories: 0, protein: 0, carbs: 0, fat: 0 },
              food: { source: 'user', id: `user-${Date.now()}`, name: query.trim() || 'Custom food' },
              defaultGrams: 100,
              needsValues: true,
            })
          }
        />
        <Button title={t('search.cancel')} variant='danger' onPress={onCancel} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  result: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  resultText: { flex: 1, gap: 2 },
  buttons: { gap: spacing.sm },
});
