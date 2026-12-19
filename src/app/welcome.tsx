import { router } from 'expo-router';
import { useState } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, runOnJS, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { renders } from '@/components/renders';
import { TextLink } from '@/components/passcode-pad';
import { Button, Icon, Tap, Txt } from '@/components/ui';
import type { IconName } from '@/components/icons';
import { useStore } from '@/store/store';
import { serif, type } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

// Figma spacing: button 56, 10 between buttons, 32 from the body text to the first button.
const BUTTON = 56;
const BUTTON_GAP = 10;
const TEXT_TO_BUTTON = 32;
const LINK = 46; // "Restore from Backup" under the last page's buttons

type Page = { render: keyof typeof renders; icon: IconName; tag: string; title: [string, string, string, string]; body: string };

// Headline as [plain, bold, plain, bold-or-empty] so one word per line carries the weight, as in Figma.
const PAGES: Page[] = [
  { render: 'pot', icon: 'naira', tag: 'Group savings', title: ['Your ', 'ajo', ',\nfinally ', 'sorted.'], body: 'Track every contribution and every payout for your ajo, esusu or thrift group.' },
  { render: 'receipt', icon: 'check', tag: 'Contributions', title: ['Every ', 'naira', ',\naccounted for.', ''], body: 'Mark who paid in a couple of taps, so nobody argues later about who gave what.' },
  { render: 'ring', icon: 'swap', tag: 'Payout order', title: ['Everyone knows\nwhose ', 'turn', ' it is.', ''], body: 'Set the order once or draw it at random. Collection day shows who is next.' },
  { render: 'cards', icon: 'person', tag: 'Organiser mode', title: ['Start your\n', 'first', ' group.', ''], body: 'Your ledger stays on this phone. No accounts, no bank logins.' },
];

export default function Welcome() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { finishOnboarding } = useStore();
  const ref = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const [page, setPage] = useState(0);
  const last = PAGES.length - 1;
  const footBottom = Math.max(insets.bottom, 16) + 8;
  const [pagerH, setPagerH] = useState(0);
  // Figma: a 340pt render on a 390 × 844 frame; scale down on shorter or narrower phones.
  const artSize = Math.min(340, width - 50, (height - insets.top) * 0.4);

  const shown = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      x.value = e.contentOffset.x;
      // Tell React only when the page changes, not on every frame of the swipe.
      const p = Math.max(0, Math.min(last, Math.round(e.contentOffset.x / width)));
      if (p !== shown.value) {
        shown.value = p;
        runOnJS(setPage)(p);
      }
    },
  });
  // The page follows the scroll; buttons and chrome fade with it instead of popping at the halfway point.
  const go = (p: number) => ref.current?.scrollTo({ x: Math.max(0, Math.min(last, p)) * width, animated: true });
  const backFade = useAnimatedStyle(() => ({ opacity: interpolate(x.value / width, [0, 0.6], [0, 1], Extrapolation.CLAMP) }));
  const skipFade = useAnimatedStyle(() => ({ opacity: interpolate(x.value / width, [last - 0.6, last], [1, 0], Extrapolation.CLAMP) }));
  const nextFade = useAnimatedStyle(() => {
    const t = interpolate(x.value / width, [last - 0.9, last - 0.5], [0, 1], Extrapolation.CLAMP);
    return { opacity: 1 - t, transform: [{ translateY: t * 12 }] };
  });
  const endFade = useAnimatedStyle(() => {
    const t = interpolate(x.value / width, [last - 0.5, last - 0.05], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ translateY: (1 - t) * 12 }] };
  });

  const start = (how: 'sample' | 'empty') => {
    finishOnboarding(how);
    if (how === 'sample') router.replace('/');
    else router.replace('/new-group');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top }}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
        <Animated.View style={[{ width: 64 }, backFade]} pointerEvents={page > 0 ? 'auto' : 'none'}>
          <Tap accessibilityRole="button" accessibilityLabel="Back" accessibilityElementsHidden={page === 0} disabled={page === 0} onPress={() => go(page - 1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrowLeft" size={22} />
          </Tap>
        </Animated.View>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 5 }} accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}>
          {PAGES.map((_, i) => (
            <Dot key={i} i={i} x={x} width={width} />
          ))}
        </View>
        <Animated.View style={[{ width: 64, alignItems: 'flex-end' }, skipFade]} pointerEvents={page < last ? 'auto' : 'none'}>
          <Tap accessibilityRole="button" accessibilityLabel="Skip" accessibilityElementsHidden={page === last} disabled={page === last} onPress={() => go(last)} style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.subtle, justifyContent: 'center' }}>
            <Txt variant="caption">Skip</Txt>
          </Tap>
        </Animated.View>
      </View>

      <Animated.ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} style={{ flex: 1 }} onLayout={(e) => setPagerH(e.nativeEvent.layout.height)}>
        {PAGES.map((p, i) => (
          <PageView key={p.tag} page={p} i={i} x={x} width={width} art={i === last ? artSize * 0.88 : artSize} height={pagerH} reserve={footBottom + (i === last ? 2 * BUTTON + BUTTON_GAP + LINK : BUTTON) + TEXT_TO_BUTTON} />
        ))}
      </Animated.ScrollView>

      <Animated.View style={[{ position: 'absolute', left: 20, right: 20, bottom: footBottom }, nextFade]} pointerEvents={page < last ? 'auto' : 'none'} accessibilityElementsHidden={page === last}>
        <Button label="Continue" onPress={() => go(page + 1)} testID="continue" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 20, right: 20, bottom: footBottom, gap: BUTTON_GAP }, endFade]} pointerEvents={page === last ? 'auto' : 'none'} accessibilityElementsHidden={page < last}>
        <Button label="Create a Group" onPress={() => start('empty')} testID="create" />
        <Button label="Explore a Sample Group" kind="soft" onPress={() => start('sample')} />
        <View style={{ alignItems: 'center', marginTop: -4, marginBottom: -8 }}>
          <TextLink label="Restore from Backup" onPress={() => router.push('/restore')} />
        </View>
      </Animated.View>
    </View>
  );
}

function Dot({ i, x, width }: { i: number; x: SharedValue<number>; width: number }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => {
    const d = Math.abs(x.value / width - i);
    const on = interpolate(d, [0, 1], [1, 0], Extrapolation.CLAMP);
    return { width: 6 + on * 14, opacity: 0.35 + on * 0.65 };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.textPrimary }, style]} />;
}

function PageView({ page, i, x, width, art: size, height, reserve }: { page: Page; i: number; x: SharedValue<number>; width: number; art: number; height: number; reserve: number }) {
  const { colors } = useTheme();
  // The render drifts slower than the page and settles with a slight scale: depth without a carousel feel.
  const art = useAnimatedStyle(() => {
    const t = x.value / width - i;
    return { transform: [{ translateX: t * width * 0.3 }, { scale: interpolate(Math.abs(t), [0, 1], [1, 0.86], Extrapolation.CLAMP) }], opacity: interpolate(Math.abs(t), [0, 0.6], [1, 0], Extrapolation.CLAMP) };
  });
  const words = useAnimatedStyle(() => {
    const t = x.value / width - i;
    // Gone before the halfway point, so two pages' words never overlap mid-swipe.
    return { opacity: interpolate(Math.abs(t), [0, 0.4], [1, 0], Extrapolation.CLAMP), transform: [{ translateX: t * 24 }] };
  });
  const [a, b, c, d] = page.title;
  return (
    <View style={{ width, height: height || undefined, paddingHorizontal: 24, paddingBottom: reserve }}>
      <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, art]}>
        <Image source={renders[page.render]} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />
      </Animated.View>
      <Animated.View style={[{ alignItems: 'center' }, words]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 33, marginBottom: 16, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.card }}>
          <Icon name={page.icon} size={14} color="textBrand" />
          <Txt variant="micro">{page.tag}</Txt>
        </View>
        <Txt variant="display" align="center" accessibilityRole="header">
          {a}
          <Txt variant="display" style={ACCENT}>{b}</Txt>
          {c}
          {d ? <Txt variant="display" style={ACCENT}>{d}</Txt> : null}
        </Txt>
        <Txt variant="body" color="textSecondary" align="center" style={{ marginTop: 12 }}>{page.body}</Txt>
      </Animated.View>
    </View>
  );
}

// The emphasised words in the serif italic, a touch larger so its smaller x-height sits level with the sans.
const ACCENT = { fontFamily: serif.italic, fontWeight: 'normal', fontSize: Math.round((type.display.fontSize ?? 36) * 1.14), letterSpacing: -0.6 } as const;
