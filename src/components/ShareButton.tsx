import { Alert, Share } from 'react-native';
import IconButton from './IconButton';
import { Goals } from '@/storage/goals';
import { Meal } from '@/storage/meals';
import { buildSummary } from '@/utils/macros';

/** `meals` are today's meals. */
export default function ShareButton({ meals, goals }: { meals: Meal[]; goals: Goals }) {
  const handleShare = async () => {
    if (meals.length === 0) {
      Alert.alert('Nothing to share yet', 'Log a meal today, then share your daily summary.');
      return;
    }
    await Share.share({ message: buildSummary(meals, goals) });
  };

  return <IconButton icon='share-outline' label='Share daily summary' onPress={handleShare} />;
}
