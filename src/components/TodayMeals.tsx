import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import EmptyState from './EmptyState';
import MealItem from './MealItem';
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
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={typography.heading}>Today&apos;s meals</Text>
        <Pressable
          onPress={() => router.push('/add-meal')}
          accessibilityRole='button'
          accessibilityLabel='Add a meal'
          style={({ pressed }) => [styles.add, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name='add' size={18} color={colors.onPrimary} />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      {meals.length === 0 ? (
        <EmptyState
          title='Nothing logged today'
          message={
            hasHistory
              ? 'Add your first meal of the day. Your earlier meals are in All Meals.'
              : 'Log your first meal to start tracking your calories and macros.'
          }
          actionLabel='Add a meal'
          onAction={() => router.push('/add-meal')}
        />
      ) : (
        <>
          {meals.slice(0, VISIBLE).map((meal, i) => (
            <MealItem key={meal.id} {...meal} index={i} onDelete={onDelete} />
          ))}
          {meals.length > VISIBLE && (
            <Pressable onPress={() => router.push('/meals')} hitSlop={8} style={styles.more}>
              <Text style={styles.link}>See all {meals.length} meals</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingLeft: spacing.md,
    paddingRight: spacing.lg,
  },
  addText: { color: colors.onPrimary, fontWeight: '600', fontSize: 14 },
  more: { alignSelf: 'center', paddingVertical: spacing.sm },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
