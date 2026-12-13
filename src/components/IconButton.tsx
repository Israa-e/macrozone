import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import PressableScale from './PressableScale';
import { colors, radius } from '@/styles/global';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  tone?: 'plain' | 'soft';
};

export default function IconButton({ icon, label, onPress, tone = 'plain' }: Props) {
  return (
    <PressableScale onPress={onPress} accessibilityRole='button' accessibilityLabel={label} to={0.9} style={[styles.btn, tone === 'soft' && styles.soft]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soft: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
});
