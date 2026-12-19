import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { NavBar } from '@/components/controls';
import { PasscodePad, TextLink, type PadResult } from '@/components/passcode-pad';
import { authenticate, useBiometry } from '@/lib/biometry';
import { checkPasscode, clearPasscode, savePasscode } from '@/lib/passcode';
import { useStore } from '@/store/store';

/** Turn the lock on (choose a passcode twice) or off (enter it, or use Face ID). */
export default function Passcode() {
  const { mode } = useLocalSearchParams<{ mode: 'set' | 'off' }>();
  const { setPrefs, notify } = useStore();
  const bio = useBiometry();
  const [first, setFirst] = useState<string | null>(null);
  const [message, setMessage] = useState<string | undefined>();
  const name = bio?.available ? bio.label : 'Passcode';
  const back = <NavBar onBack={() => router.back()} />;

  const turnOff = () => {
    clearPasscode();
    setPrefs({ lock: false });
    notify(`${name} Lock is off`);
    router.back();
  };

  if (mode === 'off') {
    const check = async (code: string): Promise<PadResult> => {
      if (await checkPasscode(code)) {
        turnOff();
        return 'ok';
      }
      setMessage('Wrong passcode. Try again.');
      return 'wrong';
    };
    const withBiometry = async () => {
      if (await authenticate(`Turn off ${bio?.label}`)) turnOff();
    };
    return <PasscodePad header={back} title={{ a: 'Enter your', b: 'passcode.' }} message={message} onComplete={check} footer={bio?.available ? <TextLink label={`Use ${bio.label} Instead`} onPress={withBiometry} /> : null} />;
  }

  const choose = async (code: string): Promise<PadResult> => {
    if (first === null) {
      setFirst(code);
      setMessage(undefined);
      return 'next';
    }
    if (code !== first) {
      setFirst(null);
      setMessage('Those didn’t match. Choose again.');
      return 'wrong';
    }
    await savePasscode(code);
    // Asking once now shows the phone's Face ID permission here, not at the first lock.
    if (bio?.available) await authenticate(`Use ${bio.label} for Ajo`);
    setPrefs({ lock: true });
    notify(`${name} Lock is on`);
    router.back();
    return 'ok';
  };
  return (
    <PasscodePad
      header={back}
      title={first === null ? { a: 'Choose a', b: 'passcode.' } : { a: 'Enter it', b: 'again.' }}
      message={message}
      hint={first === null ? (bio?.available ? `For when ${bio.label} can’t be used.` : 'Six digits to open Ajo.') : undefined}
      onComplete={choose}
    />
  );
}
