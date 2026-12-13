import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing } from '@/styles/global';

export type Tone = 'plain' | 'teal' | 'coral' | 'yellow' | 'lavender' | 'mint' | 'water';

const TONES: Record<Tone, string> = {
  plain: colors.surface,
  teal: colors.primarySoft,
  coral: colors.secondarySoft,
  yellow: colors.accentSoft,
  lavender: colors.lavenderSoft,
  mint: colors.mintSoft,
  water: colors.waterSoft,
};

/** Soft, rounded surface. `tone` tints it with one of the supporting colors (tinted cards drop the shadow). */
export default function Card({ children, style, tone = 'plain' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) {
  return <View style={[styles.card, tone === 'plain' ? styles.plain : { backgroundColor: TONES[tone] }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg },
  plain: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...shadow },
});
