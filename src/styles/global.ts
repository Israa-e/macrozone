import { Platform, StyleSheet } from 'react-native';

/**
 * MacroZone design system.
 *
 * Palette: fresh teal (primary), warm coral (secondary), sunny yellow (accent), soft lavender and mint (support),
 * on a warm cream background with deep charcoal text. Components must only use these tokens, never raw hex values.
 *
 * Text contrast (WCAG AA, 4.5:1 for normal text) is verified for the pairs marked ✓ below.
 */
const palette = {
  // Teal
  teal900: '#05514F',
  teal700: '#087F7B', // ✓ white on it 4.9:1, and on cream 4.5:1+
  teal500: '#14B8A6', // fills, rings, illustrations (not for small text)
  teal200: '#A8E6DD',
  teal100: '#D8F3EE',
  teal50: '#ECFAF7',
  // Coral
  coral700: '#C4382A', // ✓ text on cream/white 5.2:1
  coral500: '#FF6B5B',
  coral200: '#FFC9C1',
  coral100: '#FFE3DE',
  // Sunny yellow
  yellow700: '#8F5E00', // ✓ text on cream 5.4:1
  yellow500: '#FFC83D',
  yellow200: '#FFE394',
  yellow100: '#FFF1C7',
  // Lavender
  lavender700: '#5B4BC4', // ✓ text on cream 6:1
  lavender500: '#9A8CF2',
  lavender100: '#ECE8FF',
  // Mint
  mint700: '#1D7A4D', // ✓ text on cream 5.3:1
  mint500: '#4CD39A',
  mint100: '#DDF7EA',
  // Neutrals
  cream: '#FFF8EC',
  cream2: '#FBF0DC',
  white: '#FFFFFF',
  line: '#F1E6D0',
  charcoal: '#22303A', // ✓ on cream 13:1
  slate: '#57636B', // ✓ on cream 5.6:1
} as const;

export const colors = {
  // Surfaces
  background: palette.cream,
  surface: palette.white,
  surfaceMuted: palette.cream2,
  border: palette.line,
  overlay: 'rgba(34,48,58,0.45)',

  // Text
  text: palette.charcoal,
  textSecondary: palette.slate,
  onPrimary: palette.white,
  onAccent: palette.charcoal,

  // Brand
  primary: palette.teal700,
  primaryDark: palette.teal900,
  primaryBright: palette.teal500,
  primarySoft: palette.teal100,
  primaryTint: palette.teal50,
  secondary: palette.coral500,
  secondaryText: palette.coral700,
  secondarySoft: palette.coral100,
  accent: palette.yellow500,
  accentText: palette.yellow700,
  accentSoft: palette.yellow100,
  lavender: palette.lavender500,
  lavenderText: palette.lavender700,
  lavenderSoft: palette.lavender100,
  mint: palette.mint500,
  mintText: palette.mint700,
  mintSoft: palette.mint100,

  // Status
  alert: palette.coral700,
  alertLight: palette.coral100,
  success: palette.mint700,
  successSoft: palette.mint100,
  warning: palette.yellow700,
  warningSoft: palette.yellow100,

  // Nutrition
  calories: palette.teal500,
  protein: palette.coral500,
  carbs: palette.yellow500,
  fat: palette.lavender500,
  water: '#4FB3F6',
  waterSoft: '#DDF1FF',
  waterText: '#1A6FB0',

  // Aliases kept so older screens inherit the new look without edits.
  sage: palette.teal500,
  sageLight: palette.teal100,
  sand: palette.yellow700,
} as const;

/** Raw palette steps for illustrations, which need tints the semantic tokens do not cover. */
export const art = {
  teal: palette.teal500,
  tealDark: palette.teal700,
  tealLight: palette.teal200,
  coral: palette.coral500,
  coralLight: palette.coral200,
  yellow: palette.yellow500,
  yellowLight: palette.yellow200,
  orange: '#FFA63D',
  lavender: palette.lavender500,
  mint: palette.mint500,
  cream: palette.cream,
  cream2: palette.cream2,
  white: palette.white,
  ink: palette.charcoal,
  blush: '#FF9C8F',
  /** Nomi mascot: bright top of the body gradient and its muted cheeks. */
  tealBright: '#3FD5C2',
  cheek: '#BEA898',
  leaf: '#2FAE6B',
  leafDark: '#1D7A4D',
  brown: '#B9783E',
  skin: '#FFD9B8',
} as const;

/** Body figure and measuring-tape colours (2D illustrations). Measured areas are teal, default (estimated) areas yellow. */
export const figure = {
  measured: { base: '#2FBFAE', light: '#7FDDD1', shine: '#C9F3EC' },
  estimated: { base: '#F2C14E', light: '#F8DB8D', shine: '#FCEEC4' },
  fixed: { base: '#B7B0E6', light: '#D2CEF2', shine: '#E7E4F9' },
  tape: '#F2C14E',
  tapeDark: '#8F5E00',
  wall: '#E6DCC4',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 12, md: 16, lg: 24, xl: 32, pill: 999 } as const;

/**
 * System fonts keep the bundle small and give good Arabic coverage (Noto Naskh / Noto Sans Arabic on Android,
 * SF Arabic on iOS). Line heights are generous because Arabic glyphs are taller and clip at tight leading.
 */
export const typography = StyleSheet.create({
  display: { fontSize: 44, lineHeight: 54, fontWeight: '800', letterSpacing: -1, color: colors.text },
  title: { fontSize: 28, lineHeight: 38, fontWeight: '800', letterSpacing: -0.4, color: colors.text },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, color: colors.text },
  label: { fontSize: 13, lineHeight: 20, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.2 },
  caption: { fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  numeric: { fontVariant: ['tabular-nums'] },
});

export const shadow = Platform.select({
  ios: {
    shadowColor: '#22303A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  web: { boxShadow: '0px 8px 20px rgba(34,48,58,0.08)' },
  default: { elevation: 3, shadowColor: '#22303A' },
});

/** Shadow cast upwards, for surfaces that sit at the bottom edge (the tab bar). */
export const shadowTop = Platform.select({
  ios: { shadowColor: '#22303A', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: -6 } },
  web: { boxShadow: '0px -6px 20px rgba(34,48,58,0.08)' },
  default: { elevation: 8, shadowColor: '#22303A' },
});

/** Motion tokens, so every animation in the app feels the same. */
export const motion = { fast: 160, base: 260, slow: 600, spring: { damping: 16, stiffness: 220, mass: 0.7 } } as const;

export const globalStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
