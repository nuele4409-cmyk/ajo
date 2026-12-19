// Back up now / restore: the steps shared by the Backup screen, Restore and the daily automatic backup.
import { extraBackups, makeBackup, readBackup, sortBackups, type BackupMeta } from '@/domain/backup';
import type { AppData } from '@/domain/types';

import { deleteBackupFile, listBackupFiles, readBackupFile, writeBackupFile } from './cloud';

/** Writes a new backup, then deletes all but the newest three. */
export async function runBackup(d: AppData, at: string): Promise<BackupMeta> {
  const b = makeBackup(d, at);
  await writeBackupFile(b.name, b.json);
  for (const old of extraBackups([...(await listBackupFiles()), b.name])) await deleteBackupFile(old);
  return b.meta;
}

export async function listBackups(): Promise<BackupMeta[]> {
  return sortBackups(await listBackupFiles());
}

export async function fetchBackup(name: string): Promise<AppData> {
  return readBackup(await readBackupFile(name)).data;
}
