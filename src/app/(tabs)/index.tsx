import CalorieHero from '@/components/CalorieHero';
import Card from '@/components/Card';
import CopyButton from '@/components/CopyButton';
import MacroProgress from '@/components/MacroProgress';
import RecentMeals from '@/components/RecentMeals';
import ReminderToggle from '@/components/ReminderToggle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import ShareButton from '@/components/ShareButton';
import EmptyState from '@/components/EmptyState';
import LoadingView from '@/components/LoadingView';
import { useMeals } from '@/hooks/useMeals';
import { spacing, typography } from '@/styles/global';
import { getGreeting, getTotals, GOALS } from '@/utils/macros';
import { Text } from 'react-native';

export default function HomeScreen() {
  const { meals, status, reload, retry } = useMeals();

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
        title={getGreeting()}
        right={<ShareButton meals={meals} />}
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
      ) : (
        <>
          <CalorieHero consumed={totals.calories} goal={GOALS.calories} />
          <Card style={{ gap: spacing.lg }}>
            <Text style={typography.heading}>Macros</Text>
            <MacroProgress totals={totals} goals={GOALS} />
          </Card>
          <RecentMeals meals={meals} onDelete={reload} />
          <ReminderToggle />
          <CopyButton meals={meals} />
        </>
      )}
    </Screen>
  );
}
