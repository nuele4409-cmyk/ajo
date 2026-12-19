import { useEffect, useEffectEvent, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Headline } from '@/components/headline';
import { PasscodePad, TextLink, type PadResult } from '@/components/passcode-pad';
import { Button, Icon, Txt } from '@/components/ui';
import { authenticate, useBiometry } from '@/lib/biometry';
import { checkPasscode, hasPasscode } from '@/lib/passcode';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

/** Away this long, and Ajo asks again. Short trips (sending a reminder on WhatsApp) don't lock it. */
const GRACE_MS = 60_000;
const MAX_TRIES = 5;
const WAIT_S = 30;

/** Covers the whole app while Face ID Lock is on and Ajo is locked: at launch, and after a minute away. */
export function LockGate() {
  const { data, setPrefs } = useStore();
  const on = !!data.prefs?.lock;
  const [locked, setLocked] = useState(on);
  const [usePad, setUsePad] = useState(false);
  const [tries, setTries] = useState(0);
  const [wait, setWait] = useState(0); // seconds before the next try
  const bio = useBiometry();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const unlock = () => {
    setLocked(false);
    setUsePad(false);
    setTries(0);
  };

  const askBiometry = async () => {
    if (!bio?.available) return setUsePad(true);
    if (await authenticate()) unlock();
    else setUsePad(true);
  };

  // Lock again after a minute away.
  useEffect(() => {
    if (!on) return;
    let away = 0;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') away = Date.now();
      else if (s === 'active') {
        if (away && Date.now() - away >= GRACE_MS) {
          setUsePad(false);
          setLocked(true);
        }
        away = 0;
      }
    });
    return () => sub.remove();
  }, [on]);

  // A lock saved without a passcode (say, data copied from another phone) would never open: turn it off.
  const dropStaleLock = useEffectEvent(() => setPrefs({ lock: false }));
  useEffect(() => {
    if (!on) return;
    hasPasscode().then((has) => {
      if (!has) {
        dropStaleLock();
        setLocked(false);
      }
    });
  }, [on]);

  // Ask for Face ID as soon as the lock shows; cancelling it brings up the passcode.
  useEffect(() => {
    if (!locked || !on || !bio?.available) return;
    let live = true;
    authenticate().then((ok) => {
      if (!live) return;
      if (ok) {
        setLocked(false);
        setTries(0);
      } else setUsePad(true);
    });
    return () => {
      live = false;
    };
  }, [locked, on, bio?.available]);

  // After too many wrong tries, count down before the next.
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!on || !locked) return null;

  const tryCode = async (code: string): Promise<PadResult> => {
    if (await checkPasscode(code)) {
      unlock();
      return 'ok';
    }
    const n = tries + 1;
    if (n >= MAX_TRIES) {
      setTries(0);
      setWait(WAIT_S);
    } else setTries(n);
    return 'wrong';
  };

  const message = wait ? `Too many tries. Wait ${wait} ${wait === 1 ? 'second' : 'seconds'}.` : tries ? `Wrong passcode. ${MAX_TRIES - tries} ${MAX_TRIES - tries === 1 ? 'try' : 'tries'} left.` : undefined;

  return (
    <Animated.View exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas, zIndex: 100 }]} accessibilityViewIsModal>
      {usePad || (bio && !bio.available) ? (
        <PasscodePad
          title={{ a: 'Enter your', b: 'passcode.' }}
          message={message}
          disabled={wait > 0}
          onComplete={tryCode}
          footer={bio?.available ? <TextLink label={`Use ${bio.label} Instead`} onPress={askBiometry} /> : null}
        />
      ) : (
        <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 8, paddingHorizontal: 20 }}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 }}>
            <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="lock" size={32} color="textBrand" bg="brandTint" />
            </View>
            <View style={{ marginTop: 16, alignItems: 'center' }}>
              <Headline a="Ajo is" b="locked." center />
            </View>
            <Txt variant="body" color="textSecondary" align="center" style={{ marginTop: 16 }}>
              Use {bio?.label ?? 'Face ID'} to see your groups and ledger.
            </Txt>
          </View>
          <View style={{ gap: 10, marginTop: 24 }}>
            <Button label={`Unlock with ${bio?.label ?? 'Face ID'}`} onPress={askBiometry} testID="unlock" />
            <TextLink label="Use Passcode" onPress={() => setUsePad(true)} />
          </View>
        </View>
      )}
    </Animated.View>
  );
}
