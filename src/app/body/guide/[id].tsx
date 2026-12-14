import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { BREATHING_LABEL, Guide, L, guideById } from '@/body/guide';
import BodyIllustration from '@/components/body/BodyIllustration';
import { LangChip, goBack } from '@/components/body/shared';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import { ScanLangProvider, useScanLang } from '@/components/scan/ScanLang';
import Screen from '@/components/Screen';
import ScreenHeader from '@/components/ScreenHeader';
import { useBody } from '@/hooks/useBody';
import { measureName } from '@/i18n/body';
import { colors, spacing, typography } from '@/styles/global';

function List({ title, items, icon, color, numbered }: { title: string; items: L[]; icon?: keyof typeof Ionicons.glyphMap; color?: string; numbered?: boolean }) {
  const { lang, row, text } = useScanLang();
  return (
    <Card style={styles.card}>
      <Text style={[typography.heading, text]}>{title}</Text>
      {items.map((it, i) => (
        <View key={i} style={[styles.item, row]}>
          {numbered ? (
            <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
          ) : (
            <Ionicons name={icon ?? 'ellipse'} size={18} color={color ?? colors.sage} style={{ marginTop: 2 }} />
          )}
          <Text style={[typography.body, styles.flex, text]}>{it[lang]}</Text>
        </View>
      ))}
    </Card>
  );
}

function Body() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lang, tb, rtl, text } = useScanLang();
  const { profile } = useBody();
  const guide: Guide | undefined = guideById(String(id));

  if (!guide) {
    return (
      <Screen>
        <EmptyState icon='alert-circle-outline' title={tb('guide.notFound')} message='' actionLabel={tb('guide.others')} onAction={() => router.replace('/body/guide')} />
      </Screen>
    );
  }
  const names = guide.keys.map((k) => measureName(lang, k)).join(' · ');
  return (
    <Screen>
      <ScreenHeader title={guide.name[lang]} subtitle={tb('guide.title')} rtl={rtl} onBack={goBack} backLabel={tb('back')} right={<LangChip />} />
      {names ? <Text style={[typography.caption, text]}>{tb('guide.sides', { names })}</Text> : null}
      <BodyIllustration guide={guide} defaultModel={profile?.sex === 'male' ? 'male' : 'female'} />
      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('guide.breathing')}</Text>
        <Text style={[typography.body, text, { fontWeight: '700', color: colors.primary }]}>{BREATHING_LABEL[guide.breathing][lang]}</Text>
        <Text style={[typography.body, text]}>{guide.breathingNote[lang]}</Text>
      </Card>
      <List title={tb('guide.posture')} items={guide.posture} icon='person-outline' />
      <List title={tb('guide.steps')} items={guide.steps} numbered />
      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('guide.placement')}</Text>
        <Text style={[typography.body, text]}>{guide.placement[lang]}</Text>
      </Card>
      <List title={tb('guide.mistakes')} items={guide.mistakes} icon='close-circle' color={colors.alert} />
      {guide.extra?.map((x, i) => <List key={i} title={x.title[lang]} items={x.items} icon='information-circle-outline' />)}
      <Card style={styles.card}>
        <Text style={[typography.heading, text]}>{tb('guide.tip')}</Text>
        <Text style={[typography.body, text]}>{guide.tip[lang]}</Text>
      </Card>
      {guide.keys.length > 0 && <Button title={tb('guide.measureNow')} icon='create-outline' onPress={() => router.push({ pathname: '/body/session', params: { focus: guide.keys[0] } })} />}
      {guide.id === 'height' && <Button title={tb('body.profileHint')} variant='secondary' icon='person-outline' onPress={() => router.push('/profile')} />}
      {guide.id === 'weight' && <Button title={tb('body.weight')} variant='secondary' icon='scale-outline' onPress={() => router.push('/weight')} />}
      <Button title={tb('guide.others')} variant='secondary' icon='list' onPress={() => router.replace('/body/guide')} />
    </Screen>
  );
}

export default function GuideDetail() {
  return (
    <ScanLangProvider>
      <Body />
    </ScanLangProvider>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  item: { gap: spacing.sm, alignItems: 'flex-start' },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numText: { color: colors.onPrimary, fontWeight: '700', fontSize: 13 },
});
