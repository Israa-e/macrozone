import { Ionicons } from '@expo/vector-icons';
import { useSSO } from '@clerk/expo';
import { useSignInWithApple } from '@clerk/expo/apple';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';
import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import PressableScale from '@/components/PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { art, colors, radius, spacing } from '@/styles/global';
import { authMessage } from './errors';
import { GoogleG } from './LoginArt';

type Kind = 'google' | 'apple';
type SSOResult = Awaited<ReturnType<ReturnType<typeof useSSO>['startSSOFlow']>>;

/** Dev only: what Clerk and the browser reported, to see why no session came back. */
function describe(r: unknown): string {
  const x = r as {
    authSessionResult?: { type?: string } | null;
    signIn?: { status?: string | null; firstFactorVerification?: { status?: string | null; error?: { code?: string; message?: string } | null } };
    signUp?: { status?: string | null; missingFields?: string[]; verifications?: { externalAccount?: { status?: string | null; error?: { code?: string; message?: string } | null } } };
  };
  const err = x.signIn?.firstFactorVerification?.error ?? x.signUp?.verifications?.externalAccount?.error;
  return [
    `runtime: ${Constants.executionEnvironment}`,
    `browser: ${x.authSessionResult?.type ?? 'none'}`,
    `signIn: ${x.signIn?.status ?? '-'} / ${x.signIn?.firstFactorVerification?.status ?? '-'}`,
    `signUp: ${x.signUp?.status ?? '-'}${x.signUp?.missingFields?.length ? ` missing ${x.signUp.missingFields.join(',')}` : ''}`,
    err ? `error: ${err.code ?? ''} ${err.message ?? ''}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * "Continue with Google / Apple": no password. The same buttons sign in and sign up, because Clerk creates the account
 * the first time. When the session becomes active the root layout swaps to the app by itself.
 * Apple uses the native sheet on iOS (development build) and the browser flow on Android; Google uses the browser flow
 * everywhere, so it also works in Expo Go. Both providers must be enabled in the Clerk Dashboard.
 */
export default function SocialButtons({ onError }: { onError: (message: string) => void }) {
  const { ta, row } = useScanLang();
  const { startSSOFlow } = useSSO();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const [busy, setBusy] = useState<Kind | null>(null);

  const run = async (kind: Kind) => {
    onError('');
    setBusy(kind);
    try {
      const native = kind === 'apple' && Platform.OS === 'ios';
      const result: { createdSessionId: string | null; setActive?: SSOResult['setActive']; authSessionResult?: { type: string } | null } = native
        ? await startAppleAuthenticationFlow()
        : await startSSOFlow({ strategy: kind === 'apple' ? 'oauth_apple' : 'oauth_google' });
      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
      } else {
        // No session: either Clerk needs something the app does not collect, or the browser closed (for example
        // because Clerk refused the return address). Say so instead of failing silently.
        const detail = describe(result);
        console.warn(`[auth] sign-in did not finish (${kind}): ${detail.replace(/\n/g, '; ')}`);
        if (__DEV__) console.warn('[auth] sign-in did not finish', { kind, native, detail });
        const hint = __DEV__ ? `\n${detail}${native ? '' : `\n${AuthSession.makeRedirectUri({ path: 'sso-callback' })}`}` : '';
        onError(ta(result.authSessionResult?.type === 'success' ? 'auth.errGeneric' : 'auth.errIncomplete') + hint);
      }
    } catch (e) {
      console.warn(`[auth] sign-in failed (${kind}):`, (e as { code?: string })?.code ?? '', (e as { message?: string })?.message ?? '');
      // Closing the Apple sheet is not an error either.
      if ((e as { code?: string })?.code !== 'ERR_REQUEST_CANCELED') onError(authMessage(e, ta('auth.errGeneric')));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <PressableScale
        accessibilityRole='button'
        accessibilityLabel={ta('auth.google')}
        onPress={() => run('google')}
        disabled={busy !== null}
        style={[styles.btn, row, styles.google, busy !== null && busy !== 'google' && styles.dim]}
      >
        {busy === 'google' ? <ActivityIndicator color={colors.primary} /> : <GoogleG />}
        <Text style={[styles.label, { color: colors.text }]}>{ta('auth.google')}</Text>
      </PressableScale>

      <View style={[styles.divider, row]} accessibilityElementsHidden>
        <View style={styles.line} />
        <Text style={styles.or}>{ta('auth.or')}</Text>
        <View style={styles.line} />
      </View>

      <PressableScale
        accessibilityRole='button'
        accessibilityLabel={ta('auth.apple')}
        onPress={() => run('apple')}
        disabled={busy !== null}
        style={[styles.btn, row, styles.apple, busy !== null && busy !== 'apple' && styles.dim]}
      >
        {busy === 'apple' ? <ActivityIndicator color={art.white} /> : <Ionicons name='logo-apple' size={22} color={art.white} />}
        <Text style={[styles.label, { color: art.white }]}>{ta('auth.apple')}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  btn: { height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.xl },
  google: { backgroundColor: art.white, borderWidth: 1, borderColor: '#E6DEC8', elevation: 2, shadowColor: '#22303A', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  apple: { backgroundColor: art.ink, elevation: 5, shadowColor: '#22303A', shadowOpacity: 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  dim: { opacity: 0.55 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  divider: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: '#E6DEC8' },
  or: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: colors.textSecondary },
});
