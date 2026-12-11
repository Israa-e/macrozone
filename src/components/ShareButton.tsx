import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, Share, StyleSheet } from 'react-native';
import { Meal } from '@/storage/meals';
import { colors, radius } from '@/styles/global';
import { buildSummary } from '@/utils/macros';

export default function ShareButton({ meals }: { meals: Meal[] }) {
  const handleShare = async () => {
    if (meals.length === 0) {
      Alert.alert('Nothing to share yet', 'Log a meal first, then share your daily summary.');
      return;
    }
    await Share.share({ message: buildSummary(meals) });
  };

  return (
    <Pressable
      onPress={handleShare}
      accessibilityRole='button'
      accessibilityLabel='Share daily summary'
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name='share-outline' size={20} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
