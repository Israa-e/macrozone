import { ScanLangProvider } from '@/components/scan/ScanLang';
import { colors } from '@/styles/global';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <ScanLangProvider>
      <StatusBar style='dark' />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name='(tabs)' options={{ animation: 'fade' }} />
        <Stack.Screen name='scan' options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name='profile' />
        <Stack.Screen name='weight' />
      </Stack>
    </ScanLangProvider>
  );
}
