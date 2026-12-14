import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import EmptyState from './EmptyState';
import MealItem from './MealItem';
import PressableScale from './PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { Meal } from '@/storage/meals';
import { colors, radius, spacing, typography } from '@/styles/global';

const VISIBLE = 5;

type Props = {
  /** Meals logged today, newest first. */
  meals: Meal[];
  /** True when older meals exist, so the empty state can point to them. */
  hasHistory: boolean;
  onDelete: () => void;
};

export default function TodayMeals({ meals, hasHistory, onDelete }: Props) {
  const { ta, row, text } = useScanLang();
  return (
    <View style={styles.wrap}>
      <View style={[styles.head, row]}>
        <Text style={[typography.title, styles.title, text]} accessibilityRole='header'>{ta('meals.today')}</Text>
        <PressableScale onPress={() => router.push('/add-meal')} accessibilityRole='button' accessibilityLabel={ta('meals.addCta')} style={[styles.add, row]} to={0.94}>
          <Ionicons name='add' size={18} color={colors.primary} />
          <Text style={styles.addText}>{ta('common.add')}</Text>
        </PressableScale>
      </View>

      {meals.length === 0 ? (
        <EmptyState
          title={ta('meals.emptyTitle')}
          message={hasHistory ? ta('meals.emptyHistory') : ta('meals.emptyFirst')}
          actionLabel={ta('meals.addCta')}
          onAction={() => router.push('/add-meal')}
        />
      ) : (
        <>
          {meals.slice(0, VISIBLE).map((meal, i) => (
            <MealItem key={meal.id} {...meal} index={i} onDelete={onDelete} />
          ))}
          {meals.length > VISIBLE && (
            <Pressable onPress={() => router.push('/meals')} hitSlop={8} style={styles.more}>
              <Text style={styles.link}>{ta('meals.seeAll', { n: meals.length })}</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  head: { justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 22, lineHeight: 30, flex: 1, minWidth: 0 },
  add: { alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: spacing.lg },
  addText: { color: colors.primary, fontWeight: '800', fontSize: 14, lineHeight: 20 },
  more: { alignSelf: 'center', paddingVertical: spacing.sm },
  link: { color: colors.primary, fontWeight: '800', fontSize: 14, lineHeight: 20 },
});
