import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '@/components/Text';
import PressableScale from '@/components/PressableScale';
import Mascot from '@/components/art/Mascot';
import { ConsentBubble, PhotoBubble, TextBubble, ThinkingBubble } from '@/components/chat/Bubbles';
import ChatHistory from '@/components/chat/ChatHistory';
import ChatInput from '@/components/chat/ChatInput';
import MealCard from '@/components/chat/MealCard';
import { TAB_BAR_SPACE } from '@/components/AppTabBar';
import { useScanLang } from '@/components/scan/ScanLang';
import BottomSheet from '@/components/BottomSheet';
import Button from '@/components/Button';
import VoiceMode from '@/components/scan/VoiceMode';
import { ChatMsg, useChat } from '@/hooks/useChat';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { getRecorder, voiceAvailable } from '@/services/recorder';
import { getVoiceConsent, setVoiceConsent } from '@/storage/voiceConsent';
import { colors, radius, spacing, typography } from '@/styles/global';

/** Nomi chat, a tab of its own: describe, say or photograph a meal, then add what Nomi found to today's meals. */
export default function ChatScreen() {
  const { t, row, text } = useScanLang();
  const chat = useChat();
  const [draft, setDraft] = useState('');
  // Voice has two ways: record and let the AI write it down (any language, needs a one-time OK), or the phone's own
  // recogniser in a small full screen (language picked by hand, no audio leaves the phone).
  const [voice, setVoice] = useState(false);
  const [askVoice, setAskVoice] = useState(false);
  const [consent, setConsent] = useState(false);
  const [canRecord] = useState(() => getRecorder() !== null);
  const [history, setHistory] = useState(false);
  const [canVoice] = useState(() => voiceAvailable());
  const [keyboard, setKeyboard] = useState(0);
  // The words land in the message box: speech-to-text can mishear (dialects especially) and a wrong guess would become a wrong meal.
  const rec = useVoiceRecorder(
    (said) => setDraft((d) => `${d} ${said}`.trim()),
    (p) => chat.say(p === 'denied' ? t('voice.denied') : p === 'empty' ? t('voice.noSpeech') : t('voice.error')),
  );
  const list = useRef<FlatList<ChatMsg>>(null);

  useEffect(() => {
    getVoiceConsent().then(setConsent);
  }, []);

  const onMic = () => {
    if (!canRecord) return setVoice(true);
    if (consent) return rec.start();
    setAskVoice(true);
  };

  // Android draws edge-to-edge, so the keyboard covers the bar unless we lift it ourselves (iOS uses KeyboardAvoidingView).
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const startNew = () => {
    setHistory(false);
    setDraft('');
    chat.newChat();
  };

  const send = (s: string) => {
    setDraft('');
    chat.sendText(s);
  };

  const render = ({ item: m }: { item: ChatMsg }) => {
    switch (m.kind) {
      case 'text':
        return <TextBubble mine={m.role === 'user'} text={m.text} />;
      case 'photo':
        return <PhotoBubble photo={m.photo} />;
      case 'consent':
        return <ConsentBubble state={m.state} onYes={() => chat.analyzeConsented(m.id, m.photo)} onNo={() => chat.skipPhoto(m.id)} />;
      case 'thinking':
        return <ThinkingBubble />;
      case 'meal':
        return <MealCard name={m.name} ingredients={m.ingredients} status={m.status} onAdd={() => chat.addToMeals(m.id, m.name, m.ingredients)} onNotRight={() => chat.notRight(m.id)} />;
    }
  };

  const empty = (
    <View style={styles.empty}>
      <Mascot size={120} mood='happy' float />
      <TextBubble mine={false} text={t('chat.welcome')} />
      <View style={styles.suggest}>
        <Suggestion icon='restaurant-outline' label={t('chat.sLunch')} onPress={() => setDraft(`${t('chat.lunchPrefill')} `)} />
        <Suggestion icon='flame-outline' label={t('chat.sLeft')} onPress={chat.caloriesLeft} />
        <Suggestion icon='camera-outline' label={t('chat.sPlate')} onPress={() => chat.attach('camera')} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.header, row]}>
        <Text style={[typography.title, styles.title, text]}>{t('chat.title')}</Text>
        <Pressable onPress={() => setHistory(true)} accessibilityRole='button' accessibilityLabel={t('chat.history')} hitSlop={8} style={styles.hBtn}>
          <Ionicons name='time-outline' size={22} color={colors.primary} />
        </Pressable>
        <Pressable onPress={startNew} disabled={chat.messages.length === 0} accessibilityRole='button' accessibilityLabel={t('chat.new')} hitSlop={8} style={[styles.hBtn, chat.messages.length === 0 && { opacity: 0.4 }]}>
          <Ionicons name='create-outline' size={22} color={colors.primary} />
        </Pressable>
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={list}
          style={styles.flex}
          data={chat.messages}
          keyExtractor={(m) => String(m.id)}
          renderItem={render}
          ListEmptyComponent={empty}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps='handled'
          onContentSizeChange={() => chat.messages.length > 0 && list.current?.scrollToEnd({ animated: true })}
        />
        {/* The floating Android tab bar hides while the keyboard is up, so only then does the bar sit lower. */}
        <View style={{ paddingBottom: keyboard > 0 ? keyboard : Math.max(0, TAB_BAR_SPACE - 30) }}>
          <ChatInput busy={chat.busy} canVoice={canVoice} value={draft} onChange={setDraft} onSend={send} onCamera={() => chat.attach('camera')} onGallery={() => chat.attach('library')} onMic={onMic} rec={rec} onRecCancel={rec.cancel} onRecDone={rec.finish} />
        </View>
      </KeyboardAvoidingView>

      <ChatHistory
        visible={history}
        sessions={chat.sessions}
        currentId={chat.currentId}
        onClose={() => setHistory(false)}
        onNew={startNew}
        onOpen={(id) => {
          setHistory(false);
          setDraft('');
          chat.openChat(id);
        }}
        onDelete={chat.removeChat}
      />

      <BottomSheet visible={askVoice} onClose={() => setAskVoice(false)} title={t('voice.cloudTitle')}>
        <Text style={[typography.body, text]}>{t('voice.cloudBody')}</Text>
        <Button
          title={t('voice.cloudAllow')}
          icon='checkmark'
          onPress={() => {
            setVoiceConsent(true).catch(() => {});
            setConsent(true);
            setAskVoice(false);
            rec.start();
          }}
        />
        <Button
          title={t('voice.cloudLocal')}
          variant='secondary'
          onPress={() => {
            setAskVoice(false);
            setVoice(true);
          }}
        />
      </BottomSheet>

      <Modal visible={voice} animationType='slide' onRequestClose={() => setVoice(false)}>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.voice}>
            {voice && (
              <VoiceMode
                onDone={(said) => {
                  setVoice(false);
                  setDraft((d) => `${d} ${said}`.trim());
                }}
                onCancel={() => setVoice(false)}
              />
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Suggestion({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const { row } = useScanLang();
  return (
    <PressableScale onPress={onPress} accessibilityRole='button' accessibilityLabel={label} to={0.96} style={[styles.sChip, row]}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.sText}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  title: { flex: 1 },
  hBtn: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  content: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xl },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  suggest: { alignSelf: 'stretch', gap: spacing.sm, alignItems: 'center' },
  sChip: { alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: 10 },
  sText: { color: colors.primary, fontWeight: '700', fontSize: 15, lineHeight: 22 },
  voice: { flex: 1, padding: spacing.lg },
});
