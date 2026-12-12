import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import LoadingView from '@/components/LoadingView';
import MealItem from '@/components/MealItem';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useMeals } from '@/hooks/useMeals';
import { clearAllMeals } from '@/storage/meals';
import { spacing, typography } from '@/styles/global';
import { groupByDay } from '@/utils/dates';
import { getTotals } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Alert, Text, View } from 'react-native';

export default function AllMealsScreen() {
  const { meals, status, now, reload, retry } = useMeals();

  const handleClearAll = () => {
    Alert.alert('Clear all meals', 'This will permanently delete your entire meal history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear all',
        style: 'destructive',
        onPress: async () => {
          await clearAllMeals();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          reload();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader
        title='All meals'
        subtitle={meals.length ? `${meals.length} ${meals.length === 1 ? 'meal' : 'meals'} in your history` : undefined}
      />
      {status === 'loading' ? (
        <LoadingView />
      ) : status === 'error' ? (
        <EmptyState
          icon='alert-circle-outline'
          actionIcon='refresh'
          title="Couldn't load your meals"
          message='Something went wrong reading your saved data.'
          actionLabel='Try again'
          onAction={retry}
        />
      ) : meals.length === 0 ? (
        <EmptyState
          title='No meals logged yet'
          message='Your logged meals will show up here.'
          actionLabel='Add your first meal'
          onAction={() => router.push('/add-meal')}
        />
      ) : (
        <>
          {groupByDay(meals, now).map((group) => (
            <View key={group.key} style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={typography.heading}>{group.label}</Text>
                <Text style={[typography.caption, typography.numeric]}>
                  {getTotals(group.meals).calories} kcal
                </Text>
              </View>
              {group.meals.map((meal, i) => (
                <MealItem key={meal.id} {...meal} index={i} onDelete={reload} />
              ))}
            </View>
          ))}
          <Button title='Clear all meals' icon='trash-outline' variant='danger' onPress={handleClearAll} />
        </>
      )}
    </Screen>
  );
}
