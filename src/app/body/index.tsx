import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MEASURE_KEYS, MeasureKey, changeOf, completion, latestDate, seriesOf } from '@/body/measurements';
import { describeChange } from '@/components/body/CompareTable';
import { Chips, LangChip, dayLabel, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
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
import { measureName } from '@/i18n/body';
import { colors, radius, spacing, typography } from '@/styles/global';

const LRM = '‎';
const HEADLINE: MeasureKey[] = ['waist', 'hips', 'chest'];

function Body() {
  const { lang, tb, rtl, row, text } = useScanLang();
  const { records, weights, data, status, retry } = useBody();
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
      <Text style={[typography.caption, text]}>{tb('body.privacy')}</Text>
      {data === 'damaged' && <Text style={[styles.warn, text]}>{tb('body.corrupt')}</Text>}
      {data === 'future' && <Text style={[styles.warn, text]}>{tb('body.future')}</Text>}

      <View style={[styles.two, row]}>
        <View style={[styles.tile, styles.tileStrong]}>
          <Text style={[typography.caption, text, { color: colors.sageLight }]}>{tb('body.weight')}</Text>
          <Text style={[styles.big, { color: colors.onPrimary }]} numberOfLines={1} adjustsFontSizeToFit>{weight ? weight.kg.toFixed(1) : tb('none')}</Text>
          <Text style={[typography.caption, text, { color: colors.sageLight }]}>{weight ? tb('kg') : ' '}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={[typography.caption, text]}>{tb('body.lastDate')}</Text>
          <Text style={[styles.mid, text]} numberOfLines={2} adjustsFontSizeToFit>{last ? dayLabel(last, lang) : tb('body.never')}</Text>
        </View>
      </View>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('body.completion', { n: comp.done, total: comp.total })}</Text>
        <ProgressBar value={comp.done} goal={comp.total} color={colors.sage} height={10} />
        <Text style={[typography.caption, text]}>{tb('body.completionHelp')}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('body.latest')}</Text>
        {HEADLINE.map((k) => {
          const c = changeOf(records, k);
          return (
            <View key={k} style={[styles.line, row]}>
              <View style={styles.flex}>
                <Text style={[typography.body, text, { fontWeight: '600' }]}>{measureName(lang, k)}</Text>
                <Text style={[typography.caption, text]}>{c.latest ? `${c.previous ? describeChange(tb, c.diffCm) : tb('hist.noPrevious')}` : tb('body.notRecorded')}</Text>
              </View>
              <Text style={[typography.heading, styles.num]}>{c.latest ? `${LRM}${c.latest.value.toFixed(1)} ${tb('cm')}` : tb('none')}</Text>
            </View>
          );
        })}
      </Card>

      {records.length === 0 ? (
        <Card style={styles.card}>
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
              summary={`${tb('hist.chartSummary', { name })}: ${points.map((p) => tb('hist.valueOn', { v: p.value.toFixed(1), d: dayLabel(p.date, lang) })).join(', ')}`}
              formatDay={(iso) => dayLabel(iso.slice(0, 10), lang).replace(/ \d{4}$/, '')}
            />
          ) : (
            <Text style={[typography.caption, text]}>{tb('body.chartEmpty')}</Text>
          )}
        </Card>
      )}

      <Button title={tb('body.start')} icon='add' onPress={() => router.push('/body/session')} />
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
  flex: { flex: 1, minWidth: 0 },
  two: { gap: spacing.md },
  line: { alignItems: 'center', gap: spacing.md },
  tile: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: 2 },
  tileStrong: { backgroundColor: colors.primary, borderColor: colors.primary },
  big: { fontSize: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
  mid: { fontSize: 20, fontWeight: '700', color: colors.text },
  num: { fontVariant: ['tabular-nums'] },
  warn: { color: colors.alert, fontSize: 13 },
});
