import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/styles/global';

type Tone = 'neutral' | 'good' | 'warn';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
  good: { bg: colors.sageLight, fg: colors.primary },
  warn: { bg: '#F1E6CF', fg: '#7A5B1E' }, // sand tint; 5.9:1 on its background
};

export default function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.wrap, { backgroundColor: TONES[tone].bg }]}>
      <Text style={[styles.text, { color: TONES[tone].fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontSize: 11, fontWeight: '600' },
});
