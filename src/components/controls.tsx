import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';
import { radius, springs } from '@/theme/tokens';
import { Icon, Tap, Txt } from './ui';

// ---- Choice group: pills with a gradient indicator that springs between options ----

export function ChoiceGroup<T extends string>({ options, value, onChange, fill = true, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; /** true: equal widths; 'grow': widths follow the labels and share the row; false: hug the labels. */ fill?: boolean | 'grow'; label: string }) {
  const { colors } = useTheme();
  const [boxes, setBoxes] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const ready = useSharedValue(0);
  const box = boxes[value];
  useEffect(() => {
    if (!box) return;
    if (ready.value === 0) {
      x.value = box.x;
      w.value = box.w;
      ready.value = 1;
    } else {
      x.value = withSpring(box.x, springs.state);
      w.value = withSpring(box.w, springs.state);
    }
  }, [box, x, w, ready]);
  const ind = useAnimatedStyle(() => ({ opacity: ready.value, width: w.value, transform: [{ translateX: x.value }] }));
  const onLayout = (v: string) => (e: LayoutChangeEvent) => {
    const { x: lx, width } = e.nativeEvent.layout;
    setBoxes((b) => (b[v]?.x === lx && b[v]?.w === width ? b : { ...b, [v]: { x: lx, w: width } }));
  };
  return (
    <Row scroll={fill === false}>
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 8 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: radius.pill, overflow: 'hidden' }, ind]}>
        <LinearGradient colors={[colors.brandHi, colors.brand]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onLayout={onLayout(o.value)}
            onPress={() => onChange(o.value)}
            style={[{ minHeight: 40, paddingVertical: 6, borderRadius: radius.pill, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 0 : StyleSheet.hairlineWidth * 2, borderColor: colors.hairline }, fill === 'grow' ? { flexGrow: 1, paddingHorizontal: 14 } : fill && { flex: 1 }]}
          >
            <Txt variant="label" color={on ? 'textOnDark' : 'textPrimary'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
    </Row>
  );
}

/** Chips that hug their labels scroll sideways when large text makes them wider than the screen. */
function Row({ scroll, children }: { scroll: boolean; children: ReactNode }) {
  if (!scroll) return <>{children}</>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
      {children}
    </ScrollView>
  );
}

// ---- Segmented tabs (group page: Members / Payout order / Ledger) -----------

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  const [wid, setWid] = useState(0);
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  const seg = wid / options.length;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(i * seg, springs.state);
  }, [i, seg, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View accessibilityRole="tablist" onLayout={(e) => setWid(e.nativeEvent.layout.width - 8)} style={{ flexDirection: 'row', backgroundColor: colors.subtle, borderRadius: radius.pill, padding: 4, minHeight: 48 }}>
      {wid > 0 && (
        <Animated.View style={[{ position: 'absolute', top: 4, left: 4, bottom: 4, width: seg, borderRadius: radius.pill, overflow: 'hidden' }, ind]}>
          <LinearGradient colors={[colors.brandHi, colors.brand]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 8 }}>
          <Txt variant="label" color={o.value === value ? 'textOnDark' : 'textSecondary'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {o.label}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}

// ---- Nav bar ---------------------------------------------------------------

export function NavBar({ title, onBack, right, onSubtle }: { title?: string; onBack?: () => void; right?: ReactNode; /** On a grey screen the back button sits on the canvas colour. */ onSubtle?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
      <View style={{ width: 44 }}>
        {onBack && (
          <Tap accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: onSubtle ? colors.canvas : colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrowLeft" size={22} bg={onSubtle ? 'canvas' : undefined} />
          </Tap>
        )}
      </View>
      <Txt variant="title" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
        {title}
      </Txt>
      <View style={{ width: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

// ---- Bottom sheet: rises on a spring, falls on a quick ease-in ---------------

export function Sheet({ open, onClose, title, children, centerTitle }: { open: boolean; onClose: () => void; title: string; children: ReactNode; centerTitle?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true); // mount during render, before the effect animates in
  const y = useSharedValue(600);
  const scrim = useSharedValue(0);
  useEffect(() => {
    if (open) {
      y.value = withSpring(0, springs.sheetIn);
      scrim.value = withTiming(1, { duration: 250 });
    } else if (mounted) {
      scrim.value = withTiming(0, { duration: 220 });
      y.value = withTiming(600, { duration: 220, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [open, mounted, y, scrim]);
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: scrim.value }));
  if (!mounted) return null;
  return (
    <Modal transparent visible onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, dim]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 8, right: 8, bottom: 8, backgroundColor: colors.canvas, borderRadius: 32, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16 }, panel]}>
        <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: colors.dotInactive, marginBottom: 12 }} />
        <Txt variant={centerTitle ? 'title' : 'heading'} align={centerTitle ? 'center' : undefined} style={{ marginBottom: 12, paddingHorizontal: 4 }}>
          {title}
        </Txt>
        {children}
      </Animated.View>
    </Modal>
  );
}

// ---- Toast with Undo -------------------------------------------------------------

export function Toast({ message, onUndo, onHide, bottom = 24 }: { message: string | null; onUndo?: () => void; onHide: () => void; bottom?: number }) {
  const { colors } = useTheme();
  const y = useSharedValue(120);
  useEffect(() => {
    if (!message) return;
    y.value = withSpring(0, springs.modal);
    const t = setTimeout(() => {
      y.value = withTiming(120, { duration: 220, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(onHide)();
      });
    }, 4000);
    return () => clearTimeout(t);
  }, [message, y, onHide]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  if (!message) return null;
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[{ position: 'absolute', left: 20, right: 20, bottom, backgroundColor: colors.toast, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }, a]}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="check" size={16} color="textOnLime" />
      </View>
      <Txt variant="label" color="textOnDark" style={{ flex: 1 }}>
        {message}
      </Txt>
      {onUndo && (
        <Pressable accessibilityRole="button" onPress={onUndo} hitSlop={10}>
          <Txt variant="label" style={{ color: colors.lime }}>
            Undo
          </Txt>
        </Pressable>
      )}
    </Animated.View>
  );
}
