import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import BottomSheet from '@/components/BottomSheet';
import Button from '@/components/Button';
import Card from '@/components/Card';
import PressableScale from '@/components/PressableScale';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import { useReminderState } from '@/hooks/useReminderState';
import { MAX_REMINDERS, ReminderTime, formatReminderTime, normalizeTimes, sameTime } from '@/storage/reminders';
import { colors, radius, spacing, typography } from '@/styles/global';
import { disableMealReminders, enableMealReminders, setReminderTimes } from '@/utils/notifications';

const two = (n: number) => String(n).padStart(2, '0');

/** One column of the time picker: a value with an up and a down button. Wraps around (23 -> 0, 55 -> 0). */
function Stepper({ label, value, size, step, onChange }: { label: string; value: number; size: number; step: number; onChange: (v: number) => void }) {
  const { ta } = useScanLang();
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <PressableScale onPress={() => onChange((value + step) % size)} accessibilityRole='button' accessibilityLabel={`${ta('rem.more')}: ${label}`} hitSlop={6} to={0.9} style={styles.stepBtn}>
        <Ionicons name='chevron-up' size={26} color={colors.primary} />
      </PressableScale>
      <Text style={styles.stepValue} accessibilityLabel={`${label} ${two(value)}`}>{two(value)}</Text>
      <PressableScale onPress={() => onChange((value - step + size) % size)} accessibilityRole='button' accessibilityLabel={`${ta('rem.less')}: ${label}`} hitSlop={6} to={0.9} style={styles.stepBtn}>
        <Ionicons name='chevron-down' size={26} color={colors.primary} />
      </PressableScale>
    </View>
  );
}

function RemindersBody() {
  const { ta, lang, row, text } = useScanLang();
  const { enabled, times, loaded, track, set } = useReminderState();
  const togglingRef = useRef(false);
  const [editing, setEditing] = useState<{ index: number | null; time: ReminderTime } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The switch moves the moment it is pressed and only goes back if turning reminders on/off really failed. A second press
  // while the first is still being saved is ignored, so the switch never jumps back and forth.
  const toggle = async (value: boolean) => {
    if (togglingRef.current) return;
    togglingRef.current = true;
    set({ enabled: value });
    try {
      await track(async () => {
        if (value && !(await enableMealReminders(lang))) {
          set({ enabled: false });
          Alert.alert(ta('rem.offTitle'), ta('rem.offBody'));
        } else if (!value) {
          await disableMealReminders();
        }
      });
    } catch {
      set({ enabled: !value });
      Alert.alert(ta('set.wrong'), ta('rem.errBody'));
    } finally {
      togglingRef.current = false;
    }
  };

  // The list changes on screen at once; scheduling the notifications takes a few seconds on some phones, so it finishes in the
  // background and the list only goes back if saving really failed.
  const store = async (next: ReminderTime[]) => {
    const before = times;
    set({ times: normalizeTimes(next) });
    try {
      await track(() => setReminderTimes(next, lang));
    } catch {
      set({ times: before });
      Alert.alert(ta('set.wrong'), ta('rem.errBody'));
    }
  };

  const openAdd = () => {
    if (times.length >= MAX_REMINDERS) {
      Alert.alert(ta('rem.add'), ta('rem.max', { n: MAX_REMINDERS }));
      return;
    }
    setError(null);
    // Start from a time that is not taken yet, an hour after the latest reminder.
    const last = times[times.length - 1];
    setEditing({ index: null, time: last ? { hour: (last.hour + 1) % 24, minute: last.minute } : { hour: 12, minute: 0 } });
  };

  const save = () => {
    if (!editing) return;
    const others = times.filter((_, i) => i !== editing.index);
    if (others.some((t) => sameTime(t, editing.time))) {
      setError(ta('rem.dupe'));
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const next = [...others, editing.time];
    setEditing(null);
    store(next);
  };

  const remove = (index: number) => {
    if (times.length <= 1) return;
    store(times.filter((_, i) => i !== index));
  };

  return (
    <Screen>
      <ScreenHeader title={ta('set.remindersTitle')} subtitle={ta('set.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />

      <Card>
        <View style={[styles.line, row]}>
          <View style={styles.icon}>
            <Ionicons name='notifications' size={20} color={colors.accentText} />
          </View>
          <View style={styles.grow}>
            <Text style={[typography.heading, text]}>{ta('set.remindersTitle')}</Text>
            <Text style={[typography.caption, text]}>{ta('set.remindersSub')}</Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={toggle}
            accessibilityLabel={ta('set.remindersTitle')}
            trackColor={{ false: colors.border, true: colors.primaryBright }}
            thumbColor={colors.surface}
            ios_backgroundColor={colors.border}
          />
        </View>
      </Card>

      <Card style={styles.times}>
        <Text style={[typography.heading, text]}>{ta('set.remindersTime')}</Text>
        {times.map((t, i) => (
          <View key={`${t.hour}:${t.minute}`} style={[styles.timeRow, row, i > 0 && styles.divider]}>
            <PressableScale
              onPress={() => {
                setError(null);
                setEditing({ index: i, time: t });
              }}
              accessibilityRole='button'
              accessibilityLabel={`${ta('rem.editTitle')}: ${formatReminderTime(t, lang)}`}
              to={0.98}
              style={[styles.timeMain, row]}
            >
              <Ionicons name='time-outline' size={22} color={colors.primary} />
              <Text style={styles.timeText}>{formatReminderTime(t, lang)}</Text>
            </PressableScale>
            {times.length > 1 ? (
              <PressableScale onPress={() => remove(i)} accessibilityRole='button' accessibilityLabel={`${ta('rem.remove')}: ${formatReminderTime(t, lang)}`} hitSlop={8} to={0.9} style={styles.trash}>
                <Ionicons name='trash-outline' size={20} color={colors.alert} />
              </PressableScale>
            ) : null}
          </View>
        ))}
        {loaded && times.length === 1 ? <Text style={[typography.caption, text]}>{ta('rem.last')}</Text> : null}
        <Button title={ta('rem.add')} icon='add' variant='secondary' onPress={openAdd} />
        <Text style={[typography.caption, text]}>{ta('rem.hint')}</Text>
      </Card>

      <BottomSheet visible={editing !== null} onClose={() => setEditing(null)} title={editing?.index === null ? ta('rem.addTitle') : ta('rem.editTitle')}>
        {editing ? (
          <View style={styles.picker}>
            <View style={styles.steppers}>
              <Stepper label={ta('rem.hour')} value={editing.time.hour} size={24} step={1} onChange={(hour) => { setError(null); setEditing({ ...editing, time: { ...editing.time, hour } }); }} />
              <Text style={styles.colon}>:</Text>
              <Stepper label={ta('rem.minute')} value={editing.time.minute} size={60} step={5} onChange={(minute) => { setError(null); setEditing({ ...editing, time: { ...editing.time, minute } }); }} />
            </View>
            <Text style={styles.preview}>{formatReminderTime(editing.time, lang)}</Text>
            {error ? <Text style={[typography.caption, { color: colors.alert, textAlign: 'center' }]}>{error}</Text> : null}
            <Button title={ta('common.save')} icon='checkmark' onPress={save} />
            <Button title={ta('common.cancel')} variant='ghost' onPress={() => setEditing(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

/** Settings > Daily reminders: the on/off switch and the user's own reminder times (add, change, remove). */
export default function RemindersScreen() {
  return (
    <ScanLangProvider>
      <RemindersBody />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: 'center', gap: spacing.md },
  grow: { flex: 1, gap: 2, minWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  times: { gap: spacing.md },
  timeRow: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  timeMain: { flex: 1, alignItems: 'center', gap: spacing.md, minHeight: 44 },
  timeText: { fontSize: 20, lineHeight: 28, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  trash: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.alertLight },
  picker: { gap: spacing.lg },
  // The time reads hours then minutes from the left in every language, so this row is never mirrored.
  steppers: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  stepper: { alignItems: 'center', gap: spacing.xs, minWidth: 96 },
  stepLabel: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.textSecondary },
  stepBtn: { width: 56, height: 48, borderRadius: radius.lg, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontSize: 44, lineHeight: 52, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  colon: { fontSize: 44, lineHeight: 52, fontWeight: '800', color: colors.textSecondary, marginTop: 28 },
  preview: { textAlign: 'center', fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.primary },
});
