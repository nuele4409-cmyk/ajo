// The web build has no iCloud or Google Drive backups.
export const cloudName = 'iCloud';
export const cloudAccount = 'iCloud account';
export type CloudState = 'ready' | 'needs-build' | 'needs-setup' | 'signed-out' | 'no-account' | 'web';
export const cloudState = async (): Promise<CloudState> => 'web';
export const connectCloud = async () => false;
export const cloudUser = (): string | null => null;
export const disconnectCloud = async () => {};
const none = async (): Promise<never> => {
  throw new Error('Backups work in the phone app');
};
export const listBackupFiles = async (): Promise<string[]> => [];
export const writeBackupFile = (_name: string, _json: string) => none();
export const readBackupFile = (_name: string): Promise<string> => none();
export const deleteBackupFile = async (_name: string) => {};
