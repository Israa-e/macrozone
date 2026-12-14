import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { GUIDES, PREP } from '@/body/guide';
import { LangChip, goBack } from '@/components/body/shared';
import Card from '@/components/Card';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { colors, radius, spacing, typography } from '@/styles/global';

function Body() {
  const { lang, tb, rtl, row, text } = useScanLang();
  return (
    <Screen>
      <ScreenHeader title={tb('guide.title')} subtitle={tb('guide.subtitle')} rtl={rtl} onBack={goBack} backLabel={tb('back')} right={<LangChip />} />
      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{PREP.title[lang]}</Text>
        {PREP.items.map((it, i) => (
          <View key={i} style={[styles.bullet, row]}>
            <Ionicons name='checkmark-circle' size={18} color={colors.sage} />
            <Text style={[typography.body, styles.flex, text]}>{it[lang]}</Text>
          </View>
        ))}
      </Card>
      <View style={{ gap: spacing.sm }}>
        {GUIDES.map((g) => (
          <Pressable
            key={g.id}
            onPress={() => router.push(`/body/guide/${g.id}`)}
            accessibilityRole='button'
            accessibilityLabel={tb('guide.help', { name: g.name[lang] })}
            style={({ pressed }) => [styles.item, row, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.num}>
              <Ionicons name='body-outline' size={20} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={[typography.heading, text]}>{g.name[lang]}</Text>
              <Text style={[typography.caption, text]} numberOfLines={2}>{g.placement[lang]}</Text>
            </View>
            <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

export default function GuideIndex() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  bullet: { gap: spacing.sm, alignItems: 'flex-start' },
  item: { alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, minHeight: 64, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  num: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
});
