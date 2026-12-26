import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import Card from '@/components/Card';
import Choice from '@/components/health/Choice';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import { useUnits } from '@/hooks/useUnits';
import { spacing, typography } from '@/styles/global';

function UnitsBody() {
  const { ta, text } = useScanLang();
  const { system, setSystem } = useUnits();
  return (
    <Screen>
      <ScreenHeader title={ta('units.title')} subtitle={ta('set.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Text style={[typography.caption, text]}>{ta('units.body')}</Text>
      <Card style={styles.card}>
        <Choice
          options={[
            { value: 'metric', label: ta('units.metric'), sub: ta('units.metricNote') },
            { value: 'imperial', label: ta('units.imperial'), sub: ta('units.imperialNote') },
          ]}
          value={system}
          onChange={setSystem}
          layout='stack'
          label={ta('units.title')}
        />
      </Card>
    </Screen>
  );
}

/** Settings > Measurement system: the one switch between metric and imperial for the whole app. */
export default function UnitsScreen() {
  return (
    <ScanLangProvider>
      <UnitsBody />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
