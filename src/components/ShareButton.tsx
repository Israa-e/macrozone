import { Alert, Share } from 'react-native';
import IconButton from './IconButton';
import { useScanLang } from '@/components/scan/ScanLang';
import { Goals } from '@/storage/goals';
import { Meal } from '@/storage/meals';
import { useSummaryLabels } from '@/components/useSummaryLabels';
import { buildSummary } from '@/utils/macros';

/** `meals` are today's meals. */
export default function ShareButton({ meals, goals }: { meals: Meal[]; goals: Goals }) {
  const { ta } = useScanLang();
  const labels = useSummaryLabels();
  const handleShare = async () => {
    if (meals.length === 0) {
      Alert.alert(ta('share.emptyTitle'), ta('share.emptyBody'));
      return;
    }
    await Share.share({ message: buildSummary(meals, goals, labels) });
  };

  return <IconButton icon='share-outline' label={ta('share.label')} onPress={handleShare} />;
}
