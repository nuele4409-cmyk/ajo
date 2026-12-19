import { Platform, type TextStyle } from 'react-native';

// Design tokens, mirrored from the Figma "Ajo / Color" variables and text styles.
// Keep names in step with Figma so a token change is a one-line edit here.

export const palette = {
  // Light: "Tactile Ajo Passbook" — warm linen paper, receipt-white cards, deep forest ink.
  light: {
    canvas: '#f6f2ea',
    subtle: '#ece5d8',
    card: '#fffdf8',
    textPrimary: '#0d2b22',
    textSecondary: '#5c6963',
    textTertiary: '#7a827c',
    textOnDark: '#ffffff',
    textBrand: '#065f46',
    textOnInverse: '#fffdf8',
    textOnLight: '#0d2b22',
    textOnLime: '#052e16',
    brand: '#065f46',
    brandHi: '#0a6b4f',
    brandTint: '#e6f4ee',
    lime: '#b5f230',
    coral: '#e5481f',
    late: '#d93c1a',
    lateText: '#b42d12',
    lateTint: '#fdecea',
    hairline: '#e3dcd0',
    dotInactive: '#d6cec0',
    tickEmpty: '#e8e1d4',
    toast: '#0d2b22',
    scrim: 'rgba(13,43,34,0.4)',
    canvasClear: 'rgba(246,242,234,0)',
    primaryStart: '#174034',
    primaryEnd: '#0d2b22',
    danger: '#b42d12',
    dangerHi: '#bf4a33',
    glow: 'rgba(6,95,70,0.28)',
    shadow: 'rgba(13,43,34,0.16)',
    cardGlow: 'rgba(11,153,102,0.07)',
    cardGlowClear: 'rgba(11,153,102,0)',
    // Emerald hero cards: a diagonal gradient, the same in both themes.
    hero: '#065f46',
    heroStart: '#0a6b4f',
    heroEnd: '#054634',
    heroHi: '#0b7a5a',
    heroText: '#f4efe6',
    heroTextSecondary: '#d2e2de',
    heroOwing: '#fde68a',
    heroTrack: 'rgba(255,255,255,0.20)',
    heroLime: '#b5f230',
    textOnHeroLime: '#052e16',
    heroSeatEmpty: 'rgba(244,239,230,0.24)',
    heroSeatText: 'rgba(244,239,230,0.62)',
    heroRim: 'rgba(255,255,255,0.12)',
    frostBg: 'rgba(255,255,255,0.12)',
    frostBorder: 'rgba(255,255,255,0.22)',
    page: '#f6f2ea',
    pageClear: 'rgba(246,242,234,0)',
    raised: '#fffdf8',
    tabBorder: '#e3dcd0',
    tabGlass: 'rgba(255,253,248,0.84)',
    navTint: '#065f46',
    navTintBg: '#e6f4ee',
    /** navTintBg as it looks on the bar, for icon cut-outs. */
    navTintSolid: '#e6f4ee',
    warnTint: '#fef3c7',
    warnText: '#92400e',
    potValue: '#065f46',
    stamp: '#065f46',
    perforation: '#d6cec0',
  },
  // Dark: "Warm Lagos Editorial" — obsidian-olive, bone cream type, emerald and lime accents.
  dark: {
    canvas: '#0e110e',
    subtle: '#1e2520',
    card: '#161b17',
    textPrimary: '#f4efe6',
    textSecondary: '#a8b0a6',
    textTertiary: '#7a8379',
    textOnDark: '#ffffff',
    textBrand: '#6ee7b7',
    textOnInverse: '#0e110e',
    textOnLight: '#0d2b22',
    textOnLime: '#052e16',
    brand: '#157a55',
    brandHi: '#1f8a63',
    brandTint: '#0f2b20',
    lime: '#b5f230',
    coral: '#ff6a3d',
    late: '#ff5a3c',
    lateText: '#ff8a6e',
    lateTint: '#3a1912',
    hairline: 'rgba(244,239,230,0.08)',
    dotInactive: '#343b35',
    tickEmpty: '#262d27',
    toast: '#232a24',
    scrim: 'rgba(0,0,0,0.62)',
    canvasClear: 'rgba(14,17,14,0)',
    primaryStart: '#f4efe6',
    primaryEnd: '#e0d9cc',
    danger: '#d23f1e',
    dangerHi: '#d34221',
    glow: 'rgba(110,231,183,0.2)',
    shadow: 'rgba(0,0,0,0.5)',
    cardGlow: 'rgba(110,231,183,0.08)',
    cardGlowClear: 'rgba(110,231,183,0)',
    hero: '#065f46',
    heroStart: '#0a6b4f',
    heroEnd: '#054634',
    heroHi: '#0b7a5a',
    heroText: '#f4efe6',
    heroTextSecondary: '#d2e2de',
    heroOwing: '#fde68a',
    heroTrack: 'rgba(255,255,255,0.20)',
    heroLime: '#b5f230',
    textOnHeroLime: '#052e16',
    heroSeatEmpty: 'rgba(244,239,230,0.24)',
    heroSeatText: 'rgba(244,239,230,0.62)',
    heroRim: 'rgba(255,255,255,0.12)',
    frostBg: 'rgba(255,255,255,0.12)',
    frostBorder: 'rgba(255,255,255,0.22)',
    page: '#0e110e',
    pageClear: 'rgba(14,17,14,0)',
    raised: '#161b17',
    tabBorder: 'rgba(244,239,230,0.10)',
    tabGlass: 'rgba(22,27,23,0.80)',
    navTint: '#6ee7b7',
    navTintBg: 'rgba(16,185,129,0.18)',
    navTintSolid: '#15372a',
    warnTint: 'rgba(245,158,11,0.14)',
    warnText: '#f59e0b',
    potValue: '#6ee7b7',
    stamp: '#b5f230',
    perforation: 'rgba(244,239,230,0.16)',
  },
} as const;

export type Colors = { [K in keyof (typeof palette)['light']]: string };
export type Scheme = 'light' | 'dark';

// The phone's own font: SF Pro on iPhone, Roboto on Android. Nothing is bundled, so no font licence applies.
const family = Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined });
const weight = (w: TextStyle['fontWeight']): TextStyle => ({ fontFamily: family, fontWeight: w });
/** The UI sans named explicitly, for text nested inside serif text (it would inherit the serif otherwise). */
export const sansFamily = Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' });

/** Instrument Serif: signature moments only (group title, pot numerals, italic accents). Lacks a ₦ glyph: see <Amount>. */
export const serif = { regular: 'InstrumentSerif_400Regular', italic: 'InstrumentSerif_400Regular_Italic' } as const;
const serifStyle = (family: string, size: number, lh: number, em: number): TextStyle => ({
  fontFamily: family,
  fontWeight: 'normal',
  fontSize: size,
  lineHeight: Math.round(size * lh),
  letterSpacing: +(size * em).toFixed(2),
});

export const font = {
  regular: weight('400'),
  medium: weight('500'),
  semibold: weight('600'),
  bold: weight('700'),
} as const;

/**
 * Letter spacing. On iPhone, SF Pro already tracks itself for each size (tight when large, open when
 * small), so the app adds none. Elsewhere it uses the design's values.
 */
export const track = (v: number) => (Platform.OS === 'ios' ? undefined : v);

// Text styles: size / line-height multiplier / tracking in % of size (Figma values).
const ts = (f: TextStyle, size: number, lh: number, trackPct: number): TextStyle => ({
  ...f,
  fontSize: size,
  lineHeight: Math.round(size * lh),
  letterSpacing: track(+((size * trackPct) / 100).toFixed(2)),
});

export const type = {
  display: ts(font.regular, 36, 1.1, -3),
  largeTitle: ts(font.bold, 36, 1.1, -3),
  number40: ts(font.medium, 40, 1.1, -3),
  number28: ts(font.regular, 28, 1.1, -2),
  heading: ts(font.semibold, 20, 1.2, -2),
  title: ts(font.medium, 17, 1.25, -1),
  status: ts(font.semibold, 17, 1.2, -1),
  button: ts(font.semibold, 17, 1.2, -1),
  buttonSmall: ts(font.semibold, 15, 1.2, -1),
  body: ts(font.regular, 16, 1.4, -1),
  label: ts(font.medium, 15, 1.3, -1),
  caption: ts(font.medium, 13, 1.3, 0),
  micro: ts(font.medium, 11, 1.25, 0),
  // Editorial serif (tracking -0.02 to -0.03em)
  serifTitle: serifStyle(serif.regular, 30, 1.1, -0.02),
  serifNumber: serifStyle(serif.regular, 52, 1.05, -0.025),
  serifNumber40: serifStyle(serif.regular, 46, 1.05, -0.025),
  serifNumber28: serifStyle(serif.regular, 36, 1.08, -0.02),
  serifName: serifStyle(serif.regular, 24, 1.15, -0.02),
  serifItalic: serifStyle(serif.italic, 18, 1.2, -0.01),
} as const;

export type TypeName = keyof typeof type;

export const radius = { card: 24, hero: 28, pill: 999, tile: 16 } as const;
export const space = { screen: 20, gap: 16 } as const;

// Springs from the Figma prototype (mass 1). Reanimated takes the same physics.
export const springs = {
  nav: { mass: 1, stiffness: 322, damping: 36 },
  modal: { mass: 1, stiffness: 439, damping: 37 },
  state: { mass: 1, stiffness: 439, damping: 42 },
  sheetIn: { mass: 1, stiffness: 439, damping: 34 },
  press: { mass: 1, stiffness: 600, damping: 40 },
} as const;

export const groupAccents = ['brand', 'coral', 'lime'] as const;
export type GroupAccent = (typeof groupAccents)[number];
