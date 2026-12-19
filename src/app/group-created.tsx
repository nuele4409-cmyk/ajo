import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Share, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Divider, Icon, Txt } from '@/components/ui';
import { potSize, roundCount, roundInfo } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import { displayName, naira } from '@/domain/format';
import { useStore } from '@/store/store';
import { font, springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

const rise = (ms: number) => FadeInDown.delay(ms).springify().stiffness(springs.state.stiffness).damping(springs.state.damping);

export default function GroupCreated() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group } = useStore();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const hero = Math.min(220, Math.round((height - insets.top) * 0.24));
  const g = group(id);

  // The render drops in on a soft spring, like the Figma "Group created" enter sequence.
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withDelay(60, withSpring(1, { mass: 1, stiffness: 260, damping: 20 }));
  }, [pop]);
  const art = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ translateY: (1 - pop.value) * 24 }, { scale: 0.85 + pop.value * 0.15 }] }));

  if (!g) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: 20 }}>
        <Button label="Done" onPress={() => router.replace('/')} />
      </View>
    );
  }
  const first = roundInfo(g, 1);
  const often = g.schedule.kind === 'weekly' ? 'Weekly' : 'Monthly';
  const order = g.order.map((mid, i) => {
    const m = g.members.find((x) => x.id === mid)!;
    return `${i + 1}. ${m.name} · ${shortDate(roundInfo(g, i + 1).payoutDate)}`;
  });
  const share = () =>
    Share.share({ message: `${g.name}: payout order\n${naira(g.amount)} each, ${often.toLowerCase()}. Pot ${naira(potSize(g))}.\n\n${order.join('\n')}\n\nRound 1 contributions are due ${shortDate(first.dueDate)}.` });

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
      {/* Content sits in the middle of the space above the buttons, so tall phones don't open a gap under the card. */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
      <Animated.View style={[{ alignItems: 'center' }, art]}>
        <ReadyArt size={hero} />
      </Animated.View>

      <Animated.View entering={rise(140)} style={{ alignItems: 'center', gap: 12, marginTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 33, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.hairline }}>
          <Icon name="groups" size={16} color="textBrand" />
          <Txt variant="caption">{often} · {roundCount(g)} members</Txt>
        </View>
        <Txt variant="display" align="center" accessibilityRole="header">
          <Txt variant="largeTitle">{g.name}</Txt>
          {'\nis ready.'}
        </Txt>
        <Txt variant="body" color="textSecondary" align="center">
          Share the payout order so everyone knows their turn. Round 1 contributions are due {shortDate(first.dueDate)}.
        </Txt>
      </Animated.View>

      <Animated.View entering={rise(240)} style={{ marginTop: 16 }}>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Txt variant="caption" color="textSecondary">First payout</Txt>
            <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{shortDate(first.payoutDate)} · {first.recipient ? displayName(first.recipient) : ''}</Txt>
          </View>
          <Divider inset={0} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt variant="caption" color="textSecondary">Pot each round</Txt>
            <Txt variant="caption" color="potValue" style={font.semibold}>{naira(potSize(g))}</Txt>
          </View>
        </Card>
      </Animated.View>
      </View>

      <Animated.View entering={rise(320)} style={{ gap: 10, marginTop: 20 }}>
        <Button label="Share Payout Order" icon="share" onPress={share} />
        <Button label="Go to Group" kind="soft" onPress={() => router.replace({ pathname: '/group/[id]', params: { id: g.id } })} testID="go-to-group" />
      </Animated.View>
    </View>
  );
}

/**
 * Slot for the "group is ready" illustration. Until a dedicated render exists it shows a simple
 * forest-green badge with a lime check; swap the inside of this box for the new image later.
 */
function ReadyArt({ size }: { size: number }) {
  const { colors } = useTheme();
  const badge = Math.round(size * 0.52);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="image" accessibilityLabel="Group ready">
      <View style={{ position: 'absolute', width: size * 0.92, height: size * 0.92, borderRadius: size, backgroundColor: colors.brandTint, opacity: 0.55 }} />
      <View style={{ position: 'absolute', width: size * 0.7, height: size * 0.7, borderRadius: size, backgroundColor: colors.brandTint }} />
      <View style={{ width: badge, height: badge, borderRadius: badge / 2, backgroundColor: colors.hero, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 10px 24px rgba(6,95,70,0.28)' }}>
        <Icon name="check" size={Math.round(badge * 0.5)} color="heroLime" bg="hero" />
      </View>
    </View>
  );
}
