import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import type { MemberRound } from '@/domain/ajo';
import { initials } from '@/domain/format';
import { springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';
import { Amount, Txt } from './ui';

/** Seats sit around the ring up to this many members; past it the ring becomes one continuous arc. */
const MAX_SEATS = 16;
const ACircle = Animated.createAnimatedComponent(Circle);

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Counts a number up (or down) to its new value over ~0.6s. Jumps straight there under Reduce Motion. */
export function useCountUp(target: number, reduce: boolean) {
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const from = shown.current;
    let raf = 0;
    if (reduce || from === target) {
      raf = requestAnimationFrame(() => {
        shown.current = target;
        setValue(target);
      });
      return () => cancelAnimationFrame(raf);
    }
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / 650);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = Math.round(from + (target - from) * eased);
      shown.current = v;
      setValue(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return value;
}

/**
 * The round as a circle of seats in payout order, starting at 12 o'clock. Paid seats light lime, the next
 * collector is larger with a slow breathing halo, unpaid seats are hollow. The centre reads the pot.
 */
export function PayoutRing({ members, nextId, collected, target, money }: { members: MemberRound[]; nextId?: string; collected: number; target: number; money: (n: number) => string }) {
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const D = Math.min(width - 80, 300);
  const n = members.length;
  const seats = n <= MAX_SEATS;
  const seat = seats ? clamp((Math.PI * (D - 40)) / n - 8, 22, 36) : 0;
  const R = seats ? D / 2 - (seat * 1.15) / 2 - 6 : D / 2 - 10;
  const inner = seats ? 2 * R - seat - 16 : 2 * R - 34;
  const paid = members.filter((m) => m.state === 'paid').length;
  const next = members.find((m) => m.member.id === nextId);

  const shown = useCountUp(collected, reduce);
  const amount = money(shown);
  const size = Math.min(52, Math.floor((inner * 0.84) / (Math.max(amount.length, 4) * 0.5)));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${money(collected)} collected of ${money(target)}. ${paid} of ${n} paid in full.${next ? ` Next to collect: ${next.member.name}.` : ''}`}
      style={{ width: D, height: D, alignSelf: 'center' }}
    >
      {seats ? (
        members.map((m, i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
          return <Seat key={m.member.id} name={m.member.name} paid={m.state === 'paid'} next={m.member.id === nextId} size={seat} x={D / 2 + R * Math.cos(a)} y={D / 2 + R * Math.sin(a)} reduce={reduce} />;
        })
      ) : (
        <Arc D={D} R={R} frac={n ? paid / n : 0} reduce={reduce} />
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left: (D - inner) / 2, top: (D - inner) / 2, width: inner, height: inner, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Txt variant="caption" color="heroTextSecondary" align="center">Collected this round</Txt>
        <Amount value={amount} size={size} color="heroText" numberOfLines={1} align="center" tabular />
        <Txt variant="caption" color="heroTextSecondary" align="center" tabular>of {money(target)}</Txt>
      </View>
    </View>
  );
}

function Seat({ name, paid, next, size, x, y, reduce }: { name: string; paid: boolean; next: boolean; size: number; x: number; y: number; reduce: boolean }) {
  const { colors } = useTheme();
  const s = next ? Math.round(size * 1.15) : size;
  const p = useSharedValue(paid ? 1 : 0);
  const pop = useSharedValue(1);
  const was = useRef(paid);
  useEffect(() => {
    p.value = reduce ? (paid ? 1 : 0) : withTiming(paid ? 1 : 0, { duration: 260 });
    if (paid && !was.current && !reduce) pop.value = withSequence(withTiming(1.24, { duration: 130 }), withSpring(1, springs.press));
    was.current = paid;
  }, [paid, reduce, p, pop]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], ['rgba(181,242,48,0)', colors.heroLime]),
    borderColor: interpolateColor(p.value, [0, 1], [next ? 'rgba(244,239,230,0.55)' : colors.heroSeatEmpty, colors.heroLime]),
    transform: [{ scale: pop.value }],
  }));
  return (
    <View testID={paid ? 'seat-paid' : 'seat'} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
      {next && <Halo size={s} reduce={reduce} />}
      <Animated.View style={[{ width: s, height: s, borderRadius: s / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Txt variant={s >= 34 ? 'caption' : 'micro'} color={paid ? 'textOnHeroLime' : next ? 'heroText' : 'heroSeatText'} maxFontSizeMultiplier={1.1} style={{ fontSize: Math.round(s * 0.36) }}>
          {initials(name)}
        </Txt>
      </Animated.View>
    </View>
  );
}

/** A soft lime glow that breathes once every ~2s. Still under Reduce Motion. */
function Halo({ size, reduce }: { size: number; reduce: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) {
      cancelAnimation(t);
      t.value = 0.35;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration: 2000 }), -1, false);
    return () => cancelAnimation(t);
  }, [reduce, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.95 * (1 - t.value), transform: [{ scale: 1 + 0.55 * t.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(181,242,48,0.35)' }, style]} />;
}

/** Large groups: a track with a lime sweep for the share of members paid in full. */
function Arc({ D, R, frac, reduce }: { D: number; R: number; frac: number; reduce: boolean }) {
  const { colors } = useTheme();
  const C = 2 * Math.PI * R;
  const f = useSharedValue(frac);
  useEffect(() => {
    f.value = reduce ? frac : withTiming(frac, { duration: 650 });
  }, [frac, reduce, f]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - f.value), strokeOpacity: f.value > 0.002 ? 1 : 0 }));
  return (
    <Svg testID="arc" width={D} height={D} style={{ position: 'absolute' }}>
      <Circle cx={D / 2} cy={D / 2} r={R} stroke={colors.heroTrack} strokeWidth={10} fill="none" />
      <G transform={`rotate(-90 ${D / 2} ${D / 2})`}>
        <ACircle cx={D / 2} cy={D / 2} r={R} stroke={colors.heroLime} strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} animatedProps={props} />
      </G>
    </Svg>
  );
}
