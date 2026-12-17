import { router } from 'expo-router';
import { View } from 'react-native';

import { RenderTile } from '@/components/group-bits';
import { Screen } from '@/components/screen';
import { Button, Card, Pill, Tap, TickBar, Txt } from '@/components/ui';
import { currentRound, displayRound, isFinished, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, shortDate } from '@/domain/dates';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';

export default function Groups() {
  const { data, today } = useStore();
  const money = useMoney();
  return (
    <Screen>
      <Txt variant="display" style={{ marginTop: 8 }}>Groups</Txt>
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
      <Button label="New group" kind="brand" icon="plus" disabled onPress={() => {}} />
      <Txt variant="caption" color="textSecondary" align="center">Creating groups comes in the next build step.</Txt>
    </Screen>
  );
}
