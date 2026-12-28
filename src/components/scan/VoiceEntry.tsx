import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Button from '@/components/Button';
import Text from '@/components/Text';
import { getRecorder } from '@/services/recorder';
import { getVoiceConsent, setVoiceConsent } from '@/storage/voiceConsent';
import { colors, radius, spacing, typography } from '@/styles/global';
import CloudVoice from './CloudVoice';
import { useScanLang } from './ScanLang';
import VoiceMode from './VoiceMode';

type Props = { onDone: (text: string) => void; onCancel: () => void; notice?: string };

/**
 * The one voice entry point. Where this build can record audio and the user agreed to send it, the language is detected
 * automatically (cloud). Otherwise voice runs on the device with a language to pick, and no audio leaves the phone.
 */
export default function VoiceEntry(props: Props) {
  const { t, text } = useScanLang();
  const [canRecord] = useState(() => getRecorder() !== null);
  const [consent, setConsent] = useState<boolean | null>(null);
  const [local, setLocal] = useState(false);

  useEffect(() => {
    let alive = true;
    getVoiceConsent().then((v) => alive && setConsent(v));
    return () => {
      alive = false;
    };
  }, []);

  if (!canRecord || local) return <VoiceMode {...props} />;
  if (consent === null) return null;
  if (consent) return <CloudVoice {...props} />;

  return (
    <View style={styles.card}>
      <Text style={[typography.heading, text]}>{t('voice.cloudTitle')}</Text>
      <Text style={[typography.body, text]}>{t('voice.cloudBody')}</Text>
      <Button
        title={t('voice.cloudAllow')}
        icon='checkmark'
        onPress={() => {
          setVoiceConsent(true).catch(() => {});
          setConsent(true);
        }}
      />
      <Button title={t('voice.cloudLocal')} variant='secondary' onPress={() => setLocal(true)} />
      <Button title={t('voice.cancel')} variant='ghost' onPress={props.onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
});
