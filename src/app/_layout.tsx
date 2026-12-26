import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import BrandSplash from '@/components/auth/BrandSplash';
import { ScanLangProvider } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { useGuest } from '@/hooks/useGuest';
import { useOnboarding } from '@/hooks/useOnboarding';
import { useRecoverSSO } from '@/hooks/useRecoverSSO';
import { useSetup } from '@/hooks/useSetup';
import { colors, spacing, typography } from '@/styles/global';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { fontAssets } from '@/styles/fonts';
import { StatusBar } from 'expo-status-bar';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** How long the branded splash is shown at least. */
const MIN_SPLASH_MS = 1400;

const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function Navigator() {
  const { isLoaded, isSignedIn } = useAuth();
  const onboarding = useOnboarding();
  const guest = useGuest();
  const setup = useSetup();
  useRecoverSSO();
  // Signed in, or using the app as a guest (no account, data stays on the phone).
  const allowed = !!isSignedIn || guest.isGuest;
  // A real sign-in ends guest mode, so signing out later does not drop the person back into guest mode.
  const { isGuest, leave: leaveGuest } = guest;
  useEffect(() => {
    if (isSignedIn && isGuest) leaveGuest();
  }, [isSignedIn, isGuest, leaveGuest]);
  // The branded splash stays up at least a moment, so it does not flash by while Clerk answers quickly.
  const [minShown, setMinShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinShown(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);
  // A guest does not wait for Clerk, so the app also opens when Clerk cannot be reached.
  const ready = (isLoaded || guest.isGuest) && onboarding.loaded && guest.loaded && setup.loaded && minShown;

  if (!ready) return <BrandSplash />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {/* Signed in (or guest): the app. Otherwise these routes do not exist, so deep links and the back button cannot reach them. */}
      {/* redirectTo: opening at "/" while signed out would otherwise land on the protected (tabs) route and render a blank screen. */}
      <Stack.Protected guard={allowed} redirectTo='(auth)'>
        {/* First time only: the "About you" questions open first because the first available screen is shown. Finishing or skipping removes them. */}
        <Stack.Protected guard={!setup.done} redirectTo='(tabs)'>
          <Stack.Screen name='setup' options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Screen name='(tabs)' options={{ animation: 'fade' }} />
        <Stack.Screen name='scan' options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name='voice' options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name='add-meal' />
        <Stack.Screen name='profile' />
        <Stack.Screen name='weight' />
        <Stack.Screen name='language' />
        <Stack.Screen name='units' />
        <Stack.Screen name='reminders' />
        <Stack.Screen name='body/index' />
        <Stack.Screen name='body/history' />
        <Stack.Screen name='body/goal' />
        <Stack.Screen name='body/avatar' />
        <Stack.Screen name='body/session' />
        <Stack.Screen name='body/guide/index' />
        <Stack.Screen name='body/guide/[id]' />
      </Stack.Protected>
      {/* Signed out: onboarding (first launch only) and sign in / sign up. Becoming a guest or signing in opens the app. */}
      {/* After signing in (or choosing guest) the first-time questions come before Home; later sign-ins go straight to Home. */}
      <Stack.Protected guard={!allowed} redirectTo={setup.done ? '(tabs)' : 'setup'}>
        <Stack.Screen name='(auth)' options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Shown instead of a crash when the Clerk key was not added yet. */
function MissingKey() {
  return (
    <View style={styles.missing}>
      <Text style={typography.title}>Clerk key missing</Text>
      <Text style={typography.body}>
        Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_... to your .env file (Clerk Dashboard, API keys), then restart Expo with `npx expo start -c`.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  useEffect(() => {
    // The native splash hands over to the branded one as soon as the fonts are ready.
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <ScanLangProvider>
      <StatusBar style='dark' />
      {PUBLISHABLE_KEY ? (
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} tokenCache={tokenCache}>
          <Navigator />
        </ClerkProvider>
      ) : (
        <MissingKey />
      )}
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, justifyContent: 'center', gap: spacing.md, padding: spacing.xl, backgroundColor: colors.background },
});
// TODO:Intermittent fasting
