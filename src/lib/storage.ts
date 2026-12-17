// Synchronous key-value storage. On iOS/Android this installs a SQLite-backed
// localStorage (expo-sqlite); on web it is the browser's own localStorage.
import 'expo-sqlite/localStorage/install';

export function readJSON<T>(key: string): T | null {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the app keeps working in memory.
  }
}
