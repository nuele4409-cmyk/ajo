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
  const { data, setHideAmounts, eraseAll } = useStore();
  const confirmReset = () => {
    const go = () => {
      eraseAll();
      router.replace('/welcome');
    };
    const body = 'Every group, payment and payout on this phone will be removed. This can’t be undone.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Erase all data? ${body}`)) go();
    } else {
      Alert.alert('Erase all data?', body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: go }]);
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
        <SettingsRow icon="trash" label="Erase all data" danger onPress={confirmReset} />
      </RowGroup>
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <Txt variant="caption" color="textTertiary">Ajo · organiser edition · v1.0.0</Txt>
      </View>
    </Screen>
  );
}
