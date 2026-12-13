import { Platform, StyleSheet } from 'react-native';

// Macrozone's fresh, optimistic wellness palette.
export const colors = {
  background: '#F7F8F3',
  surface: '#FFFFFF',
  surfaceMuted: '#EAF5F1',
  border: '#E1ECE7',
  primary: '#16A995',
  primaryDark: '#087D70',
  sage: '#66C9B4',
  sageLight: '#DDF5EE',
  sand: '#FF9678',
  coral: '#FF806D',
  coralLight: '#FFF0EB',
  sunshine: '#FFD166',
  sunshineLight: '#FFF5D8',
  lavender: '#B7A5F5',
  lavenderLight: '#F0ECFF',
  mint: '#BDEBDD',
  text: '#183B37',
  textSecondary: '#718681',
  onPrimary: '#FFFFFF',
  alert: '#C94F49',
  alertLight: '#FCE9E6',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 12, md: 18, lg: 24, pill: 999 } as const;

export const typography = StyleSheet.create({
  display: { fontSize: 44, fontWeight: '800', letterSpacing: -1.4, color: colors.text },
  title: { fontSize: 29, fontWeight: '800', letterSpacing: -0.8, color: colors.text },
  heading: { fontSize: 19, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, color: colors.text },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.7 },
  caption: { fontSize: 13, color: colors.textSecondary },
  numeric: { fontVariant: ['tabular-nums'] },
});

export const shadow = Platform.select({
  ios: { shadowColor: '#164B43', shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  default: { elevation: 2 },
});

export const globalStyles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
