import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { NavBar } from '@/components/controls';
import { useHeldGroup } from '@/components/group-settings';
import { Headline } from '@/components/headline';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, Txt } from '@/components/ui';
import { settlement, type SettleLine } from '@/domain/ajo';
import { displayName } from '@/domain/format';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function SettleUp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useStore();
  const money = useMoney();
  const g = useHeldGroup(id);
  if (!g) return null;
  const s = settlement(g, data);
  const after = g.endedAfterRound ?? 0;
  const body =
    after > 0
      ? `${g.name} ended after Round ${after}. Collect from those who took a pot, then pay back everyone else.`
      : `${g.name} ended before anyone collected. Pay back everyone what they paid in.`;
  return (
    <Screen header={<NavBar title="Settle Up" onBack={() => router.back()} />} footer={<Button label="Done" onPress={() => router.back()} />}>
      <Headline a="Time to settle" b="up." />
      <Txt variant="body" color="textSecondary">{body}</Txt>
      {s.collect.length > 0 && <Block title={`Collect from · ${money(s.collectTotal)}`} lines={s.collect} dir="in" money={money} />}
      {s.payBack.length > 0 && <Block title={`Pay back · ${money(s.payBackTotal)}`} lines={s.payBack} dir="out" money={money} />}
      {s.collect.length + s.payBack.length === 0 && <Txt variant="body" color="textSecondary" align="center" style={{ paddingVertical: 24 }}>Nobody owes anything. This group is settled.</Txt>}
    </Screen>
  );
}

function Block({ title, lines, dir, money }: { title: string; lines: SettleLine[]; dir: 'in' | 'out'; money: (n: number) => string }) {
  return (
    <View style={{ gap: 12 }}>
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>{title}</Txt>
      <Card padded={false} style={{ padding: 4 }}>
        {lines.map((l) => (
          <SettleRow key={l.member.id} line={l} dir={dir} money={money} />
        ))}
      </Card>
    </View>
  );
}

function SettleRow({ line, dir, money }: { line: SettleLine; dir: 'in' | 'out'; money: (n: number) => string }) {
  const { colors } = useTheme();
  const sub = dir === 'in' ? `Took the Round ${line.tookRound} pot` : line.received > 0 ? 'Paid in more than the pot' : 'Paid in · no payout yet';
  return (
    <View style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={dir === 'in' ? 'arrowIn' : 'arrowOut'} size={18} color="textBrand" bg="brandTint" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label" numberOfLines={1}>{displayName(line.member)}</Txt>
        <Txt variant="caption" color="textSecondary" numberOfLines={2}>{sub}</Txt>
      </View>
      <Txt variant="label" color="textBrand">{money(line.amount)}</Txt>
    </View>
  );
}
