import { StyleSheet, View } from 'react-native';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { spacing } from '@/styles/global';

/** A floating Nomi while data loads. */
export default function LoadingView() {
  const { ta } = useScanLang();
  return (
    <View style={styles.wrap} accessibilityRole='progressbar' accessibilityLabel={ta('common.loading')}>
      <Mascot size={96} mood='wow' float />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: spacing.xxl * 1.5, alignItems: 'center' },
});
