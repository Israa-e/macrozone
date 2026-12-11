import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import Card from './Card';
import { colors, radius, spacing, typography } from '@/styles/global';
import {
  cancelMealReminders,
  requestPermissions,
  scheduleMealReminders,
} from '@/utils/notifications';

const REMINDERS_KEY = 'remindersEnabled';

export default function ReminderToggle() {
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
            'Notifications are off',
            'Allow notifications for MacroZone in your device settings to get meal reminders.',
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
      Alert.alert('Something went wrong', 'Could not update meal reminders. Please try again.');
    }
  };

  return (
    <Card style={styles.container}>
      <View style={styles.icon}>
        <Ionicons name='notifications-outline' size={20} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <Text style={typography.body}>Meal reminders</Text>
        <Text style={typography.caption}>Lunch at 12:00 · Dinner at 18:00</Text>
      </View>
      <Switch
        value={enabled}
        onValueChange={toggle}
        trackColor={{ false: colors.surfaceMuted, true: colors.sage }}
        thumbColor={enabled ? colors.primary : colors.surface}
        ios_backgroundColor={colors.surfaceMuted}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});
