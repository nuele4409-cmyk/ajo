import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { ChoiceGroup } from '@/components/controls';
import { EmptyState } from '@/components/group-bits';
import { Screen } from '@/components/screen';
import { Card, Icon, Pill, Tap, TickBar, Txt } from '@/components/ui';
import { currentRound, displayRound, isFinished, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, daysBetween, dayMonth, shortDate } from '@/domain/dates';
import type { Group } from '@/domain/types';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

type Filter = 'active' | 'finished';
const TICKS = 24;

export default function Groups() {
  const { data, today } = useStore();
  const { colors } = useTheme();
  const [f, setF] = useState<Filter>('active');
  const active = data.groups.filter((g) => !isFinished(g, today));
  const finished = data.groups.filter((g) => isFinished(g, today));
  const shown = f === 'active' ? active : finished;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <Txt variant="largeTitle" style={{ flex: 1 }}>Groups</Txt>
        <Tap accessibilityRole="button" accessibilityLabel="New group" onPress={() => router.push('/new-group')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={20} />
        </Tap>
      </View>
      {data.groups.length === 0 ? (
        <EmptyState render="cards" title="No groups yet" body="Create your first ajo to track contributions and payouts in one place." action="Create Group" onAction={() => router.push('/new-group')} />
      ) : (
        <ChoiceGroup<Filter> label="Show" value={f} onChange={setF} fill={false} options={[{ value: 'active', label: `Active · ${active.length}` }, { value: 'finished', label: `Finished · ${finished.length}` }]} />
      )}
      {data.groups.length > 0 && shown.length === 0 && (
        <Animated.View entering={FadeIn.duration(200)}>
          <Txt variant="body" color="textSecondary" align="center" style={{ paddingVertical: 32 }}>
            {f === 'finished' ? 'Groups that have paid out every round show up here.' : 'No active groups. Tap + to start one.'}
          </Txt>
        </Animated.View>
      )}
      {shown.map((g) => (
        <Animated.View key={g.id} layout={LinearTransition.springify().stiffness(439).damping(42)} entering={FadeIn.duration(200)}>
          <GroupCard g={g} />
        </Animated.View>
      ))}
    </Screen>
  );
}

function GroupCard({ g }: { g: Group }) {
  const { data, today } = useStore();
  const money = useMoney();
  const total = roundCount(g);
  const r = Math.min(currentRound(g, today), total);
  const s = roundSummary(g, data.payments, r, today);
  const round = displayRound(g, data, today);
  const done = isFinished(g, today);
  const started = round > 0;
  const pct = started && !done ? s.collected / s.target : done ? 1 : 0;
  const info = roundInfo(g, started ? r : 1);
  const who = info.recipient ? (info.recipient.isYou ? 'You' : info.recipient.name) : '';
  const when = daysBetween(today, info.payoutDate) <= 1 ? countdown(info.payoutDate, today) : shortDate(info.payoutDate);
  const next = done ? `Last payout · ${shortDate(roundInfo(g, total).payoutDate)}` : `${started ? 'Next payout' : 'First payout'} · ${who} · ${when}`;
  const tick = g.accent === 'coral' ? 'coral' : g.accent === 'lime' ? 'lime' : 'brand';
  return (
    <Tap accessibilityRole="button" accessibilityLabel={g.name} onPress={() => router.push({ pathname: '/group/[id]', params: { id: g.id } })} scaleTo={0.98}>
      <Card radiusSize={28} padded={false} style={{ paddingHorizontal: 21, paddingVertical: 19, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title" numberOfLines={1}>{g.name}</Txt>
            <Txt variant="caption" color="textSecondary">{money(potSize(g))} pot · {g.schedule.kind === 'weekly' ? 'weekly' : 'monthly'}</Txt>
          </View>
          <Pill label={done ? 'Finished' : started ? `Round ${round} of ${total}` : `Starts ${dayMonth(roundInfo(g, 1).payoutDate)}`} tone={done ? 'brand' : 'neutral'} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <TickBar total={TICKS} filled={Math.round(pct * TICKS)} color={tick} />
          <Txt variant="label" color={tick === 'brand' && pct > 0 ? 'textBrand' : 'textPrimary'}>{Math.round(pct * 100)}%</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="calendar" size={16} color="textSecondary" />
          <Txt variant="caption" color="textSecondary" numberOfLines={2} style={{ flex: 1 }}>{next}</Txt>
        </View>
      </Card>
    </Tap>
  );
}
