import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { Icon } from '@/components/ui';
import { springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

export const ORDER_ROW = 64;

type Positions = Record<string, number>;
const toPositions = (ids: string[]): Positions => Object.fromEntries(ids.map((id, i) => [id, i]));

/**
 * Hold a row and drag it up or down. The row follows the finger 1:1; the others
 * spring out of its way; on release it springs into its slot.
 */
export function OrderList({ ids, onReorder, renderRow }: { ids: string[]; onReorder: (ids: string[]) => void; renderRow: (id: string, index: number) => ReactNode }) {
  const positions = useSharedValue<Positions>(toPositions(ids));
  const key = ids.join('|');
  useEffect(() => {
    positions.set(toPositions(key.split('|')));
  }, [key, positions]);

  const drop = (p: Positions) => {
    const next = Object.keys(p).sort((a, b) => p[a] - p[b]);
    if (next.join('|') !== key) onReorder(next);
  };
  const move = (id: string, by: number) => {
    const i = ids.indexOf(id);
    const j = i + by;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    onReorder(next);
  };

  return (
    <View style={{ height: ids.length * ORDER_ROW }}>
      {ids.map((id, i) => (
        <DragRow key={id} id={id} index={i} count={ids.length} positions={positions} onDrop={drop} onMove={(by) => move(id, by)}>
          {renderRow(id, i)}
        </DragRow>
      ))}
    </View>
  );
}

function DragRow({ id, index, count, positions, onDrop, onMove, children }: { id: string; index: number; count: number; positions: SharedValue<Positions>; onDrop: (p: Positions) => void; onMove: (by: number) => void; children: ReactNode }) {
  const { colors } = useTheme();
  const top = useSharedValue(index * ORDER_ROW);
  const start = useSharedValue(0);
  const lifted = useSharedValue(0);

  // Follow the slot this row is given while another row is dragged.
  useAnimatedReaction(
    () => positions.value[id],
    (slot, prev) => {
      if (slot !== undefined && slot !== prev && lifted.value === 0) top.set(withSpring(slot * ORDER_ROW, springs.state));
    },
  );

  const pan = usePanGesture({
    activateAfterLongPress: 220,
    onActivate: () => {
      'worklet';
      start.set(top.value);
      lifted.set(withSpring(1, springs.press));
    },
    onUpdate: (e) => {
      'worklet';
      top.set(start.value + e.translationY);
      const to = Math.max(0, Math.min(count - 1, Math.round(top.value / ORDER_ROW)));
      const from = positions.value[id];
      if (to !== from) {
        const next: Positions = { ...positions.value };
        for (const k in next) if (next[k] === to) next[k] = from;
        next[id] = to;
        positions.set(next);
      }
    },
    onFinalize: () => {
      'worklet';
      if (lifted.value === 0) return;
      lifted.set(withSpring(0, springs.state));
      top.set(withSpring(positions.value[id] * ORDER_ROW, springs.state));
      runOnJS(onDrop)(positions.value);
    },
  });

  const style = useAnimatedStyle(() => ({
    top: top.value,
    zIndex: lifted.value > 0 ? 10 : 0,
    transform: [{ scale: 1 + lifted.value * 0.02 }],
    shadowOpacity: lifted.value * 0.16,
    backgroundColor: lifted.value > 0.01 ? colors.card : 'transparent',
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        accessibilityHint="Swipe up or down to move this person earlier or later."
        accessibilityActions={[{ name: 'increment', label: 'Move later' }, { name: 'decrement', label: 'Move earlier' }]}
        onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={[{ position: 'absolute', left: 0, right: 0, height: ORDER_ROW, borderRadius: 16, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }, style]}
      >
        <View style={{ flex: 1 }}>{children}</View>
        <View style={{ paddingHorizontal: 8 }}>
          <Icon name="grip" size={20} color="textTertiary" />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
