import { Platform, type TextStyle } from 'react-native';

// Design tokens, mirrored from the Figma "Ajo / Color" variables and text styles.
// Keep names in step with Figma so a token change is a one-line edit here.

export const palette = {
  light: {
    canvas: '#ffffff',
    subtle: '#f5f5f7',
    card: '#f7f7f8',
    textPrimary: '#111113',
    textSecondary: '#6e6e73',
    textTertiary: '#a1a1a6',
    textOnDark: '#ffffff',
    textBrand: '#065f46',
    textOnInverse: '#ffffff',
    textOnLight: '#111113',
    textOnLime: '#0b5d43',
    brand: '#065f46',
    brandHi: '#327761',
    brandTint: '#e6f4ee',
    lime: '#b5e61d',
    coral: '#e5481f',
    late: '#d93c1a',
    lateText: '#b42d12',
    lateTint: '#fdecea',
    hairline: 'rgba(0,0,0,0.08)',
    dotInactive: '#d1d1d6',
    tickEmpty: '#ececee',
    toast: '#111113',
    scrim: 'rgba(17,17,19,0.4)',
    canvasClear: 'rgba(255,255,255,0)',
    primaryStart: '#1b1b1f',
    primaryEnd: '#3a3a3e',
    danger: '#b42d12',
    dangerHi: '#bf4a33',
    glow: 'rgba(11,93,67,0.28)',
    shadow: 'rgba(17,17,19,0.16)',
    cardGlow: 'rgba(11,153,102,0.09)',
    cardGlowClear: 'rgba(11,153,102,0)',
    // Forest-green hero cards (same in both themes) and the progress segments on them.
    hero: '#065f46',
    heroHi: '#0b7a5a',
    heroText: '#ffffff',
    heroTextSecondary: '#d2e2de',
    heroOwing: '#fde68a',
    heroTrack: 'rgba(255,255,255,0.22)',
    heroLime: '#b5f230',
    textOnHeroLime: '#052e16',
    // Home sits on a soft grey page so white cards and the tab bar lift off it.
    page: '#f4f6f5',
    pageClear: 'rgba(244,246,245,0)',
    raised: '#ffffff',
    tabBorder: '#e5e9e7',
    warnTint: '#fef3c7',
    warnText: '#92400e',
    potValue: '#065f46',
  },
  dark: {
    canvas: '#0b0b0c',
    subtle: '#222226',
    card: '#18181b',
    textPrimary: '#f2f2f4',
    textSecondary: '#a0a0a7',
    textTertiary: '#6a6a70',
    textOnDark: '#ffffff',
    textBrand: '#5acb97',
    textOnInverse: '#111113',
    textOnLight: '#111113',
    textOnLime: '#0b4a35',
    brand: '#157a55',
    brandHi: '#278462',
    brandTint: '#102a20',
    lime: '#b5e61d',
    coral: '#ff6a3d',
    late: '#ff5a3c',
    lateText: '#ff8a6e',
    lateTint: '#3a1912',
    hairline: 'rgba(255,255,255,0.10)',
    dotInactive: '#3a3a3e',
    tickEmpty: '#2a2a2e',
    toast: '#2c2c2f',
    scrim: 'rgba(0,0,0,0.62)',
    canvasClear: 'rgba(11,11,12,0)',
    primaryStart: '#f4f4f6',
    primaryEnd: '#d8d8dd',
    danger: '#d23f1e',
    dangerHi: '#d34221',
    glow: 'rgba(89,204,150,0.22)',
    shadow: 'rgba(0,0,0,0.45)',
    cardGlow: 'rgba(89,204,150,0.11)',
    cardGlowClear: 'rgba(89,204,150,0)',
    hero: '#065f46',
    heroHi: '#0b7a5a',
    heroText: '#ffffff',
    heroTextSecondary: '#d2e2de',
    heroOwing: '#fde68a',
    heroTrack: 'rgba(255,255,255,0.22)',
    heroLime: '#b5f230',
    textOnHeroLime: '#052e16',
    page: '#0b0b0c',
    pageClear: 'rgba(11,11,12,0)',
    raised: '#222226',
    tabBorder: 'rgba(255,255,255,0.10)',
    warnTint: '#3a2c0c',
    warnText: '#fcd34d',
    potValue: '#4ade80',
  },
} as const;

export type Colors = { [K in keyof (typeof palette)['light']]: string };
export type Scheme = 'light' | 'dark';

// The phone's own font: SF Pro on iPhone, Roboto on Android. Nothing is bundled, so no font licence applies.
const family = Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined });
const weight = (w: TextStyle['fontWeight']): TextStyle => ({ fontFamily: family, fontWeight: w });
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
