import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { Keyboard, Platform, StyleSheet, View, type ViewInstance } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from './PressableScale';
import Text from '@/components/Text';
import { useScanLang } from '@/components/scan/ScanLang';
import { AppKey } from '@/i18n/app';
import { colors, motion, radius, shadow, spacing } from '@/styles/global';
import { isFabCovered, setFabRect, subscribeFabCovered } from '@/utils/fabAvoid';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
type IconName = keyof typeof Ionicons.glyphMap;

const TABS: Record<string, { label: AppKey; on: IconName; off: IconName }> = {
  index: { label: 'tab.home', on: 'home', off: 'home-outline' },
  meals: { label: 'tab.meals', on: 'restaurant', off: 'restaurant-outline' },
  settings: { label: 'tab.settings', on: 'settings', off: 'settings-outline' },
};
const ORDER = ['index', 'meals', 'settings'];
/** Screens that show the floating "add meal" button above the bar. */
const FAB_ON = ['index', 'meals'];

/** Space screens should leave at the bottom so content is never hidden behind the floating bar. */
export const TAB_BAR_SPACE = 112;
/** Home and Meals also float the + button above the bar: their scroll content ends above it so nothing is hidden at the end of the list. */
export const TAB_BAR_FAB_SPACE = TAB_BAR_SPACE + 72;

/**
 * Floating, pill-shaped "liquid glass" tab bar (iOS 26 style): translucent blurred capsule with three tabs and a glass lens
 * behind the active one. Adding a meal is a separate round button floating above it. Mirrors in Arabic.
 */
export default function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { ta, row, rtl } = useScanLang();
  const activeName = state.routes[state.index]?.name;
  const [keyboard, setKeyboard] = useState(false);
  const fabBox = useRef<ViewInstance>(null);
  const fabCovered = useSyncExternalStore(subscribeFabCovered, isFabCovered, () => false);
  const reduce = useReducedMotion();
  const showFab = FAB_ON.includes(activeName ?? '');
  // While the + button would sit on top of a mascot (see utils/fabAvoid) it fades out and lets touches through to what is underneath.
  const fabFade = useAnimatedStyle(() => ({ opacity: reduce ? (fabCovered ? 0 : 1) : withTiming(fabCovered ? 0 : 1, { duration: motion.fast }) }), [fabCovered, reduce]);

  useEffect(() => {
    if (!showFab) setFabRect(null);
    return () => setFabRect(null);
  }, [showFab]);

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
  const barBottom = Math.max(bottom, 10) + 6;

  return (
    <View pointerEvents='box-none' style={StyleSheet.absoluteFill}>
      {showFab && (
        <Animated.View
          ref={fabBox}
          collapsable={false}
          pointerEvents={fabCovered ? 'none' : 'box-none'}
          onLayout={() => fabBox.current?.measureInWindow((x, y, width, height) => setFabRect({ x, y, width, height }))}
          style={[styles.fabSlot, fabFade, { bottom: barBottom + 64 + 14 }, rtl ? { left: spacing.xl } : { right: spacing.xl }]}
        >
          <PressableScale
            onPress={() => go('add-meal')}
            accessibilityRole='button'
            accessibilityLabel={ta('tab.add')}
            to={0.92}
            style={styles.fab}
          >
            <Ionicons name='add' size={30} color={colors.onAccent} />
          </PressableScale>
        </Animated.View>
      )}
      <View style={[styles.barWrap, { bottom: barBottom }]} pointerEvents='box-none'>
        <View style={styles.bar} accessibilityRole='tablist'>
          <BlurView intensity={Platform.OS === 'web' ? 40 : 70} tint='light' blurMethod='none' style={StyleSheet.absoluteFill} />
          <View style={[styles.glass, Platform.OS === 'android' && styles.glassAndroid]} pointerEvents='none' />
          <View style={[styles.tabs, row]}>
            {ORDER.map((name) => {
              const meta = TABS[name];
              const focused = activeName === name;
              const label = ta(meta.label);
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
  glass: { ...(StyleSheet.absoluteFill as object), backgroundColor: 'rgba(255,255,255,0.62)' },
  // Android has no real blur here (no BlurTargetView), so the glass must be near-opaque or page content bleeds through.
  glassAndroid: { backgroundColor: 'rgba(255,255,255,0.94)' },
  tabs: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  slot: { flex: 1, height: 56, alignItems: 'stretch', justifyContent: 'center' },
  lens: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 1 },
  lensActive: { backgroundColor: 'rgba(230,247,245,0.9)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  label: { fontSize: 11, lineHeight: 15, fontWeight: '600', color: colors.textSecondary },
  labelActive: { color: colors.primary, fontWeight: '800' },
  fabSlot: { position: 'absolute', width: 56, height: 56 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});
