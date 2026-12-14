import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import Text from '@/components/Text';
import Card from './Card';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';
import {
  cancelMealReminders,
  requestPermissions,
  scheduleMealReminders,
} from '@/utils/notifications';

const REMINDERS_KEY = 'remindersEnabled';

export default function ReminderToggle() {
  const { ta, lang, row, text } = useScanLang();
  const ar = lang === 'ar';
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const load = async () => {
      const val = await AsyncStorage.getItem(REMINDERS_KEY);
      setEnabled(val === 'true');
    };
    load();
  }, []);

  const toggle = async (value: boolean) => {
    try {
      if (value) {
        const granted = await requestPermissions();
        if (!granted) {
          Alert.alert(
            ar ? 'الإشعارات متوقفة' : 'Notifications are off',
            ar ? 'اسمح بإشعارات نومي من إعدادات جهازك لتصلك تذكيرات الوجبات.' : 'Allow notifications for Nomi in your device settings to get meal reminders.',
          );
          return;
        }
        await scheduleMealReminders();
      } else {
        await cancelMealReminders();
      }
      setEnabled(value);
      await AsyncStorage.setItem(REMINDERS_KEY, value.toString());
    } catch {
      Alert.alert(ar ? 'حدث خطأ ما' : 'Something went wrong', ar ? 'تعذّر تحديث تذكيرات الوجبات. حاول مرة أخرى.' : 'Could not update meal reminders. Please try again.');
    }
  };

  return (
    <Card style={styles.card}>
      <View style={[styles.container, row]}>
        <View style={styles.icon}>
          <Ionicons name='notifications' size={20} color={colors.accentText} />
        </View>
        <View style={styles.text}>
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
      <View style={styles.divider} />
      <View style={[styles.container, row]}>
        <Text style={[typography.body, text, { flex: 1, fontWeight: '700' }]}>{ta('set.remindersTime')}</Text>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{ar ? '12:00 · 18:00' : '12:00 PM · 6:00 PM'}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  container: { alignItems: 'center', gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  divider: { height: 1, backgroundColor: colors.border },
  pill: { backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  pillText: { fontSize: 14, lineHeight: 20, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] },
});
