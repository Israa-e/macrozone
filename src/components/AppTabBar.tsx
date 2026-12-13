import { Ionicons } from '@expo/vector-icons';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from './PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { AppKey } from '@/i18n/app';
import { colors, radius, shadow, shadowTop, spacing } from '@/styles/global';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
type IconName = keyof typeof Ionicons.glyphMap;

const TABS: Record<string, { label: AppKey; on: IconName; off: IconName; hero?: boolean }> = {
  index: { label: 'tab.home', on: 'home', off: 'home-outline' },
  meals: { label: 'tab.meals', on: 'restaurant', off: 'restaurant-outline' },
  'add-meal': { label: 'tab.add', on: 'add', off: 'add', hero: true },
  settings: { label: 'tab.settings', on: 'settings', off: 'settings-outline' },
};
// Visual order. Settings sits last so the raised "add" button is always in the middle.
const ORDER = ['index', 'meals', 'add-meal', 'settings'];

/** Custom tab bar: a raised coral "add" button in the middle and a soft pill behind the active tab. Mirrors in Arabic. */
export default function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { ta, row } = useScanLang();
  const activeName = state.routes[state.index]?.name;

  return (
    <View style={styles.backdrop}>
    <View style={[styles.bar, row, { paddingBottom: Math.max(bottom, 12) }]} accessibilityRole='tablist'>
      {ORDER.map((name) => {
        const route = state.routes.find((r) => r.name === name);
        const meta = TABS[name];
        if (!route || !meta) return null;
        const focused = activeName === name;
        const label = ta(meta.label);
        const press = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            Haptics.selectionAsync().catch(() => {});
            navigateToTab(route.key);
          }
        };
        if (meta.hero) {
          return (
            <PressableScale key={name} onPress={press} accessibilityRole='tab' accessibilityLabel={label} accessibilityState={{ selected: focused }} to={0.9} style={styles.slot}>
              <View style={[styles.hero, focused && styles.heroActive]}>
                <Ionicons name='add' size={32} color={colors.onAccent} />
              </View>
            </PressableScale>
          );
        }
        return (
          <PressableScale key={name} onPress={press} accessibilityRole='tab' accessibilityLabel={label} accessibilityState={{ selected: focused }} to={0.92} style={styles.slot}>
            <View style={[styles.pill, focused && styles.pillActive]}>
              <Ionicons name={focused ? meta.on : meta.off} size={22} color={focused ? colors.primary : colors.textSecondary} />
            </View>
            <Text numberOfLines={1} style={[styles.label, focused && styles.labelActive]}>{label}</Text>
          </PressableScale>
        );
      })}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: colors.background },
  bar: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'flex-end',
    ...shadowTop,
  },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 2, minHeight: 56 },
  pill: { width: 56, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.primarySoft },
  label: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.textSecondary },
  labelActive: { color: colors.primary, fontWeight: '800' },
  hero: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    marginBottom: 2,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadow,
  },
  heroActive: { backgroundColor: colors.secondary },
});
