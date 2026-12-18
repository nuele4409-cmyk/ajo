import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { nowKey, upcoming } from '@/domain/alerts';
import { alertPermission, askForAlerts, scheduleAlerts, useOpenedAlertGroup } from '@/lib/phone-alerts';
import { useStore } from '@/store/store';

/** Keeps the phone's scheduled reminders in step with the ledger, and opens the group a tapped reminder is about. */
export function AlertSync() {
  const { data, today } = useStore();
  useEffect(() => {
    if (!data.onboarded) return;
    const next = upcoming(data, today, nowKey());
    let stale = false;
    // Wait for edits to settle: recording several payments in a row reschedules once.
    const t = setTimeout(async () => {
      try {
        let p = await alertPermission();
        // Ask once there is something worth telling the organiser about.
        if (p === 'undetermined' && next.length > 0) p = await askForAlerts();
        if (!stale && p === 'granted') await scheduleAlerts(next);
      } catch {
        // A phone that refuses to schedule just means no reminders; the app still works.
      }
    }, 800);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [data, today]);

  const opened = useOpenedAlertGroup();
  const handled = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!opened || opened === handled.current) return;
    handled.current = opened;
    if (data.groups.some((g) => g.id === opened)) router.push({ pathname: '/group/[id]', params: { id: opened } });
  }, [opened, data.groups]);
  return null;
}
