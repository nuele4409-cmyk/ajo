// Face ID, Touch ID or fingerprint, when the phone has one set up.
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type Biometry = { available: boolean; label: string };
const NONE: Biometry = { available: false, label: 'Passcode' };

export async function biometry(): Promise<Biometry> {
  try {
    if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return NONE;
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    if (Platform.OS === 'ios') {
      // Expo Go can't use Face ID (it falls back to the phone's own passcode); a development build can.
      if (face && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return NONE;
      return { available: true, label: face ? 'Face ID' : 'Touch ID' };
    }
    return { available: true, label: types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT) ? 'Fingerprint' : face ? 'Face Unlock' : 'Biometrics' };
  } catch {
    return NONE;
  }
}

/** Ask for Face ID / fingerprint. Falls back to Ajo's own passcode, not the phone's. */
export async function authenticate(prompt = 'Unlock Ajo') {
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Use Passcode', disableDeviceFallback: true, fallbackLabel: '' });
    return r.success;
  } catch {
    return false;
  }
}

export function useBiometry() {
  const [b, setB] = useState<Biometry | undefined>();
  useEffect(() => {
    let live = true;
    biometry().then((v) => live && setB(v));
    return () => {
      live = false;
    };
  }, []);
  return b;
}
