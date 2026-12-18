import { router } from 'expo-router';
import { View } from 'react-native';

import { EmptyState, RenderTile } from '@/components/group-bits';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, Pill, Tap, TickBar, Txt } from '@/components/ui';
import { currentRound, displayRound, isFinished, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, shortDate } from '@/domain/dates';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Groups() {
  const { data, today } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <Txt variant="display" style={{ flex: 1 }}>Groups</Txt>
        <Tap accessibilityRole="button" accessibilityLabel="New group" onPress={() => router.push('/new-group')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={20} />
        </Tap>
      </View>
      {data.groups.length === 0 && (
        <EmptyState render="cards" title="No groups yet" body="Create your first ajo to track contributions and payouts in one place." action="Create Group" onAction={() => router.push('/new-group')} />
      )}
      {data.groups.map((g) => {
        const r = Math.min(currentRound(g, today), roundCount(g));
        const s = roundSummary(g, data.payments, r, today);
        const shown = displayRound(g, data, today);
        const info = roundInfo(g, r);
        const done = isFinished(g, today);
        return (
          <Tap key={g.id} accessibilityRole="button" accessibilityLabel={g.name} onPress={() => router.push({ pathname: '/group/[id]', params: { id: g.id } })}>
            <Card glow style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <RenderTile render={g.render} size={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="title">{g.name}</Txt>
                  <Txt variant="caption" color="textSecondary">{money(g.amount)} {g.schedule.kind === 'weekly' ? 'weekly' : 'monthly'} · pot {money(potSize(g))}</Txt>
                </View>
                {g.sample ? <Pill label="Sample" /> : done ? <Pill label="Finished" tone="brand" /> : null}
              </View>
              <TickBar total={30} filled={Math.round((s.collected / s.target) * 30)} height={18} color={g.accent === 'coral' ? 'coral' : g.accent === 'lime' ? 'lime' : 'brand'} />
              <View style={{ gap: 2 }}>
                <Txt variant="caption" color="textSecondary" numberOfLines={1}>{shown === 0 ? `Starts ${shortDate(roundInfo(g, 1).dueDate)}` : `Round ${shown} of ${roundCount(g)} · ${money(s.collected)} of ${money(s.target)} in`}</Txt>
                {!done && info.recipient && <Txt variant="caption" color="textBrand" numberOfLines={1}>{info.recipient.isYou ? 'You collect' : `${info.recipient.name.split(' ')[0]} collects`} {countdown(info.payoutDate, today).toLowerCase()} · {shortDate(info.payoutDate)}</Txt>}
              </View>
            </Card>
          </Tap>
        );
      })}
      {data.groups.length > 0 && <Button label="New group" kind="soft" icon="plus" onPress={() => router.push('/new-group')} />}
    </Screen>
  );
}
