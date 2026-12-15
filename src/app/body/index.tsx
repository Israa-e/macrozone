import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { MEASURE_KEYS, MeasureKey, changeOf, completion, latestDate, seriesOf } from '@/body/measurements';
import { lenText, weightText } from '@/body/units';
import { describeChange } from '@/components/body/CompareTable';
import { LengthUnitPicker } from '@/components/body/UnitPicker';
import { Chips, LangChip, dayLabel, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import MeasurementCard from '@/components/body/MeasurementCard';
import { ProgressScene, TapeScene } from '@/components/art/Scenes';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import WeightChart from '@/components/health/WeightChart';
import LoadingView from '@/components/LoadingView';
import ProgressBar from '@/components/ProgressBar';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { currentAndPrevious } from '@/health/weight';
import { useBody } from '@/hooks/useBody';
import { useUnits } from '@/hooks/useUnits';
import { measureName } from '@/i18n/body';
import { colors, radius, spacing, typography } from '@/styles/global';

const LRM = '‎';
const HEADLINE: MeasureKey[] = ['waist', 'hips', 'chest'];

function Body() {
  const { lang, tb, rtl, row, text } = useScanLang();
  const { records, weights, data, status, retry } = useBody();
  const { length, weight: weightUnit } = useUnits();
  const [pick, setPick] = useState<MeasureKey | null>(null);

  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={tb('err.load')} message='' actionLabel={tb('err.retry')} onAction={retry} />
      </Screen>
    );
  }

  const weight = currentAndPrevious(weights).current;
  const comp = completion(records);
  const last = latestDate(records);
  const measured = MEASURE_KEYS.filter((k) => !comp.missing.includes(k));
  const chartKey = pick && measured.includes(pick) ? pick : measured.includes('waist') ? 'waist' : measured[0] ?? null;
  const points = chartKey ? seriesOf(records, chartKey) : [];
  const name = chartKey ? measureName(lang, chartKey) : '';

  return (
    <Screen>
      <ScreenHeader title={tb('body.title')} subtitle={tb('body.subtitle')} rtl={rtl} onBack={goBack} backLabel={tb('back')} right={<LangChip />} />
      <Card tone='yellow' style={[styles.banner, row]}>
        <TapeScene size={104} />
        <Text style={[typography.caption, text, styles.flex, { color: colors.text }]}>{tb('body.privacy')}</Text>
      </Card>
      <LengthUnitPicker />
      {data === 'damaged' && <Text style={[styles.warn, text]}>{tb('body.corrupt')}</Text>}
      {data === 'future' && <Text style={[styles.warn, text]}>{tb('body.future')}</Text>}

      <View style={[styles.two, row]}>
        <View style={[styles.tile, styles.tileStrong]}>
          <Text style={[typography.caption, text, { color: colors.primarySoft, fontWeight: '700' }]}>{tb('body.weight')}</Text>
          <Text style={[styles.big, { color: colors.onPrimary }]} numberOfLines={1} adjustsFontSizeToFit>{weight ? weightText(weight.kg, weightUnit) : tb('none')}</Text>
          <Text style={[typography.caption, text, { color: colors.primarySoft, fontWeight: '700' }]}>{weight ? tb(weightUnit) : ' '}</Text>
        </View>
        <View style={[styles.tile, { backgroundColor: colors.lavenderSoft }]}>
          <Text style={[typography.caption, text, { color: colors.lavenderText, fontWeight: '700' }]}>{tb('body.lastDate')}</Text>
          <Text style={[styles.mid, text, { color: colors.lavenderText }]} numberOfLines={2} adjustsFontSizeToFit>{last ? dayLabel(last, lang) : tb('body.never')}</Text>
        </View>
      </View>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('body.completion', { n: comp.done, total: comp.total })}</Text>
        <ProgressBar value={comp.done} goal={comp.total} color={colors.mint} height={12} />
        <Text style={[typography.caption, text]}>{tb('body.completionHelp')}</Text>
      </Card>

      <View style={styles.list}>
        <Text style={[typography.heading, text]}>{tb('body.latest')}</Text>
        {HEADLINE.map((k, i) => {
          const c = changeOf(records, k);
          return (
            <MeasurementCard
              key={k}
              tone={(['teal', 'coral', 'lavender'] as const)[i]}
              label={measureName(lang, k)}
              note={c.latest ? (c.previous && c.diffCm !== 0 ? undefined : c.previous ? describeChange(tb, c.diffCm, length) : tb('hist.noPrevious')) : tb('body.notRecorded')}
              diff={c.diffCm}
              diffLabel={describeChange(tb, c.diffCm, length)}
              value={c.latest ? `${LRM}${lenText(c.latest.value, length)} ${tb(length)}` : tb('none')}
            />
          );
        })}
      </View>

      {records.length === 0 ? (
        <Card style={styles.card}>
          <ProgressScene size={130} />
          <Text style={[typography.heading, text]}>{tb('body.emptyTitle')}</Text>
          <Text style={[typography.body, text]}>{tb('body.emptyBody')}</Text>
        </Card>
      ) : (
        <Card style={styles.card}>
          <Text style={[typography.heading, text]}>{tb('body.chart')}</Text>
          <Chips options={measured.map((k) => ({ value: k, label: measureName(lang, k) }))} value={chartKey} onChange={setPick} label={tb('body.chart')} />
          {points.length >= 2 ? (
            <WeightChart
              entries={points.map((p) => ({ id: p.id, kg: p.value, at: `${p.date}T12:00:00.000Z` }))}
              summary={`${tb('hist.chartSummary', { name })}: ${points.map((p) => tb('hist.valueOn', { v: `${lenText(p.value, length)} ${tb(length)}`, d: dayLabel(p.date, lang) })).join(', ')}`}
              formatDay={(iso) => dayLabel(iso.slice(0, 10), lang).replace(/ \d{4}$/, '')}
            />
          ) : (
            <Text style={[typography.caption, text]}>{tb('body.chartEmpty')}</Text>
          )}
        </Card>
      )}

      <Button title={tb('body.start')} icon='add' variant='accent' onPress={() => router.push('/body/session')} />
      <Button title={tb('body.avatar')} icon='cube-outline' variant='secondary' onPress={() => router.push('/body/avatar')} />
      <Button title={tb('body.goalLink')} icon='flag-outline' variant='secondary' onPress={() => router.push('/body/goal')} />
      <View style={[styles.two, row]}>
        <View style={styles.flex}><Button title={tb('body.guide')} icon='help-circle-outline' variant='secondary' onPress={() => router.push('/body/guide')} /></View>
        <View style={styles.flex}><Button title={tb('body.history')} icon='time-outline' variant='secondary' onPress={() => router.push('/body/history')} /></View>
      </View>
      <Button title={tb('body.compare')} icon='git-compare-outline' variant='secondary' onPress={() => router.push('/body/history')} />
    </Screen>
  );
}

export default function BodyDashboard() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  list: { gap: spacing.sm },
  banner: { alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  two: { gap: spacing.md },
  line: { alignItems: 'center', gap: spacing.md },
  tile: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 2 },
  tileStrong: { backgroundColor: colors.primary },
  big: { fontSize: 34, lineHeight: 42, fontWeight: '800', fontVariant: ['tabular-nums'] },
  mid: { fontSize: 20, lineHeight: 28, fontWeight: '800', color: colors.text },
  num: { fontVariant: ['tabular-nums'] },
  warn: { color: colors.alert, fontSize: 13 },
});
