import { StyleSheet, View } from 'react-native';
import Mascot from '@/components/art/Mascot';
import { spacing } from '@/styles/global';

/** A floating Zozo while data loads. */
export default function LoadingView() {
  return (
    <View style={styles.wrap} accessibilityRole='progressbar' accessibilityLabel='Loading'>
      <Mascot size={96} mood='wow' float />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: spacing.xxl * 1.5, alignItems: 'center' },
});
