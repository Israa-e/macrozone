import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Button from '@/components/Button';
import Mascot from '@/components/art/Mascot';
import { ProgressScene, ScaleScene } from '@/components/art/Scenes';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import Field from '@/components/Field';
import Choice from '@/components/health/Choice';
import WeightChart from '@/components/health/WeightChart';
import LoadingView from '@/components/LoadingView';
import ProgressBar from '@/components/ProgressBar';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import type { Profile } from '@/health/profile';
import { MAINTAIN_BAND_KG, WEIGHT_LIMITS, WeightEntry, currentAndPrevious, goalProgress, inRange, sortNewestFirst, totalChange, trend, validateKg } from '@/health/weight';
import { useHealth } from '@/hooks/useHealth';
import { formatDate, formatDay, formatTime, formatWhen } from '@/i18n/health';
import { addWeightEntry, editWeightEntry, removeWeightEntry } from '@/storage/health';
import { colors, radius, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import { WeightUnit, convertTypedWeight, fromKg, kgFromTyped } from '@/body/units';
import { useUnits } from '@/hooks/useUnits';

/** Weight is typed in the chosen system's unit and always saved in kg. */
const typedKg = (text: string, unit: WeightUnit) => kgFromTyped(parseNumber(text), unit);

// Left-to-right mark: keeps a leading minus/plus sign on the left of the number inside Arabic (right-to-left) text.
const LRM = '\u200E';

type RangeKey = '7' | '30' | '90' | 'all';

/** Weight shown in the chosen unit with the language's decimal separator ("72.5" / "72,5"). */
function useWeightFormat() {
  const { weight: wu } = useUnits();
  const { fixed, signed, unit, int } = useScanLang();
  return {
    wu,
    label: unit(wu),
    show: (kgValue: number) => fixed(fromKg(kgValue, wu), 1),
    delta: (kgValue: number) => signed(fromKg(kgValue, wu), 1),
    limits: () => {
      const min = Math.ceil(fromKg(WEIGHT_LIMITS.min, wu));
      const max = Math.floor(fromKg(WEIGHT_LIMITS.max, wu));
      return { min: int(min), max: int(max) };
    },
  };
}

function WeightScreenBody() {
  const { th, tb, lang, rtl, row, text, fixed } = useScanLang();
  const { show, delta, label, limits } = useWeightFormat();
  const { snap, status, reload, retry } = useHealth();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [range, setRange] = useState<RangeKey>('30');
  const { weight: wu } = useUnits();
  const typedUnit = useRef<WeightUnit>(wu);
  useEffect(() => {
    if (typedUnit.current === wu) return;
    const from = typedUnit.current;
    typedUnit.current = wu;
    setValue((v) => convertTypedWeight(v, from, wu));
  }, [wu]);
  const busy = useRef(false);
  const flash = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Read on every render (cheap), so trends and chart ranges are right even after midnight.
  const now = new Date();

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error' || !snap) {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={th('common.loadFailed')} message='' actionLabel={th('common.retry')} onAction={retry} />
      </Screen>
    );
  }

  const { weights } = snap;
  const { current, previous } = currentAndPrevious(weights);
  const total = totalChange(weights);
  const profile = snap.profile.status === 'ok' ? snap.profile.profile : null;
  const goalKg = profile?.goal !== 'maintain' ? profile?.targetWeightKg : undefined;
  const week = trend(weights, now, 7);
  const month = trend(weights, now, 30);
  const chartEntries = inRange(weights, now, range === 'all' ? null : Number(range));

  const submit = async () => {
    if (busy.current) return;
    const n = typedKg(value, wu);
    const invalid = validateKg(n);
    if (invalid) {
      setError(invalid === 'required' ? th('err.required') : th('err.range', limits()));
      return;
    }
    busy.current = true;
    setAdding(true);
    const r = await addWeightEntry(n).catch(() => null);
    busy.current = false;
    setAdding(false);
    if (!r || !r.ok) {
      setError(!r ? th('weight.failed') : r.error === 'duplicate' ? th('weight.duplicate') : r.error === 'range' ? th('err.range', limits()) : th('err.required'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    setValue('');
    setError(undefined);
    setAdded(true);
    clearTimeout(flash.current);
    flash.current = setTimeout(() => setAdded(false), 2000);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    reload();
  };

  const summary = `${th('weight.chart')}: ${chartEntries.map((e) => `${formatDay(e.at, lang)} ${show(e.kg)} ${label}`).join(', ')}`;

  return (
    <Screen>
      <ScreenHeader
        title={th('weight.title')}
        subtitle={th('weight.subtitle')}
        rtl={rtl}
        onBack={back}
        backLabel={th('common.back')}
      />

      <View style={[styles.three, row]}>
        <Summary label={th('weight.current')} value={current ? show(current.kg) : th('weight.none')} unit={current ? label : ''} />
        {goalKg !== undefined ? (
          <Summary label={th('weight.goal')} value={show(goalKg)} unit={label} />
        ) : (
          <Summary label={th('weight.previous')} value={previous ? show(previous.kg) : th('weight.none')} unit={previous ? label : ''} />
        )}
        <Summary label={th('weight.total')} value={total === null ? th('weight.none') : delta(total)} unit={total === null ? '' : label} bg={colors.primarySoft} fg={colors.primary} />
      </View>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{th('weight.addTitle')}</Text>
        <Field
          label={th('weight.addField')}
          suffix={label}
          keyboardType='decimal-pad'
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(undefined);
          }}
          onSubmitEditing={submit}
          returnKeyType='done'
          error={error}
        />
        {wu === 'lb' && value.trim() !== '' && Number.isFinite(typedKg(value, wu)) ? <Text style={[typography.caption, text]}>= {fixed(typedKg(value, wu), 1)} {tb('kg')}</Text> : null}
        <Text style={[typography.caption, text]}>{th('weight.addNote')}</Text>
        {added ? <SuccessBanner message={th('weight.added')} /> : <Button title={th('weight.add')} icon='add' variant='accent' onPress={submit} loading={adding} />}
      </Card>

      {profile ? <ProgressCard profile={profile} currentKg={current?.kg} /> : (
        <Card tone='teal' style={styles.card}>
          <ScaleScene size={120} />
          <Text style={[typography.heading, text]}>{th('weight.setupTitle')}</Text>
          <Text style={[typography.body, text]}>{th('weight.setupBody')}</Text>
          <Button title={th('weight.setupButton')} variant='secondary' icon='person-outline' onPress={() => router.push('/profile')} />
        </Card>
      )}

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{th('weight.trends')}</Text>
        <TrendRow label={th('weight.week')} t={week} />
        <TrendRow label={th('weight.month')} t={month} />
      </Card>

      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{th('weight.chart')}</Text>
        <Choice
          layout='inline'
          options={[{ value: '7', label: th('weight.range7') }, { value: '30', label: th('weight.range30') }, { value: '90', label: th('weight.range90') }, { value: 'all', label: th('weight.rangeAll') }]}
          value={range}
          onChange={setRange}
          label={th('weight.chart')}
        />
        {chartEntries.length >= 2 ? (
          <WeightChart entries={chartEntries} formatValue={(k) => show(k)} summary={summary} formatDay={(iso) => formatDay(iso, lang)} goal={goalKg !== undefined ? { kg: goalKg, label: `${show(goalKg)} ${label}` } : undefined} />
        ) : (
          <Text style={[typography.caption, text]}>{th('weight.chartEmpty')}</Text>
        )}
      </Card>

      <Card style={styles.card}>
        <ProgressScene size={120} />
        <Text style={[typography.heading, text]}>{tb('body.openBody')}</Text>
        <Text style={[typography.caption, text]}>{tb('body.openBodyHint')}</Text>
        <Button title={tb('body.title')} variant='secondary' icon='body-outline' onPress={() => router.push('/body')} />
      </Card>

      <View style={styles.section}>
        <Text style={[typography.heading, text]}>{th('weight.history')}</Text>
        {weights.length === 0 ? (
          <Text style={[typography.caption, text]}>{th('weight.empty')}</Text>
        ) : (
          sortNewestFirst(weights).map((e, i, all) => <HistoryRow key={e.id} entry={e} older={all[i + 1]} onChanged={reload} />)
        )}
      </View>
    </Screen>
  );
}

function Summary({ label, value, unit, strong, bg, fg }: { label: string; value: string; unit: string; strong?: boolean; bg?: string; fg?: string }) {
  const { text } = useScanLang();
  const sub = strong ? colors.primarySoft : fg ?? colors.textSecondary;
  return (
    <View style={[styles.summary, strong && styles.summaryStrong, bg ? { backgroundColor: bg } : null]}>
      <Text style={[typography.caption, text, { color: sub, fontWeight: '700' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>{label}</Text>
      <Text style={[styles.summaryValue, strong && { color: colors.onPrimary }, !strong && fg ? { color: fg } : null]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[typography.caption, text, { color: sub }]}>{unit}</Text>
    </View>
  );
}

function TrendRow({ label, t }: { label: string; t: ReturnType<typeof trend> }) {
  const { th, row, text } = useScanLang();
  const { delta, label: unitLabel } = useWeightFormat();
  return (
    <View style={[styles.trend, row]}>
      <Text style={[typography.body, styles.flex, text]}>{label}</Text>
      {t ? (
        <View style={styles.trendRight}>
          <Text style={[typography.body, styles.num, { color: t.change === 0 ? colors.text : colors.primary }]}>{LRM}{delta(t.change)} {unitLabel}</Text>
          <Text style={typography.caption}>{th(Math.max(1, Math.round(t.spanDays)) === 1 ? 'weight.overOneDay' : 'weight.overDays', { n: Math.max(1, Math.round(t.spanDays)) })}</Text>
        </View>
      ) : (
        <Text style={[typography.caption, styles.flex, { textAlign: 'right' }]}>{th('weight.notEnough')}</Text>
      )}
    </View>
  );
}

function ProgressCard({ profile, currentKg }: { profile: Profile; currentKg?: number }) {
  const { th, text, trim } = useScanLang();
  const { show, delta, label, wu } = useWeightFormat();
  if (currentKg === undefined || profile.goalStartWeightKg === undefined) return null;
  const p = goalProgress(profile.goal, profile.goalStartWeightKg, currentKg, profile.targetWeightKg);
  return (
    <Card style={styles.card}>
      <Text style={[typography.heading, text]}>{th('progress.title')}</Text>
      {p.kind === 'toward' && p.reached && (
        <View style={styles.celebrate}>
          <Mascot size={96} mood='wow' float />
          <Text style={[typography.heading, { textAlign: 'center' }]}>{th('weight.celebrateTitle')}</Text>
          <Text style={[typography.caption, { textAlign: 'center' }]}>{th('weight.celebrateBody')}</Text>
        </View>
      )}
      {p.kind === 'toward' ? (
        <>
          <ProgressBar value={p.pct * 100} goal={100} color={colors.mint} height={12} />
          <Text style={[typography.body, text]}>{p.reached ? th('progress.reached') : th('progress.toGo', { n: show(p.remainingKg), unit: label })}</Text>
          <Text style={[typography.caption, text]}>
            {th('progress.from', { a: show(profile.goalStartWeightKg), unit: label })} · {th('progress.target', { b: show(profile.targetWeightKg as number), unit: label })}
          </Text>
        </>
      ) : p.kind === 'hold' ? (
        <Text style={[typography.body, text]}>{p.withinBand ? th('progress.holdOk', { n: trim(fromKg(MAINTAIN_BAND_KG, wu)), unit: label }) : th('progress.holdOff', { n: show(Math.abs(p.deltaKg)), unit: label })}</Text>
      ) : (
        <Text style={[typography.body, text]}>{th('progress.change', { n: LRM + delta(p.deltaKg), unit: label })}</Text>
      )}
    </Card>
  );
}

function HistoryRow({ entry, older, onChanged }: { entry: WeightEntry; older?: WeightEntry; onChanged: () => void }) {
  const { th, lang, row, text, fixed } = useScanLang();
  const { wu, show, label, limits } = useWeightFormat();
  const textOf = (kgValue: number) => fixed(fromKg(kgValue, wu), 1);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(textOf(entry.kg));
  const typedUnit = useRef<WeightUnit>(wu);
  useEffect(() => {
    if (typedUnit.current === wu) return;
    typedUnit.current = wu;
    setValue(textOf(entry.kg)); // re-read the saved value in the new unit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wu, entry.kg]);
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const diff = older ? Math.round((entry.kg - older.kg) * 10) / 10 : null;

  const save = async () => {
    if (busy.current) return;
    // Untouched text keeps the stored kg exactly: converting 160.0 lb back would drift the saved value.
    const n = value === textOf(entry.kg) ? entry.kg : typedKg(value, wu);
    const invalid = validateKg(n);
    if (invalid) return setError(invalid === 'required' ? th('err.required') : th('err.range', limits()));
    busy.current = true;
    const r = await editWeightEntry(entry.id, n).catch(() => null);
    busy.current = false;
    if (!r || !r.ok) return setError(!r ? th('weight.failed') : r.error === 'duplicate' ? th('weight.duplicate') : th('err.range', limits()));
    setEditing(false);
    setError(undefined);
    onChanged();
  };

  const [confirming, setConfirming] = useState(false);
  const confirmDelete = () => setConfirming(true);
  const remove = async () => {
    setConfirming(false);
    await removeWeightEntry(entry.id).catch(() => {});
    onChanged();
  };

  return (
    <Card style={styles.historyCard}>
      {editing ? (
        <>
          <Field label={th('weight.addField')} suffix={label} keyboardType='decimal-pad' value={value} onChangeText={(v) => { setValue(v); setError(undefined); }} error={error} />
          <View style={[styles.two, row]}>
            <View style={styles.flex}><Button title={th('weight.save')} icon='checkmark' onPress={save} /></View>
            <View style={styles.flex}><Button title={th('weight.cancel')} variant='secondary' onPress={() => { setEditing(false); setValue(textOf(entry.kg)); setError(undefined); }} /></View>
          </View>
        </>
      ) : (
        <>
          <View style={[styles.historyRow, row]}>
            <View style={styles.flex}>
              <Text style={[typography.body, text, { fontWeight: '700' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{formatDate(entry.at, lang)}</Text>
              <Text style={[typography.caption, text]} numberOfLines={1}>{formatTime(entry.at, lang)}</Text>
            </View>
            {diff !== null && diff !== 0 && (
              <View style={[styles.delta, row, { backgroundColor: colors.primaryTint }]}>
                <Ionicons name={diff < 0 ? 'arrow-down' : 'arrow-up'} size={13} color={colors.primary} />
                <Text style={[styles.deltaText, { color: colors.primary }]}>{show(Math.abs(diff))} {label}</Text>
              </View>
            )}
            <Text style={[typography.heading, styles.num]}>{show(entry.kg)} {label}</Text>
          </View>
          <View style={[styles.actions, row]}>
            <Pressable onPress={() => setEditing(true)} accessibilityRole='button' accessibilityLabel={`${th('weight.edit')} ${show(entry.kg)}`} hitSlop={8} style={styles.iconBtn}>
              <Text style={styles.link}>{th('weight.edit')}</Text>
            </Pressable>
            <Pressable onPress={confirmDelete} accessibilityRole='button' accessibilityLabel={`${th('weight.delete')} ${show(entry.kg)}`} hitSlop={8} style={styles.iconBtn}>
              <Text style={[styles.link, { color: colors.alert }]}>{th('weight.delete')}</Text>
            </Pressable>
          </View>
        </>
      )}
      <ConfirmDialog
        visible={confirming}
        destructive
        title={th('weight.deleteTitle')}
        message={th('weight.deleteBody', { v: show(entry.kg), unit: label, when: formatWhen(entry.at, lang) })}
        confirmLabel={th('weight.delete')}
        cancelLabel={th('weight.cancel')}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}

export default function WeightScreen() {
  return (
    <ScanLangProvider>
      <WeightScreenBody />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  card: { gap: spacing.md },
  three: { gap: spacing.sm },
  two: { gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  chip: { minWidth: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, paddingHorizontal: 14 },
  chipText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  celebrate: { alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primaryTint, borderRadius: radius.lg, padding: spacing.lg },
  summary: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 2, minWidth: 0 },
  summaryStrong: { backgroundColor: colors.primary },
  summaryValue: { fontSize: 26, lineHeight: 34, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  trend: { alignItems: 'center', gap: spacing.md },
  trendRight: { alignItems: 'flex-end' },
  num: { fontVariant: ['tabular-nums'] },
  historyCard: { padding: spacing.md, gap: spacing.md },
  historyRow: { alignItems: 'center', gap: spacing.md },
  actions: { gap: spacing.lg, marginTop: -spacing.sm },
  delta: { alignItems: 'center', gap: 3, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  deltaText: { fontSize: 13, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  iconBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
