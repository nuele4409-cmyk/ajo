import { router } from 'expo-router';

import { NavBar } from '@/components/controls';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Divider, Txt } from '@/components/ui';
import { useTheme, type AppearancePref } from '@/theme/theme';
import type { IconName } from '@/components/icons';

const OPTIONS: { value: AppearancePref; label: string; icon: IconName }[] = [
  { value: 'automatic', label: 'Automatic', icon: 'appearance' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
];

export default function Appearance() {
  const { pref, setPref } = useTheme();
  return (
    <Screen header={<NavBar title="Appearance" onBack={() => router.back()} />}>
      <RowGroup>
        {OPTIONS.map((o) => (
          <SettingsRow key={o.value} icon={o.icon} label={o.label} check={pref === o.value} onPress={() => setPref(o.value)} />
        )).flatMap((el, i) => (i ? [<Divider key={'d' + i} inset={62} />, el] : [el]))}
      </RowGroup>
      <Txt variant="caption" color="textSecondary">Automatic follows your phone’s setting.</Txt>
    </Screen>
  );
}
