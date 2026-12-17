import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';
import IconButton from './IconButton';
import { useScanLang } from '@/components/scan/ScanLang';
import { Goals } from '@/storage/goals';
import { Meal } from '@/storage/meals';
import { useSummaryLabels } from '@/components/useSummaryLabels';
import { buildSummary } from '@/utils/macros';

/** `meals` are today's meals. */
export default function CopyButton({ meals, goals }: { meals: Meal[]; goals: Goals }) {
  const { ta } = useScanLang();
  const labels = useSummaryLabels();
  const handleCopy = async () => {
    if (meals.length === 0) {
      Alert.alert(ta('copy.emptyTitle'), ta('copy.emptyBody'));
      return;
    }
    await Clipboard.setStringAsync(buildSummary(meals, goals, labels));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(ta('copy.doneTitle'), ta('copy.doneBody'));
  };

  return <IconButton icon='copy-outline' label={ta('copy.label')} onPress={handleCopy} />;
}
