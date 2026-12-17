import { useClerk, useUser } from '@clerk/expo';
import { useGuest } from '@/hooks/useGuest';
import Constants from 'expo-constants';
import { TAB_BAR_SPACE } from '@/components/AppTabBar';
import { Ionicons } from '@expo/vector-icons';
import Button from '@/components/Button';
import Card from '@/components/Card';
import Field, { FieldInput } from '@/components/Field';
import LoadingView from '@/components/LoadingView';
import ReminderToggle from '@/components/ReminderToggle';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import SuccessBanner from '@/components/SuccessBanner';
import { useGoals } from '@/hooks/useGoals';
import { useHealth } from '@/hooks/useHealth';
import { DEFAULT_GOALS, Goals, resetGoals, saveGoals } from '@/storage/goals';
import { useScanLang } from '@/components/scan/ScanLang';
import Mascot from '@/components/art/Mascot';
import { colors, radius, spacing, typography } from '@/styles/global';
import { parseNumber } from '@/utils/macros';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';

type Key = keyof Goals;
type Form = Record<Key, string>;
type Errors = Partial<Record<Key, string>>;

const RANGES: Record<Key, { min: number; max: number; label: string }> = {
  calories: { min: 500, max: 10000, label: 'Calories' },
  protein: { min: 1, max: 1000, label: 'Protein' },
  carbs: { min: 1, max: 1000, label: 'Carbs' },
  fat: { min: 1, max: 1000, label: 'Fat' },
};

const toForm = (g: Goals): Form => ({
  calories: String(g.calories),
  protein: String(g.protein),
  carbs: String(g.carbs),
  fat: String(g.fat),
});

function GoalsForm({ initial }: { initial: Goals }) {
  const { ta, row, text } = useScanLang();
  const [form, setForm] = useState<Form>(toForm(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const proteinRef = useRef<FieldInput>(null);
  const carbsRef = useRef<FieldInput>(null);
  const fatRef = useRef<FieldInput>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (key: Key) => (text: string) => {
    setForm((f) => ({ ...f, [key]: text }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSaved(false);
  };

  const validate = (): Errors => {
    const e: Errors = {};
    (Object.keys(RANGES) as Key[]).forEach((k) => {
      const { min, max } = RANGES[k];
      const n = parseNumber(form[k]);
      if (!form[k].trim() || !Number.isFinite(n)) e[k] = ta('set.enterNum');
      else if (n < min || n > max) e[k] = ta('set.between', { min, max });
    });
    return e;
  };

  const flashSaved = () => {
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2000);
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    try {
      const next: Goals = {
        calories: Math.round(parseNumber(form.calories)),
        protein: Math.round(parseNumber(form.protein)),
        carbs: Math.round(parseNumber(form.carbs)),
        fat: Math.round(parseNumber(form.fat)),
      };
      await saveGoals(next);
      setForm(toForm(next));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashSaved();
    } catch {
      Alert.alert(ta('set.wrong'), ta('set.saveFail'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert(ta('set.resetTitle'), ta('set.resetBody'), [
      { text: ta('common.cancel'), style: 'cancel' },
      {
        text: ta('set.resetConfirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await resetGoals();
            setForm(toForm(DEFAULT_GOALS));
            setErrors({});
            flashSaved();
          } catch {
            Alert.alert(ta('set.wrong'), ta('set.resetFail'));
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.goals')}</Text>
        <Card style={styles.form}>
          <Field
            label={ta('add.calories')}
            suffix={ta('common.kcal')}
            keyboardType='numeric'
            value={form.calories}
            onChangeText={set('calories')}
            error={errors.calories}
            returnKeyType='next'
            onSubmitEditing={() => proteinRef.current?.focus()}
          />
          <View style={[styles.row, row]}>
            <View style={styles.col}>
              <Field
                ref={proteinRef}
                label={ta('macro.protein')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.protein}
                onChangeText={set('protein')}
                error={errors.protein}
                returnKeyType='next'
                onSubmitEditing={() => carbsRef.current?.focus()}
              />
            </View>
            <View style={styles.col}>
              <Field
                ref={carbsRef}
                label={ta('macro.carbs')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.carbs}
                onChangeText={set('carbs')}
                error={errors.carbs}
                returnKeyType='next'
                onSubmitEditing={() => fatRef.current?.focus()}
              />
            </View>
            <View style={styles.col}>
              <Field
                ref={fatRef}
                label={ta('macro.fat')}
                suffix={ta('common.g')}
                keyboardType='decimal-pad'
                value={form.fat}
                onChangeText={set('fat')}
                error={errors.fat}
                returnKeyType='done'
                onSubmitEditing={handleSave}
              />
            </View>
          </View>
        </Card>
        {saved ? (
          <SuccessBanner message={ta('set.goalsSaved')} />
        ) : (
          <Button title={ta('set.saveGoals')} icon='checkmark' onPress={handleSave} loading={saving} />
        )}
        <Button title={ta('set.reset')} variant='secondary' icon='refresh' onPress={handleReset} />
      </View>
  );
}


function ProfileSection({ health }: { health: ReturnType<typeof useHealth> }) {
  const { ta, text } = useScanLang();
  const snap = health.snap;
  const profile = snap?.profile.status === 'ok' ? snap.profile.profile : null;

  if (health.status === 'loading') return <LoadingView />;

  if (!profile) {
    return (
      <View style={styles.section}>
        <Text style={[typography.heading, text]}>{ta('set.profile')}</Text>
        <Card style={styles.form}>
          <Text style={[typography.body, text]}>{ta('set.profileBody')}</Text>
          {snap?.profile.status === 'invalid' && (
            <Text style={[typography.caption, text, { color: colors.alert }]}>{ta('set.invalid')}</Text>
          )}
          {snap?.profile.status === 'future' && (
            <Text style={[typography.caption, text, { color: colors.alert }]}>{ta('set.future')}</Text>
          )}
          <Button title={ta('set.setup')} icon='person-outline' onPress={() => router.push('/profile')} />
          <Button title={ta('set.weightTracking')} variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />
        </Card>
      </View>
    );
  }

  return null;
}

function MenuRow({ icon, tint, fg, label, value, onPress, last, danger }: { icon: keyof typeof Ionicons.glyphMap; tint: string; fg: string; label: string; value?: string; onPress?: () => void; last?: boolean; danger?: boolean }) {
  const { row, rtl, text } = useScanLang();
  const body = (
    <>
      <View style={[styles.menuIcon, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={20} color={fg} />
      </View>
      <Text style={[typography.body, text, { flex: 1, fontWeight: '700' }, danger && { color: colors.alert }]}>{label}</Text>
      {value ? <Text style={styles.menuValue}>{value}</Text> : null}
      {onPress ? <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.textSecondary} /> : null}
    </>
  );
  const style = [styles.menuRow, row, !last && styles.menuDivider];
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole='button' accessibilityLabel={label} style={style}>{body}</Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

export default function SettingsScreen() {
  const { ta, row, lang, setLang } = useScanLang();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { isGuest, leave: leaveGuest } = useGuest();
  const email = user?.primaryEmailAddress?.emailAddress;
  const confirmSignOut = () =>
    Alert.alert(ta('auth.signOutConfirm'), undefined, [
      { text: ta('common.cancel'), style: 'cancel' },
      // The root layout sees the signed-out state and swaps to the sign-in screen by itself.
      { text: ta('auth.signOut'), style: 'destructive', onPress: () => signOut().catch(() => Alert.alert(ta('set.wrong'), ta('auth.errGeneric'))) },
    ]);
  const { goals, loaded } = useGoals();
  const health = useHealth();
  // With a profile, the daily goals are produced from it (automatic or manual), so the plain goals form would be a
  // second, conflicting place to edit them. Without a profile the original form works exactly as before.
  const hasProfile = health.snap?.profile.status === 'ok';
  const version = Constants.expoConfig?.version ?? '';

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <ScreenHeader
        title={ta('set.title')}
        subtitle={ta('set.prefs')}
        subtitleBelow
        right={
          <View style={styles.avatar}>
            <Mascot size={44} mood='wink' />
          </View>
        }
      />

      <Card style={styles.langCard}>
        <View style={[styles.langHead, row]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name='globe-outline' size={20} color={colors.primary} />
          </View>
          <Text style={[typography.heading, { flex: 1 }]}>{ta('set.language')}</Text>
        </View>
        <View style={styles.seg}>
          {(['ar', 'en'] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} accessibilityRole='button' accessibilityState={{ selected: lang === l }} style={[styles.segItem, lang === l && styles.segOn]}>
              <Text style={[styles.segText, lang === l && styles.segTextOn]}>{l === 'ar' ? 'العربية' : 'English'}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <ReminderToggle />

      <Card style={styles.menu}>
        <MenuRow
          icon='person-outline'
          tint={colors.lavenderSoft}
          fg={colors.lavenderText}
          label={hasProfile ? ta('set.profileGoals') : ta('set.setup')}
          onPress={() => router.push('/profile')}
        />
        <MenuRow icon='scale-outline' tint={colors.waterSoft} fg={colors.waterText} label={ta('set.weightTracking')} onPress={() => router.push('/weight')} />
        <MenuRow icon='body-outline' tint={colors.mintSoft} fg={colors.mintText} label={ta('set.bodyTracking')} onPress={() => router.push('/body')} />
        <MenuRow icon='information-circle-outline' tint={colors.primarySoft} fg={colors.primary} label={ta('set.about')} value={version ? `v${version}` : undefined} last />
      </Card>

      <Card style={styles.menu}>
        {isGuest ? (
          // Leaving guest mode drops back to the sign-in screen; the data on the phone is kept.
          <MenuRow icon='log-in-outline' tint={colors.primarySoft} fg={colors.primary} label={ta('auth.signInCta')} onPress={leaveGuest} last />
        ) : (
          <MenuRow icon='log-out-outline' tint={colors.secondarySoft} fg={colors.secondaryText} label={ta('auth.signOut')} onPress={confirmSignOut} danger last />
        )}
      </Card>
      {isGuest ? <Text style={[typography.caption, { textAlign: 'center' }]}>{ta('auth.guestNote')}</Text> : null}
      {email ? <Text style={[typography.caption, { textAlign: 'center' }]}>{ta('auth.account')}: {email}</Text> : null}

      {hasProfile ? null : <ProfileSection health={health} />}

      {hasProfile ? null : loaded && health.status !== 'loading' ? <GoalsForm key={JSON.stringify(goals)} initial={goals} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  line: { alignItems: 'center', gap: spacing.md },
  seg: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.primary },
  segText: { fontSize: 14, lineHeight: 20, fontWeight: '800', color: colors.textSecondary },
  segTextOn: { color: colors.onPrimary },
  langCard: { flexDirection: 'column', gap: spacing.md },
  langHead: { alignItems: 'center', gap: spacing.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  menu: { paddingVertical: spacing.xs, paddingHorizontal: spacing.lg },
  menuRow: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  menuValue: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.textSecondary },
});
