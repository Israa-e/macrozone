import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import {
  MEASURE_KEYS,
  MeasureKey,
  RangeKey,
  changeOf,
  compareSnapshots,
  filterRange,
  formatCmDelta,
  recordDays,
  seriesOf,
  snapshotAt,
} from '@/body/measurements';
import CompareTable, { describeChange } from '@/components/body/CompareTable';
import { Chips, LangChip, dayLabel, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import Choice from '@/components/health/Choice';
import WeightChart from '@/components/health/WeightChart';
import LoadingView from '@/components/LoadingView';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useBody } from '@/hooks/useBody';
import { useUnits } from '@/hooks/useUnits';
import { fromCm, lenText } from '@/body/units';
import { measureName } from '@/i18n/body';
import { deleteBodyRecord } from '@/storage/body';
import { colors, spacing, typography } from '@/styles/global';

const LRM = '‎';

function Body() {
  const { lang, tb, rtl, row, text } = useScanLang();
  const { records, status, reload, retry } = useBody();
  const { length } = useUnits();
  const [range, setRange] = useState<RangeKey>('30');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; date: string } | null>(null);

  const days = useMemo(() => recordDays(records), [records]);
  const inRange = useMemo(() => filterRange(records, range), [records, range]);

  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={tb('err.load')} message='' actionLabel={tb('err.retry')} onAction={retry} />
      </Screen>
    );
  }

  const fromDay = from && days.includes(from) ? from : days[days.length - 1] ?? null;
  const toDayPick = to && days.includes(to) ? to : days[0] ?? null;
  const dayOpts = days.map((d) => ({ value: d, label: dayLabel(d, lang) }));

  const confirmDelete = (id: string, date: string) => setPendingDelete({ id, date });
  const removePending = async () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    await deleteBodyRecord(target.id).catch(() => {});
    reload();
  };

  const header = <ScreenHeader title={tb('hist.title')} subtitle={tb('body.title')} rtl={rtl} onBack={goBack} backLabel={tb('back')} right={<LangChip />} />;

  if (records.length === 0) {
    return (
      <Screen>
        {header}
        <EmptyState icon='body-outline' title={tb('body.emptyTitle')} message={tb('body.emptyBody')} actionLabel={tb('body.start')} onAction={() => router.push('/body/session')} />
      </Screen>
    );
  }

  const withData = MEASURE_KEYS.filter((k) => seriesOf(inRange, k).length > 0);
  const compareRows = fromDay && toDayPick && fromDay !== toDayPick ? compareSnapshots(snapshotAt(records, fromDay), snapshotAt(records, toDayPick)) : null;

  return (
    <Screen>
      {header}
      <Choice
        options={[
          { value: '7', label: tb('hist.range7') },
          { value: '30', label: tb('hist.range30') },
          { value: '90', label: tb('hist.range90') },
        ]}
        value={['7', '30', '90'].includes(range) ? range : null}
        onChange={setRange}
        label={tb('hist.rangeLabel')}
      />
      <Choice
        options={[
          { value: '180', label: tb('hist.range180') },
          { value: 'all', label: tb('hist.rangeAll') },
        ]}
        value={['180', 'all'].includes(range) ? range : null}
        onChange={setRange}
        label={tb('hist.rangeLabel')}
      />

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('hist.changes')}</Text>
        {withData.length === 0 && <Text style={[typography.caption, text]}>{tb('hist.listEmpty')}</Text>}
        {withData.map((k) => {
          const c = changeOf(inRange, k);
          return (
            <View key={k} style={styles.change}>
              <View style={[styles.line, row]}>
                <Text style={[typography.body, styles.flex, text, { fontWeight: '600' }]}>{measureName(lang, k)}</Text>
                <Text style={[typography.heading, styles.num]}>{LRM}{c.latest ? lenText(c.latest.value, length) : ''} {tb(length)}</Text>
              </View>
              <Text style={[typography.caption, text]}>
                {tb('hist.valueOn', { v: c.latest ? `${lenText(c.latest.value, length)} ${tb(length)}` : '', d: dayLabel(c.latest?.date ?? '', lang) })}
              </Text>
              {c.previous ? (
                <Text style={[typography.caption, text]}>
                  {tb('hist.previous')}: {LRM}{lenText(c.previous.value, length)} {tb(length)} · {describeChange(tb, c.diffCm, length)}
                  {c.diffCm ? ` (${LRM}${formatCmDelta(fromCm(c.diffCm, length))} ${tb(length)}${c.pct !== null ? `, ${LRM}${c.pct > 0 ? '+' : ''}${c.pct}%` : ''})` : ''}
                </Text>
              ) : (
                <Text style={[typography.caption, text]}>{tb('hist.noPrevious')}</Text>
              )}
            </View>
          );
        })}
      </Card>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('hist.charts')}</Text>
        {MEASURE_KEYS.map((k) => (
          <AreaChart key={k} area={k} points={seriesOf(inRange, k)} />
        ))}
      </Card>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('hist.compareTitle')}</Text>
        {days.length < 2 ? (
          <Text style={[typography.caption, text]}>{tb('hist.needTwo')}</Text>
        ) : (
          <>
            <Text style={[typography.label, text]}>{tb('hist.from')}</Text>
            <Chips options={dayOpts} value={fromDay} onChange={setFrom} label={tb('hist.from')} />
            <Text style={[typography.label, text]}>{tb('hist.to')}</Text>
            <Chips options={dayOpts} value={toDayPick} onChange={setTo} label={tb('hist.to')} />
            <Text style={[typography.caption, text]}>{tb('hist.asOfNote')}</Text>
            {compareRows ? (
              <>
                <CompareTable rows={compareRows} />
                <Button title={tb('hist.openAvatar')} variant='secondary' icon='cube-outline' onPress={() => router.push({ pathname: '/body/avatar', params: { from: fromDay as string, to: toDayPick as string } })} />
              </>
            ) : (
              <Text style={[typography.caption, text]}>{tb('av.needTwo')}</Text>
            )}
          </>
        )}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.heading, text]}>{tb('hist.list')}</Text>
        {inRange.length === 0 && <Text style={[typography.caption, text]}>{tb('hist.listEmpty')}</Text>}
        {inRange.map((r) => {
          const keys = MEASURE_KEYS.filter((k) => r.values[k] !== undefined);
          return (
            <Card key={r.id} style={styles.rec}>
              <View style={[styles.line, row]}>
                <View style={styles.flex}>
                  <Text style={[typography.heading, text]}>{dayLabel(r.date, lang)}</Text>
                  <Text style={[typography.caption, text]}>{keys.length === 1 ? tb('hist.areasOne') : keys.length === 2 ? tb('hist.areasTwo') : keys.length >= 11 ? tb('hist.areasMany', { n: keys.length }) : tb('hist.areas', { n: keys.length })}</Text>
                </View>
                <Pressable onPress={() => router.push({ pathname: '/body/session', params: { edit: r.id } })} accessibilityRole='button' accessibilityLabel={`${tb('hist.edit')} ${dayLabel(r.date, lang)}`} style={styles.act}>
                  <Text style={styles.link}>{tb('hist.edit')}</Text>
                </Pressable>
                <Pressable onPress={() => confirmDelete(r.id, r.date)} accessibilityRole='button' accessibilityLabel={`${tb('hist.delete')} ${dayLabel(r.date, lang)}`} style={styles.act}>
                  <Text style={[styles.link, { color: colors.alert }]}>{tb('hist.delete')}</Text>
                </Pressable>
              </View>
              {keys.map((k) => (
                <View key={k} style={[styles.line, row]}>
                  <Text style={[typography.body, styles.flex, text]}>{measureName(lang, k)}</Text>
                  <Text style={[typography.body, styles.num]}>{LRM}{lenText(r.values[k] as number, length)} {tb(length)}</Text>
                </View>
              ))}
              {r.thighLocation && (r.values.thighL !== undefined || r.values.thighR !== undefined) ? (
                <Text style={[typography.caption, text]}>{tb('hist.thighAt', { where: r.thighLocation })}</Text>
              ) : null}
            </Card>
          );
        })}
      </View>
      <ConfirmDialog
        visible={pendingDelete !== null}
        destructive
        title={tb('hist.deleteTitle')}
        message={pendingDelete ? tb('hist.deleteBody', { date: dayLabel(pendingDelete.date, lang) }) : ''}
        confirmLabel={tb('hist.delete')}
        cancelLabel={tb('hist.cancel')}
        onConfirm={removePending}
        onCancel={() => setPendingDelete(null)}
      />
    </Screen>
  );
}

function AreaChart({ area, points }: { area: MeasureKey; points: ReturnType<typeof seriesOf> }) {
  const { lang, tb, text } = useScanLang();
  const { length } = useUnits();
  const name = measureName(lang, area);
  if (points.length === 0) return null;
  const entries = points.map((p) => ({ id: p.id, kg: fromCm(p.value, length), at: parseAt(p.date) }));
  const fmt = (iso: string) => dayLabel(iso.slice(0, 10), lang).replace(/ \d{4}$/, '');
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.label, text]}>{name} ({tb(length)})</Text>
      {points.length >= 2 ? (
        <WeightChart entries={entries} summary={`${tb('hist.chartSummary', { name })}: ${points.map((p) => tb('hist.valueOn', { v: `${lenText(p.value, length)} ${tb(length)}`, d: dayLabel(p.date, lang) })).join(', ')}`} formatDay={fmt} height={130} />
      ) : (
        <Text style={[typography.caption, text]}>{tb('hist.valueOn', { v: `${lenText(points[0].value, length)} ${tb(length)}`, d: dayLabel(points[0].date, lang) })} · {tb('hist.noChart')}</Text>
      )}
    </View>
  );
}

/** Local noon of a YYYY-MM-DD day as an ISO string (the chart wants timestamps). */
const parseAt = (day: string) => `${day}T12:00:00.000Z`;

export default function HistoryScreen() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  rec: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  line: { alignItems: 'center', gap: spacing.md },
  change: { gap: 2, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  num: { fontVariant: ['tabular-nums'] },
  act: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
