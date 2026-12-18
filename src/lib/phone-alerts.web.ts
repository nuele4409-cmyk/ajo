import type { Alert } from '@/domain/alerts';
import type { AlertPermission } from './phone-alerts';

// Browsers can't schedule notifications for a future day, so the web build shows
// the Notifications list only.

export const alertPermission = async (): Promise<AlertPermission> => 'undetermined';
export const askForAlerts = async (): Promise<AlertPermission> => 'undetermined';
export const scheduleAlerts = async (_alerts: Alert[]) => {};
export const useOpenedAlertGroup = (): string | undefined => undefined;
export const alertsSupported = false;
