import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Platform, Share, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { renders } from '@/components/renders';
import { Button, Card, Divider, Icon, TickBar, Txt } from '@/components/ui';
import { memberById, memberRound, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import { firstName, methodLabel, naira } from '@/domain/format';
import type { Member, PayMethod } from '@/domain/types';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const word = (n: number) => WORDS[n] ?? String(n);
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const how = (m: PayMethod) => (m === 'pos' ? 'POS' : methodLabel[m].toLowerCase());
const listNames = (ms: Member[]) => {
  const names = ms.map((m) => (m.isYou ? 'you' : firstName(m)));
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};
const rise = (delay: number) => FadeInDown.delay(delay).springify().stiffness(439).damping(42);

export default function Recorded() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, group, today, removeRecord } = useStore();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const payment = data.payments.find((p) => p.id === id);
  const payout = data.payouts.find((p) => p.id === id);
  const rec = payment ?? payout;
  const g = rec && group(rec.groupId);

  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withDelay(60, withSpring(1, { mass: 1, stiffness: 300, damping: 18 }));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [pop]);
  const art = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ translateY: (1 - pop.value) * 24 }, { scale: 0.85 + pop.value * 0.15 }] }));

  if (!rec || !g) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: 20 }}>
        <Button label="Done" onPress={() => router.dismissTo('/')} />
      </View>
    );
  }
  const m = memberById(g, rec.memberId)!;
  const total = roundCount(g);
  const sum = roundSummary(g, data.payments, rec.round, today);
  const who = m.isYou ? 'You' : firstName(m);
  const when = rec.paidOn === today ? 'today' : `on ${shortDate(rec.paidOn)}`;
  const hero = Math.min(257, Math.round((height - insets.top) * 0.3));

  // Headline and one sentence of context, written the way the Figma screens read.
  let verb: string;
  let body: string;
  if (payment) {
    const left = memberRound(g, data.payments, m.id, rec.round, today).left;
    verb = left > 0 ? (m.isYou ? ' have\npart paid.' : ' has\npart paid.') : m.isYou ? ' are\npaid up.' : ' is\npaid up.';
    const after =
      left > 0
        ? `${who} still ${m.isYou ? 'owe' : 'owes'} ${naira(left)} for round ${rec.round}.`
        : sum.owing.length === 0
          ? 'Everyone has now paid in full.'
          : `${capFirst(word(sum.paidInFull))} of ${word(total)} members have now paid in full.`;
    body = `${naira(rec.amount)} recorded by ${how(rec.method)} ${when}. ${after}`;
  } else {
    verb = m.isYou ? ' have\ncollected.' : ' has\ncollected.';
    const owed = sum.owing.reduce((n, o) => n + o.left, 0);
    const one = sum.owing.length === 1 && !sum.owing[0].member.isYou;
    const after = sum.owing.length
      ? `${capFirst(listNames(sum.owing.map((o) => o.member)))} still ${one ? 'owes' : 'owe'} ${naira(owed)}, which goes to ${m.isYou ? 'you' : firstName(m)} when they pay.`
      : 'Everyone paid in full this round.';
    body = `${naira(rec.amount)} paid out by ${how(rec.method)}${when === 'today' ? '' : ` ${when}`}. ${after}`;
  }
  const nextRound = rec.round < total ? roundInfo(g, rec.round + 1) : undefined;

  const share = () =>
    Share.share({ message: `${g.name} receipt\n${payment ? 'Received' : 'Paid out'} ${naira(rec.amount)} ${payment ? 'from' : 'to'} ${m.name}\nRound ${rec.round} · ${shortDate(rec.paidOn)} · ${methodLabel[rec.method]}\nThank you, ${firstName(m)}.` });

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
      <Animated.View style={[{ alignItems: 'center' }, art]}>
        <Image source={payment ? renders.receipt : renders.ring} style={{ width: hero, height: hero }} contentFit="contain" accessibilityIgnoresInvertColors />
      </Animated.View>

      <Animated.View entering={rise(120)} style={{ alignItems: 'center', gap: 12, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 33, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.hairline }}>
          <Icon name={payment ? 'check' : 'swap'} size={16} color="textBrand" />
          <Txt variant="caption">Round {rec.round} · {g.name}</Txt>
        </View>
        <Txt variant="display" align="center" accessibilityRole="header">
          <Txt variant="largeTitle">{who}</Txt>
          {verb}
        </Txt>
        <Txt variant="body" color="textSecondary" align="center">{body}</Txt>
      </Animated.View>

      <Animated.View entering={rise(220)} style={{ marginTop: 16 }}>
        {payment ? (
          <Card glow radiusSize={24} padded={false} style={{ padding: 17, gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt variant="title" color="textBrand">{naira(sum.collected)}</Txt>
              <Txt variant="caption" color="textSecondary">{sum.paidInFull} of {total} paid in full</Txt>
            </View>
            <TickBar total={30} filled={Math.round((sum.collected / sum.target) * 30)} />
          </Card>
        ) : (
          <Card radiusSize={20} padded={false} style={{ paddingHorizontal: 17, paddingVertical: 14, gap: 10 }}>
            {nextRound ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <Txt variant="caption" color="textSecondary">Round {rec.round + 1} collector</Txt>
                  <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{nextRound.recipient?.name} · {shortDate(nextRound.payoutDate)}</Txt>
                </View>
                <Divider inset={0} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt variant="caption" color="textSecondary">Contributions due</Txt>
                  <Txt variant="caption">{shortDate(nextRound.dueDate)}</Txt>
                </View>
              </>
            ) : (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Txt variant="caption" color="textSecondary">Last round</Txt>
                <Txt variant="caption">Everyone has collected</Txt>
              </View>
            )}
          </Card>
        )}
      </Animated.View>

      <View style={{ flex: 1 }} />
      <Animated.View entering={rise(300)} style={{ gap: 10 }}>
        <Button label="Share Receipt" onPress={share} />
        <Button label="Done" kind="soft" onPress={() => router.dismissTo({ pathname: '/group/[id]', params: { id: g.id } })} />
        <Button
          label="Undo"
          kind="ghost"
          size="small"
          onPress={() => {
            removeRecord(rec.id);
            router.back();
          }}
        />
      </Animated.View>
    </View>
  );
}
