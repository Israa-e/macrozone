import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import EmptyState from './EmptyState';
import MealItem from './MealItem';
import { Meal } from '@/storage/meals';
import { colors, radius, spacing, typography } from '@/styles/global';

const VISIBLE = 5;
type Props = { meals: Meal[]; hasHistory: boolean; onDelete: () => void };

export default function TodayMeals({ meals, hasHistory, onDelete }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.headingGroup}>
          <Text style={typography.heading}>Today's meals</Text>
          <Text style={styles.hint}>Little steps add up</Text>
        </View>
        <Pressable onPress={() => router.push('/add-meal')} accessibilityRole='button' accessibilityLabel='Add a meal'
          style={({ pressed }) => [styles.add, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}>
          <Ionicons name='add' size={19} color={colors.onPrimary} />
          <Text style={styles.addText}>Add meal</Text>
        </Pressable>
      </View>
      {meals.length === 0 ? (
        <EmptyState title='Nothing logged today' message={hasHistory ? 'Add your first meal of the day. Your earlier meals are in All Meals.' : 'Log your first meal to start tracking your calories and macros.'} actionLabel='Add a meal' onAction={() => router.push('/add-meal')} />
      ) : (
        <>
          {meals.slice(0, VISIBLE).map((meal, i) => <MealItem key={meal.id} {...meal} index={i} onDelete={onDelete} />)}
          {meals.length > VISIBLE && <Pressable onPress={() => router.push('/meals')} hitSlop={8} style={styles.more}><Text style={styles.link}>See all {meals.length} meals</Text><Ionicons name='arrow-forward' size={15} color={colors.primaryDark} /></Pressable>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headingGroup: { gap: 3 },
  hint: { color: colors.textSecondary, fontSize: 12 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: spacing.lg },
  addText: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
  more: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: spacing.md },
  link: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
});
