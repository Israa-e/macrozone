import AppTabBar from '@/components/AppTabBar';
import { colors } from '@/styles/global';
import { Tabs } from 'expo-router';

/**
 * Android: JS tabs with our own floating capsule bar, because the native Material bar cannot round its active highlight.
 * iOS and web use the native tabs in `_layout.tsx`.
 */
export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        animation: 'fade',
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name='index' options={{ title: 'Home' }} />
      <Tabs.Screen name='meals' options={{ title: 'Meals' }} />
      <Tabs.Screen name='chat' options={{ title: 'Nomi' }} />
      <Tabs.Screen name='settings' options={{ title: 'Settings' }} />
    </Tabs>
  );
}
