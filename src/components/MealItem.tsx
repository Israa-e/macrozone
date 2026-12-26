import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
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
  /** 'home' = compact card of the dashboard, 'diary' = full card of the Meals tab (edit and delete buttons). */
  variant?: 'home' | 'diary';
  /** Called after the meal is deleted or edited, so the list reloads. */
  onDelete: () => void;
};

export default function MealItem({ id, name, calories, protein, carbs, fat, createdAt, source, variant = 'home', onDelete }: MealItemProps) {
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
    // No entering animation here: a Reanimated entering animation on cards that mount while their tab is not on screen could
    // stay at opacity 0, leaving an empty gap where the meal should be (the totals still counted it).
    <View>
      <Card style={styles.card}>
        {variant === 'diary' ? (
          <View style={[styles.top, row]}>
            <PressableScale
              onPress={() => setEditing(true)}
              onLongPress={() => setConfirming(true)}
              accessibilityRole='button'
              accessibilityLabel={`${name}, ${calories} ${ta('common.kcal')}`}
              accessibilityHint={ta('meal.editHint')}
              to={0.98}
              style={[styles.diaryMain, row]}
            >
              <FoodThumb name={name} />
              <View style={styles.info}>
                <Text style={[typography.heading, text]} numberOfLines={2}>{name}</Text>
                <Text style={[styles.sub, text]}>{formatTime(createdAt, lang)} · {calories} {ta('common.kcal')}</Text>
                <View style={[styles.chips, row]}>
                  <Dot color={colors.protein} value={protein} unit={ta('common.g')} />
                  <Dot color={colors.carbs} value={carbs} unit={ta('common.g')} />
                  <Dot color={colors.fat} value={fat} unit={ta('common.g')} />
                  {source === 'ai-scan' && <EstPill row={row} label={ta('meal.aiEstimate')} />}
                </View>
              </View>
            </PressableScale>
            <View style={[styles.actions, row]}>
              <Pressable onPress={() => setEditing(true)} hitSlop={8} accessibilityRole='button' accessibilityLabel={`${ta('common.edit')} ${name}`} style={styles.iconBtn}>
                <Ionicons name='create-outline' size={20} color={colors.textSecondary} />
              </Pressable>
              <Pressable onPress={() => setConfirming(true)} hitSlop={8} accessibilityRole='button' accessibilityLabel={`${ta('common.delete')} ${name}`} style={styles.iconBtn}>
                <Ionicons name='trash-outline' size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>
        ) : (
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
              <View style={[styles.titleRow, row]}>
                <Text style={[typography.heading, text, { flex: 1 }]} numberOfLines={2}>{name}</Text>
                <Text style={styles.calHome}>{calories} {ta('common.kcal')}</Text>
              </View>
              <View style={[styles.chips, row]}>
                {source === 'ai-scan' ? (
                  <EstPill row={row} label={ta('meal.aiEstimate')} />
                ) : (
                  <>
                    <Chip label={ta('macro.proteinShort')} value={protein} bg={colors.secondarySoft} fg={colors.secondaryText} />
                    <Chip label={ta('macro.carbsShort')} value={carbs} bg={colors.accentSoft} fg={colors.accentText} />
                    <Chip label={ta('macro.fatShort')} value={fat} bg={colors.lavenderSoft} fg={colors.lavenderText} />
                  </>
                )}
              </View>
            </View>
          </PressableScale>
        )}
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
    </View>
  );
}

function Dot({ color, value, unit }: { color: string; value: number; unit: string }) {
  return (
    <View style={styles.dotWrap}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.dotText}>{value}{unit}</Text>
    </View>
  );
}

function EstPill({ row, label }: { row: object; label: string }) {
  return (
    <View style={[styles.est, row]}>
      <Ionicons name='sparkles' size={12} color={colors.lavenderText} />
      <Text style={styles.estText}>{label}</Text>
    </View>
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
  top: { alignItems: 'flex-start', gap: spacing.sm },
  diaryMain: { flex: 1, minWidth: 0, alignItems: 'center', gap: spacing.md },
  info: { flex: 1, minWidth: 0, gap: 4 },
  titleRow: { alignItems: 'flex-start', gap: spacing.sm },
  sub: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.textSecondary },
  calHome: { fontSize: 14, lineHeight: 22, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  chips: { flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 },
  est: { alignItems: 'center', gap: 4, backgroundColor: colors.lavenderSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  estText: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: colors.lavenderText },
  actions: { gap: spacing.xs },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  dotWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotText: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  chip: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 1 },
  chipText: { fontSize: 12, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
