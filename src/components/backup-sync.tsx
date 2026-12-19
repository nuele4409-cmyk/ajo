import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

import { backupDue, hasBackupContent } from '@/domain/backup';
import { nowKey } from '@/domain/alerts';
import { runBackup } from '@/lib/backup-run';
import { cloudState } from '@/lib/cloud';
import { useStore } from '@/store/store';

/** The automatic backup: once a day (or week) when Ajo opens or comes back, if the cloud is ready. Quiet on failure. */
export function BackupSync() {
  const { data, markBackedUp } = useStore();
  const busy = useRef(false);

  const check = useEffectEvent(async () => {
    const now = nowKey();
    if (busy.current || !data.onboarded || !hasBackupContent(data) || !backupDue(data.backup?.last?.at, data.backup?.every ?? 'day', now)) return;
    busy.current = true;
    try {
      if ((await cloudState()) === 'ready') markBackedUp(await runBackup(data, now));
    } catch {
      // Try again next time Ajo opens.
    } finally {
      busy.current = false;
    }
  });

  useEffect(() => {
    const t = setTimeout(() => check(), 3000); // after launch settles
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, []);
  return null;
}
