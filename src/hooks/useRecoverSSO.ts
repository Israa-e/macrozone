import { useAuth } from '@clerk/expo';
import { useSignIn, useSignUp } from '@clerk/expo/legacy';
import { useEffect } from 'react';
import { Linking } from 'react-native';

let handled = false;

/**
 * Google / Apple sign-in runs in the browser. Some phones (MIUI, for example) end the app while the browser is open, so the
 * code that was waiting for the result is gone. The browser still hands the result back through the `.../sso-callback`
 * link, which then starts the app again. Clerk kept the half finished sign-in, so this finishes it with the same steps
 * `useSSO` takes when the app stayed alive: reload it with the `rotating_token_nonce` from the link, create the account
 * the first time, and activate the session. It only runs once per app start, and only when the app was opened by that link.
 */
export function useRecoverSSO() {
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const { signIn, setActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, isLoaded: signUpLoaded } = useSignUp();

  useEffect(() => {
    if (handled || !authLoaded || !signInLoaded || !signUpLoaded) return;
    handled = true;
    if (isSignedIn) return;
    (async () => {
      const url = await Linking.getInitialURL();
      if (!url || !url.includes('sso-callback')) return;
      const nonce = new URL(url).searchParams.get('rotating_token_nonce');
      if (!nonce) return;
      await signIn.reload({ rotatingTokenNonce: nonce });
      if (signIn.firstFactorVerification.status === 'transferable') await signUp.create({ transfer: true });
      const sessionId = signUp.createdSessionId ?? signIn.createdSessionId;
      if (sessionId) await setActive({ session: sessionId });
    })().catch((e) => {
      // The sign-in may have expired. The person is simply still on the sign-in screen and can try again.
      if (__DEV__) console.warn('[auth] could not finish the sign-in after the app restarted', e);
    });
  }, [authLoaded, isSignedIn, signInLoaded, signUpLoaded, signIn, signUp, setActive]);
}
