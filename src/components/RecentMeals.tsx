import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import EmptyState from './EmptyState';
import MealItem from './MealItem';
import { Meal } from '@/storage/meals';
import { colors, spacing, typography } from '@/styles/global';

type RecentMealsProps = {
  meals: Meal[];
  onDelete: () => void;
};

export default function RecentMeals({ meals, onDelete }: RecentMealsProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={typography.heading}>Recent meals</Text>
        {meals.length > 5 && (
          <Pressable onPress={() => router.push('/meals')} hitSlop={8}>
            <Text style={styles.link}>See all</Text>
          </Pressable>
        )}
      </View>
      {meals.length === 0 ? (
        <EmptyState
          title='No meals logged yet'
          message='Log your first meal to start tracking your calories and macros.'
          actionLabel='Add a meal'
          onAction={() => router.push('/add-meal')}
        />
      ) : (
        meals
          .slice(0, 5)
          .map((meal, i) => <MealItem key={meal.id} {...meal} index={i} onDelete={onDelete} />)
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
