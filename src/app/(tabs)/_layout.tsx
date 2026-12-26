import { useScanLang } from '@/components/scan/ScanLang';
import { colors } from '@/styles/global';
import { NativeTabs } from 'expo-router/native-tabs';

/**
 * Native bottom tabs. On iOS 26+ the system draws the Liquid Glass bar itself (it adapts to the content behind it, and
 * the active tab gets the glass lens); on older iOS it falls back to UITabBar, on Android to a Material navigation bar.
 */
export default function TabLayout() {
  const { ta, t } = useScanLang();
  return (
    <NativeTabs
      tintColor={colors.primary}
      iconColor={{ default: colors.textSecondary, selected: colors.primary }}
      labelStyle={{ default: { color: colors.textSecondary }, selected: { color: colors.primary } }}
      minimizeBehavior='onScrollDown'
      // Pre-iOS 26 / Android only; iOS 26 ignores it and draws glass.
      backgroundColor={colors.background}
      // Android (Material navigation bar): teal pill behind the active tab, and every tab keeps its label.
      indicatorColor={colors.primarySoft}
      rippleColor={colors.primarySoft}
      labelVisibilityMode='labeled'
    >
      <NativeTabs.Trigger name='index'>
        <NativeTabs.Trigger.Label>{ta('tab.home')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md='home' />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name='meals'>
        <NativeTabs.Trigger.Label>{ta('tab.meals')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'fork.knife', selected: 'fork.knife' }} md='restaurant' />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name='chat'>
        <NativeTabs.Trigger.Label>{t('chat.title')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'bubble.left', selected: 'bubble.left.fill' }} md='chat' />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name='settings'>
        <NativeTabs.Trigger.Label>{ta('tab.settings')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md='settings' />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
