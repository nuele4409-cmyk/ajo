// The six-digit passcode behind Face ID Lock. Only a salted hash is kept, never the digits.
import * as Crypto from 'expo-crypto';

import { secureDelete, secureGet, secureSet } from './secure';

const KEY = 'ajo.passcode.v1';
export const PASSCODE_LENGTH = 6;

const hash = (salt: string, code: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${code}`);

export async function savePasscode(code: string) {
  const salt = Crypto.randomUUID();
  await secureSet(KEY, `${salt}:${await hash(salt, code)}`);
}

export async function checkPasscode(code: string) {
  const saved = await secureGet(KEY);
  if (!saved) return false;
  const [salt, digest] = saved.split(':');
  return (await hash(salt, code)) === digest;
}

export async function hasPasscode() {
  try {
    return !!(await secureGet(KEY));
  } catch {
    return false;
  }
}

export function clearPasscode() {
  secureDelete(KEY).catch(() => {});
}
