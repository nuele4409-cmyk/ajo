// The organiser's own cloud: iCloud on iPhone, Google Drive on Android. Backups go in the app's
// private folder there (hidden from Files / Drive lists), so only this app on their account sees them.
import { CloudStorage, CloudStorageProvider, CloudStorageScope } from 'react-native-cloud-storage';
import { Platform, TurboModuleRegistry } from 'react-native';

import { GOOGLE_WEB_CLIENT_ID } from '@/config';

const DIR = '/backups';
const ios = Platform.OS === 'ios';

export const cloudName = ios ? 'iCloud' : 'Google Drive';
export const cloudAccount = ios ? 'iCloud account' : 'Google account';

/**
 * ready · needs-build: Expo Go has no iCloud or Google sign-in, a development build does ·
 * needs-setup: no Google client ID in config.ts · signed-out: Google Drive not connected yet ·
 * no-account: not signed in to iCloud on this iPhone (or iCloud Drive is off).
 */
export type CloudState = 'ready' | 'needs-build' | 'needs-setup' | 'signed-out' | 'no-account' | 'web';

// ---- Google sign-in (Android only), loaded lazily: the module isn't in Expo Go. ----

type GoogleSignin = typeof import('@react-native-google-signin/google-signin');
let google: GoogleSignin | null = null;
let configured = false;
function googleModule(): GoogleSignin | null {
  if (google) return google;
  if (!TurboModuleRegistry.get('RNGoogleSignin')) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy: the native module only exists in a development build
  google = require('@react-native-google-signin/google-signin') as GoogleSignin;
  return google;
}
function googleReady() {
  const g = googleModule();
  if (!g || !GOOGLE_WEB_CLIENT_ID) return null;
  if (!configured) {
    g.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, scopes: ['https://www.googleapis.com/auth/drive.appdata'] });
    configured = true;
  }
  return g;
}
async function googleToken(): Promise<string | null> {
  const g = googleReady();
  if (!g) return null;
  try {
    if (!g.GoogleSignin.getCurrentUser()) {
      const r = await g.GoogleSignin.signInSilently();
      if (r.type !== 'success') return null;
    }
    return (await g.GoogleSignin.getTokens()).accessToken;
  } catch {
    return null;
  }
}

/** Opens Google's account picker. Resolves false when the organiser backs out. */
export async function connectCloud(): Promise<boolean> {
  if (ios) return false;
  const g = googleReady();
  if (!g) return false;
  try {
    await g.GoogleSignin.hasPlayServices();
    const r = await g.GoogleSignin.signIn();
    return r.type === 'success';
  } catch {
    return false;
  }
}

/** "ngozi@gmail.com" once Google Drive is connected. */
export const cloudUser = () => googleModule()?.GoogleSignin.getCurrentUser()?.user.email ?? null;

export async function disconnectCloud() {
  await googleReady()?.GoogleSignin.signOut().catch(() => null);
}

// ---- Storage ----

let set = false;
function storage() {
  if (!set) {
    CloudStorage.setProvider(ios ? CloudStorageProvider.ICloud : CloudStorageProvider.GoogleDrive);
    CloudStorage.setProviderOptions(ios ? { scope: CloudStorageScope.AppData } : { scope: CloudStorageScope.AppData, accessToken: googleToken, timeout: 20_000 });
    set = true;
  }
  return CloudStorage;
}

export async function cloudState(): Promise<CloudState> {
  if (ios) {
    if (!TurboModuleRegistry.get('CloudStorageICloudDrive')) return 'needs-build';
    return (await storage().isCloudAvailable().catch(() => false)) ? 'ready' : 'no-account';
  }
  if (!googleModule()) return 'needs-build';
  if (!GOOGLE_WEB_CLIENT_ID) return 'needs-setup';
  return (await googleToken()) ? 'ready' : 'signed-out';
}

async function ensureDir() {
  const s = storage();
  if (!(await s.exists(DIR))) await s.mkdir(DIR);
}

export async function listBackupFiles(): Promise<string[]> {
  const s = storage();
  if (!(await s.exists(DIR))) return [];
  // iCloud lists files that haven't downloaded yet as ".name.icloud".
  return (await s.readdir(DIR)).map((n) => n.replace(/^\.(.*)\.icloud$/, '$1'));
}

export async function writeBackupFile(name: string, json: string) {
  await ensureDir();
  await storage().writeFile(`${DIR}/${name}`, json);
}

export async function readBackupFile(name: string): Promise<string> {
  const s = storage();
  const path = `${DIR}/${name}`;
  for (let i = 0; ; i++) {
    try {
      return await s.readFile(path);
    } catch (e) {
      // An iCloud backup from another phone may still be on its way down: ask for it, then wait.
      if (!ios || i >= 20) throw e;
      if (i === 0) await s.triggerSync(path).catch(() => {});
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

export async function deleteBackupFile(name: string) {
  await storage().unlink(`${DIR}/${name}`).catch(() => {});
}
