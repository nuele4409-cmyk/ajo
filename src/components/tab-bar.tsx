import { BlurView } from 'expo-blur';
import type { Tabs } from 'expo-router';
import { useEffect, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';
import { springs } from '@/theme/tokens';
import type { IconName } from './icons';
import { Icon, Txt } from './ui';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home' },
  groups: { label: 'Groups', icon: 'groups' },
  ledger: { label: 'Ledger', icon: 'ledger' },
  settings: { label: 'Settings', icon: 'settings' },
};

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
type Props = Pick<BarProps, 'state' | 'emitter' | 'navigateToTab'>;

/**
 * Floating frosted-glass tab bar: content scrolls underneath and shows through, blurred. The active tint
 * slides between tabs on the state spring. Android has no live blur here, so it shows the translucent fill.
 */
export function TabBar({ state, emitter, navigateToTab }: Props) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const x = useSharedValue(state.index);
  useEffect(() => {
    x.value = withSpring(state.index, springs.state);
  }, [state.index, x]);
  const W = 76;
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (W + gapOf()) }] }));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom - 6, 10), alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={[styles.bar, { boxShadow: scheme === 'dark' ? SHADOW_DARK : SHADOW_LIGHT }]}>
        <BlurView intensity={90} tint={scheme === 'dark' ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, styles.glass]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glass, { backgroundColor: colors.tabGlass, borderWidth: 1, borderColor: colors.tabBorder }]} />
        <Animated.View style={[styles.ind, { backgroundColor: colors.navTintBg, width: W }, ind]} />
        {state.routes.map((route, i) => {
          const t = TABS[route.name];
          if (!t) return null;
          const focused = state.index === i;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={t.label}
              onPress={() => {
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}
              style={{ width: W, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}
            >
              <Icon name={t.icon} size={22} color={focused ? 'navTint' : 'textSecondary'} bg={focused ? 'navTintSolid' : 'card'} />
              <Txt variant="micro" color={focused ? 'navTint' : 'textSecondary'}>
                {t.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const gapOf = () => {
  'worklet';
  return 8;
};

// One CSS-style shadow on every platform. The old Android elevation shadow drew a grey edge at the bar's corners.
const SHADOW_LIGHT = '0px 10px 28px rgba(13,43,34,0.08)';
const SHADOW_DARK = '0px 10px 28px rgba(0,0,0,0.45)';

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 8, padding: 7, borderRadius: 32 },
  glass: { borderRadius: 32, overflow: 'hidden' },
  ind: { position: 'absolute', top: 7, left: 7, height: 52, borderRadius: 26 },
});
