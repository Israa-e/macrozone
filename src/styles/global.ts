import { Platform, StyleSheet } from 'react-native';

export const colors = {
  background: '#F6F3EA',
  surface: '#FFFFFF',
  surfaceMuted: '#EEEADD',
  border: '#E4DFD0',
  primary: '#2F4A3A', // deep forest
  primaryDark: '#22372B',
  sage: '#6B8865',
  sageLight: '#DCE5D6',
  sand: '#A5813C',
  text: '#1E2A22',
  textSecondary: '#5B6758',
  onPrimary: '#F6F3EA',
  alert: '#A63F32',
  alertLight: '#F4E1DD',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

export const typography = StyleSheet.create({
  display: { fontSize: 44, fontWeight: '700', letterSpacing: -1, color: colors.text },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, color: colors.text },
  heading: { fontSize: 18, fontWeight: '600', color: colors.text },
  body: { fontSize: 16, color: colors.text },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.3 },
  caption: { fontSize: 13, color: colors.textSecondary },
  numeric: { fontVariant: ['tabular-nums'] },
});

export const shadow = Platform.select({
  ios: {
    shadowColor: '#2F4A3A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  default: { elevation: 2 },
});

export const globalStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
