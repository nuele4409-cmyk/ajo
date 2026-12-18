import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';

import { Sheet } from '@/components/controls';
import { EmptyState, RenderTile, owingLabel } from '@/components/group-bits';
import { MemberRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Avatar, Button, Card, Divider, Icon, Pill, SectionHeader, TickBar, Tap, Txt } from '@/components/ui';
import { currentRound, displayRound, isFinished, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, shortDate } from '@/domain/dates';
import type { Group } from '@/domain/types';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
}

export default function Home() {
  const { data, today, organiserName } = useStore();
  const money = useMoney();
  const active = data.groups.filter((g) => !isFinished(g, today));
  const [groupId, setGroupId] = useState(active.find((g) => !g.sample)?.id ?? active[0]?.id);
  const [picking, setPicking] = useState(false);
  const g = data.groups.find((x) => x.id === groupId) ?? active[0];
  const name = organiserName ?? 'Organiser';

  const view = (() => {
    if (!g) return null;
    const r = Math.min(currentRound(g, today), roundCount(g));
    return { r, info: roundInfo(g, r), sum: roundSummary(g, data.payments, r, today), shown: displayRound(g, data, today) };
  })();

  const header = (count: number, onBell: () => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 }}>
      <Avatar name={name} size={44} you />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="caption" color="textSecondary">{greeting()}</Txt>
        <Txt variant="title">{name}</Txt>
      </View>
      <Bell count={count} onPress={onBell} />
    </View>
  );

  if (!g || !view) {
    return (
      <Screen>
        {header(0, () => router.push('/groups'))}
        <EmptyState
          render="pot"
          title={organiserName ? `Welcome, ${organiserName.split(' ')[0]}` : 'Welcome'}
          body="Set up your first group. You’ll see who has paid and who collects next, right here."
          action="Create Group"
          onAction={() => router.push('/new-group')}
        />
      </Screen>
    );
  }
  const { info, sum, shown } = view;
  const pct = sum.collected / sum.target;
  const lateCount = sum.owing.filter((o) => o.daysLate > 0).length;

  const remind = () => {
    const lines = sum.owing.map((o) => `• ${o.member.name}: ${money(o.left)}${o.daysLate ? ` (${o.daysLate} days late)` : ''}`);
    Share.share({ message: `${g.name}: round ${view.r} reminder\n${lines.join('\n')}\nPlease pay by ${shortDate(info.dueDate)}. Thank you!` });
  };

  return (
    <Screen>
      {header(lateCount, () => router.push({ pathname: '/group/[id]', params: { id: g.id, tab: 'members' } }))}

      <Card glow radiusSize={28} style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Tap accessibilityRole="button" accessibilityLabel={`Switch group, ${g.name}`} onPress={() => setPicking(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Txt variant="label">{g.name}</Txt>
            <Icon name="chevronDown" size={16} />
          </Tap>
          <Pill label={shown === 0 ? `Starts ${shortDate(roundInfo(g, 1).dueDate)}` : `Round ${shown} of ${roundCount(g)}`} />
        </View>
        <View style={{ height: 8 }} />
        <Txt variant="caption" color="textSecondary">Collected this round</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Txt variant="number40" color="textBrand">{money(sum.collected)}</Txt>
          <Txt variant="body" color="textSecondary">of {money(potSize(g))}</Txt>
        </View>
        <View style={{ height: 6 }} />
        <TickBar total={30} filled={Math.round(pct * 30)} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="caption" color="textSecondary">{sum.paidInFull} of {roundCount(g)} paid in full</Txt>
          {sum.owing.length > 0 && <Txt variant="caption" color="lateText">{sum.owing.length} still owing</Txt>}
        </View>
        <View style={{ height: 10 }} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Record Payment" size="small" flex disabled={g.sample} onPress={() => router.push({ pathname: '/record', params: { groupId: g.id } })} />
          <Button label="Send Reminder" kind="soft" size="small" flex disabled={sum.owing.length === 0} onPress={remind} />
        </View>
      </Card>

      {info.recipient && (
        <Card padded={false} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <RenderTile render={g.render} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="caption" color="textSecondary">Next payout · {shortDate(info.payoutDate)}</Txt>
            <Txt variant="title">{info.recipient.isYou ? 'You' : info.recipient.name}</Txt>
            <Txt variant="caption" color="textBrand">Collects {money(potSize(g))}</Txt>
          </View>
          <Pill label={countdown(info.payoutDate, today)} tone="lime" />
        </Card>
      )}

      {sum.owing.length > 0 && (
        <>
          <SectionHeader title="Still to pay" action="View all" onAction={() => router.push({ pathname: '/group/[id]', params: { id: g.id, tab: 'members' } })} />
          <Card padded={false} style={{ padding: 4 }}>
            {sum.owing.slice(0, 3).map((o, i) => {
              const l = owingLabel(o, money);
              return (
                <View key={o.member.id}>
                  {i > 0 && <Divider />}
                  <MemberRow name={o.member.name} you={o.member.isYou} sub={l.sub} right={<Pill label={l.pill} tone={l.tone} />} onPress={() => router.push({ pathname: '/member/[groupId]/[memberId]', params: { groupId: g.id, memberId: o.member.id } })} />
                </View>
              );
            })}
          </Card>
        </>
      )}

      <SectionHeader title="Your groups" action="See all" onAction={() => router.navigate('/groups')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} style={{ marginHorizontal: -20 }} contentInset={{ left: 20, right: 20 }} contentOffset={{ x: -20, y: 0 }}>
        <View style={{ width: 8 }} />
        {data.groups.map((x) => <GroupTile key={x.id} g={x} />)}
        <View style={{ width: 8 }} />
      </ScrollView>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Show group">
        {active.map((x) => (
          <Pressable key={x.id} accessibilityRole="button" onPress={() => { setGroupId(x.id); setPicking(false); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, gap: 12 }}>
            <Txt variant="label" style={{ flex: 1 }}>{x.name}{x.sample ? '  ·  sample' : ''}</Txt>
            {x.id === g.id && <Icon name="check" size={20} color="textBrand" />}
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

function Bell({ count, onPress }: { count: number; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Tap accessibilityRole="button" accessibilityLabel={count ? `${count} late payments` : 'No late payments'} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="bell" size={22} />
      {count > 0 && (
        <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.canvas, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Txt variant="micro" color="textOnDark">{count}</Txt>
        </View>
      )}
    </Tap>
  );
}

function GroupTile({ g }: { g: Group }) {
  const { data, today } = useStore();
  const r = Math.min(currentRound(g, today), roundCount(g));
  const s = roundSummary(g, data.payments, r, today);
  const pct = Math.round((s.collected / s.target) * 100);
  const freq = g.schedule.kind === 'weekly' ? 'Weekly' : 'Monthly';
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${g.name}, ${pct}% collected`} onPress={() => router.push({ pathname: '/group/[id]', params: { id: g.id } })}>
      <Card padded={false} style={{ width: 169, padding: 16, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <RenderTile render={g.render} size={52} />
          <Pill label={freq} />
        </View>
        <View style={{ height: 6 }} />
        <Txt variant="number28">{pct}%</Txt>
        <Txt variant="label" numberOfLines={1}>{g.name.replace(/ Ajo$/, '')}</Txt>
        <View style={{ height: 4 }} />
        <TickBar total={16} filled={Math.round((pct / 100) * 16)} tickWidth={4} height={18} gap={4} color={g.accent === 'coral' ? 'coral' : g.accent === 'lime' ? 'lime' : 'brand'} />
      </Card>
    </Tap>
  );
}
