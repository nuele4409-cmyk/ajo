import { router } from 'expo-router';
import { Alert, Platform, View } from 'react-native';

import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Divider, Txt } from '@/components/ui';
import { cap } from '@/domain/format';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Settings() {
  const { pref } = useTheme();
  const { data, setHideAmounts, resetToSample } = useStore();
  const confirmReset = () => {
    const go = () => resetToSample();
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Reset to the sample groups? Everything you recorded will be removed.')) go();
    } else {
      Alert.alert('Reset sample data?', 'Everything you recorded will be removed.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: go }]);
    }
  };
  return (
    <Screen>
      <Txt variant="display" style={{ marginTop: 8 }}>Settings</Txt>
      <Txt variant="caption" color="textSecondary">General</Txt>
      <RowGroup>
        <SettingsRow icon="appearance" label="Appearance" value={cap(pref)} onPress={() => router.push('/appearance')} />
        <Divider inset={62} />
        <SettingsRow icon="eyeOff" label="Hide amounts" toggle={data.hideAmounts} onToggle={setHideAmounts} />
      </RowGroup>
      <Txt variant="caption" color="textSecondary">Data</Txt>
      <RowGroup>
        <SettingsRow icon="lock" label="Stored on this phone only" />
        <Divider inset={62} />
        <SettingsRow icon="trash" label="Reset sample data" danger onPress={confirmReset} />
      </RowGroup>
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <Txt variant="caption" color="textTertiary">Ajo · organiser edition · v1.0.0</Txt>
      </View>
    </Screen>
  );
}
