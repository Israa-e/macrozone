import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import BottomSheet from '@/components/BottomSheet';
import ConfirmDialog from '@/components/ConfirmDialog';
import Text from '@/components/Text';
import Button from '@/components/Button';
import PressableScale from '@/components/PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { ChatSession } from '@/storage/chats';
import { colors, radius, spacing } from '@/styles/global';

type Props = {
  visible: boolean;
  sessions: ChatSession[];
  currentId: string | null;
  onClose: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
};

const when = (ts: number, lang: string) => {
  const d = new Date(ts);
  const day = d.toDateString() === new Date().toDateString() ? '' : `${d.toLocaleDateString(lang, { day: 'numeric', month: 'short' })} · `;
  return day + d.toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
};

/** Your past chats with Nomi: open one, delete one, or start a new one. */
export default function ChatHistory({ visible, sessions, currentId, onClose, onOpen, onDelete, onNew }: Props) {
  const { t, ta, lang, row, text, int } = useScanLang();
  const [ask, setAsk] = useState<string | null>(null);
  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} title={t('chat.history')}>
        <Button title={t('chat.new')} icon='add' onPress={onNew} />
        {sessions.length === 0 ? (
          <Text style={[styles.none, text]}>{t('chat.noHistory')}</Text>
        ) : (
          <ScrollView style={styles.list} contentContainerStyle={styles.listBody} showsVerticalScrollIndicator={false}>
            {sessions.map((s) => {
              const here = s.id === currentId;
              const title = s.title || t('chat.photoChat');
              return (
                <View key={s.id} style={[styles.item, row, here && styles.here]}>
                  <PressableScale onPress={() => onOpen(s.id)} accessibilityRole='button' accessibilityLabel={title} to={0.98} style={styles.main}>
                    <Text style={[styles.title, text]} numberOfLines={1}>{title}</Text>
                    <Text style={[styles.sub, text]} numberOfLines={1}>
                      {here ? `${t('chat.current')} · ` : ''}{when(s.updatedAt, lang)} · {t('chat.msgs', { n: int(s.messages.length) })}
                    </Text>
                  </PressableScale>
                  <Pressable onPress={() => setAsk(s.id)} accessibilityRole='button' accessibilityLabel={`${t('chat.deleteConfirm')}: ${title}`} hitSlop={8} style={styles.trash}>
                    <Ionicons name='trash-outline' size={20} color={colors.alert} />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        )}
      </BottomSheet>
      <ConfirmDialog
        visible={ask !== null}
        destructive
        title={t('chat.deleteTitle')}
        message={t('chat.deleteBody')}
        confirmLabel={t('chat.deleteConfirm')}
        cancelLabel={ta('common.cancel')}
        onConfirm={() => {
          if (ask) onDelete(ask);
          setAsk(null);
        }}
        onCancel={() => setAsk(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  none: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, paddingVertical: spacing.md },
  list: { maxHeight: 360 },
  listBody: { gap: spacing.sm },
  item: { alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  here: { borderColor: colors.primaryBright, backgroundColor: colors.primaryTint },
  main: { flex: 1, minWidth: 0, paddingVertical: 4 },
  title: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  sub: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  trash: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
