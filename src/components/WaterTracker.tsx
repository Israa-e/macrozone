import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Card from './Card';
import PressableScale from './PressableScale';
import AnimatedWaterBottle from '@/components/art/AnimatedWaterBottle';
import { useScanLang } from '@/components/scan/ScanLang';
import { WATER_GOAL_GLASSES } from '@/storage/water';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = { glasses: number; onAdd: () => void; onRemove: () => void };

/** Hydration card: a smiling bottle that fills up, with a glass counter and one-tap +/-. */
export default function WaterTracker({ glasses, onAdd, onRemove }: Props) {
  const { ta, row, text } = useScanLang();
  const done = glasses >= WATER_GOAL_GLASSES;
  const [pulse, setPulse] = useState(0); // bumped on each add to replay the bottle's celebration
  return (
    <Card tone='water' style={[styles.card, row]}>
      <AnimatedWaterBottle size={104} level={glasses / WATER_GOAL_GLASSES} pulse={pulse} />
      <View style={styles.body}>
        <Text style={[styles.title, text]}>{ta('water.title')}</Text>
        <Text style={[styles.count, text]} accessibilityLiveRegion='polite'>
          {ta('water.count', { n: glasses, goal: WATER_GOAL_GLASSES })}
        </Text>
        <Text style={[typography.caption, text]}>{done ? ta('water.done') : ta('water.hint')}</Text>
        <View style={[styles.btns, row]}>
          <PressableScale
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onRemove();
            }}
            disabled={glasses === 0}
            accessibilityRole='button'
            accessibilityLabel={ta('water.remove')}
            style={[styles.round, styles.minus, glasses === 0 && { opacity: 0.4 }]}
            to={0.88}
          >
            <Ionicons name='remove' size={22} color={colors.waterText} />
          </PressableScale>
          <PressableScale
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setPulse((p) => p + 1);
              onAdd();
            }}
            accessibilityRole='button'
            accessibilityLabel={ta('water.add')}
            style={[styles.round, styles.plus]}
            to={0.88}
          >
            <Ionicons name='add' size={24} color={colors.onPrimary} />
          </PressableScale>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.md },
  body: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '800', color: colors.waterText },
  count: { fontSize: 20, lineHeight: 28, fontWeight: '800', color: colors.text },
  btns: { gap: spacing.sm, marginTop: spacing.sm },
  round: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  minus: { backgroundColor: colors.surface },
  plus: { backgroundColor: colors.waterText },
});
