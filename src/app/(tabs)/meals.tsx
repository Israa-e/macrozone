import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import LoadingView from '@/components/LoadingView';
import MealItem from '@/components/MealItem';
import { TAB_BAR_FAB_SPACE } from '@/components/AppTabBar';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useScanLang } from '@/components/scan/ScanLang';
import { useMeals } from '@/hooks/useMeals';
import { clearAllMeals } from '@/storage/meals';
import { spacing, typography } from '@/styles/global';
import { groupByDay } from '@/utils/dates';
import { getTotals } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Text from '@/components/Text';

export default function AllMealsScreen() {
  const { ta, lang, row, text } = useScanLang();
  const [confirmClear, setConfirmClear] = useState(false);
  const { meals, status, now, reload, retry } = useMeals();

  const handleClearAll = async () => {
    setConfirmClear(false);
    await clearAllMeals();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    reload();
  };

  return (
    <Screen bottomInset={TAB_BAR_FAB_SPACE}>
      <ScreenHeader
        title={ta('meals.title')}
        subtitle={meals.length ? (meals.length === 1 ? ta('meals.count1') : ta('meals.count', { n: meals.length })) : undefined}
      />
      {status === 'loading' ? (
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
      ) : meals.length === 0 ? (
        <EmptyState
          title={ta('meals.none')}
          message={ta('meals.noneBody')}
          actionLabel={ta('meals.first')}
          onAction={() => router.push('/add-meal')}
        />
      ) : (
        <>
          {groupByDay(meals, now, lang).map((group) => (
            <View key={group.key} style={{ gap: spacing.md }}>
              <View style={[{ justifyContent: 'space-between', alignItems: 'baseline' }, row]}>
                <Text style={[typography.heading, text]}>{group.label}</Text>
                <Text style={[typography.caption, typography.numeric]}>
                  {getTotals(group.meals).calories} {ta('common.kcal')}
                </Text>
              </View>
              {group.meals.map((meal, i) => (
                <MealItem key={meal.id} {...meal} index={i} onDelete={reload} />
              ))}
            </View>
          ))}
          <Button title={ta('meals.clear')} icon='trash-outline' variant='danger' onPress={() => setConfirmClear(true)} />
          <ConfirmDialog
            visible={confirmClear}
            destructive
            title={ta('meals.clearTitle')}
            message={ta('meals.clearBody')}
            confirmLabel={ta('meals.clearConfirm')}
            cancelLabel={ta('common.cancel')}
            onConfirm={handleClearAll}
            onCancel={() => setConfirmClear(false)}
          />
        </>
      )}
    </Screen>
  );
}
