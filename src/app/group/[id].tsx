import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { NavBar, Segmented } from '@/components/controls';
import { LedgerEntry, MemberRow, PayoutRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Avatar, Button, Card, Divider, Pill, Txt } from '@/components/ui';
import { currentRound, displayRound, groupByDay, holding, ledger, memberById, payoutFor, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, dayHeader, dayMonth, shortDate } from '@/domain/dates';
import { methodLabel } from '@/domain/format';
import type { Group } from '@/domain/types';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';
import { owingLabel, RenderTile } from '@/components/group-bits';

type Tab = 'members' | 'payout' | 'ledger';

export default function GroupPage() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const { group, data, today } = useStore();
  const money = useMoney();
  const [t, setT] = useState<Tab>(tab ?? 'members');
  const g = group(id);
  if (!g) return <Screen><NavBar title="Group not found" onBack={() => router.back()} /></Screen>;

  const r = Math.min(currentRound(g, today), roundCount(g));
  const shown = displayRound(g, data, today);
  const freq = g.schedule.kind === 'weekly' ? 'weekly' : 'monthly';
  const ends = roundInfo(g, roundCount(g)).payoutDate;
  const openMember = (memberId: string) => router.push({ pathname: '/member/[groupId]/[memberId]', params: { groupId: g.id, memberId } });

  return (
    <Screen
      header={<NavBar title={g.name} onBack={() => router.back()} />}
      footer={
        <View style={{ gap: 8 }}>
          {g.sample && <Txt variant="caption" color="textSecondary" align="center">Sample group · view only</Txt>}
          <Button label="Record Payment" disabled={g.sample} onPress={() => router.push({ pathname: '/record', params: { groupId: g.id } })} />
        </View>
      }
    >
      <Card glow radiusSize={28} style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="caption" color="textSecondary">Pot per round</Txt>
          <Txt variant="number40">{money(potSize(g))}</Txt>
          <Txt variant="caption" color="textSecondary">{money(g.amount)} each · {freq}</Txt>
          <View style={{ height: 10 }} />
          <AvatarStack g={g} />
          <Txt variant="caption" color="textSecondary">{g.members.length} members</Txt>
        </View>
        <RenderTile render={g.render} size={96} />
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat label="Round" value={shown === 0 ? 'Not started' : `${shown} of ${roundCount(g)}`} />
        <Stat label={shown === 0 ? 'Starts' : 'Started'} value={dayMonth(roundInfo(g, 1).payoutDate)} />
        <Stat label="Ends" value={dayMonth(ends)} />
      </View>

      <Segmented<Tab> value={t} onChange={setT} options={[{ value: 'members', label: 'Members' }, { value: 'payout', label: 'Payout order' }, { value: 'ledger', label: 'Ledger' }]} />

      <Animated.View key={t} entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)} style={{ gap: 16 }}>
        {t === 'members' && <MembersTab g={g} round={r} onOpen={openMember} />}
        {t === 'payout' && (
          <Card padded={false} style={{ padding: 4 }}>
            {g.order.map((mid, i) => {
              const round = i + 1;
              const info = roundInfo(g, round);
              const m = memberById(g, mid)!;
              const paid = payoutFor(data.payouts, g.id, round);
              const state = paid ? 'done' : round === r && shown > 0 ? 'current' : 'upcoming';
              return (
                <PayoutRow key={mid} round={round} name={m.isYou ? `${m.name} (You)` : m.name} sub={`Round ${round} · ${shortDate(info.payoutDate)}`} state={state} meta={paid ? 'Paid out' : state === 'current' ? countdown(info.payoutDate, today) : money(potSize(g))} last={round === roundCount(g)} onPress={() => openMember(mid)} />
              );
            })}
          </Card>
        )}
        {t === 'ledger' && <LedgerTab g={g} />}
      </Animated.View>
    </Screen>
  );
}

function MembersTab({ g, round, onOpen }: { g: Group; round: number; onOpen: (id: string) => void }) {
  const { data, today } = useStore();
  const money = useMoney();
  const s = roundSummary(g, data.payments, round, today);
  const paid = s.members.filter((m) => m.left === 0);
  return (
    <>
      {s.owing.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt variant="caption" color="textSecondary">Still to pay · round {round}</Txt>
          <Card padded={false} style={{ padding: 4 }}>
            {s.owing.map((o, i) => {
              const l = owingLabel(o, money);
              return (
                <View key={o.member.id}>
                  {i > 0 && <Divider />}
                  <MemberRow name={o.member.name} you={o.member.isYou} sub={l.sub} right={<Pill label={l.pill} tone={l.tone} />} onPress={() => onOpen(o.member.id)} />
                </View>
              );
            })}
          </Card>
        </View>
      )}
      {paid.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt variant="caption" color="textSecondary">Paid · round {round}</Txt>
          <Card padded={false} style={{ padding: 4 }}>
            {paid.map((o, i) => (
              <View key={o.member.id}>
                {i > 0 && <Divider />}
                <MemberRow name={o.member.name} you={o.member.isYou} sub={`Paid ${money(o.paid)} · ${o.lastPaidOn ? shortDate(o.lastPaidOn) : ''}`} onPress={() => onOpen(o.member.id)} />
              </View>
            ))}
          </Card>
        </View>
      )}
    </>
  );
}

function LedgerTab({ g }: { g: Group }) {
  const { data, today } = useStore();
  const money = useMoney();
  const h = holding(data, [g.id]);
  const days = groupByDay(ledger(data, [g.id]));
  return (
    <>
      <Card glow style={{ gap: 4 }}>
        <Txt variant="caption" color="textSecondary">Holding now</Txt>
        <Txt variant="number40" color="textBrand">{money(h.held)}</Txt>
        <Txt variant="caption" color="textSecondary">In {money(h.moneyIn)} · Out {money(h.moneyOut)}</Txt>
      </Card>
      {days.length === 0 && <Txt variant="body" color="textSecondary" align="center" style={{ paddingVertical: 24 }}>Nothing recorded yet. Payments show here as you record them.</Txt>}
      {days.map((d) => (
        <View key={d.date} style={{ gap: 8 }}>
          <Txt variant="caption" color="textSecondary">{dayHeader(d.date, today)}</Txt>
          <Card padded={false} style={{ padding: 4 }}>
            {d.items.map((it, i) => {
              const m = memberById(g, it.memberId);
              return (
                <View key={it.id}>
                  {i > 0 && <Divider />}
                  <LedgerEntry
                    direction={it.kind}
                    title={it.kind === 'in' ? m?.name ?? 'Member' : `Round ${it.round} payout`}
                    sub={it.kind === 'in' ? `Round ${it.round} · ${methodLabel[it.payment.method]}` : `To ${m?.name} · ${methodLabel[it.payout.method]}`}
                    amount={money(it.kind === 'in' ? it.amount : -it.amount, { sign: true })}
                  />
                </View>
              );
            })}
          </Card>
        </View>
      ))}
    </>
  );
}


function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card padded={false} style={{ flex: 1, padding: 12, gap: 2 }} radiusSize={18}>
      <Txt variant="caption" color="textSecondary">{label}</Txt>
      <Txt variant="label">{value}</Txt>
    </Card>
  );
}

function AvatarStack({ g }: { g: Group }) {
  const shown = g.members.slice(0, 4);
  const more = g.members.length - shown.length;
  return (
    <View style={{ flexDirection: 'row' }}>
      {shown.map((m, i) => (
        <View key={m.id} style={{ marginLeft: i ? -8 : 0 }}>
          <Avatar name={m.name} size={36} you={m.isYou} />
        </View>
      ))}
      {more > 0 && (
        <View style={{ marginLeft: -8 }}>
          <MoreBubble n={more} />
        </View>
      )}
    </View>
  );
}

function MoreBubble({ n }: { n: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand }}>
      <Txt variant="caption" color="textOnDark">+{n}</Txt>
    </View>
  );
}
