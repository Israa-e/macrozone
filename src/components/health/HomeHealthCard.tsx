import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ProgressBar from '@/components/ProgressBar';
import { Resolved } from '@/health/profile';
import { currentAndPrevious, goalProgress, WeightEntry } from '@/health/weight';
import { formatDelta, translateHealth as th } from '@/i18n/health';
import { HealthSnapshot } from '@/storage/health';
import { colors, spacing, typography } from '@/styles/global';

type Props = { snap: HealthSnapshot; resolved: Resolved | null };

const kg = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

/** Home summary of the profile: current weight, change, goal progress and where the calorie target comes from. */
export default function HomeHealthCard({ snap, resolved }: Props) {
  if (snap.profile.status !== 'ok') {
    return (
      <Card style={styles.card}>
        <Text style={typography.heading}>Personalize your targets</Text>
        <Text style={typography.caption}>
          Add your details to get a calorie target and track your weight. {snap.profile.status === 'invalid' ? 'Your saved profile could not be read, so please enter it again.' : ''}
        </Text>
        <Button title='Set up profile' icon='person-outline' variant='secondary' onPress={() => router.push('/profile')} />
      </Card>
    );
  }

  const profile = snap.profile.profile;
  const { current, previous } = currentAndPrevious(snap.weights as WeightEntry[]);
  const progress =
    current && profile.goalStartWeightKg !== undefined ? goalProgress(profile.goal, profile.goalStartWeightKg, current.kg, profile.targetWeightKg) : null;
  const delta = current && previous ? Math.round((current.kg - previous.kg) * 10) / 10 : null;

  return (
    <Pressable onPress={() => router.push('/weight')} accessibilityRole='button' accessibilityLabel='Weight tracking'>
      <Card style={styles.card}>
        <View style={styles.top}>
          <View style={styles.flex}>
            <Text style={typography.label}>CURRENT WEIGHT</Text>
            <Text style={styles.big}>{current ? `${kg(current.kg)} kg` : '—'}</Text>
          </View>
          {delta !== null && delta !== 0 && (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{formatDelta(delta)} kg</Text>
            </View>
          )}
          <Ionicons name='chevron-forward' size={20} color={colors.textSecondary} />
        </View>

        {progress?.kind === 'toward' && (
          <View style={{ gap: spacing.xs }}>
            <ProgressBar value={progress.pct * 100} goal={100} color={colors.sage} height={8} />
            <Text style={typography.caption}>
              {progress.reached ? th('en', 'progress.reached') : th('en', 'progress.toGo', { n: kg(progress.remainingKg) })} · {th('en', 'progress.target', { b: kg(profile.targetWeightKg as number) })}
            </Text>
          </View>
        )}
        {progress?.kind === 'hold' && <Text style={typography.caption}>{progress.withinBand ? th('en', 'progress.holdOk') : th('en', 'progress.holdOff', { n: kg(Math.abs(progress.deltaKg)) })}</Text>}
        {progress?.kind === 'change' && <Text style={typography.caption}>{th('en', 'progress.change', { n: formatDelta(progress.deltaKg) })}</Text>}
        {!current && <Text style={typography.caption}>Tap to add your first weight.</Text>}

        {resolved && (
          <Text style={typography.caption}>
            Daily target {resolved.goals.calories.toLocaleString()} kcal · {resolved.calorieSource === 'auto' ? 'automatic' : 'set by you'}
          </Text>
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  big: { fontSize: 30, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  pill: { backgroundColor: colors.sageLight, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 4 },
  pillText: { color: colors.primary, fontWeight: '700', fontSize: 13, fontVariant: ['tabular-nums'] },
});
