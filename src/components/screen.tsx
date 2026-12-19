import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

/** A scrolling screen with the canvas background and a soft fade where content meets bottom chrome. */
export function Screen({ children, header, footer, bottomSpace = 140, fade = true }: { children: ReactNode; header?: ReactNode; footer?: ReactNode; bottomSpace?: number; fade?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top }}>
      {header}
      <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: bottomSpace + insets.bottom, gap: 16 }} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
      {fade && (
        <LinearGradient pointerEvents="none" colors={[colors.canvasClear, colors.canvas, colors.canvas]} locations={[0, 0.6, 1]} style={[styles.fade, { height: 110 + insets.bottom }]} />
      )}
      {footer && <View style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 16) + 8 }}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({ fade: { position: 'absolute', left: 0, right: 0, bottom: 0 } });
