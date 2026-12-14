import CalorieHero from '@/components/CalorieHero';
import CopyButton from '@/components/CopyButton';
import EmptyState from '@/components/EmptyState';
import LoadingView from '@/components/LoadingView';
import MacroProgress from '@/components/MacroProgress';
import { TAB_BAR_FAB_SPACE } from '@/components/AppTabBar';
import Screen from '@/components/Screen';
import ScanPromo from '@/components/ScanPromo';
import ShareButton from '@/components/ShareButton';
import TodayMeals from '@/components/TodayMeals';
import WaterTracker from '@/components/WaterTracker';
import HomeHealthCard, { BodyProgressCard } from '@/components/health/HomeHealthCard';
import { LangChip } from '@/components/body/shared';
import { useScanLang } from '@/components/scan/ScanLang';
import { useGoals } from '@/hooks/useGoals';
import { useHealth } from '@/hooks/useHealth';
import { useMeals } from '@/hooks/useMeals';
import { useWater } from '@/hooks/useWater';
import { formatToday } from '@/i18n/app';
import { spacing, typography } from '@/styles/global';
import { filterToday } from '@/utils/dates';
import { getTotals } from '@/utils/macros';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';

export default function HomeScreen() {
  const { ta, lang, row, text } = useScanLang();
  const { meals, status, now, reload, retry } = useMeals();
  const { goals, loaded } = useGoals();
  const health = useHealth();
  const water = useWater();

  const todayMeals = filterToday(meals, now);
  const totals = getTotals(todayMeals);
  const h = now.getHours();
  const greeting = h < 12 ? ta('greet.morning') : h < 18 ? ta('greet.afternoon') : ta('greet.evening');

  return (
    <Screen bottomInset={TAB_BAR_FAB_SPACE}>
      <View style={[styles.bar, row]}>
        <View style={styles.greet}>
          <Text style={[typography.title, styles.hello, text]} accessibilityRole='header' numberOfLines={1} adjustsFontSizeToFit>{greeting}</Text>
          <Text style={[typography.caption, text]}>{formatToday(now, lang)}</Text>
        </View>
        <View style={[styles.tools, row]}>
          <LangChip />
          <CopyButton meals={todayMeals} goals={goals} />
          <ShareButton meals={todayMeals} goals={goals} />
        </View>
      </View>

      {status === 'loading' || !loaded ? (
        <LoadingView />
      ) : status === 'error' ? (
        <EmptyState
          icon='alert-circle-outline'
          actionIcon='refresh'
          title={ta('meals.loadFail')}
          message={ta('meals.loadFailBody')}
          actionLabel={ta('common.retry')}
          onAction={retry}
        />
      ) : (
        <>
          <CalorieHero consumed={totals.calories} goal={goals.calories} />
          <MacroProgress totals={totals} goals={goals} />
          <ScanPromo />
          <TodayMeals meals={todayMeals} hasHistory={meals.length > todayMeals.length} onDelete={reload} />
          <WaterTracker glasses={water.glasses} onAdd={water.add} onRemove={water.remove} />
          {/* Profile data failing to load must never hide the meals above, so the card simply stays out */}
          {health.status === 'ready' && health.snap && <HomeHealthCard snap={health.snap} resolved={health.snap.resolved} />}
          <BodyProgressCard />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  tools: { alignItems: 'center', gap: spacing.sm },
  greet: { flex: 1, minWidth: 0, gap: 0 },
  hello: { fontSize: 26, lineHeight: 34 },
});
