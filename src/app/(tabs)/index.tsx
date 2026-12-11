import CalorieHero from '@/components/CalorieHero';
import Card from '@/components/Card';
import CopyButton from '@/components/CopyButton';
import EmptyState from '@/components/EmptyState';
import LoadingView from '@/components/LoadingView';
import MacroProgress from '@/components/MacroProgress';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import ShareButton from '@/components/ShareButton';
import TodayMeals from '@/components/TodayMeals';
import { useGoals } from '@/hooks/useGoals';
import { useMeals } from '@/hooks/useMeals';
import { spacing, typography } from '@/styles/global';
import { filterToday } from '@/utils/dates';
import { getGreeting, getTotals } from '@/utils/macros';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  const { meals, status, reload, retry } = useMeals();
  const { goals, loaded } = useGoals();

  const now = new Date();
  const todayMeals = filterToday(meals, now);
  const totals = getTotals(todayMeals);
  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <Screen>
      <ScreenHeader
        subtitle={date}
        title={getGreeting(now)}
        right={
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <CopyButton meals={todayMeals} goals={goals} />
            <ShareButton meals={todayMeals} goals={goals} />
          </View>
        }
      />
      {status === 'loading' || !loaded ? (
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
      ) : (
        <>
          <CalorieHero consumed={totals.calories} goal={goals.calories} />
          <Card style={{ gap: spacing.lg }}>
            <Text style={typography.heading}>Macros</Text>
            <MacroProgress totals={totals} goals={goals} />
          </Card>
          <TodayMeals meals={todayMeals} hasHistory={meals.length > todayMeals.length} onDelete={reload} />
        </>
      )}
    </Screen>
  );
}
