import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { BodyModel, shapeFrom } from '@/body/avatar';
import {
  MEASURE_KEYS,
  MeasureValues,
  Snapshot,
  compareSnapshots,
  recordDays,
  snapshotAt,
  toDay,
} from '@/body/measurements';
import { ViewerBody } from '@/body/viewerProtocol';
import AvatarStage from '@/components/body/AvatarStage';
import AvatarViewport, { AvatarControls, useCamera, useSmoothShape } from '@/components/body/AvatarViewport';
import { useViewerCamera } from '@/components/body/useViewerCamera';
import CompareTable from '@/components/body/CompareTable';
import ErrorBoundary from '@/components/body/ErrorBoundary';
import { Chips, LangChip, dayLabel, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import Choice from '@/components/health/Choice';
import LoadingView from '@/components/LoadingView';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useBody } from '@/hooks/useBody';
import { useUnits } from '@/hooks/useUnits';
import { lenText } from '@/body/units';
import { measureName } from '@/i18n/body';
import { colors, radius, spacing, typography } from '@/styles/global';

const valuesOf = (s: Snapshot): MeasureValues => {
  const v: MeasureValues = {};
  for (const k of MEASURE_KEYS) if (s[k]) v[k] = s[k]?.value;
  return v;
};

function Body() {
  const params = useLocalSearchParams<{ from?: string; to?: string }>();
  const { lang, tb, rtl, row, text } = useScanLang();
  const { records, profile, status, retry } = useBody();
  const { length } = useUnits();
  const cam3 = useViewerCamera();
  const cam2 = useCamera();
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  const [modelPick, setModelPick] = useState<BodyModel | null>(null);
  const [compare, setCompare] = useState<boolean | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(params.from ?? null);
  const [to, setTo] = useState<string | null>(params.to ?? null);
  const [layout, setLayout] = useState<'side' | 'toggle'>('side');
  const [which, setWhich] = useState<'before' | 'after'>('after');

  const days = useMemo(() => recordDays(records), [records]);
  const model: BodyModel = modelPick ?? (profile?.sex === 'male' ? 'male' : 'female');
  const isCompare = compare ?? !!(params.from && params.to);
  const latestDay = days[0] ?? toDay(new Date());
  const curDay = day && days.includes(day) ? day : latestDay;
  const fromDay = from && days.includes(from) ? from : days[days.length - 1] ?? latestDay;
  const toDayPick = to && days.includes(to) ? to : latestDay;

  const heightCm = profile?.heightCm ?? null;
  const single = useMemo(() => snapshotAt(records, curDay), [records, curDay]);
  const before = useMemo(() => snapshotAt(records, fromDay), [records, fromDay]);
  const after = useMemo(() => snapshotAt(records, toDayPick), [records, toDayPick]);
  const targetSingle = useMemo(() => shapeFrom(model, valuesOf(single), heightCm), [model, single, heightCm]);
  const targetBefore = useMemo(() => shapeFrom(model, valuesOf(before), heightCm), [model, before, heightCm]);
  const targetAfter = useMemo(() => shapeFrom(model, valuesOf(after), heightCm), [model, after, heightCm]);
  // smooth transitions: shapes ease toward the new measurements whenever they change
  const sSingle = useSmoothShape(targetSingle);
  const sBefore = useSmoothShape(targetBefore);
  const sAfter = useSmoothShape(targetAfter);

  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={tb('err.load')} message='' actionLabel={tb('err.retry')} onAction={retry} />
      </Screen>
    );
  }

  const dayOpts = days.map((d) => ({ value: d, label: dayLabel(d, lang) }));
  const canCompare = days.length >= 2;
  const comparing = isCompare && canCompare;
  const shown = comparing ? targetAfter : targetSingle;
  const rows = comparing ? compareSnapshots(before, after) : null;

  const beforeLabel = `${tb('av.before')} · ${dayLabel(fromDay, lang)}`;
  const afterLabel = `${tb('av.after')} · ${dayLabel(toDayPick, lang)}`;
  // the 3D viewer morphs between shapes itself, so it gets the target shapes; the flat fallback gets the smoothed ones
  const items = !comparing
    ? [{ target: targetSingle, smooth: sSingle, label: undefined, tone: 'fixed' as const }]
    : layout === 'side'
      ? [{ target: targetBefore, smooth: sBefore, label: beforeLabel, tone: 'fixed' as const }, { target: targetAfter, smooth: sAfter, label: afterLabel, tone: 'measured' as const }]
      : which === 'before'
        ? [{ target: targetBefore, smooth: sBefore, label: beforeLabel, tone: 'fixed' as const }]
        : [{ target: targetAfter, smooth: sAfter, label: afterLabel, tone: 'measured' as const }];
  const shapes = items.map((i) => ({ shape: i.smooth, label: i.label, tone: i.tone }));
  const bodies: ViewerBody[] = items.map((i) => ({ shape: i.target, tone: i.tone === 'measured' ? 'goal' : 'neutral' }));
  const cam = failed ? cam2 : cam3;
  const stageHeight = items.length > 1 ? 380 : 420;

  const fallback = (
    <Card style={styles.card}>
      <Text style={[typography.heading, text]}>{tb('av.fallbackTitle')}</Text>
      <Text style={[typography.caption, text]}>{tb('av.fallbackBody')}</Text>
      {MEASURE_KEYS.map((k) => (
        <View key={k} style={[styles.line, row]}>
          <Text style={[typography.body, styles.flex, text]}>{measureName(lang, k)}</Text>
          <Text style={typography.body}>{shown.source[k] === 'measured' ? `${lenText(shown.c[k], length)} ${tb(length)}` : tb('body.notRecorded')}</Text>
        </View>
      ))}
    </Card>
  );

  return (
    <Screen>
      <ScreenHeader title={tb('av.title')} subtitle={tb('av.subtitle')} rtl={rtl} onBack={goBack} backLabel={tb('back')} right={<LangChip />} />

      <Choice
        options={[{ value: 'female', label: tb('av.modelFemale') }, { value: 'male', label: tb('av.modelMale') }]}
        value={model}
        onChange={setModelPick}
        label={tb('av.modelLabel')}
      />

      {canCompare && (
        <Choice
          options={[{ value: 'single', label: tb('av.compareOff') }, { value: 'compare', label: tb('av.compareOn') }]}
          value={comparing ? 'compare' : 'single'}
          onChange={(v) => setCompare(v === 'compare')}
          label={tb('av.compareOn')}
        />
      )}

      {records.length === 0 && (
        <Card style={styles.card}>
          <Text style={[typography.body, text]}>{tb('av.empty')}</Text>
          <Button title={tb('av.addMeasurements')} icon='add' variant='secondary' onPress={() => router.push('/body/session')} />
        </Card>
      )}

      {records.length > 0 && !comparing && (
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, text]}>{tb('av.date')}</Text>
          <Chips options={dayOpts} value={curDay} onChange={setDay} label={tb('av.date')} />
        </View>
      )}

      {comparing && (
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, text]}>{tb('av.before')}</Text>
          <Chips options={dayOpts} value={fromDay} onChange={setFrom} label={tb('av.before')} />
          <Text style={[typography.label, text]}>{tb('av.after')}</Text>
          <Chips options={dayOpts} value={toDayPick} onChange={setTo} label={tb('av.after')} />
          <Choice
            options={[{ value: 'side', label: tb('av.sideBySide') }, { value: 'toggle', label: tb('av.toggle') }]}
            value={layout}
            onChange={setLayout}
            label={tb('av.layoutLabel')}
          />
          {layout === 'toggle' && (
            <Choice
              options={[{ value: 'before', label: tb('av.before') }, { value: 'after', label: tb('av.after') }]}
              value={which}
              onChange={setWhich}
              label={tb('av.toggle')}
            />
          )}
        </View>
      )}

      <ErrorBoundary fallback={fallback}>
        <AvatarStage
          bodies={bodies}
          layout={bodies.length > 1 ? 'side' : 'single'}
          cam={cam3}
          height={stageHeight}
          detail={bodies.length > 1 ? 'low' : 'high'}
          onFail={onFail}
          failed={failed}
          fallback={<AvatarViewport shapes={shapes} cam={cam2} detail={shapes.length > 1 ? 'low' : 'high'} height={stageHeight} />}
        />
      </ErrorBoundary>
      {!failed && items.length > 1 && (
        <View style={[styles.labels, row]}>
          {items.map((i, n) => (
            <Text key={n} style={[typography.label, styles.flex, styles.center]}>{i.label}</Text>
          ))}
        </View>
      )}
      <Text style={[typography.caption, text]}>{tb('av.hint')}</Text>
      <AvatarControls cam={cam} />

      <Card style={styles.card}>
        <View style={[styles.legend, row]}>
          <View style={[styles.swatch, { backgroundColor: colors.primary }]} />
          <Text style={[typography.caption, styles.flex, text]}>{tb('av.measured')}</Text>
        </View>
        <View style={[styles.legend, row]}>
          <View style={[styles.swatch, { backgroundColor: colors.surfaceMuted }]} />
          <Text style={[typography.caption, styles.flex, text]}>{tb('av.estimated')}</Text>
        </View>
        <View style={[styles.wrap, row]}>
          {MEASURE_KEYS.map((k) => (
            <View key={k} style={[styles.tag, shown.source[k] === 'measured' ? styles.tagOn : styles.tagOff]}>
              <Text style={[styles.tagText, shown.source[k] === 'measured' && { color: colors.onPrimary }]}>{measureName(lang, k)}</Text>
            </View>
          ))}
        </View>
        <Text style={[typography.caption, text]}>{profile ? tb('av.heightProfile', { n: shown.heightCm }) : tb('av.heightDefault')}</Text>
        <Text style={[typography.caption, text]}>{tb('av.weightNote')}</Text>
        {!comparing && records.length > 0 && <Text style={[typography.caption, text]}>{tb('hist.asOfNote')}</Text>}
      </Card>

      {rows && (
        <Card style={styles.card}>
          <Text style={[typography.heading, text]}>{tb('av.diffTitle')}</Text>
          <CompareTable rows={rows} />
        </Card>
      )}

      <Text style={[typography.caption, text]}>{tb('av.disclaimer')}</Text>
    </Screen>
  );
}

export default function AvatarScreen() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  line: { alignItems: 'center', gap: spacing.md },
  labels: { gap: spacing.sm },
  center: { textAlign: 'center' },
  legend: { alignItems: 'center', gap: spacing.sm },
  swatch: { width: 18, height: 18, borderRadius: 9 },
  wrap: { flexWrap: 'wrap', gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  tagOn: { backgroundColor: colors.primary },
  tagOff: { backgroundColor: colors.surfaceMuted },
  tagText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
});
