/**
 * Billit design tokens — the single source of truth.
 *
 * Identity: "calm money". A jade-green accent (money, fairness, ease) over warm,
 * green-cast neutrals. Light mode is airy paper; dark mode is a quiet, near-black
 * room where surfaces step UP in lightness (never inverted colors) and the accent
 * brightens to hold contrast. Money numerals are the hero: large, bold, tabular.
 */
import type { TextStyle, ViewStyle } from 'react-native';

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------

export interface ThemeColors {
  /** App background */
  background: string;
  /** Cards and raised containers */
  surface: string;
  /** Secondary fills inside cards (chips, steppers, unselected states) */
  surfaceAlt: string;
  /** Recessed areas — the keypad bed sits "below" the page */
  surfaceSunken: string;

  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  /** Text/icons placed on the accent color */
  onAccent: string;

  separator: string;

  /** The one brand accent: jade */
  accent: string;
  accentPressed: string;
  /** Soft tint of the accent for secondary buttons / selected backgrounds */
  accentSoft: string;

  /** Money you get back / settled */
  positive: string;
  positiveSoft: string;
  /** Money owed */
  negative: string;
  negativeSoft: string;
  warning: string;
  warningSoft: string;

  /** Custom keypad keys */
  keyBackground: string;
  keyPressed: string;

  /** Backdrop behind bottom sheets */
  scrim: string;
}

export const lightColors: ThemeColors = {
  background: '#F6F8F7',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F0',
  surfaceSunken: '#E8EDEB',

  textPrimary: '#141A17',
  textSecondary: '#52615A',
  textTertiary: '#6E7E76', // ≥4.5:1 on background — labels must stay readable
  onAccent: '#FFFFFF',

  separator: '#E2E8E5',

  accent: '#0F8A62',
  accentPressed: '#0B6E4E',
  accentSoft: '#DDF2E9',

  positive: '#0F8A62',
  positiveSoft: '#DDF2E9',
  negative: '#D9483B',
  negativeSoft: '#FBE7E4',
  warning: '#B7791F',
  warningSoft: '#F7EAD2',

  keyBackground: '#FFFFFF',
  keyPressed: '#DFE7E3',

  scrim: 'rgba(13, 18, 16, 0.45)',
};

export const darkColors: ThemeColors = {
  background: '#0C100F',
  surface: '#161C1A',
  surfaceAlt: '#1F2724',
  surfaceSunken: '#080B0A',

  textPrimary: '#EAF1ED',
  textSecondary: '#A3B0AA',
  textTertiary: '#7E8C86', // ≥4.5:1 on background — labels must stay readable
  onAccent: '#04130D',

  separator: '#242D29',

  accent: '#34D39B',
  accentPressed: '#28B583',
  accentSoft: '#11352A',

  positive: '#34D39B',
  positiveSoft: '#11352A',
  negative: '#F2655B',
  negativeSoft: '#3A1714',
  warning: '#E8A33D',
  warningSoft: '#33270F',

  keyBackground: '#1F2724',
  keyPressed: '#2C3632',

  scrim: 'rgba(0, 0, 0, 0.6)',
};

/** Curated identity colors for auto-generated people avatars (same in both modes). */
export const avatarColors = [
  '#5B8DEF', // blue
  '#8B6FE8', // violet
  '#D45D9E', // pink
  '#E2674A', // coral
  '#D9912B', // amber
  '#3FAE8C', // teal
  '#54B0C9', // sky
  '#7F8B94', // slate
] as const;

// ---------------------------------------------------------------------------
// Spacing — 4pt base grid
// ---------------------------------------------------------------------------

export const spacing = {
  /** 2 — hairline gaps */
  micro: 2,
  /** 4 */
  xs: 4,
  /** 8 */
  sm: 8,
  /** 12 */
  md: 12,
  /** 16 — default content inset */
  lg: 16,
  /** 24 — section gaps */
  xl: 24,
  /** 32 — major section gaps */
  xxl: 32,
  /** 48 — hero breathing room */
  huge: 48,
} as const;

// ---------------------------------------------------------------------------
// Radii — friendly but precise; pair with borderCurve: 'continuous' on iOS
// ---------------------------------------------------------------------------

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

// ---------------------------------------------------------------------------
// Typography — two voices:
//   · Space Grotesk for the brand voice: wordmark, headings, and every money
//     numeral. Its flat-topped, characterful digits are Billit's signature.
//   · SF Pro (system) for UI copy, so the app still reads natively iOS.
// Money is always tabular.
// ---------------------------------------------------------------------------

export const fonts = {
  /** Space Grotesk 500 — keypad glyphs, smaller money */
  brand: 'SpaceGrotesk_500Medium',
  /** Space Grotesk 700 — wordmark, headings, hero money */
  brandBold: 'SpaceGrotesk_700Bold',
} as const;

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const typography = {
  /** The hero money numeral */
  display: {
    fontFamily: fonts.brandBold,
    fontSize: 54,
    lineHeight: 62,
    letterSpacing: -1,
    ...tabular,
  } as TextStyle,
  /** Secondary money (field values, results) */
  moneyMedium: {
    fontFamily: fonts.brandBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    ...tabular,
  } as TextStyle,
  /** Inline money (rows, avatars' amounts) */
  moneySmall: {
    fontFamily: fonts.brand,
    fontSize: 17,
    lineHeight: 22,
    ...tabular,
  } as TextStyle,

  title: {
    fontFamily: fonts.brandBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  } as TextStyle,
  heading: {
    fontFamily: fonts.brandBold,
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.2,
  } as TextStyle,
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' } as TextStyle,
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' } as TextStyle,
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' } as TextStyle,
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' } as TextStyle,
  /** Uppercase section labels */
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  } as TextStyle,
  /** Keypad key glyphs */
  key: { fontFamily: fonts.brand, fontSize: 25, lineHeight: 32, ...tabular } as TextStyle,
} as const;

// ---------------------------------------------------------------------------
// Shadows — soft depth in light mode; dark mode earns elevation through
// lighter surfaces and hairline borders instead (shadows read as mud on black).
// ---------------------------------------------------------------------------

export interface ThemeShadows {
  card: ViewStyle;
  key: ViewStyle;
  floating: ViewStyle;
}

export const lightShadows: ThemeShadows = {
  card: {
    shadowColor: '#10241C',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  key: {
    shadowColor: '#10241C',
    shadowOpacity: 0.07,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#0B1713',
    shadowOpacity: 0.18,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
};

export const darkShadows: ThemeShadows = {
  card: {},
  key: {},
  floating: {
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
};

// ---------------------------------------------------------------------------
// Assembled theme
// ---------------------------------------------------------------------------

export interface Theme {
  scheme: 'light' | 'dark';
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  shadows: ThemeShadows;
}

export const lightTheme: Theme = {
  scheme: 'light',
  colors: lightColors,
  spacing,
  radii,
  typography,
  shadows: lightShadows,
};

export const darkTheme: Theme = {
  scheme: 'dark',
  colors: darkColors,
  spacing,
  radii,
  typography,
  shadows: darkShadows,
};
