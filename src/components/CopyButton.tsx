import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';
import IconButton from './IconButton';
import { Goals } from '@/storage/goals';
import { Meal } from '@/storage/meals';
import { buildSummary } from '@/utils/macros';

/** `meals` are today's meals. */
export default function CopyButton({ meals, goals }: { meals: Meal[]; goals: Goals }) {
  const handleCopy = async () => {
    if (meals.length === 0) {
      Alert.alert('Nothing to copy yet', 'Log a meal today, then copy your daily summary.');
      return;
    }
    await Clipboard.setStringAsync(buildSummary(meals, goals));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', 'Macro summary copied to clipboard.');
  };

  return <IconButton icon='copy-outline' label='Copy daily summary' onPress={handleCopy} />;
}
