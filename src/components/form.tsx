import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, Tap, Txt } from '@/components/ui';
import { addDays, toDate, toISO } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { font, radius, springs, type } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

// ---- Field: label, input surface, and an error line that eases in ---------------

export function Field({ label, error, hint, children }: { label: string; error?: string | null; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt variant="caption" color="textSecondary">{label}</Txt>
      {children}
      {error ? (
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
          <Txt variant="caption" color="lateText" accessibilityLiveRegion="polite">{error}</Txt>
        </Animated.View>
      ) : hint ? (
        <Txt variant="caption" color="textTertiary">{hint}</Txt>
      ) : null}
    </View>
  );
}

type TextFieldProps = {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  error?: boolean;
  prefix?: string;
  keyboardType?: KeyboardTypeOptions;
  onSubmit?: () => void;
  onBlur?: () => void;
  right?: ReactNode;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  returnKeyType?: TextInputProps['returnKeyType'];
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  testID?: string;
  accessibilityLabel?: string;
};

/** A filled input on the subtle surface; the border turns brand on focus and coral on error. */
export function TextField({ value, onChangeText, placeholder, error, prefix, keyboardType, onSubmit, onBlur, right, autoCapitalize = 'words', returnKeyType, inputRef, testID, accessibilityLabel }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const border = error ? colors.late : focused ? colors.textTertiary : 'transparent';
  return (
    <View style={{ minHeight: 52, borderRadius: radius.tile, backgroundColor: error ? colors.lateTint : colors.subtle, borderWidth: 1.5, borderColor: border, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: right ? 6 : 14 }}>
      {prefix && !!value && <Txt variant="body">{prefix}</Txt>}
      <TextInput
        ref={inputRef}
        testID={testID}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmit}
        submitBehavior={onSubmit ? 'submit' : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        selectionColor={colors.brand}
        style={[type.body, { flex: 1, alignSelf: 'stretch', minHeight: 48, color: colors.textPrimary, ...font.regular, outlineWidth: 0, outlineStyle: 'none' } as object]}
      />
      {right}
    </View>
  );
}

/** A tappable row styled like a field, for values picked from a sheet. */
export function PickerField({ value, icon, onPress, accessibilityLabel }: { value: string; icon: 'calendar' | 'chevronDown'; onPress: () => void; accessibilityLabel: string }) {
  const { colors } = useTheme();
  return (
    <Tap accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={{ minHeight: 52, paddingVertical: 8, borderRadius: radius.tile, backgroundColor: colors.subtle, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }}>
      <Txt variant="body" style={{ flex: 1 }}>{value}</Txt>
      <Icon name={icon} size={20} />
    </Tap>
  );
}

// ---- Step bar: segments fill on the state spring --------------------------------

function Segment({ on }: { on: boolean }) {
  const { colors } = useTheme();
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    v.value = withSpring(on ? 1 : 0, springs.state);
  }, [on, v]);
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: v.value }] }));
  return (
    <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.tickEmpty, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.brand, transformOrigin: 'left' }, fillStyle]} />
    </View>
  );
}

export function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="progressbar" accessibilityLabel={`Step ${step} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <Segment key={i} on={i < step} />
      ))}
      <Txt variant="micro" color="textSecondary" style={{ marginLeft: 6 }}>Step {step} of {total}</Txt>
    </View>
  );
}

// ---- Calendar: one month, Monday first ------------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function Calendar({ value, min, onChange }: { value: ISODate; min: ISODate; onChange: (d: ISODate) => void }) {
  const { colors } = useTheme();
  const v = toDate(value);
  const [cursor, setCursor] = useState({ y: v.getUTCFullYear(), m: v.getUTCMonth() });
  const first = toISO(new Date(Date.UTC(cursor.y, cursor.m, 1)));
  const lead = (toDate(first).getUTCDay() + 6) % 7; // Monday-first offset
  const days = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
  const cells: (ISODate | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  const minD = toDate(min);
  const canBack = cursor.y > minD.getUTCFullYear() || (cursor.y === minD.getUTCFullYear() && cursor.m > minD.getUTCMonth());
  const move = (n: number) => setCursor(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }));

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt variant="title" style={{ flex: 1 }}>{MONTHS[cursor.m]} {cursor.y}</Txt>
        <Tap accessibilityRole="button" accessibilityLabel="Previous month" disabled={!canBack} onPress={() => move(-1)} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: canBack ? 1 : 0.3 }}>
          <View style={{ transform: [{ rotate: '180deg' }] }}>
            <Icon name="chevronRight" size={20} />
          </View>
        </Tap>
        <Tap accessibilityRole="button" accessibilityLabel="Next month" onPress={() => move(1)} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevronRight" size={20} />
        </Tap>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <Txt key={i} variant="micro" color="textTertiary" align="center" style={{ flex: 1 }}>{d}</Txt>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={{ flex: 1, height: 44 }} />;
            const off = d < min;
            const on = d === value;
            return (
              <Tap
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: off }}
                accessibilityLabel={d}
                disabled={off}
                onPress={() => onChange(d)}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.brand : 'transparent' }}>
                  <Txt variant="body" color={on ? 'textOnDark' : off ? 'textTertiary' : 'textPrimary'} style={on ? font.semibold : undefined}>
                    {toDate(d).getUTCDate()}
                  </Txt>
                </View>
              </Tap>
            );
          })}
        </View>
      ))}
    </View>
  );
}
