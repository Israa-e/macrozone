import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { GuideId, guideForKey } from '@/body/guide';
import { MeasureKey, addDays, parseDay, toDay, validateDay } from '@/body/measurements';
import Field from '@/components/Field';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';
import { formatDay } from '@/i18n/health';
import { measureName } from '@/i18n/body';

/** The "?" button next to a measurement field: opens the guide for that area. */
export function HelpButton({ guideId, name }: { guideId: GuideId; name: string }) {
  const { tb } = useScanLang();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/body/guide/[id]', params: { id: guideId } })}
      accessibilityRole='button'
      accessibilityLabel={tb('guide.help', { name })}
      hitSlop={6}
      style={({ pressed }) => [styles.help, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name='help-circle-outline' size={24} color={colors.primary} />
    </Pressable>
  );
}

export const helpFor = (key: MeasureKey) => guideForKey(key).id;

function StepBtn({ label, icon, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole='button' accessibilityLabel={label} style={({ pressed }) => [styles.step, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

/** Typed date (YYYY-MM-DD, Western digits) with previous / next day and "today" buttons. */
export function DateField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const { tb, row, rtl } = useScanLang();
  const step = (n: number) => {
    const d = parseDay(value) ? addDays(value, n) : toDay(new Date());
    if (validateDay(d) === null || n < 0) onChange(d);
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.dateRow, row]}>
        <StepBtn label={tb('session.prevDay')} icon={rtl ? 'chevron-forward' : 'chevron-back'} onPress={() => step(-1)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field label={tb('session.date')} value={value} onChangeText={onChange} keyboardType='numbers-and-punctuation' maxLength={10} placeholder='YYYY-MM-DD' error={error} style={{ textAlign: 'center', writingDirection: 'ltr' }} />
        </View>
        <StepBtn label={tb('session.nextDay')} icon={rtl ? 'chevron-back' : 'chevron-forward'} onPress={() => step(1)} />
      </View>
      <Pressable onPress={() => onChange(toDay(new Date()))} accessibilityRole='button' style={styles.today}>
        <Text style={styles.todayText}>{tb('session.today')}</Text>
      </Pressable>
      <Text style={[typography.caption, { textAlign: rtl ? 'right' : 'left' }]}>{tb('session.dateFormat')}</Text>
    </View>
  );
}

/** Horizontally wrapped chips for picking one of several dates / areas. */
export function Chips<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void; label: string }) {
  const { row } = useScanLang();
  return (
    <View accessibilityRole='radiogroup' accessibilityLabel={label} style={[styles.chips, row, { flexWrap: 'wrap' }]}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole='radio' accessibilityState={{ selected: sel }} style={[styles.chip, sel && styles.chipSel]}>
            <Text style={[styles.chipText, sel && { color: colors.onPrimary }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const dayLabel = (day: string, lang: 'en' | 'ar') => {
  const d = parseDay(day);
  return d ? `${formatDay(d.toISOString(), lang)} ${d.getFullYear()}` : day;
};

export { measureName };

const styles = StyleSheet.create({
  help: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dateRow: { alignItems: 'flex-end', gap: spacing.sm },
  step: { width: 44, height: 52, borderRadius: radius.md, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  today: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  todayText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  chips: { gap: spacing.sm },
  chip: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  chipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});

/** The EN/AR switch used in every screen header (same language setting as the rest of the health screens). */
export function LangChip() {
  const { lang, setLang, th } = useScanLang();
  return (
    <Pressable onPress={() => setLang(lang === 'en' ? 'ar' : 'en')} accessibilityRole='button' style={chipStyles.chip}>
      <Text style={chipStyles.text}>{th('common.lang')}</Text>
    </Pressable>
  );
}

const chipStyles = StyleSheet.create({
  chip: { minWidth: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, paddingHorizontal: 14 },
  text: { color: colors.primary, fontWeight: '700', fontSize: 14 },
});

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/body'));
