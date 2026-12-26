import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Card from '@/components/Card';
import PressableScale from '@/components/PressableScale';
import ProgressBar from '@/components/ProgressBar';
import { ProgressScene, ScaleScene } from '@/components/art/Scenes';
import { useScanLang } from '@/components/scan/ScanLang';
import { Resolved } from '@/health/profile';
import { currentAndPrevious, goalProgress, MAINTAIN_BAND_KG, WeightEntry } from '@/health/weight';
import { useMeasure } from '@/hooks/useMeasure';
import { translateHealth as th } from '@/i18n/health';
import { HealthSnapshot } from '@/storage/health';
import { colors, radius, spacing, typography } from '@/styles/global';

type Props = { snap: HealthSnapshot; resolved: Resolved | null };

/** Home summary of the profile: current weight, change, goal progress and where the calorie target comes from. */
export default function HomeHealthCard({ snap, resolved }: Props) {
  const { ta, lang, row, text, rtl, int } = useScanLang();
  const m = useMeasure();
  const unit = m.weightLabel;

  if (snap.profile.status !== 'ok') {
    return (
      <Card tone='teal' style={styles.card}>
        <View style={[styles.top, row]}>
          <ScaleScene size={88} />
          <View style={styles.flex}>
            <Text style={[typography.heading, text]}>{ta('weight.setup')}</Text>
            <Text style={[typography.caption, text]}>
              {ta('weight.setupBody')} {snap.profile.status === 'invalid' ? ta('weight.setupInvalid') : ''}
            </Text>
          </View>
        </View>
        <Button title={ta('weight.setupCta')} icon='person-outline' onPress={() => router.push('/profile')} />
      </Card>
    );
  }

  const profile = snap.profile.profile;
  const { current, previous } = currentAndPrevious(snap.weights as WeightEntry[]);
  const progress =
    current && profile.goalStartWeightKg !== undefined ? goalProgress(profile.goal, profile.goalStartWeightKg, current.kg, profile.targetWeightKg) : null;
  const delta = current && previous ? Math.round((current.kg - previous.kg) * 10) / 10 : null;

  return (
    <PressableScale onPress={() => router.push('/weight')} accessibilityRole='button' accessibilityLabel={ta('weight.title')} to={0.98}>
      <Card style={styles.card}>
        <View style={[styles.top, row]}>
          <ScaleScene size={88} />
          <View style={styles.flex}>
            <Text style={[typography.label, text]}>{ta('weight.current')}</Text>
            <View style={[styles.bigRow, row]}>
              <Text style={styles.big}>{current ? m.wt(current.kg) : '—'}</Text>
              {current && <Text style={typography.caption}>{unit}</Text>}
              {delta !== null && delta !== 0 && (
                <View style={[styles.pill, delta < 0 ? styles.pillDown : styles.pillUp]}>
                  <Text style={[styles.pillText, { color: delta < 0 ? colors.mintText : colors.accentText }]}>{m.wtDelta(delta)}</Text>
                </View>
              )}
            </View>
          </View>
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.textSecondary} />
        </View>

        {progress?.kind === 'toward' && (
          <View style={{ gap: spacing.xs }}>
            <ProgressBar value={progress.pct * 100} goal={100} color={colors.mint} height={10} />
            <Text style={[typography.caption, text]}>
              {progress.reached ? th(lang, 'progress.reached') : th(lang, 'progress.toGo', { n: m.wt(progress.remainingKg), unit })} · {th(lang, 'progress.target', { b: m.wt(profile.targetWeightKg as number), unit })}
            </Text>
          </View>
        )}
        {progress?.kind === 'hold' && <Text style={[typography.caption, text]}>{progress.withinBand ? th(lang, 'progress.holdOk', { n: m.wtTrim(MAINTAIN_BAND_KG), unit }) : th(lang, 'progress.holdOff', { n: m.wt(Math.abs(progress.deltaKg)), unit })}</Text>}
        {progress?.kind === 'change' && <Text style={[typography.caption, text]}>{th(lang, 'progress.change', { n: m.wtDelta(progress.deltaKg), unit })}</Text>}
        {!current && <Text style={[typography.caption, text]}>{ta('weight.tapFirst')}</Text>}

        {resolved && (
          <Text style={[typography.caption, text]}>
            {ta('weight.target', { n: int(resolved.goals.calories), src: resolved.calorieSource === 'auto' ? ta('weight.auto') : ta('weight.manual') })}
          </Text>
        )}
      </Card>
    </PressableScale>
  );
}

/** Entry card for body measurements and the 3D avatar. */
export function BodyProgressCard() {
  const { ta, row, text, rtl } = useScanLang();
  return (
    <PressableScale onPress={() => router.push('/body')} accessibilityRole='button' accessibilityLabel={ta('body.title')} to={0.98}>
      <Card tone='lavender' style={[styles.top, row, { paddingVertical: spacing.md }]}>
        <ProgressScene size={92} />
        <View style={styles.flex}>
          <Text style={[typography.heading, text]}>{ta('body.title')}</Text>
          <Text style={[typography.caption, text]}>{ta('body.body')}</Text>
        </View>
        <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.lavenderText} />
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  bigRow: { alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' },
  big: { fontSize: 34, lineHeight: 42, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  pill: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 2 },
  pillDown: { backgroundColor: colors.mintSoft },
  pillUp: { backgroundColor: colors.accentSoft },
  pillText: { fontWeight: '800', fontSize: 13, lineHeight: 20, fontVariant: ['tabular-nums'] },
});
