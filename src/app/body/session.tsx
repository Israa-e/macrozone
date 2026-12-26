import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { GUIDES, PREP, guideForKey } from '@/body/guide';
import { LengthUnit, convertTyped, limitText } from '@/body/units';
import { useMeasure } from '@/hooks/useMeasure';
import {
  BodyRecord,
  MEASURE_KEYS,
  MEASURE_LIMITS,
  MeasureError,
  MeasureKey,
  MeasureValues,
  THIGH_LOCATION_MAX,
  seriesOf,
  toDay,
  validateDay,
  validateMeasureText,
} from '@/body/measurements';
import { DateField, HelpButton, dayLabel, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import Field from '@/components/Field';
import LoadingView from '@/components/LoadingView';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Mascot from '@/components/art/Mascot';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import { useBody } from '@/hooks/useBody';
import { BodyKey, measureName } from '@/i18n/body';
import { addBodyRecord, updateBodyRecord } from '@/storage/body';
import { colors, spacing, typography } from '@/styles/global';

type Stage = 'prepare' | 'measure' | 'review' | 'done';
type Status = 'done' | 'skipped' | 'todo';

const ERR_KEY: Record<MeasureError, BodyKey> = { required: 'err.required', number: 'err.number', positive: 'err.positive', range: 'err.range' };

function Body() {
  const { edit, focus } = useLocalSearchParams<{ edit?: string; focus?: string }>();
  const { tb } = useScanLang();
  const { records, status, retry } = useBody();

  if (status === 'loading') return <Screen><LoadingView /></Screen>;
  if (status === 'error') {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' actionIcon='refresh' title={tb('err.load')} message='' actionLabel={tb('err.retry')} onAction={retry} />
      </Screen>
    );
  }
  const rec = edit ? records.find((r) => r.id === edit) : undefined;
  if (edit && !rec) {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' title={tb('session.missingRecord')} message='' actionLabel={tb('body.history')} onAction={() => router.replace('/body/history')} />
      </Screen>
    );
  }
  return <SessionForm records={records} editId={edit} editRecord={rec} focus={focus} />;
}

function SessionForm({ records, editId: edit, editRecord, focus }: { records: BodyRecord[]; editId?: string; editRecord?: BodyRecord; focus?: string }) {
  const { lang, tb, tg, rtl, row, text, int } = useScanLang();
  const m = useMeasure();
  const { length } = m;
  const [stage, setStage] = useState<Stage>(editRecord ? 'review' : 'prepare');
  const [date, setDate] = useState(editRecord?.date ?? toDay(new Date()));
  const [texts, setTexts] = useState<Partial<Record<MeasureKey, string>>>(() =>
    editRecord ? Object.fromEntries(Object.entries(editRecord.values).map(([k, v]) => [k, m.len(v as number)])) : {},
  );
  const [skipped, setSkipped] = useState<Partial<Record<MeasureKey, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<MeasureKey, string>>>({});
  const [dateError, setDateError] = useState<string>();
  const [thighLocation, setThighLocation] = useState(editRecord?.thighLocation ?? '');
  const [idx, setIdx] = useState(() => (focus && (MEASURE_KEYS as readonly string[]).includes(focus) ? MEASURE_KEYS.indexOf(focus as MeasureKey) : 0));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const busy = useRef(false);

  // the typed numbers are in the unit shown (cm or in); switching the unit converts them instead of misreading them
  const typedUnit = useRef<LengthUnit>(length);
  useEffect(() => {
    if (typedUnit.current === length) return;
    const from = typedUnit.current;
    typedUnit.current = length;
    setTexts((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, convertTyped(v ?? '', from, length)])));
    setErrors({});
  }, [length]);

  const keyAt = MEASURE_KEYS[idx];
  const statusOf = (k: MeasureKey): Status => (texts[k]?.trim() ? 'done' : skipped[k] ? 'skipped' : 'todo');
  const errText = (k: MeasureKey, e: MeasureError) =>
    tb(ERR_KEY[e], { min: int(Number(limitText(MEASURE_LIMITS[k].min, length))), max: int(Number(limitText(MEASURE_LIMITS[k].max, length))), unit: m.lengthLabel });

  /** Parses every entered text. Returns the values, or null when something is invalid (errors are shown). */
  const collect = (): MeasureValues | null => {
    const values: MeasureValues = {};
    const errs: Partial<Record<MeasureKey, string>> = {};
    for (const k of MEASURE_KEYS) {
      const t = texts[k];
      if (!t?.trim()) continue;
      const r = validateMeasureText(k, t, length);
      // An untouched field of a record being edited keeps its exact stored cm: converting the shown inches back would drift it.
      const original = editRecord?.values[k];
      if (r.ok) values[k] = original !== undefined && t.trim() === m.len(original) ? original : r.value;
      else errs[k] = errText(k, r.error);
    }
    setErrors(errs);
    return Object.keys(errs).length ? null : values;
  };

  const dateErr = (d: string) => {
    const e = validateDay(d);
    return e === null ? undefined : tb(e === 'invalid' ? 'err.dateInvalid' : e === 'future' ? 'err.dateFuture' : 'err.dateOld');
  };

  const startMeasuring = () => {
    const e = dateErr(date);
    setDateError(e);
    if (e) return;
    setStage(edit ? 'review' : 'measure');
  };

  const setText = (k: MeasureKey, v: string) => {
    setTexts((t) => ({ ...t, [k]: v }));
    setSkipped((s) => ({ ...s, [k]: false }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const goReview = () => {
    if (!collect()) {
      // jump to the first invalid area
      const bad = MEASURE_KEYS.findIndex((k) => texts[k]?.trim() && !validateMeasureText(k, texts[k] as string, length).ok);
      if (bad >= 0) setIdx(bad);
      return setStage('measure');
    }
    setStage('review');
  };

  const advance = () => (idx >= MEASURE_KEYS.length - 1 ? goReview() : setIdx(idx + 1));

  const next = () => {
    const t = texts[keyAt]?.trim();
    if (!t) return setErrors((e) => ({ ...e, [keyAt]: tb('session.enterValue') }));
    const r = validateMeasureText(keyAt, t, length);
    if (!r.ok) return setErrors((e) => ({ ...e, [keyAt]: errText(keyAt, r.error) }));
    advance();
  };

  const skip = () => {
    setTexts((t) => ({ ...t, [keyAt]: '' }));
    setSkipped((s) => ({ ...s, [keyAt]: true }));
    setErrors((e) => ({ ...e, [keyAt]: undefined }));
    advance();
  };

  const save = async () => {
    if (busy.current) return;
    const de = dateErr(date);
    if (de) {
      setDateError(de);
      return setStage('prepare');
    }
    const values = collect();
    if (!values) return setSaveError(tb('err.fixFirst'));
    if (Object.keys(values).length === 0) return setSaveError(tb('session.nothing'));
    busy.current = true;
    setSaving(true);
    setSaveError(undefined);
    const input = { date, values, thighLocation: thighLocation.trim() || undefined };
    const r = await (edit ? updateBodyRecord(edit, input) : addBodyRecord(input)).catch(() => null);
    busy.current = false;
    setSaving(false);
    if (!r || !r.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return setSaveError(tb('err.save'));
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setStage('done');
  };

  const lastValue = (k: MeasureKey) => {
    const s = seriesOf(records.filter((r) => r.id !== edit), k);
    const l = s[s.length - 1];
    return l ? tb('session.lastValue', { v: m.lenU(l.value), d: dayLabel(l.date, lang) }) : tb('session.firstTime');
  };

  const header = (
    <ScreenHeader title={tb(edit ? 'session.editTitle' : 'session.title')} subtitle={tb('body.title')} rtl={rtl} onBack={goBack} backLabel={tb('back')} />
  );

  // ---------------------------------------------------------------- saved
  if (stage === 'done') {
    return (
      <Screen>
        {header}
        <SuccessBanner message={tb('session.saved')} />
        <Button title={tb('session.finish')} icon='body-outline' onPress={() => router.replace('/body')} />
        <Button title={tb('body.avatar')} variant='secondary' icon='cube-outline' onPress={() => router.replace('/body/avatar')} />
      </Screen>
    );
  }

  // ---------------------------------------------------------------- prepare
  if (stage === 'prepare') {
    return (
      <Screen>
        {header}
        <Card style={styles.card}>
          <DateField value={date} onChange={(v) => { setDate(v); setDateError(undefined); }} error={dateError} />
        </Card>
        <Card tone='yellow' style={styles.card}>
          <View style={[styles.bullet, row, { alignItems: 'center' }]}>
            <Mascot size={72} prop='tape' mood='wink' />
            <Text style={[typography.heading, styles.flex, text]}>{tg(PREP.title)}</Text>
          </View>
          {PREP.items.map((it, i) => (
            <View key={i} style={[styles.bullet, row]}>
              <Ionicons name='checkmark-circle' size={18} color={colors.sage} style={{ marginTop: 2 }} />
              <Text style={[typography.body, styles.flex, text]}>{tg(it)}</Text>
            </View>
          ))}
        </Card>
        <Card style={styles.card}>
          <Text style={[typography.heading, text]}>{tb('guide.title')}</Text>
          {GUIDES.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => router.push(`/body/guide/${g.id}`)}
              accessibilityRole='link'
              accessibilityLabel={tb('guide.help', { name: tg(g.name) })}
              style={[styles.linkRow, row]}
            >
              <Ionicons name='help-circle-outline' size={22} color={colors.primary} />
              <Text style={[typography.body, styles.flex, text, { color: colors.primary }]}>{tg(g.name)}</Text>
              <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} />
            </Pressable>
          ))}
          <Text style={[typography.caption, text]}>{tb('session.heightWeight')}</Text>
        </Card>
        <Button title={tb(edit ? 'session.review' : 'session.start')} icon={edit ? 'checkmark' : 'play'} onPress={startMeasuring} />
      </Screen>
    );
  }

  // ---------------------------------------------------------------- review
  if (stage === 'review') {
    const entered = MEASURE_KEYS.filter((k) => texts[k]?.trim());
    return (
      <Screen>
        {header}
        <Card style={styles.card}>
          <Text style={[typography.heading, text]}>{tb('session.reviewTitle')}</Text>
          <Text style={[typography.body, text]}>{tb('session.reviewBody', { date: dayLabel(date, lang) })}</Text>
          <Pressable onPress={() => setStage('prepare')} accessibilityRole='button' style={styles.change}>
            <Text style={styles.changeText}>{tb('session.change')}: {tb('session.date')}</Text>
          </Pressable>
        </Card>
        <Card style={styles.card}>
          {MEASURE_KEYS.map((k) => {
            const st = statusOf(k);
            const bad = errors[k];
            return (
              <View key={k} style={[styles.reviewRow, row]}>
                <View style={styles.flex}>
                  <Text style={[typography.body, text]}>{measureName(lang, k)}</Text>
                  {bad ? <Text style={[styles.error, text]}>{bad}</Text> : null}
                </View>
                <Text style={[typography.body, styles.num, st !== 'done' && { color: colors.textSecondary }]}>
                  {st === 'done' ? `${texts[k]?.trim()} ${m.lengthLabel}` : tb(st === 'skipped' ? 'session.status.skipped' : 'session.status.todo')}
                </Text>
                <Pressable onPress={() => { setIdx(MEASURE_KEYS.indexOf(k)); setStage('measure'); }} accessibilityRole='button' accessibilityLabel={`${tb('session.change')} ${measureName(lang, k)}`} style={styles.change}>
                  <Text style={styles.changeText}>{tb('session.change')}</Text>
                </Pressable>
              </View>
            );
          })}
          {thighLocation.trim() && (texts.thighL?.trim() || texts.thighR?.trim()) ? (
            <Text style={[typography.caption, text]}>{tb('hist.thighAt', { where: thighLocation.trim() })}</Text>
          ) : null}
        </Card>
        {saveError ? <Text style={[styles.error, text]}>{saveError}</Text> : null}
        {entered.length === 0 && <Text style={[typography.caption, text]}>{tb('session.nothing')}</Text>}
        <Button title={tb(edit ? 'session.saveChanges' : 'session.save')} icon='checkmark' onPress={save} loading={saving} disabled={entered.length === 0} />
      </Screen>
    );
  }

  // ---------------------------------------------------------------- measure (one by one)
  const g = guideForKey(keyAt);
  const isThigh = keyAt === 'thighL' || keyAt === 'thighR';
  const last = idx === MEASURE_KEYS.length - 1;
  return (
    <Screen>
      {header}
      <View accessibilityRole='tablist' style={[styles.dots, row]}>
        {MEASURE_KEYS.map((k, i) => {
          const st = statusOf(k);
          return (
            <Pressable
              key={k}
              onPress={() => setIdx(i)}
              accessibilityRole='tab'
              accessibilityState={{ selected: i === idx }}
              accessibilityLabel={`${measureName(lang, k)}: ${tb(st === 'done' ? 'session.status.done' : st === 'skipped' ? 'session.status.skipped' : 'session.status.todo')}`}
              style={[styles.dot, st === 'done' && styles.dotDone, st === 'skipped' && styles.dotSkipped, i === idx && styles.dotCurrent]}
            >
              {st === 'done' ? <Ionicons name='checkmark' size={14} color={colors.onPrimary} /> : <Text style={[styles.dotText, i === idx && { color: colors.primary }]}>{i + 1}</Text>}
            </Pressable>
          );
        })}
      </View>
      <Card style={styles.card}>
        <Text style={typography.caption}>{tb('session.stepOf', { n: idx + 1, total: MEASURE_KEYS.length })}</Text>
        <View style={[styles.titleRow, row]}>
          <Text style={[typography.title, styles.flex, text]}>{measureName(lang, keyAt)}</Text>
          <HelpButton guideId={g.id} name={measureName(lang, keyAt)} />
        </View>
        <Text style={[typography.caption, text]}>{lastValue(keyAt)}</Text>
        <Field
          key={keyAt}
          label={tb('session.field', { name: measureName(lang, keyAt), unit: m.lengthLabel })}
          suffix={m.lengthLabel}
          keyboardType='decimal-pad'
          value={texts[keyAt] ?? ''}
          onChangeText={(v) => setText(keyAt, v)}
          onSubmitEditing={next}
          returnKeyType={last ? 'done' : 'next'}
          error={errors[keyAt]}
          autoFocus={false}
        />
        {isThigh && (
          <Field
            label={tb('session.thighLocation')}
            placeholder={tb('session.thighLocationHint', { n: int(Math.round(m.lenValue(15))), unit: m.lengthLabel })}
            value={thighLocation}
            onChangeText={setThighLocation}
            maxLength={THIGH_LOCATION_MAX}
          />
        )}
        <Text style={[typography.caption, text]}>{tg(g.placement)}</Text>
      </Card>
      <Button title={tb(last ? 'session.review' : 'session.next')} icon={last ? 'checkmark' : rtl ? 'arrow-back' : 'arrow-forward'} onPress={next} />
      <View style={[styles.two, row]}>
        <View style={styles.flex}><Button title={tb('session.previous')} variant='secondary' onPress={() => (idx > 0 ? setIdx(idx - 1) : setStage('prepare'))} /></View>
        <View style={styles.flex}><Button title={tb('session.skip')} variant='secondary' onPress={skip} /></View>
      </View>
      <Button title={tb('session.review')} variant='secondary' icon='list' onPress={goReview} />
    </Screen>
  );
}

export default function SessionScreen() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  bullet: { gap: spacing.sm, alignItems: 'flex-start' },
  linkRow: { alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  two: { gap: spacing.md },
  titleRow: { alignItems: 'center', gap: spacing.sm },
  dots: { flexWrap: 'wrap', gap: spacing.sm },
  dot: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  dotSkipped: { backgroundColor: colors.surfaceMuted },
  dotCurrent: { borderColor: colors.primary, borderWidth: 3 },
  dotText: { color: colors.textSecondary, fontWeight: '700', fontSize: 14 },
  reviewRow: { alignItems: 'center', gap: spacing.md, minHeight: 44 },
  num: { fontVariant: ['tabular-nums'] },
  change: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  changeText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  error: { color: colors.alert, fontSize: 12 },
});
