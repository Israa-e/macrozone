import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import Text from '@/components/Text';
import Card from './Card';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';
import { disableMealReminders, enableMealReminders, REMINDERS_KEY } from '@/utils/notifications';

export default function ReminderToggle() {
  const { ta, lang, row, text } = useScanLang();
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
        if (!(await enableMealReminders(lang))) {
          Alert.alert(ta('rem.offTitle'), ta('rem.offBody'));
          return;
        }
      } else {
        await disableMealReminders();
      }
      setEnabled(value);
    } catch {
      Alert.alert(ta('set.wrong'), ta('rem.errBody'));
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
          <Text style={styles.pillText}>{ta('rem.times')}</Text>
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
