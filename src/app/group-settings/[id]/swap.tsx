import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { backToSettings, useHeldGroup } from '@/components/group-settings';
import { Headline } from '@/components/headline';
import { PayoutRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { fixedRounds, memberById, roundInfo } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import { displayName } from '@/domain/format';
import { useStore } from '@/store/store';

export default function SwapTurns() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, today, swapTurns } = useStore();
  const g = useHeldGroup(id);
  const [picked, setPicked] = useState<string[]>([]);
  if (!g) return null;

  const fixed = fixedRounds(g, data, today);
  const open = g.order.slice(fixed);
  const pick = (mid: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    // Tapping a picked turn unpicks it; a third pick replaces the second.
    setPicked((p) => (p.includes(mid) ? p.filter((x) => x !== mid) : p.length < 2 ? [...p, mid] : [p[0], mid]));
  };
  const swap = () => {
    swapTurns(g.id, picked[0], picked[1]);
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    backToSettings(g.id);
  };

  return (
    <Screen
      header={<NavBar title="Swap Turns" onBack={() => router.back()} />}
      footer={<Button label={picked.length === 2 ? 'Swap Turns' : picked.length === 1 ? 'Pick one more' : 'Pick two'} disabled={picked.length < 2} onPress={swap} testID="swap" />}
    >
      <Headline a="Pick two to" b="swap." />
      {fixed > 0 && (
        <Txt variant="caption" color="textSecondary">
          {fixed === 1 ? 'Round 1 is' : `Rounds 1–${fixed} are`} paid out or in progress, so they stay where they are.
        </Txt>
      )}
      <View>
        {open.map((mid, i) => {
          const round = fixed + i + 1;
          const on = picked.includes(mid);
          return (
            <PayoutRow
              key={mid}
              round={round}
              name={displayName(memberById(g, mid)!)}
              sub={`Round ${round} · ${shortDate(roundInfo(g, round).payoutDate)}`}
              state={on ? 'current' : 'upcoming'}
              meta={on ? 'Selected' : ''}
              last={i === open.length - 1}
              onPress={() => pick(mid)}
            />
          );
        })}
      </View>
    </Screen>
  );
}
