// Backups: the organiser's own groups and records as one JSON file in their iCloud or Google Drive.
import { shortDate } from './dates';
import type { AppData } from './types';

export type BackupEvery = 'day' | 'week' | 'manual';
export const KEEP_BACKUPS = 3;

export type BackupMeta = { name: string; at: string; groups: number; entries: number };

/** What goes in a backup file. `at` is local time, 'YYYY-MM-DDTHH:MM'. */
export type BackupFile = { app: 'ajo'; format: 1; at: string; data: AppData };

/** Only the organiser's own groups: sample groups are never backed up. */
export function backupData(d: AppData): AppData {
  const groups = d.groups.filter((g) => !g.sample);
  const ids = new Set(groups.map((g) => g.id));
  const cancelled = d.cancelled?.filter((c) => ids.has(c.record.groupId));
  return { ...d, groups, payments: d.payments.filter((p) => ids.has(p.groupId)), payouts: d.payouts.filter((p) => ids.has(p.groupId)), cancelled: cancelled?.length ? cancelled : undefined, onboarded: true };
}

export const counts = (d: AppData) => ({ groups: d.groups.length, entries: d.payments.length + d.payouts.length });

export const hasBackupContent = (d: AppData) => backupData(d).groups.length > 0;

/** "ajo-20261219-0812-3g-64e.json": the list reads time and size from the name, without downloading. */
export function backupName(at: string, c: { groups: number; entries: number }) {
  return `ajo-${at.slice(0, 10).replace(/-/g, '')}-${at.slice(11, 16).replace(':', '')}-${c.groups}g-${c.entries}e.json`;
}

export function parseBackupName(name: string): BackupMeta | null {
  const m = /^ajo-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})-(\d+)g-(\d+)e\.json$/.exec(name);
  if (!m) return null;
  return { name, at: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`, groups: Number(m[6]), entries: Number(m[7]) };
}

/** Newest first; a name listed twice counts once. */
export const sortBackups = (names: string[]) =>
  [...new Set(names)]
    .map(parseBackupName)
    .filter((b): b is BackupMeta => !!b)
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.name < b.name ? 1 : -1));

/** Backups past the newest three, to delete. */
export const extraBackups = (names: string[]) => sortBackups(names).slice(KEEP_BACKUPS).map((b) => b.name);

export function makeBackup(d: AppData, at: string): { name: string; json: string; meta: BackupMeta } {
  const data = backupData(d);
  const c = counts(data);
  const file: BackupFile = { app: 'ajo', format: 1, at, data };
  const name = backupName(at, c);
  return { name, json: JSON.stringify(file), meta: { name, at, ...c } };
}

/** Reads a backup file; throws when it isn't one. */
export function readBackup(json: string): BackupFile {
  const f = JSON.parse(json) as Partial<BackupFile>;
  const d = f?.data;
  if (f?.app !== 'ajo' || f.format !== 1 || !d || !Array.isArray(d.groups) || !Array.isArray(d.payments) || !Array.isArray(d.payouts)) {
    throw new Error('Not an Ajo backup');
  }
  return f as BackupFile;
}

/** Is an automatic backup due? Daily: not yet today. Weekly: seven days or more since the last. */
export function backupDue(lastAt: string | undefined, every: BackupEvery, now: string) {
  if (every === 'manual') return false;
  if (!lastAt) return true;
  if (every === 'day') return lastAt.slice(0, 10) < now.slice(0, 10);
  const days = (Date.parse(now.slice(0, 10)) - Date.parse(lastAt.slice(0, 10))) / 86_400_000;
  return days >= 7;
}

/** "Today, 08:12" or "Mon 14 Dec, 08:10". */
export function backupTime(at: string, today: string, comma = true) {
  const day = at.slice(0, 10) === today ? 'Today' : shortDate(at.slice(0, 10));
  return `${day}${comma ? ',' : ''} ${at.slice(11, 16)}`;
}

export const everyLabel: Record<BackupEvery, string> = { day: 'Daily', week: 'Weekly', manual: 'Off' };
