import { useEffect } from 'react';
import { ScanLangProvider } from '@/components/scan/ScanLang';
import { colors } from '@/styles/global';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { fontAssets } from '@/styles/fonts';
import { StatusBar } from 'expo-status-bar';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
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
        <Stack.Screen name='add-meal' />
        <Stack.Screen name='profile' />
        <Stack.Screen name='weight' />
      </Stack>
    </ScanLangProvider>
  );
}
// TODO:Intermittent fasting
