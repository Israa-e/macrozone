import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from './PressableScale';
import Text from '@/components/Text';
import { useScanLang } from '@/components/scan/ScanLang';
import { AppKey } from '@/i18n/app';
import { colors, radius, shadow, spacing } from '@/styles/global';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
type IconName = keyof typeof Ionicons.glyphMap;

const TABS: Record<string, { label?: AppKey; on: IconName; off: IconName }> = {
  index: { label: 'tab.home', on: 'home', off: 'home-outline' },
  meals: { label: 'tab.meals', on: 'restaurant', off: 'restaurant-outline' },
  // Nomi's label is the brand name, from the scan catalog.
  chat: { on: 'chatbubble-ellipses', off: 'chatbubble-ellipses-outline' },
  settings: { label: 'tab.settings', on: 'settings', off: 'settings-outline' },
};
const ORDER = ['index', 'meals', 'chat', 'settings'];

/** Radius of the highlight behind the active tab. Never below 25; 28 makes it a full capsule inside the 56 px slot. */
const LENS_RADIUS = 28;

/**
 * Space tab screens leave at the bottom so content is never hidden behind the bar. Only Android uses this JS bar, which floats
 * over the content; the native iOS/web tab bars already shrink the screen (see app/(tabs)/_layout.tsx).
 */
export const TAB_BAR_SPACE = Platform.OS === 'android' ? 112 : 0;

/**
 * Android's floating, pill-shaped tab bar: a capsule with a rounded highlight (radius 28) behind the active tab.
 * Mirrors in Arabic. iOS uses the native Liquid Glass bar instead.
 */
export default function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { ta, t, row } = useScanLang();
  const activeName = state.routes[state.index]?.name;
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (keyboard) return null;

  const go = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (activeName !== name && !event.defaultPrevented) {
      Haptics.selectionAsync().catch(() => {});
      navigateToTab(route.key);
    }
  };

  return (
    <View pointerEvents='box-none' style={StyleSheet.absoluteFill}>
      <View style={[styles.barWrap, { bottom: Math.max(bottom, 10) + 6 }]} pointerEvents='box-none'>
        <View style={styles.bar} accessibilityRole='tablist'>
          <BlurView intensity={40} tint='light' blurMethod='none' style={StyleSheet.absoluteFill} />
          {/* Android has no real blur here (no BlurTargetView), so the glass is near-opaque or page content bleeds through. */}
          <View style={styles.glass} pointerEvents='none' />
          <View style={[styles.tabs, row]}>
            {ORDER.map((name) => {
              const meta = TABS[name];
              const focused = activeName === name;
              const label = meta.label ? ta(meta.label) : t('chat.title');
              return (
                <PressableScale
                  key={name}
                  onPress={() => go(name)}
                  accessibilityRole='tab'
                  accessibilityLabel={label}
                  accessibilityState={{ selected: focused }}
                  to={0.94}
                  style={styles.slot}
                >
                  <View style={[styles.lens, focused && styles.lensActive]}>
                    <Ionicons name={focused ? meta.on : meta.off} size={22} color={focused ? colors.primary : colors.textSecondary} />
                    <Text numberOfLines={1} style={[styles.label, focused && styles.labelActive]}>{label}</Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  bar: {
    height: 64,
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
    ...shadow,
  },
  glass: { ...(StyleSheet.absoluteFill as object), backgroundColor: 'rgba(255,255,255,0.94)' },
  tabs: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  slot: { flex: 1, height: 56, alignItems: 'stretch', justifyContent: 'center' },
  lens: { flex: 1, borderRadius: LENS_RADIUS, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 1 },
  lensActive: { backgroundColor: 'rgba(230,247,245,0.9)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  label: { fontSize: 11, lineHeight: 15, fontWeight: '600', color: colors.textSecondary },
  labelActive: { color: colors.primary, fontWeight: '800' },
});
