import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { ChoiceGroup } from '@/components/controls';
import { EmptyState } from '@/components/group-bits';
import { LedgerEntry } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Amount, Card, HeroCard, Divider, Icon, Tap, Txt } from '@/components/ui';
import { groupByDay, holding, ledger, memberById } from '@/domain/ajo';
import { dayHeader } from '@/domain/dates';
import { CANCEL_REASON } from '@/domain/entries';
import { methodLabel, shortName, share } from '@/domain/format';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

type Filter = 'all' | 'in' | 'out';

export default function Ledger() {
  const { data, today, group } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const [f, setF] = useState<Filter>('all');
  const h = holding(data);
  const items = ledger(data, undefined, { cancelled: true }).filter((i) => f === 'all' || i.kind === f);
  const days = groupByDay(items);
  const live = data.groups.filter((g) => holding(data, [g.id]).held > 0);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <Txt variant="largeTitle">Ledger</Txt>
        {data.payments.length + data.payouts.length > 0 && (
          <Tap accessibilityRole="button" accessibilityLabel="Export Ledger" onPress={() => router.push('/export')} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="download" size={22} />
          </Tap>
        )}
      </View>
      {data.payments.length + data.payouts.length === 0 ? (
        <EmptyState render="receipt" title="Nothing recorded yet" body="Payments and payouts you record show up here, newest first." />
      ) : (
        <>
          <HeroCard radiusSize={24} style={{ gap: 4 }}>
            <Txt variant="caption" color="heroTextSecondary">Holding across {live.length} {live.length === 1 ? 'group' : 'groups'}</Txt>
            <Amount value={money(h.held)} variant="serifNumber40" color="heroText" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} />
            <Txt variant="caption" color="heroTextSecondary">{live.map((g) => `${shortName(g.name)} ${money(holding(data, [g.id]).held)}`).join(' · ')}</Txt>
          </HeroCard>
          <ChoiceGroup<Filter> label="Show" value={f} onChange={setF} fill={false} options={[{ value: 'all', label: 'All Groups' }, { value: 'in', label: 'Money In' }, { value: 'out', label: 'Payouts' }]} />
        </>
      )}
      {days.slice(0, 20).map((d) => (
        <Animated.View key={d.date} layout={LinearTransition.springify().stiffness(439).damping(42)} style={{ gap: 8 }}>
          <Txt variant="caption" color="textSecondary">{dayHeader(d.date, today)}</Txt>
          <Card padded={false} style={{ padding: 4 }}>
            {d.items.map((it, i) => {
              const g = group(it.groupId)!;
              const m = memberById(g, it.memberId);
              return (
                <View key={it.id}>
                  {i > 0 && <Divider />}
                  <LedgerEntry
                    onPress={() => router.push({ pathname: '/entry', params: { id: it.id } })}
                    direction={it.kind}
                    struck={!!it.cancelled}
                    title={m?.name ?? 'Member'}
                    sub={`${shortName(g.name)} · ${it.cancelled ? CANCEL_REASON[it.cancelled.reason] : it.kind === 'in' ? `${methodLabel[it.payment.method]}${share(it.amount, g.amount)}` : `Round ${it.round} payout`}`}
                    amount={money(it.kind === 'in' ? it.amount : -it.amount, { sign: true })}
                  />
                </View>
              );
            })}
          </Card>
        </Animated.View>
      ))}
    </Screen>
  );
}
