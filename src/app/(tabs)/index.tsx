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
import HomeHealthCard from '@/components/health/HomeHealthCard';
import { useGoals } from '@/hooks/useGoals';
import { useHealth } from '@/hooks/useHealth';
import { useMeals } from '@/hooks/useMeals';
import { spacing, typography } from '@/styles/global';
import { filterToday } from '@/utils/dates';
import { getGreeting, getTotals } from '@/utils/macros';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  const { meals, status, now, reload, retry } = useMeals();
  const { goals, loaded } = useGoals();
  const health = useHealth();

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
          {/* Profile data failing to load must never hide the meals above, so the card simply stays out */}
          {health.status === 'ready' && health.snap && <HomeHealthCard snap={health.snap} resolved={health.snap.resolved} />}
          <TodayMeals meals={todayMeals} hasHistory={meals.length > todayMeals.length} onDelete={reload} />
        </>
      )}
    </Screen>
  );
}
