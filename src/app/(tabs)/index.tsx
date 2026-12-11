import CalorieHero from '@/components/CalorieHero';
import Card from '@/components/Card';
import CopyButton from '@/components/CopyButton';
import MacroProgress from '@/components/MacroProgress';
import RecentMeals from '@/components/RecentMeals';
import ReminderToggle from '@/components/ReminderToggle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import ShareButton from '@/components/ShareButton';
import { getMeals, Meal } from '@/storage/meals';
import { colors } from '@/styles/global';
import { getGreeting, getTotals, GOALS } from '@/utils/macros';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

export default function HomeScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMeals = useCallback(async () => {
    const data = await getMeals();
    setMeals(data);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMeals();
    }, [loadMeals]),
  );

  const totals = getTotals(meals);
  const date = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Screen>
      <ScreenHeader
        subtitle={date}
        title={`${getGreeting()} 👋`}
        right={<ShareButton meals={meals} />}
      />
      {loading ? (
        <View style={{ paddingVertical: 80 }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <>
          <CalorieHero consumed={totals.calories} goal={GOALS.calories} />
          <Card>
            <MacroProgress totals={totals} goals={GOALS} />
          </Card>
          <RecentMeals meals={meals} onDelete={loadMeals} />
          <ReminderToggle />
          <CopyButton meals={meals} />
        </>
      )}
    </Screen>
  );
}
