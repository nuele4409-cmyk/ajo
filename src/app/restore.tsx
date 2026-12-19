import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavBar, Sheet } from '@/components/controls';
import { Headline } from '@/components/headline';
import { TextLink } from '@/components/passcode-pad';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, Txt } from '@/components/ui';
import { nowKey } from '@/domain/alerts';
import { backupTime, hasBackupContent, type BackupMeta } from '@/domain/backup';
import { plural } from '@/domain/format';
import { fetchBackup, listBackups, runBackup } from '@/lib/backup-run';
import { cloudName, connectCloud } from '@/lib/cloud';
import { cloudProblem, useCloudState } from '@/lib/use-cloud';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

type Phase = { step: 'pick' } | { step: 'restoring'; b: BackupMeta } | { step: 'done'; b: BackupMeta };

/** Pick a backup → confirm → Restoring… → All back. Reached from Settings › Backup and the welcome screen. */
export default function Restore() {
  const { data, today, replaceData, notify } = useStore();
  const [state, refresh] = useCloudState();
  const [backups, setBackups] = useState<BackupMeta[] | undefined>();
  const [confirm, setConfirm] = useState<BackupMeta | null>(null);
  const [phase, setPhase] = useState<Phase>({ step: 'pick' });
  const progress = useSharedValue(0);
  const problem = cloudProblem(state);

  useEffect(() => {
    if (state !== 'ready') return;
    let live = true;
    listBackups().then(
      (b) => live && setBackups(b),
      () => live && setBackups([]),
    );
    return () => {
      live = false;
    };
  }, [state]);

  const restore = async (b: BackupMeta) => {
    setConfirm(null);
    setPhase({ step: 'restoring', b });
    progress.set(withTiming(0.15, { duration: 300 }));
    try {
      // "Ajo saves a copy of what's here first, just in case": a fresh backup of this phone.
      if (hasBackupContent(data)) await runBackup(data, nowKey());
      progress.set(withTiming(0.5, { duration: 400 }));
      const restored = await fetchBackup(b.name);
      progress.set(withTiming(1, { duration: 400 }));
      replaceData(restored, { at: b.at, groups: b.groups, entries: b.entries });
      setTimeout(() => setPhase({ step: 'done', b }), 450);
    } catch {
      setPhase({ step: 'pick' });
      progress.set(0);
      notify('Couldn’t restore that backup. Check your connection and try again.');
    }
  };

  if (phase.step !== 'pick') return <Progress phase={phase} today={today} progress={progress} />;

  const from = `From ${cloudName}`;
  return (
    <Screen header={<NavBar title="Restore" onBack={() => router.back()} />}>
      <View style={{ gap: 16, marginTop: 8 }}>
        <Headline a="Pick a" b="backup." inline />
        <Txt variant="body" color="textSecondary">Backups live in your own {cloudName}. Restoring replaces what’s on this phone.</Txt>
      </View>
      {problem ? (
        <Card padded={false} style={{ padding: 16 }}>
          <Txt variant="body" color="textSecondary">{problem}</Txt>
        </Card>
      ) : state === 'signed-out' ? (
        <Button label="Connect Google Drive" onPress={async () => (await connectCloud()) && refresh()} />
      ) : (
        <>
          <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>{from}</Txt>
          {backups === undefined ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : backups.length === 0 ? (
            <Card padded={false} style={{ padding: 16 }}>
              <Txt variant="body" color="textSecondary">No backups in this {cloudName} yet. Ajo makes one each day once you have a group.</Txt>
            </Card>
          ) : (
            <RowGroup>
              {backups.map((b) => (
                <SettingsRow key={b.name} icon="cloud" label={backupTime(b.at, today)} value={plural(b.entries, 'entry', 'entries')} onPress={() => setConfirm(b)} />
              ))}
            </RowGroup>
          )}
          <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>Ajo keeps your last three backups and replaces older ones on its own.</Txt>
        </>
      )}
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Restore this backup?" centerTitle>
        <View style={{ gap: 16 }}>
          <Txt variant="caption" color="textSecondary" style={{ paddingHorizontal: 4 }}>
            Everything on this phone will be replaced with this backup.{hasBackupContent(data) ? ' Ajo backs up what’s here first, just in case.' : ''}
          </Txt>
          <Button label="Restore" onPress={() => confirm && restore(confirm)} testID="confirm-restore" />
          <View style={{ alignItems: 'center' }}>
            <TextLink label="Cancel" onPress={() => setConfirm(null)} />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}

function Progress({ phase, today, progress }: { phase: Exclude<Phase, { step: 'pick' }>; today: string; progress: ReturnType<typeof useSharedValue<number>> }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bar = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const { b } = phase;
  const done = phase.step === 'done';
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 8, paddingHorizontal: 20 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 }} accessibilityLiveRegion="polite">
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <Icon name={done ? 'check' : 'cloud'} size={28} color="textBrand" bg="brandTint" />
        </View>
        <Txt variant="heading" align="center">{done ? 'All back.' : 'Restoring…'}</Txt>
        <Txt variant="caption" color="textSecondary" align="center" style={{ marginTop: 6, maxWidth: 300 }}>
          {done ? `${plural(b.groups, 'group')} and ${plural(b.entries, 'entry', 'entries')} are on this phone again.` : `${backupTime(b.at, today)} · ${plural(b.groups, 'group')} · ${plural(b.entries, 'entry', 'entries')}`}
        </Txt>
        {!done && (
          <>
            <View style={{ alignSelf: 'stretch', height: 4, borderRadius: 2, backgroundColor: colors.tickEmpty, marginTop: 24, overflow: 'hidden' }}>
              <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: colors.brand }, bar]} />
            </View>
            <Txt variant="caption" color="textTertiary" style={{ marginTop: 14 }}>Keep Ajo open until this finishes.</Txt>
          </>
        )}
      </View>
      {done && <Button label="Open Ajo" onPress={() => router.replace('/')} testID="open-ajo" />}
    </View>
  );
}
