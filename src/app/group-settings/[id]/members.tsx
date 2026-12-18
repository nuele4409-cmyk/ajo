import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { NavBar } from '@/components/controls';
import { useHeldGroup } from '@/components/group-settings';
import { MemberRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Card, Txt } from '@/components/ui';
import { fixedRounds, isFinished, memberById } from '@/domain/ajo';
import { plural } from '@/domain/format';
import { useStore } from '@/store/store';

export default function Members() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, today } = useStore();
  const g = useHeldGroup(id);
  if (!g) return null;
  const canSwap = !g.sample && !isFinished(g, today) && g.order.length - fixedRounds(g, data, today) >= 2;
  return (
    <Screen
      header={<NavBar title="Members" onBack={() => router.back()} />}
      footer={canSwap ? <Button label="Swap Turns" kind="soft" onPress={() => router.push({ pathname: '/group-settings/[id]/swap', params: { id: g.id } })} /> : undefined}
    >
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>
        Members can’t be removed once they’ve paid in. To change who collects when, swap turns.
      </Txt>
      <View style={{ gap: 12 }}>
        <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>{plural(g.members.length, 'member')}</Txt>
        <Card padded={false} style={{ padding: 4 }}>
          {g.order.map((mid, i) => {
            const m = memberById(g, mid)!;
            return (
              <MemberRow
                key={mid}
                name={m.name}
                you={m.isYou}
                sub={`Round ${i + 1}${m.phone ? ` · ${m.phone}` : ''}`}
                onPress={() => router.push({ pathname: '/member/[groupId]/[memberId]', params: { groupId: g.id, memberId: mid } })}
              />
            );
          })}
        </Card>
      </View>
    </Screen>
  );
}
