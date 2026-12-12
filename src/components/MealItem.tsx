import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Card from './Card';
import { deleteMeal } from '@/storage/meals';
import { colors, radius, spacing, typography } from '@/styles/global';
import { formatTime } from '@/utils/macros';

type MealItemProps = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
  source?: 'manual' | 'ai-scan';
  index?: number;
  onDelete: () => void;
};

export default function MealItem({
  id,
  name,
  calories,
  protein,
  carbs,
  fat,
  createdAt,
  source,
  index = 0,
  onDelete,
}: MealItemProps) {
  const confirmDelete = () => {
    Alert.alert('Delete Meal', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await deleteMeal(id);
          onDelete();
        },
      },
    ]);
  };

  return (
    <Animated.View entering={FadeInDown.duration(300).delay(Math.min(index, 6) * 40)}>
    <Pressable onLongPress={confirmDelete} accessibilityHint='Long press to delete'>
      <Card style={styles.card}>
        <View style={styles.top}>
          <Text style={[typography.heading, styles.name]} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.cal}>
            {calories} <Text style={typography.caption}>kcal</Text>
          </Text>
          <Pressable
            onPress={confirmDelete}
            hitSlop={10}
            accessibilityRole='button'
            accessibilityLabel={`Delete ${name}`}
          >
            <Ionicons name='trash-outline' size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <View style={styles.chips}>
          <Chip label='P' value={protein} color={colors.primary} />
          <Chip label='C' value={carbs} color={colors.sage} />
          <Chip label='F' value={fat} color={colors.sand} />
          {source === 'ai-scan' && <Text style={styles.est}>AI estimate</Text>}
          <Text style={[typography.caption, styles.time]} numberOfLines={1}>{formatTime(createdAt)}</Text>
        </View>
      </Card>
    </Pressable>
    </Animated.View>
  );
}

function Chip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.chip}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={typography.caption}>
        {label} {value}g
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { flex: 1 },
  cal: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.lg, rowGap: 4 },
  time: { marginLeft: 'auto', flexShrink: 0 },
  est: { fontSize: 11, fontWeight: '600', color: colors.primary, backgroundColor: colors.sageLight, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
