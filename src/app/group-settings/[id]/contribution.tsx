import { router, useLocalSearchParams } from 'expo-router';

import { NavBar } from '@/components/controls';
import { oftenLabel, useHeldGroup } from '@/components/group-settings';
import { Headline } from '@/components/headline';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
import { potSize, roundCount, roundInfo } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import { cap } from '@/domain/format';
import { useMoney } from '@/store/hooks';

export default function Contribution() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const money = useMoney();
  const g = useHeldGroup(id);
  if (!g) return null;
  const ended = g.endedAfterRound !== undefined;
  return (
    <Screen header={<NavBar title="Contribution" onBack={() => router.back()} />} fade={false}>
      <Headline a="Fixed for this" b="cycle." />
      <Txt variant="body" color="textSecondary">
        Changing the amount halfway would give later collectors a different pot from earlier ones. You can set a new amount when you start the next cycle.
      </Txt>
      <RowGroup>
        <SettingsRow icon="naira" label="Each member pays" value={money(g.amount)} />
        <SettingsRow icon="calendar" label="How often" value={cap(oftenLabel(g))} />
        <SettingsRow icon="naira" label="Pot per round" value={money(potSize(g))} />
        <SettingsRow icon="end" label={ended ? 'This cycle ended' : 'This cycle ends'} value={shortDate(ended && g.endedOn ? g.endedOn : roundInfo(g, roundCount(g)).payoutDate)} />
      </RowGroup>
    </Screen>
  );
}
