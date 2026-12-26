import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import Mascot from '@/components/art/Mascot';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, shadow, spacing } from '@/styles/global';
import PressableScale from './PressableScale';

/** Full-width entry to the Nomi chat, under the camera and voice tiles. */
export default function ChatPromo() {
  const { t, text, row, rtl } = useScanLang();
  return (
    <PressableScale onPress={() => router.navigate('/chat')} accessibilityRole='button' accessibilityLabel={`${t('chat.entryTitle')}. ${t('chat.entryBody')}`} to={0.98} style={[styles.card, row]}>
      <View style={styles.avatar}>
        <Mascot size={46} mood='happy' alive={false} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, text]} numberOfLines={1}>{t('chat.entryTitle')}</Text>
        <Text style={[styles.sub, text]} numberOfLines={2}>{t('chat.entryBody')}</Text>
      </View>
      <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={22} color={colors.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.primarySoft, padding: spacing.md, ...shadow },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 17, lineHeight: 24, fontWeight: '800' },
  sub: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
});
