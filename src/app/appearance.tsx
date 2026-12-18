import { router } from 'expo-router';
import { Platform } from 'react-native';

import { NavBar } from '@/components/controls';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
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
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>Theme</Txt>
      <RowGroup>
        {OPTIONS.map((o) => (
          <SettingsRow key={o.value} icon={o.icon} label={o.label} check={pref === o.value} onPress={() => setPref(o.value)} />
        ))}
      </RowGroup>
      <Txt variant="caption" color="textTertiary">
        Automatic follows your {Platform.OS === 'ios' ? 'iPhone’s' : 'phone’s'} Light or Dark setting. Amounts stay easy to read in both.
      </Txt>
    </Screen>
  );
}
