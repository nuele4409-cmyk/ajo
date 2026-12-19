import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeOut, LinearTransition, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import type { MemberRound } from '@/domain/ajo';
import type { Group, Member } from '@/domain/types';
import { springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';
import { owingLabel } from './group-bits';
import { renders } from './renders';
import { Avatar, Pill, Tap, Txt } from './ui';

// ---- Next payout: a perforated receipt stub ---------------------------------

const EYEBROW = 40;
const NOTCH = 20;

/**
 * "Next payout" as a torn-off ticket: a small-caps eyebrow, a dashed perforation with a half-circle bite
 * out of each side, then the collector, the amount and the countdown stamped in lime.
 */
export function PayoutStub({ g, date, name, amount, countdown }: { g: Group; date: string; name: string; amount: string; countdown: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`Next payout, ${date}. ${name} collects ${amount}, ${countdown.toLowerCase()}.`}
      style={{ backgroundColor: colors.card, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline, overflow: 'hidden' }}
    >
      <View style={{ height: EYEBROW, justifyContent: 'center', paddingHorizontal: 20 }}>
        <Txt variant="micro" color="textSecondary" style={{ letterSpacing: 1.2 }}>
          {`NEXT PAYOUT · ${date.toUpperCase()}`}
        </Txt>
      </View>
      <Svg height={1} width="100%" style={{ marginHorizontal: 0 }}>
        <Line x1={NOTCH} y1={0.5} x2="100%" y2={0.5} stroke={colors.perforation} strokeWidth={1} strokeDasharray="4 4" />
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 18, paddingVertical: 12, gap: 10 }}>
        <Image source={renders[g.render]} style={{ width: 68, height: 68 }} contentFit="contain" accessibilityIgnoresInvertColors />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="serifName" numberOfLines={1}>{name}</Txt>
          <Txt variant="caption" color="textBrand" tabular>Collects {amount}</Txt>
        </View>
        <View style={{ backgroundColor: colors.heroLime, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, transform: [{ rotate: '-3deg' }] }}>
          <Txt variant="serifItalic" color="textOnHeroLime">{countdown}</Txt>
        </View>
      </View>
      {/* The two bites, in the page colour, centred on the perforation. */}
      {(['left', 'right'] as const).map((side) => (
        <View key={side} pointerEvents="none" style={{ position: 'absolute', top: EYEBROW - NOTCH / 2, [side]: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.page, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline }} />
      ))}
    </View>
  );
}

// ---- Avatar stack -------------------------------------------------------------

export function AvatarStack({ members, max = 3, onPress }: { members: Member[]; max?: number; onPress: () => void }) {
  const { colors } = useTheme();
  const shown = members.slice(0, max);
  const more = members.length - shown.length;
  const ring = { borderWidth: 2, borderColor: colors.page, borderRadius: 999 };
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${members.length} members. Show members`} onPress={onPress} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((m, i) => (
        <View key={m.id} style={[ring, { marginLeft: i ? -10 : 0, zIndex: 4 - i }]}>
          <Avatar name={m.name} size={30} />
        </View>
      ))}
      {more > 0 && (
        <View style={[ring, { marginLeft: -10, width: 34, height: 34, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }]}>
          <Txt variant="micro" color="textSecondary" maxFontSizeMultiplier={1.2}>+{more}</Txt>
        </View>
      )}
    </Tap>
  );
}

// ---- "Still to pay" rows with Stamp Paid ----------------------------------------

const SWIPE_COMMIT = 96;

/**
 * One owing member, straight on the page. Tap the chip, or swipe the row right, to mark them paid in full:
 * a PAID stamp thumps down on the row while the ring lights their seat. `stamped` keeps the row on screen
 * for the stamp after the member has left the owing list.
 */
export function OwingRow({ g, o, money, stamped, first, onStamp, onOpen }: { g: Group; o: MemberRound; money: (n: number) => string; stamped: boolean; first: boolean; onStamp: (o: MemberRound) => void; onOpen: () => void }) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const l = owingLabel(o, money);
  const editable = !g.sample && !stamped;
  const x = useSharedValue(0);

  const stamp = () => {
    if (!editable) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onStamp(o);
  };

  const pan = usePanGesture({
    enabled: editable,
    activeOffsetX: 14,
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      'worklet';
      const t = Math.max(0, e.translationX);
      x.set(t > SWIPE_COMMIT ? SWIPE_COMMIT + (t - SWIPE_COMMIT) * 0.25 : t); // rubber-band past the commit point
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationX > SWIPE_COMMIT || e.velocityX > 900) runOnJS(stamp)();
      x.set(withSpring(0, springs.state));
    },
  });

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const hint = useAnimatedStyle(() => ({ opacity: Math.min(1, x.value / SWIPE_COMMIT) }));

  return (
    <Animated.View layout={reduce ? undefined : LinearTransition.springify().mass(1).stiffness(322).damping(36)} exiting={reduce ? undefined : FadeOut.duration(220)}>
      {!first && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline }} />}
      <View>
        {/* Revealed under the row as it slides right. */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: 'row', alignItems: 'center', paddingLeft: 4 }, hint]}>
          <Txt variant="caption" color="textBrand">Mark paid</Txt>
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ backgroundColor: colors.page }, rowStyle]}>
            <Tap
              accessibilityRole="button"
              accessibilityHint={editable ? 'Swipe right, or use the actions menu, to mark paid in full.' : undefined}
              accessibilityActions={editable ? [{ name: 'markPaid', label: `Mark ${o.member.name} paid` }] : undefined}
              onAccessibilityAction={(e) => e.nativeEvent.actionName === 'markPaid' && stamp()}
              onPress={onOpen}
              scaleTo={0.99}
              style={{ minHeight: 68, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <Avatar name={o.member.name} you={o.member.isYou} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="label" numberOfLines={1}>{o.member.isYou ? `${o.member.name} (You)` : o.member.name}</Txt>
                <Txt variant="caption" color="textSecondary" tabular numberOfLines={1}>{l.sub}</Txt>
              </View>
              <View style={{ minWidth: 76, alignItems: 'flex-end', justifyContent: 'center' }}>
                {stamped ? (
                  <PaidStamp reduce={reduce} />
                ) : editable ? (
                  <Tap accessibilityRole="button" accessibilityLabel={`${l.pill}. Mark ${o.member.name} paid in full`} hitSlop={10} onPress={stamp}>
                    <Pill label={l.pill} tone={l.tone} />
                  </Tap>
                ) : (
                  <Pill label={l.pill} tone={l.tone} />
                )}
              </View>
            </Tap>
          </Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

/** A rubber stamp: lands big and settles, tilted -6°. */
function PaidStamp({ reduce }: { reduce: boolean }) {
  const { colors } = useTheme();
  const s = useSharedValue(reduce ? 1 : 1.35);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    s.set(withSpring(1, { mass: 1, stiffness: 520, damping: 26 }));
    o.set(withTiming(1, { duration: 90 }));
  }, [reduce, s, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ rotate: '-6deg' }, { scale: s.value }] }));
  return (
    <Animated.View accessibilityLabel="Paid" style={[{ borderWidth: 2, borderColor: colors.stamp, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 }, style]}>
      <Txt variant="caption" color="stamp" style={{ fontWeight: '800', letterSpacing: 2 }}>PAID</Txt>
    </Animated.View>
  );
}
