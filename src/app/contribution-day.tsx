import { router } from 'expo-router';

import { NavBar } from '@/components/controls';
import { WEEKDAYS } from '@/components/group-settings';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
import { useStore } from '@/store/store';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** The day new groups collect on. Each group keeps its own day, changed in Group Settings. */
export default function ContributionDay() {
  const { data, setPrefs } = useStore();
  const day = data.prefs?.dueWeekday ?? 1;
  return (
    <Screen header={<NavBar title="Contribution Day" onBack={() => router.back()} />}>
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>New groups collect on</Txt>
      <RowGroup>
        {MONDAY_FIRST.map((w) => (
          <SettingsRow key={w} icon="calendar" label={WEEKDAYS[w]} check={day === w} onPress={() => setPrefs({ dueWeekday: w })} />
        ))}
      </RowGroup>
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>
        Contributions fall due on this day of payout week, and Ajo reminds you at 9:00. Each group can change its own day in Group Settings.
      </Txt>
    </Screen>
  );
}
