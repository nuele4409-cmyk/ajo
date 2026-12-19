import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, Platform, View } from 'react-native';

import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Avatar, Card, Txt } from '@/components/ui';
import { isFinished } from '@/domain/ajo';
import { DUE_HOUR } from '@/domain/alerts';
import { cap, currency } from '@/domain/format';
import { useBiometry } from '@/lib/biometry';
import { cloudName } from '@/lib/cloud';
import { backupTime } from '@/domain/backup';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Settings() {
  const { pref } = useTheme();
  const { data, today, organiserName, setHideAmounts, setPrefs, eraseAll } = useStore();
  const bio = useBiometry();
  const money = currency();
  const active = data.groups.filter((g) => !isFinished(g, today)).length;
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
      <Txt variant="largeTitle" style={{ marginTop: 8 }}>Settings</Txt>
      <Card radiusSize={28} padded={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 17 }}>
        <Avatar name={organiserName ?? 'Organiser'} size={52} you />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title" numberOfLines={1}>{organiserName ?? 'Organiser'}</Txt>
          <Txt variant="caption" color="textSecondary">Organiser · {active} active {active === 1 ? 'group' : 'groups'}</Txt>
        </View>
      </Card>
      <Section title="Security">
        <SettingsRow icon="lock" label={`${bio?.available ? bio.label : 'Passcode'} Lock`} toggle={!!data.prefs?.lock} onToggle={(v) => router.push({ pathname: '/passcode', params: { mode: v ? 'set' : 'off' } })} />
        <SettingsRow icon="eyeOff" label="Hide Amounts" toggle={data.hideAmounts} onToggle={setHideAmounts} />
      </Section>
      <Section title="Reminders">
        <SettingsRow icon="bell" label="Contribution Day" value={`${WEEKDAY_SHORT[data.prefs?.dueWeekday ?? 1]} ${DUE_HOUR}:00`} onPress={() => router.push('/contribution-day')} />
        <SettingsRow icon="calendar" label="Payout Day Alerts" toggle={data.prefs?.payoutAlerts !== false} onToggle={(v) => setPrefs({ payoutAlerts: v })} />
      </Section>
      <Section title="Your data">
        <SettingsRow icon="cloud" label={`Back Up to ${cloudName}`} value={data.backup?.last ? backupTime(data.backup.last.at, today, false) : data.backup?.every === 'manual' ? 'Off' : undefined} onPress={() => router.push('/backup')} />
        <SettingsRow icon="download" label="Export Ledger" value="CSV, PDF" onPress={() => router.push('/export')} />
        <SettingsRow icon="trash" label="Erase All Data" danger onPress={confirmReset} />
      </Section>
      <Section title="General">
        <SettingsRow icon="appearance" label="Appearance" value={cap(pref)} onPress={() => router.push('/appearance')} />
        <SettingsRow {...(money.code === 'NGN' ? { icon: 'naira' as const } : { glyph: money.symbol })} label="Currency" value={`${money.name} (${money.symbol})`} onPress={() => router.push('/currency')} />
        <SettingsRow icon="help" label="Help & Feedback" onPress={() => router.push('/help')} />
      </Section>
      <Txt variant="caption" color="textTertiary">Ajo keeps the record. It never holds or moves money.</Txt>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>{title}</Txt>
      <RowGroup>{children}</RowGroup>
    </View>
  );
}
