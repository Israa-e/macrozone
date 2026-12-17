import { Link } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientGlow, LogoMark, WavingMascot } from '@/components/auth/LoginArt';
import SocialButtons from '@/components/auth/SocialButtons';
import { useScanLang } from '@/components/scan/ScanLang';
import Text from '@/components/Text';
import { useGuest } from '@/hooks/useGuest';
import { useOnboarding } from '@/hooks/useOnboarding';
import { colors, radius, spacing } from '@/styles/global';

// Where the legal pages live. Without an address the words are shown but are not links.
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL;
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL;

/** One screen for signing in and signing up: Google or Apple creates the account the first time. */
export default function SignInScreen() {
  const { ta, lang, rtl, setLang, row } = useScanLang();
  const onboarding = useOnboarding();
  const guest = useGuest();
  const [error, setError] = useState('');
  const open = (url?: string) => (url ? () => Linking.openURL(url).catch(() => {}) : undefined);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AmbientGlow rtl={rtl} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={[styles.header, row]}>
          <View style={[styles.brand, row]}>
            <View style={styles.logo}>
              <LogoMark />
            </View>
            <Text style={styles.brandText}>{ta('auth.brand')}</Text>
          </View>
          <Pressable accessibilityRole='button' onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')} hitSlop={8} style={styles.lang}>
            <Text style={styles.langText}>{ta('common.lang')}</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <WavingMascot size={256} />
          <Text style={styles.title}>{ta('auth.signInTitle')}</Text>
          <Text style={styles.body}>{ta('auth.signInBody')}</Text>
        </View>

        <View style={styles.footer}>
          <SocialButtons onError={setError} />
          {/* The root layout sees guest mode and opens the app by itself. */}
          <Pressable accessibilityRole='button' accessibilityLabel={ta('auth.guest')} onPress={guest.enter} hitSlop={8} style={styles.guest}>
            <Text style={styles.guestText}>{ta('auth.guest')}</Text>
          </Pressable>
          {/* Always rendered so showing an error does not push the layout; centred like the rest of the column. */}
          <Text accessibilityLiveRegion='polite' style={styles.error}>{error}</Text>
          <Text style={styles.legal}>
            {ta('auth.legalPre')}{' '}
            <Text style={styles.legalLink} onPress={open(TERMS_URL)}>
              {ta('auth.terms')}
            </Text>{' '}
            {ta('auth.and')}{' '}
            <Text style={styles.legalLink} onPress={open(PRIVACY_URL)}>
              {ta('auth.privacy')}
            </Text>
            .
          </Text>
          {__DEV__ && (
            <Link href='/onboarding' onPress={onboarding.reset} style={styles.dev}>
              {ta('auth.devReplay')}
            </Link>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'space-between', gap: spacing.lg, paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  header: { alignItems: 'center', justifyContent: 'space-between' },
  brand: { alignItems: 'center', gap: spacing.sm },
  logo: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: colors.text },
  lang: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.primaryTint },
  langText: { fontSize: 13, lineHeight: 20, fontWeight: '700', color: colors.primary },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md },
  title: { fontSize: 32, lineHeight: 42, fontWeight: '800', letterSpacing: -0.5, color: colors.text, textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: colors.textSecondary, textAlign: 'center', maxWidth: 320 },
  footer: { gap: spacing.lg },
  error: { color: colors.alert, fontSize: 13, lineHeight: 20, fontWeight: '600', textAlign: 'center', minHeight: 20 },
  legal: { fontSize: 12, lineHeight: 20, fontWeight: '600', color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.sm },
  legalLink: { color: colors.primary, textDecorationLine: 'underline' },
  guest: { alignSelf: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  guestText: { fontSize: 15, lineHeight: 22, fontWeight: '700', color: colors.primary },
  dev: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, textAlign: 'center', textDecorationLine: 'underline' },
});
