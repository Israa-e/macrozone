import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import PressableScale from '@/components/PressableScale';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, spacing } from '@/styles/global';
import { fontFamilyFor } from '@/styles/fonts';

type Props = {
  busy: boolean;
  canVoice: boolean;
  value: string;
  onChange: (s: string) => void;
  onSend: (s: string) => void;
  onCamera: () => void;
  onGallery: () => void;
  onMic: () => void;
};

function RoundButton({ icon, label, onPress, disabled, filled }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; disabled?: boolean; filled?: boolean }) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole='button' accessibilityLabel={label} to={0.9} hitSlop={6} style={[styles.round, filled ? styles.filled : styles.plain, disabled && { opacity: 0.4 }]}>
      <Ionicons name={icon} size={22} color={filled ? colors.onPrimary : colors.primary} />
    </PressableScale>
  );
}

/** Message bar: photo buttons, the text box, a mic (when this phone can listen) and send. */
export default function ChatInput({ busy, canVoice, value, onChange, onSend, onCamera, onGallery, onMic }: Props) {
  const { t, row, rtl } = useScanLang();
  const [focused, setFocused] = useState(false);
  const canSend = value.trim().length > 0 && !busy;
  return (
    <View style={[styles.bar, row]}>
      <RoundButton icon='camera-outline' label={t('chat.camera')} onPress={onCamera} disabled={busy} />
      <RoundButton icon='image-outline' label={t('chat.gallery')} onPress={onGallery} disabled={busy} />
      <View style={[styles.field, focused && styles.focused]}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={400}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={t('chat.placeholder')}
          style={[styles.input, { textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr', fontFamily: fontFamilyFor(rtl, '400') }]}
        />
      </View>
      {canVoice && !canSend && <RoundButton icon='mic' label={t('chat.mic')} onPress={onMic} disabled={busy} filled />}
      {canSend && <RoundButton icon={rtl ? 'arrow-back' : 'arrow-forward'} label={t('chat.send')} onPress={() => onSend(value)} filled />}
      {!canVoice && !canSend && <RoundButton icon={rtl ? 'arrow-back' : 'arrow-forward'} label={t('chat.send')} onPress={() => {}} disabled filled />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  plain: { backgroundColor: colors.primarySoft },
  filled: { backgroundColor: colors.primary },
  field: { flex: 1, minHeight: 44, maxHeight: 120, backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  focused: { borderColor: colors.primaryBright },
  input: { fontSize: 16, lineHeight: 22, color: colors.text, paddingVertical: 8, maxHeight: 110 },
});
