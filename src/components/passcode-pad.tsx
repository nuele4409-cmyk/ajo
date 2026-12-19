import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Headline } from '@/components/headline';
import { Icon, Tap, Txt } from '@/components/ui';
import { PASSCODE_LENGTH } from '@/lib/passcode';
import { springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

/** What happens after the last digit: keep the dots ('ok'), shake and clear ('wrong'), or clear for the next step ('next'). */
export type PadResult = 'ok' | 'wrong' | 'next';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/** "Enter your / passcode." with six dots and a round-key number pad, as in the Figma Passcode frame. */
export function PasscodePad({ title, message, hint, onComplete, footer, header, disabled }: { title: { a: string; b: string }; /** An error, in red. */ message?: string; /** A quiet line under the dots when there's no error. */ hint?: string; onComplete: (code: string) => Promise<PadResult>; footer?: ReactNode; header?: ReactNode; disabled?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const shake = useSharedValue(0);
  const dotsStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const press = async (k: (typeof KEYS)[number]) => {
    if (busy || disabled || !k) return;
    if (k === 'del') return setCode((c) => c.slice(0, -1));
    const next = (code + k).slice(0, PASSCODE_LENGTH);
    setCode(next);
    if (next.length < PASSCODE_LENGTH) return;
    setBusy(true);
    const r = await onComplete(next);
    setBusy(false);
    if (r === 'ok') return;
    if (r === 'wrong') {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      shake.set(withSequence(withTiming(-12, { duration: 50 }), withTiming(12, { duration: 70 }), withTiming(-8, { duration: 60 }), withTiming(6, { duration: 50 }), withSpring(0, springs.press)));
    }
    setCode('');
  };

  // A hardware keyboard works too (and the web build).
  const onKey = useEffectEvent((key: string) => {
    if (/^\d$/.test(key)) press(key as (typeof KEYS)[number]);
    else if (key === 'Backspace') press('del');
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const h = (e: KeyboardEvent) => onKey(e.key);
    globalThis.addEventListener?.('keydown', h);
    return () => globalThis.removeEventListener?.('keydown', h);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
      {header}
      <View style={{ alignItems: 'center', marginTop: header ? 24 : 40 }}>
        <View style={{ alignItems: 'center' }}>
          <Headline a={title.a} b={title.b} center />
        </View>
        <Animated.View accessible accessibilityLabel={`${code.length} of ${PASSCODE_LENGTH} digits entered`} style={[{ flexDirection: 'row', gap: 16, marginTop: 28, height: 14 }, dotsStyle]}>
          {Array.from({ length: PASSCODE_LENGTH }, (_, i) => (
            <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i < code.length ? colors.brand : colors.tickEmpty }} />
          ))}
        </Animated.View>
        <Txt variant="caption" color={message ? 'lateText' : 'textSecondary'} accessibilityLiveRegion="polite" style={{ height: 18, marginTop: 10 }}>
          {message ?? hint ?? ''}
        </Txt>
      </View>
      <View style={{ alignSelf: 'center', width: 276, flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 16, marginTop: 12, opacity: disabled ? 0.4 : 1 }}>
        {KEYS.map((k, i) =>
          k === '' ? (
            <View key={i} style={{ width: 76, height: 76 }} />
          ) : (
            <Tap
              key={i}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? 'Delete' : k}
              disabled={disabled}
              onPress={() => press(k)}
              haptic
              scaleTo={0.92}
              style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: k === 'del' ? 'transparent' : colors.subtle, alignItems: 'center', justifyContent: 'center' }}
            >
              {k === 'del' ? <Icon name="deleteKey" size={24} /> : <Txt style={{ fontFamily: 'Inter_400Regular', fontSize: 28, lineHeight: 34, color: colors.textPrimary }}>{k}</Txt>}
            </Tap>
          ),
        )}
      </View>
      <View style={{ marginTop: 34, alignItems: 'center' }}>{footer}</View>
    </View>
  );
}

/** A green text link, like "Use Passcode" under the Unlock button. */
export function TextLink({ label, onPress, disabled, testID }: { label: string; onPress: () => void; disabled?: boolean; testID?: string }) {
  return (
    <Tap accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} testID={testID} onPress={onPress} haptic style={{ height: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="button" color="textBrand" style={disabled ? { opacity: 0.55 } : undefined}>{label}</Txt>
    </Tap>
  );
}
