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

/** Floating pill tab bar; the active tint slides between tabs on the state spring. */
export function TabBar({ state, emitter, navigateToTab }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const x = useSharedValue(state.index);
  useEffect(() => {
    x.value = withSpring(state.index, springs.state);
  }, [state.index, x]);
  const W = 76;
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (W + gapOf()) }] }));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom - 6, 10), alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: colors.canvas, borderColor: colors.hairline, shadowColor: '#000' }]}>
        <Animated.View style={[styles.ind, { backgroundColor: colors.brandTint, width: W }, ind]} />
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
              <Icon name={t.icon} size={22} color={focused ? 'textBrand' : 'textSecondary'} bg={focused ? 'brandTint' : 'canvas'} />
              <Txt variant="micro" color={focused ? 'textBrand' : 'textSecondary'}>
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

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 8, padding: 6, borderRadius: 32, borderWidth: StyleSheet.hairlineWidth, shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  ind: { position: 'absolute', top: 6, left: 6, height: 52, borderRadius: 26 },
});
