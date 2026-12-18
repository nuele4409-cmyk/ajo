import { router, useLocalSearchParams } from 'expo-router';

import { NavBar } from '@/components/controls';
import { oftenLabel, useHeldGroup } from '@/components/group-settings';
import { Headline } from '@/components/headline';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { potSize, roundCount, roundInfo } from '@/domain/ajo';
import { dayMonth, shortDate } from '@/domain/dates';
import { cap } from '@/domain/format';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';

export default function Contribution() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const money = useMoney();
  const { today, setCycleReminder, notify } = useStore();
  const g = useHeldGroup(id);
  if (!g) return null;
  const ended = g.endedAfterRound !== undefined;
  const ends = roundInfo(g, roundCount(g)).payoutDate;
  const canRemind = !g.sample && !ended && ends >= today;
  const toggleReminder = () => {
    const on = !g.remindCycleEnd;
    setCycleReminder(g.id, on);
    notify(on ? `We’ll remind you on ${dayMonth(ends)}` : 'Reminder cancelled');
  };
  return (
    <Screen
      header={<NavBar title="Contribution" onBack={() => router.back()} />}
      fade={false}
      footer={canRemind ? <Button label={g.remindCycleEnd ? `Cancel Reminder for ${dayMonth(ends)}` : `Remind Me on ${dayMonth(ends)}`} kind="soft" onPress={toggleReminder} testID="remind-me" /> : undefined}
    >
      <Headline a="Fixed for this" b="cycle." />
      <Txt variant="body" color="textSecondary">
        Changing the amount halfway would give later collectors a different pot from earlier ones. You can set a new amount when you start the next cycle.
      </Txt>
      <RowGroup>
        <SettingsRow icon="naira" label="Each member pays" value={money(g.amount)} />
        <SettingsRow icon="calendar" label="How often" value={cap(oftenLabel(g))} />
        <SettingsRow icon="naira" label="Pot per round" value={money(potSize(g))} />
        <SettingsRow icon="end" label={ended ? 'This cycle ended' : 'This cycle ends'} value={shortDate(ended && g.endedOn ? g.endedOn : ends)} />
      </RowGroup>
    </Screen>
  );
}
