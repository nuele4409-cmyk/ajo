import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { latestDueDaysBefore } from '@/domain/ajo';
import type { Group } from '@/domain/types';
import { useStore } from '@/store/store';
import { Toast } from './controls';
import { RowGroup } from './rows';
import { Txt } from './ui';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Labelled block of setting rows. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>{title}</Txt>
      <RowGroup>{children}</RowGroup>
    </View>
  );
}

/**
 * The group for a settings screen. Keeps showing the last copy for the moment a deleted
 * group's screens slide away, so they never flash "not found".
 */
export function useHeldGroup(id: string): Group | undefined {
  const { group } = useStore();
  const g = group(id);
  const [held, setHeld] = useState(g);
  if (g && g !== held) setHeld(g);
  return g ?? held;
}

/** Back to Group Settings, even when the editor was opened from a link with nothing behind it. */
export function backToSettings(id: string) {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/group-settings/[id]', params: { id } });
}

/** Payout weekday for schedules that have one. */
export const payoutWeekday = (g: Group) => (g.schedule.kind === 'monthly-date' ? undefined : g.schedule.weekday);

/** "Monday", or "2 days before payout" for groups paid on a date of the month. */
export function dueLabel(g: Group, daysBefore = latestDueDaysBefore(g)) {
  const p = payoutWeekday(g);
  if (p !== undefined) return WEEKDAYS[(p - daysBefore + 7) % 7];
  if (daysBefore === 0) return 'Payout day';
  return `${daysBefore} ${daysBefore === 1 ? 'day' : 'days'} before payout`;
}

export const oftenLabel = (g: Group) => (g.schedule.kind === 'weekly' ? 'weekly' : 'monthly');

/** The app-wide toast for undoable changes, above the tab bar and footer buttons. */
export function NoticeToast() {
  const { notice, undoNotice, clearNotice } = useStore();
  const insets = useSafeAreaInsets();
  if (!notice) return null;
  // A new notice replaces the one on screen: the toast re-mounts by key and springs in again.
  return <Toast key={notice.key} message={notice.message} onUndo={notice.undoable ? undoNotice : undefined} onHide={clearNotice} bottom={Math.max(insets.bottom, 16) + 92} />;
}
