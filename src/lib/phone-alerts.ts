import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Alert } from '@/domain/alerts';

// Local notifications only: nothing leaves the phone. Expo Go runs these on both platforms.

const CHANNEL = 'reminders';
let ready: Promise<void> | undefined;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Android needs its channel before the permission prompt can appear. */
function setup() {
  ready ??= Platform.OS === 'android' ? Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: AndroidImportance.DEFAULT }).then(() => undefined) : Promise.resolve();
  return ready;
}

export type AlertPermission = 'granted' | 'denied' | 'undetermined';

export async function alertPermission(): Promise<AlertPermission> {
  await setup();
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

export async function askForAlerts(): Promise<AlertPermission> {
  await setup();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

/** Replace everything scheduled with this list. */
export async function scheduleAlerts(alerts: Alert[]) {
  await setup();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const a of alerts) {
    const [y, m, d] = a.date.split('-').map(Number);
    await Notifications.scheduleNotificationAsync({
      identifier: a.id,
      content: { title: a.title, body: a.body, data: { groupId: a.groupId, kind: a.kind } },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: new Date(y, m - 1, d, a.hour, 0), channelId: CHANNEL },
    });
  }
}

/** The group a tapped notification is about. */
export function useOpenedAlertGroup(): string | undefined {
  const r = Notifications.useLastNotificationResponse();
  const id = r?.notification.request.content.data?.groupId;
  return typeof id === 'string' ? id : undefined;
}

export const alertsSupported = true;
