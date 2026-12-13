import { colors } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;
const tabIcon = (active: IconName, inactive: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? active : inactive} size={focused ? 25 : 23} color={color as string} />;
  };

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarHideOnKeyboard: true,
      sceneStyle: { backgroundColor: colors.background },
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        height: 62 + Math.max(bottom, 10),
        paddingTop: 8,
        paddingBottom: Math.max(bottom, 10),
        elevation: 12,
      },
      tabBarActiveTintColor: colors.primaryDark,
      tabBarInactiveTintColor: '#91A39E',
      tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
      tabBarItemStyle: { paddingVertical: 2 },
    }}>
      <Tabs.Screen name='index' options={{ title: 'Home', tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name='add-meal' options={{ title: 'Add Meal', tabBarIcon: tabIcon('add-circle', 'add-circle-outline') }} />
      <Tabs.Screen name='meals' options={{ title: 'All Meals', tabBarIcon: tabIcon('list', 'list-outline') }} />
      <Tabs.Screen name='settings' options={{ title: 'Settings', tabBarIcon: tabIcon('settings', 'settings-outline') }} />
    </Tabs>
  );
}
