import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { NavBar, Sheet } from '@/components/controls';
import { dueLabel, oftenLabel, Section, useHeldGroup } from '@/components/group-settings';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { fixedRounds, isFinished, lastPaidOutRound, settlement } from '@/domain/ajo';
import { plural } from '@/domain/format';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';

type Open = 'end' | 'delete' | null;

export default function GroupSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, today, endGroup, deleteGroup, setGroupAlerts } = useStore();
  const money = useMoney();
  const [open, setOpen] = useState<Open>(null);
  const g = useHeldGroup(id);
  if (!g) return <Screen header={<NavBar title="Group Settings" onBack={() => router.back()} />}>{null}</Screen>;

  const go = (screen: 'name' | 'contribution' | 'due-day' | 'members' | 'swap' | 'settle') => () => router.push({ pathname: `/group-settings/[id]/${screen}`, params: { id: g.id } });
  const editable = !g.sample;
  const finished = isFinished(g, today);
  const ended = g.endedAfterRound !== undefined;
  const fixed = fixedRounds(g, data, today);
  const swappable = finished ? 0 : g.order.length - fixed;
  const s = settlement(g, data);
  const after = lastPaidOutRound(g, data.payouts);
  const entries = data.payments.filter((p) => p.groupId === g.id).length + data.payouts.filter((p) => p.groupId === g.id).length;

  const confirmEnd = () => {
    setOpen(null);
    endGroup(g.id);
    router.push({ pathname: '/group-settings/[id]/settle', params: { id: g.id } });
  };
  const confirmDelete = () => {
    setOpen(null);
    router.dismissAll();
    router.navigate('/groups');
    deleteGroup(g.id);
  };

  return (
    <Screen header={<NavBar title="Group Settings" onBack={() => router.back()} />} fade={false} bottomSpace={40}>
      <Section title="Details">
        <SettingsRow icon="pencil" label="Group Name" value={g.name} onPress={editable ? go('name') : undefined} />
        <SettingsRow icon="naira" label="Contribution" value={`${money(g.amount)} ${oftenLabel(g)}`} onPress={editable ? go('contribution') : undefined} />
        <SettingsRow icon="calendar" label="Due Day" value={dueLabel(g)} onPress={editable ? go('due-day') : undefined} />
      </Section>

      <Section title="Members">
        <SettingsRow icon="groups" label="Members" value={String(g.members.length)} onPress={editable ? go('members') : undefined} />
        <SettingsRow icon="swap" label="Swap Turns" value={swappable >= 2 ? `Rounds ${fixed + 1}–${g.order.length}` : 'None left'} onPress={editable && swappable >= 2 ? go('swap') : undefined} />
      </Section>

      <Section title="Reminders">
        <SettingsRow icon="bell" label="Remind Late Members" toggle={g.alerts?.late !== false} onToggle={editable ? (v) => setGroupAlerts(g.id, { late: v }) : undefined} />
        <SettingsRow icon="calendar" label="Payout Day Alert" toggle={g.alerts?.payout !== false} onToggle={editable ? (v) => setGroupAlerts(g.id, { payout: v }) : undefined} />
      </Section>

      {editable && (
        <Section title="End">
          {ended ? (
            <SettingsRow icon="naira" label="Settle Up" onPress={go('settle')} />
          ) : (
            !finished && <SettingsRow icon="end" label="End Group Early" danger onPress={() => setOpen('end')} />
          )}
          <SettingsRow icon="trash" label="Delete Group" danger onPress={() => setOpen('delete')} />
        </Section>
      )}

      <View style={{ gap: 12, paddingHorizontal: 4 }}>
        {g.sample && <Txt variant="caption" color="textSecondary">Sample group. Open Ikeja Market Ajo to try editing, ending or deleting a group.</Txt>}
        <Txt variant="caption" color="textTertiary">
          {ended ? `This group ended after Round ${after}. You can still rename or delete it.` : 'Amount and frequency are fixed once a cycle starts. To change them, end this group and start a new one.'}
        </Txt>
      </View>

      <Sheet open={open === 'end'} onClose={() => setOpen(null)} title={`End ${g.name} early?`} centerTitle>
        <View style={{ gap: 16 }}>
          <RowGroup>
            <SettingsRow icon="naira" label="You’re holding" value={money(s.held)} />
            <SettingsRow icon="arrowIn" label={`Collect from ${plural(s.collect.length, 'member')}`} value={money(s.collectTotal)} />
            <SettingsRow icon="arrowOut" label={`Pay back ${plural(s.payBack.length, 'member')}`} value={money(s.payBackTotal)} />
          </RowGroup>
          <Txt variant="caption" color="textSecondary" style={{ paddingHorizontal: 4 }}>
            {after < g.order.length - 1 ? `Rounds ${after + 1} to ${g.order.length} won’t happen.` : `Round ${g.order.length} won’t happen.`} Ajo works out who owes the group and who is owed back, so you can settle up.
          </Txt>
          <Button label="End Group" kind="danger" onPress={confirmEnd} />
          <Button label="Keep Going" kind="ghost" onPress={() => setOpen(null)} />
        </View>
      </Sheet>

      <Sheet open={open === 'delete'} onClose={() => setOpen(null)} title={`Delete ${g.name}?`} centerTitle>
        <View style={{ gap: 16 }}>
          <Txt variant="caption" color="textSecondary" style={{ paddingHorizontal: 4 }}>
            This removes the group and its {plural(entries, 'entry', 'entries')} from this phone. You can undo it straight after.
          </Txt>
          <Button label="Delete Group" kind="danger" onPress={confirmDelete} />
          <Button label="Cancel" kind="ghost" onPress={() => setOpen(null)} />
        </View>
      </Sheet>
    </Screen>
  );
}
