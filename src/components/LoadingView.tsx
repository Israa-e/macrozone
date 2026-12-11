import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/styles/global';

export default function LoadingView() {
  return (
    <View style={styles.wrap} accessibilityRole='progressbar' accessibilityLabel='Loading'>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: spacing.xxl * 2, alignItems: 'center' },
});
