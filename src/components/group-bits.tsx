import { Image } from 'expo-image';
import { View } from 'react-native';

import type { MemberRound } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import type { Group } from '@/domain/types';
import { useTheme } from '@/theme/theme';
import { renders } from './renders';

export function owingLabel(o: MemberRound, money: (n: number) => string) {
  if (o.state === 'partial') return { sub: `Paid ${money(o.paid)} so far`, pill: `${money(o.left)} left`, tone: 'neutral' as const };
  if (o.state === 'late') return { sub: `${money(o.left)} · due ${shortDate(o.dueDate)}`, pill: `${o.daysLate} ${o.daysLate === 1 ? 'day' : 'days'} late`, tone: 'late' as const };
  return { sub: `${money(o.left)} · due ${shortDate(o.dueDate)}`, pill: 'Not yet', tone: 'neutral' as const };
}

export function RenderTile({ render, size = 56 }: { render: Group['render']; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      <Image source={renders[render]} style={{ width: size * 1.36, height: size * 1.36 }} contentFit="contain" />
    </View>
  );
}

