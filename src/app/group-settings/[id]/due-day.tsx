import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { backToSettings, dueLabel, payoutWeekday, useHeldGroup } from '@/components/group-settings';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { fixedRounds, isFinished, latestDueDaysBefore } from '@/domain/ajo';
import { useStore } from '@/store/store';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];
const DAYS_BEFORE = [0, 1, 2, 3, 4, 5, 6, 7];

export default function DueDay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, today, setDueDays } = useStore();
  const g = useHeldGroup(id);
  const [days, setDays] = useState(() => (g ? latestDueDaysBefore(g) : 0));
  if (!g) return null;

  const p = payoutWeekday(g);
  // Each option is "contributions due this many days before payout".
  const options = p !== undefined ? MONDAY_FIRST.map((w) => (p - w + 7) % 7) : DAYS_BEFORE;
  const fromRound = fixedRounds(g, data, today) + 1;
  const locked = isFinished(g, today) || fromRound > g.order.length;
  const changed = days !== latestDueDaysBefore(g);
  const save = () => {
    setDueDays(g.id, days, fromRound);
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    backToSettings(g.id);
  };
  const note = locked
    ? 'Every round is paid out or being collected, so the due day can’t change now.'
    : `${p !== undefined ? 'Due on this day of payout week. ' : ''}${fromRound > 1 ? `A change starts from Round ${fromRound}, so nobody suddenly becomes late.` : 'A change applies from the first round.'}`;

  return (
    <Screen header={<NavBar title="Due Day" onBack={() => router.back()} />} footer={locked ? undefined : <Button label="Save" disabled={!changed} onPress={save} testID="save" />} fade={false}>
      <View style={{ gap: 16 }}>
        <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>Contributions are due on</Txt>
        <RowGroup>
          {options.map((d) => (
            <SettingsRow key={d} icon="calendar" label={dueLabel(g, d)} check={d === days} onPress={locked ? undefined : () => setDays(d)} />
          ))}
        </RowGroup>
        <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>{note}</Txt>
      </View>
    </Screen>
  );
}
