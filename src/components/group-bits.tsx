import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';

import type { MemberRound } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import type { Group } from '@/domain/types';
import { useTheme } from '@/theme/theme';
import { renders } from './renders';
import { Button, Pill, Tap, Txt } from './ui';

export function owingLabel(o: MemberRound, money: (n: number) => string) {
  if (o.state === 'partial') return { sub: `Paid ${money(o.paid)} so far`, pill: `${money(o.left)} left`, tone: 'neutral' as const };
  if (o.state === 'late') return { sub: `${money(o.left)} · due ${shortDate(o.dueDate)}`, pill: `${o.daysLate} ${o.daysLate === 1 ? 'day' : 'days'} late`, tone: 'late' as const };
  return { sub: `${money(o.left)} · due ${shortDate(o.dueDate)}`, pill: 'Not yet', tone: 'warm' as const };
}

export function RenderTile({ render, size = 56 }: { render: Group['render']; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      <Image source={renders[render]} style={{ width: size * 1.36, height: size * 1.36 }} contentFit="contain" />
    </View>
  );
}


/** First-run / empty screen: a render, a title, one line of help, and an optional action. */
export function EmptyState({ render, title, body, action, onAction }: { render: Group['render']; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingTop: 64, paddingHorizontal: 30 }}>
      <Image source={renders[render]} style={{ width: 200, height: 200 }} contentFit="contain" accessibilityIgnoresInvertColors />
      <Txt variant="heading" align="center" accessibilityRole="header" style={{ marginTop: 14 }}>{title}</Txt>
      <Txt variant="body" color="textSecondary" align="center">{body}</Txt>
      {action && onAction && (
        <View style={{ marginTop: 20, minWidth: 200 }}>
          <Button label={action} size="small" onPress={onAction} />
        </View>
      )}
    </View>
  );
}

/**
 * The status chip on an owing member's row. In a group you can edit, tapping it opens Record Payment
 * for that member; in a sample group it is a plain label.
 */
export function OwingPill({ g, o, money }: { g: Group; o: MemberRound; money: (n: number) => string }) {
  const l = owingLabel(o, money);
  if (g.sample) return <Pill label={l.pill} tone={l.tone} />;
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${l.pill}. Record a payment for ${o.member.name}`} hitSlop={8} onPress={() => router.push({ pathname: '/record', params: { groupId: g.id, memberId: o.member.id } })}>
      <Pill label={l.pill} tone={l.tone} />
    </Tap>
  );
}
