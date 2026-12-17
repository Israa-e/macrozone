import { Stack } from 'expo-router';
import { useOnboarding } from '@/hooks/useOnboarding';
import { colors } from '@/styles/global';

// No anchor: the first screen that is available opens first, so the intro comes first until it has been seen, then sign in.
export default function AuthLayout() {
  const { done } = useOnboarding();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }}>
      {/* Once the intro has been seen (or finished) it is blocked and the router opens sign in instead. A <Redirect> inside
          the screen did not run on a cold start and left a blank screen. */}
      <Stack.Protected guard={!done} redirectTo='sign-in'>
        <Stack.Screen name='onboarding' />
      </Stack.Protected>
      <Stack.Screen name='sign-in' />
    </Stack>
  );
}
