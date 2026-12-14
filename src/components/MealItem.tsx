import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Card from './Card';
import ConfirmDialog from './ConfirmDialog';
import MealEditSheet from './MealEditSheet';
import PressableScale from './PressableScale';
import FoodThumb from '@/components/art/FoodThumb';
import { useScanLang } from '@/components/scan/ScanLang';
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
  /** Called after the meal is deleted or edited, so the list reloads. */
  onDelete: () => void;
};

export default function MealItem({ id, name, calories, protein, carbs, fat, createdAt, source, index = 0, onDelete }: MealItemProps) {
  const { ta, row, text, lang } = useScanLang();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);

  const remove = async () => {
    setConfirming(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await deleteMeal(id);
    onDelete();
  };

  return (
    <Animated.View entering={FadeInDown.duration(300).delay(Math.min(index, 6) * 40)}>
      <Card style={styles.card}>
        {/* Only the top part is one big button; the action buttons below sit outside it (no button inside a button). */}
        <PressableScale
          onPress={() => setEditing(true)}
          onLongPress={() => setConfirming(true)}
          accessibilityRole='button'
          accessibilityLabel={`${name}, ${calories} ${ta('common.kcal')}`}
          accessibilityHint={ta('meal.editHint')}
          to={0.98}
          style={[styles.top, row]}
        >
          <FoodThumb name={name} />
          <View style={styles.info}>
            <Text style={[typography.heading, text]} numberOfLines={2}>{name}</Text>
            <View style={[styles.chips, row]}>
              <Chip label='P' value={protein} bg={colors.secondarySoft} fg={colors.secondaryText} />
              <Chip label='C' value={carbs} bg={colors.accentSoft} fg={colors.accentText} />
              <Chip label='F' value={fat} bg={colors.lavenderSoft} fg={colors.lavenderText} />
            </View>
          </View>
          <View style={styles.right}>
            <Text style={styles.cal}>{calories}</Text>
            <Text style={typography.caption}>{ta('common.kcal')}</Text>
          </View>
        </PressableScale>
        <View style={[styles.bottom, row]}>
          <View style={[styles.meta, row]}>
            <Text style={typography.caption}>{formatTime(createdAt, lang)}</Text>
            {source === 'ai-scan' && (
              <View style={[styles.est, row]}>
                <Ionicons name='sparkles' size={12} color={colors.lavenderText} />
                <Text style={styles.estText}>{ta('meal.aiEstimate')}</Text>
              </View>
            )}
          </View>
          <View style={[styles.actions, row]}>
            <Pressable onPress={() => setEditing(true)} hitSlop={8} accessibilityRole='button' accessibilityLabel={`${ta('common.edit')} ${name}`} style={styles.iconBtn}>
              <Ionicons name='create-outline' size={18} color={colors.primary} />
            </Pressable>
            <Pressable onPress={() => setConfirming(true)} hitSlop={8} accessibilityRole='button' accessibilityLabel={`${ta('common.delete')} ${name}`} style={[styles.iconBtn, styles.iconDanger]}>
              <Ionicons name='trash-outline' size={18} color={colors.alert} />
            </Pressable>
          </View>
        </View>
      </Card>

      <ConfirmDialog
        visible={confirming}
        destructive
        title={ta('meal.delete')}
        message={ta('meal.deleteBody', { name })}
        confirmLabel={ta('common.delete')}
        cancelLabel={ta('common.cancel')}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
      <MealEditSheet
        visible={editing}
        meal={{ id, name, calories, protein, carbs, fat }}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          onDelete();
        }}
      />
    </Animated.View>
  );
}

function Chip({ label, value, bg, fg }: { label: string; value: number; bg: string; fg: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={[styles.chipText, { color: fg }]}>{label}{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.md },
  top: { alignItems: 'center', gap: spacing.md },
  info: { flex: 1, minWidth: 0, gap: 2 },
  chips: { flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 4 },
  right: { alignItems: 'center', minWidth: 50 },
  cal: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  bottom: { alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  meta: { alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  est: { alignItems: 'center', gap: 4, backgroundColor: colors.lavenderSoft, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  estText: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.lavenderText },
  actions: { gap: spacing.sm },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  iconDanger: { backgroundColor: colors.alertLight },
  chip: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 1 },
  chipText: { fontSize: 12, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
