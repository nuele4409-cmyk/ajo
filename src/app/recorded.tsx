import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Platform, Share, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, TickBar, Txt } from '@/components/ui';
import { memberById, roundCount, roundSummary } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import { firstName, methodLabel, naira } from '@/domain/format';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Recorded() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, group, today, removeRecord } = useStore();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const payment = data.payments.find((p) => p.id === id);
  const payout = data.payouts.find((p) => p.id === id);
  const rec = payment ?? payout;
  const g = rec && group(rec.groupId);

  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withDelay(80, withSpring(1, { mass: 1, stiffness: 300, damping: 18 }));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [pop]);
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: 0.6 + pop.value * 0.4 }], opacity: pop.value }));

  if (!rec || !g) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: 20 }}>
        <Button label="Done" onPress={() => router.dismissTo('/')} />
      </View>
    );
  }
  const m = memberById(g, rec.memberId)!;
  const sum = roundSummary(g, data.payments, rec.round, today);
  const headline = payment ? (sum.members.find((x) => x.member.id === m.id)?.left ? 'Part paid.' : 'Paid.') : 'Paid out.';
  const body = payment
    ? `${naira(rec.amount)} from ${m.name} for round ${rec.round} of ${g.name}, by ${methodLabel[rec.method].toLowerCase()}.`
    : `${naira(rec.amount)} to ${m.name} for round ${rec.round} of ${g.name}.`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top + 48, paddingHorizontal: 24, paddingBottom: insets.bottom + 16 }}>
      <Animated.View style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }, badge]}>
        <Icon name="check" size={32} color="textOnLime" />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(120).springify().stiffness(439).damping(42)} style={{ gap: 12, marginTop: 24 }}>
        <Txt variant="display" style={{ fontSize: 56, lineHeight: 60, letterSpacing: -2 }}>{headline}</Txt>
        <Txt variant="body" color="textSecondary">{body}</Txt>
      </Animated.View>
      {payment && (
        <Animated.View entering={FadeInDown.delay(220).springify().stiffness(439).damping(42)} style={{ marginTop: 28 }}>
          <Card glow style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt variant="label">Round {rec.round} · {g.name}</Txt>
              <Txt variant="label" color="textBrand">{naira(sum.collected)}</Txt>
            </View>
            <TickBar total={30} filled={Math.round((sum.collected / sum.target) * 30)} />
            <Txt variant="caption" color="textSecondary">
              {sum.paidInFull} of {roundCount(g)} paid in full{sum.owing.length ? ` · ${sum.owing.length} still owing` : ' · round complete'}
            </Txt>
          </Card>
        </Animated.View>
      )}
      <View style={{ flex: 1 }} />
      <View style={{ gap: 10 }}>
        <Button
          label="Share receipt"
          kind="soft"
          onPress={() => Share.share({ message: `${g.name} receipt\n${payment ? 'Received' : 'Paid out'} ${naira(rec.amount)} ${payment ? 'from' : 'to'} ${m.name}\nRound ${rec.round} · ${shortDate(rec.paidOn)} · ${methodLabel[rec.method]}\nThank you, ${firstName(m)}.` })}
        />
        <Button label="Done" onPress={() => router.dismissTo({ pathname: '/group/[id]', params: { id: g.id } })} />
        <Button
          label="Undo"
          kind="ghost"
          size="small"
          onPress={() => {
            removeRecord(rec.id);
            router.back();
          }}
        />
      </View>
    </View>
  );
}
