import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';
import Button from './Button';
import { Meal } from '@/storage/meals';
import { buildSummary } from '@/utils/macros';

export default function CopyButton({ meals }: { meals: Meal[] }) {
  const handleCopy = async () => {
    await Clipboard.setStringAsync(buildSummary(meals));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', 'Macro summary copied to clipboard.');
  };

  return <Button title='Copy summary' icon='copy-outline' variant='secondary' onPress={handleCopy} />;
}
