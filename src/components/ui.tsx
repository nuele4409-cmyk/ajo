import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withDelay, withTiming, interpolateColor } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop, SvgXml } from 'react-native-svg';

import { initials as toInitials } from '@/domain/format';
import { useTheme } from '@/theme/theme';
import { radius, springs, type, type Colors, type TypeName } from '@/theme/tokens';
import { icons, type IconName } from './icons';

// ---- Text ---------------------------------------------------------------

type TxtProps = TextProps & { variant?: TypeName; color?: keyof Colors; align?: TextStyle['textAlign'] };

/**
 * How far each style may grow with the phone's text size setting. Reading text grows the most;
 * big numbers and headlines grow less, so they still fit on one line.
 */
const GROW: Record<TypeName, number> = { display: 1.25, largeTitle: 1.25, number40: 1.15, number28: 1.25, heading: 1.4, title: 1.5, status: 1.5, button: 1.35, buttonSmall: 1.35, body: 2, label: 1.6, caption: 1.8, micro: 1.8 };

export function Txt({ variant = 'body', color = 'textPrimary', align, style, maxFontSizeMultiplier, ...rest }: TxtProps) {
  const { colors } = useTheme();
  return <Text {...rest} maxFontSizeMultiplier={maxFontSizeMultiplier ?? GROW[variant]} style={[type[variant], { color: colors[color], textAlign: align }, style]} />;
}

// ---- Icon ---------------------------------------------------------------

export function Icon({ name, size = 24, color = 'textPrimary', bg = 'canvas' }: { name: IconName; size?: number; color?: keyof Colors; bg?: keyof Colors }) {
  const { colors } = useTheme();
  const xml = icons[name].replace(/\{BG\}/g, colors[bg]);
  return <SvgXml xml={xml} width={size} height={size} color={colors[color]} />;
}

// ---- Press feedback: respond on press-in, spring back on release -------

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Tap({ children, style, scaleTo = 0.97, haptic, onPressIn, onPressOut, onPress, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; haptic?: boolean; children?: ReactNode }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        s.set(withSpring(scaleTo, springs.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, springs.press));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic && Platform.OS !== 'web') Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={[style, a]}
    >
      {children}
    </AnimatedPressable>
  );
}

// ---- Button ------------------------------------------------------------

// 'lime' and 'onHero' sit on the forest-green hero cards.
type ButtonStyle = 'primary' | 'brand' | 'soft' | 'ghost' | 'danger' | 'lime' | 'onHero';

export function Button({ label, kind = 'primary', size = 'large', onPress, disabled, icon, flex, testID }: { label: string; kind?: ButtonStyle; size?: 'large' | 'small'; onPress?: () => void; disabled?: boolean; icon?: IconName; flex?: boolean; testID?: string }) {
  const { colors } = useTheme();
  const h = size === 'large' ? 56 : 44;
  const grad: Record<string, [string, string] | undefined> = {
    primary: [colors.primaryStart, colors.primaryEnd],
    brand: [colors.brandHi, colors.brand],
    danger: [colors.dangerHi, colors.danger],
  };
  // Disabled: a plain grey pill with readable grey text, rather than the whole button at 40% (unreadable in both modes).
  const g = disabled ? undefined : grad[kind];
  const onHero = kind === 'lime' || kind === 'onHero';
  const textColor: keyof Colors = disabled
    ? onHero ? 'heroTextSecondary' : 'textSecondary'
    : kind === 'primary' ? 'textOnInverse' : kind === 'soft' ? 'textPrimary' : kind === 'ghost' ? 'textBrand' : kind === 'lime' ? 'textOnHeroLime' : kind === 'onHero' ? 'hero' : 'textOnDark';
  const fill = disabled
    ? onHero ? colors.heroTrack : kind === 'ghost' ? 'transparent' : colors.subtle
    : kind === 'soft' ? colors.subtle : kind === 'lime' ? colors.heroLime : kind === 'onHero' ? colors.heroText : 'transparent';
  const shadow: ViewStyle | undefined =
    kind === 'primary' || kind === 'brand'
      ? { shadowColor: kind === 'brand' ? colors.brand : '#000', shadowOpacity: kind === 'brand' ? 0.3 : 0.16, shadowRadius: size === 'large' ? 16 : 10, shadowOffset: { width: 0, height: size === 'large' ? 6 : 4 }, elevation: 4 }
      : undefined;
  return (
    <Tap testID={testID} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} haptic style={[{ minHeight: h, borderRadius: radius.pill }, flex && { flex: 1 }, !disabled && shadow]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius.pill, overflow: 'hidden', backgroundColor: fill }]}>
        {g && <LinearGradient colors={g} style={StyleSheet.absoluteFill} />}
      </View>
      <View style={{ flexGrow: 1, minHeight: h, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: size === 'large' ? 14 : 10, paddingVertical: 6 }}>
        {icon && <Icon name={icon} size={20} color={textColor} />}
        <Txt variant={size === 'large' ? 'button' : 'buttonSmall'} color={textColor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {label}
        </Txt>
      </View>
    </Tap>
  );
}

// ---- Card with optional soft green glow ---------------------------------

export function Card({ children, style, glow, padded = true, radiusSize = radius.card }: { children: ReactNode; style?: StyleProp<ViewStyle>; glow?: boolean; padded?: boolean; radiusSize?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: colors.canvas, borderRadius: radiusSize, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline, overflow: 'hidden' }, padded && { padding: 20 }, style]}>
      {glow && <Glow tint={colors.cardGlow} />}
      {children}
    </View>
  );
}

/** Splits 'rgba(r,g,b,a)' into a solid colour and an opacity. */
function splitAlpha(c: string) {
  const m = c.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return { color: c, opacity: 1 };
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim());
  return { color: `rgb(${r},${g},${b})`, opacity: Number(a) };
}

/**
 * Soft corner light. Phones ignore the alpha inside an rgba stopColor and paint the colour solid
 * (that turned these cards bright mint), so the alpha goes in stopOpacity instead.
 */
function Glow({ tint }: { tint: string }) {
  const id = 'glow' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { color, opacity } = splitAlpha(tint);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="92%" cy="-8%" r="80%" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The forest-green summary card, the same in light and dark. Text on it uses the hero* colours. */
export function HeroCard({ children, style, radiusSize = radius.hero }: { children: ReactNode; style?: StyleProp<ViewStyle>; radiusSize?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: colors.hero, borderRadius: radiusSize, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', padding: 20 }, style]}>
      <Glow tint="rgba(255,255,255,0.07)" />
      {children}
    </View>
  );
}

// ---- Segment bar: one pill per member on the hero card -------------------------

/** Up to 20 members get one segment each; bigger rounds get a continuous track. */
export function SegmentBar({ total, filled, height = 8 }: { total: number; filled: number; height?: number }) {
  const { colors } = useTheme();
  const n = Math.max(0, Math.min(filled, total));
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(total ? n / total : 0, { duration: 420 });
  }, [n, total, p]);
  const bar = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`${n} of ${total} paid in full`} accessibilityValue={{ min: 0, max: total, now: n }}>
      {total <= 20 ? (
        <View style={{ flexDirection: 'row', gap: total > 12 ? 4 : 6 }}>
          {Array.from({ length: total }, (_, i) => (
            <Segment key={i} on={i < n} index={i} h={height} />
          ))}
        </View>
      ) : (
        <View style={{ height, borderRadius: height / 2, backgroundColor: colors.heroTrack, overflow: 'hidden' }}>
          <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: colors.heroLime }, bar]} />
        </View>
      )}
    </View>
  );
}

function Segment({ on, index, h }: { on: boolean; index: number; h: number }) {
  const { colors } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(index * 30, withTiming(on ? 1 : 0, { duration: 240 }));
  }, [on, index, p]);
  const a = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [colors.heroTrack, colors.heroLime]) }));
  return <Animated.View style={[{ flex: 1, height: h, borderRadius: h / 2 }, a]} />;
}

// ---- Tick bar: the app's progress signature -------------------------------

export function TickBar({ total, filled, color = 'brand', tickWidth = 5, height = 22, gap = 5, animate = true }: { total: number; filled: number; color?: keyof Colors; tickWidth?: number; height?: number; gap?: number; animate?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: filled }}>
      {Array.from({ length: total }, (_, i) => (
        <Tick key={i} on={i < filled} index={i} color={color} w={tickWidth} h={height} animate={animate} />
      ))}
    </View>
  );
}

function Tick({ on, index, color, w, h, animate }: { on: boolean; index: number; color: keyof Colors; w: number; h: number; animate: boolean }) {
  const { colors } = useTheme();
  const p = useSharedValue(animate ? 0 : on ? 1 : 0);
  useEffect(() => {
    p.value = animate ? withDelay(index * 14, withTiming(on ? 1 : 0, { duration: 220 })) : on ? 1 : 0;
  }, [on, index, animate, p]);
  const a = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [colors.tickEmpty, colors[color]]) }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: w / 2 }, a]} />;
}

// ---- Avatar --------------------------------------------------------------

export function Avatar({ name, size = 40, you, tone = 'tint' }: { name: string; size?: number; you?: boolean; tone?: 'tint' | 'lime' | 'subtle' }) {
  const { colors } = useTheme();
  const t = you ? 'lime' : tone;
  const bg = t === 'lime' ? colors.lime : t === 'subtle' ? colors.subtle : colors.brandTint;
  const fg: keyof Colors = t === 'lime' ? 'textOnLime' : t === 'subtle' ? 'textPrimary' : 'textBrand';
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant={size >= 64 ? 'heading' : size >= 44 ? 'label' : size <= 32 ? 'micro' : 'caption'} color={fg}>
        {toInitials(name)}
      </Txt>
    </View>
  );
}

// ---- Pill -----------------------------------------------------------------

export type PillTone = 'neutral' | 'late' | 'lime' | 'brand' | 'warm' | 'onHero';

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: PillTone }) {
  const { colors } = useTheme();
  const map = {
    neutral: [colors.subtle, 'textSecondary'],
    late: [colors.lateTint, 'lateText'],
    lime: [colors.lime, 'textOnLime'],
    brand: [colors.brandTint, 'textBrand'],
    warm: [colors.warnTint, 'warnText'],
    onHero: [colors.heroText, 'hero'],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'center' }}>
      <Txt variant="caption" color={fg as keyof Colors}>
        {label}
      </Txt>
    </View>
  );
}

// ---- Hairline divider ------------------------------------------------------

export function Divider({ inset = 64 }: { inset?: number }) {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline, marginLeft: inset, marginRight: 12 }} />;
}

// ---- Section header ("Still to pay   View all ›") ---------------------------

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
      <Txt variant="title">{title}</Txt>
      {action && (
        <Tap onPress={onAction} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Txt variant="caption" color="textSecondary">
            {action}
          </Txt>
          <Icon name="chevronRight" size={14} color="textSecondary" />
        </Tap>
      )}
    </View>
  );
}

// ---- Switch -------------------------------------------------------------------

export function Switch({ value, onChange, label, disabled }: { value: boolean; onChange?: (v: boolean) => void; label: string; disabled?: boolean }) {
  const { colors } = useTheme();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(value ? 1 : 0, springs.state);
  }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const on = useAnimatedStyle(() => ({ opacity: x.value }));
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled: disabled || !onChange }} disabled={disabled || !onChange} onPress={() => onChange?.(!value)} hitSlop={8} style={{ opacity: disabled || !onChange ? 0.5 : 1 }}>
      <View style={{ width: 51, height: 31, borderRadius: 15.5, backgroundColor: colors.dotInactive, overflow: 'hidden' }}>
        <Animated.View style={[StyleSheet.absoluteFill, on]}>
          <LinearGradient colors={[colors.brandHi, colors.brand]} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', top: 2, left: 2, width: 27, height: 27, borderRadius: 13.5, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }, knob]} />
      </View>
    </Pressable>
  );
}
