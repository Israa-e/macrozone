import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import MealItem from '@/components/MealItem';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import LoadingView from '@/components/LoadingView';
import { useMeals } from '@/hooks/useMeals';
import { clearAllMeals } from '@/storage/meals';
import { spacing } from '@/styles/global';
import { getTotals } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Alert, View } from 'react-native';

export default function AllMealsScreen() {
  const { meals, status, reload, retry } = useMeals();

  const handleClearAll = () => {
    Alert.alert('Clear all meals', 'This will permanently delete every logged meal.', [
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
        subtitle={
          meals.length
            ? `${meals.length} ${meals.length === 1 ? 'meal' : 'meals'} · ${getTotals(meals).calories} kcal`
            : undefined
        }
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
          <View style={{ gap: spacing.md }}>
            {meals.map((meal, i) => (
              <MealItem key={meal.id} {...meal} index={i} onDelete={reload} />
            ))}
          </View>
          <Button title='Clear all meals' icon='trash-outline' variant='danger' onPress={handleClearAll} />
        </>
      )}
    </Screen>
  );
}
