import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { NavBar, Sheet } from '@/components/controls';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, Txt } from '@/components/ui';
import { nowKey } from '@/domain/alerts';
import { backupTime, counts, everyLabel, hasBackupContent, backupData, type BackupEvery } from '@/domain/backup';
import { plural } from '@/domain/format';
import { runBackup } from '@/lib/backup-run';
import { cloudAccount, cloudName, cloudUser, connectCloud } from '@/lib/cloud';
import { cloudProblem, useCloudState } from '@/lib/use-cloud';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

const EVERY: { value: BackupEvery; label: string }[] = [
  { value: 'day', label: 'Every day' },
  { value: 'week', label: 'Every week' },
  { value: 'manual', label: 'Only when I tap Back Up Now' },
];

export default function Backup() {
  const { colors } = useTheme();
  const { data, today, markBackedUp, setBackupEvery, notify } = useStore();
  const [state, refresh] = useCloudState();
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const every = data.backup?.every ?? 'day';
  const last = data.backup?.last;
  const now = counts(backupData(data));
  const hasContent = hasBackupContent(data);
  const problem = cloudProblem(state);

  const backUp = async () => {
    if (state === 'signed-out') {
      if (await connectCloud()) refresh();
      return;
    }
    setBusy(true);
    try {
      markBackedUp(await runBackup(data, nowKey()));
      notify(`Backed up to ${cloudName}`);
    } catch {
      notify('Couldn’t back up. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const title = last ? `Backed up ${backupTime(last.at, today).replace(/^Today/, 'today')}` : 'Not backed up yet';
  const sub = last ? `${plural(last.groups, 'group')} · ${plural(last.entries, 'entry', 'entries')}` : hasContent ? `${plural(now.groups, 'group')} · ${plural(now.entries, 'entry', 'entries')} on this phone` : 'Sample groups aren’t backed up.';
  const user = state === 'ready' ? cloudUser() : null;

  return (
    <Screen
      header={<NavBar title="Backup" onBack={() => router.back()} />}
      footer={
        <View style={{ gap: 10 }}>
          <Button label={busy ? 'Backing Up…' : state === 'signed-out' ? 'Connect Google Drive' : 'Back Up Now'} disabled={busy || !!problem || state === undefined || (state === 'ready' && !hasContent)} onPress={backUp} testID="backup-now" />
          <Button label="Restore from Backup" kind="soft" disabled={!!problem} onPress={() => router.push('/restore')} testID="restore" />
        </View>
      }
    >
      <View style={{ alignItems: 'center', gap: 6, marginTop: 12, marginBottom: 4 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
          <Icon name="cloud" size={28} color="textBrand" bg="brandTint" />
        </View>
        <Txt variant="heading" align="center">{title}</Txt>
        <Txt variant="caption" color="textSecondary" align="center">{sub}</Txt>
      </View>
      {problem && (
        <Card padded={false} style={{ padding: 16 }}>
          <Txt variant="body" color="textSecondary">{problem}</Txt>
        </Card>
      )}
      <RowGroup>
        <SettingsRow icon="cloud" label="Back Up Automatically" toggle={every !== 'manual'} onToggle={(v) => setBackupEvery(v ? 'day' : 'manual')} />
        <SettingsRow icon="calendar" label="Frequency" value={everyLabel[every]} onPress={() => setPicking(true)} />
      </RowGroup>
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>
        Your backup is saved to your own {cloudAccount}{user ? ` (${user})` : ''}. Nobody else can see it, including us. Ajo backs up when you open it, and keeps your last three backups. On a new phone, choose Restore from Backup.
      </Txt>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Back up" centerTitle>
        <RowGroup>
          {EVERY.map((o) => (
            <SettingsRow
              key={o.value}
              icon="cloud"
              label={o.label}
              check={every === o.value}
              onPress={() => {
                setBackupEvery(o.value);
                setPicking(false);
              }}
            />
          ))}
        </RowGroup>
      </Sheet>
    </Screen>
  );
}
