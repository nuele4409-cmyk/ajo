import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

/**
 * A scrolling screen with a soft fade where content meets bottom chrome (the floating tab bar or a
 * footer button). The fade is fully solid from the bottom up past the top of that chrome, so nothing
 * scrolling underneath can peek out around its rounded corners.
 * `page` uses the soft grey page colour so white cards lift off it (Home).
 */
export function Screen({ children, header, footer, bottomSpace = 140, fade = true, page = false }: { children: ReactNode; header?: ReactNode; footer?: ReactNode; bottomSpace?: number; fade?: boolean; page?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bg = page ? colors.page : colors.canvas;
  const clear = page ? colors.pageClear : colors.canvasClear;
  // Chrome tops out about 72pt above the bottom inset (66pt tab bar or 56pt button plus their offsets).
  // Behind a footer button the fade is solid past the button's top. Behind the glass tab bar it stays
  // solid only below the bar's middle, so content shows through the frosted glass as it scrolls under.
  const solid = Math.max(insets.bottom, 16) + (footer ? 76 : 30);
  const height = solid + (footer ? 36 : 80);
  const ease = footer ? 36 : 80;
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top }}>
      {header}
      <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: bottomSpace + insets.bottom, gap: 16 }} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
      {fade && <LinearGradient pointerEvents="none" colors={[clear, bg, bg]} locations={[0, ease / height, 1]} style={[styles.fade, { height }]} />}
      {footer && <View style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 16) + 8 }}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({ fade: { position: 'absolute', left: 0, right: 0, bottom: 0 } });
