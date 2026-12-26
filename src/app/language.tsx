import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import Card from '@/components/Card';
import { LanguageList } from '@/components/LanguagePicker';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import { spacing, typography } from '@/styles/global';

function LanguageBody() {
  const { ta, text } = useScanLang();
  return (
    <Screen>
      <ScreenHeader title={ta('set.language')} subtitle={ta('set.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Text style={[typography.caption, text]}>{ta('lang.body')}</Text>
      <Card style={styles.card}>
        <LanguageList />
      </Card>
    </Screen>
  );
}

/** Settings > Language: every supported language by its own name, searchable. The choice applies at once and is remembered. */
export default function LanguageScreen() {
  return (
    <ScanLangProvider>
      <LanguageBody />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
