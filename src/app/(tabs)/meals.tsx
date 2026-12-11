import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import MealItem from '@/components/MealItem';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { clearAllMeals, getMeals, Meal } from '@/storage/meals';
import { colors, spacing } from '@/styles/global';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

export default function AllMealsScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMeals = useCallback(async () => {
    setMeals(await getMeals());
    setLoading(false);
  }, []);

  const handleClearAll = () => {
    Alert.alert('Clear all meals', 'This will permanently delete every logged meal.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear all',
        style: 'destructive',
        onPress: async () => {
          await clearAllMeals();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          loadMeals();
        },
      },
    ]);
  };

  useFocusEffect(
    useCallback(() => {
      loadMeals();
    }, [loadMeals]),
  );

  return (
    <Screen>
      <ScreenHeader
        title='All meals'
        subtitle={meals.length ? `${meals.length} logged` : undefined}
      />
      {loading ? (
        <View style={{ paddingVertical: 80 }}>
          <ActivityIndicator color={colors.primary} />
        </View>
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
            {meals.map((meal) => (
              <MealItem key={meal.id} {...meal} onDelete={loadMeals} />
            ))}
          </View>
          <Button title='Clear all meals' icon='trash-outline' variant='danger' onPress={handleClearAll} />
        </>
      )}
    </Screen>
  );
}
