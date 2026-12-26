import { StyleSheet, Text as RNText, View } from 'react-native';
import Mascot from '@/components/art/Mascot';
import { colors } from '@/styles/global';

/**
 * The app's own splash: the mascot and the name "Nomi" on cream. The brand name is always the Latin "Nomi", whatever the app
 * language is (it is a name, not a word to translate or transliterate), and this screen never reads the language store.
 * It continues the native splash screen seamlessly and stays up while Clerk and the saved state load. Language independent,
 * so it sets its fonts directly.
 */
export default function BrandSplash() {
  return (
    <View style={styles.root} accessibilityLabel='Nomi'>
      <Mascot size={216} mood='happy' />
      <View style={styles.words}>
        <RNText style={styles.latin} allowFontScaling={false}>Nomi</RNText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, paddingHorizontal: 24 },
  words: { alignItems: 'center', gap: 4, marginTop: 28 },
  latin: { fontFamily: 'Nunito_800ExtraBold', fontSize: 44, lineHeight: 52, color: colors.primary, letterSpacing: -0.5 },
});
