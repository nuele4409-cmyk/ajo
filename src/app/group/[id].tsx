import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { ChoiceGroup, NavBar, Segmented } from '@/components/controls';
import { LedgerEntry, MemberRow, PayoutRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Amount, Avatar, Button, Card, Divider, HeroCard, Icon, SectionHeader, Tap, Txt } from '@/components/ui';
import { currentRound, displayRound, groupByDay, holding, ledger, memberById, payoutFor, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { countdown, dayHeader, dayMonth, relativeDay, shortDate } from '@/domain/dates';
import { CANCEL_REASON } from '@/domain/entries';
import { methodLabel, share } from '@/domain/format';
import type { Group } from '@/domain/types';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';
import { OwingPill, owingLabel } from '@/components/group-bits';
import { renders } from '@/components/renders';

type Tab = 'members' | 'payout' | 'ledger';
type Show = 'all' | 'paid' | 'owing';
type Flow = 'all' | 'in' | 'out';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function GroupPage() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const { group, data, today } = useStore();
  const { colors } = useTheme();
  const money = useMoney();
  const [t, setT] = useState<Tab>(tab ?? 'members');
  const [show, setShow] = useState<Show>('all');
  const g = group(id);
  // A deleted group's page is already sliding away: show the empty canvas, not an error.
  if (!g) return <Screen header={<NavBar onBack={() => router.back()} />}>{null}</Screen>;

  const r = Math.min(currentRound(g, today), roundCount(g));
  const shown = displayRound(g, data, today);
  const freq = g.schedule.kind === 'weekly' ? `every ${WEEKDAYS[g.schedule.weekday]}` : 'monthly';
  const sum = roundSummary(g, data.payments, r, today);
  const remind = () => router.push({ pathname: '/remind', params: { groupId: g.id } });
  const reminding = t === 'members' && shown > 0 && sum.owing.length > 0;
  const ends = roundInfo(g, roundCount(g)).payoutDate;
  const openMember = (memberId: string) => router.push({ pathname: '/member/[groupId]/[memberId]', params: { groupId: g.id, memberId } });

  return (
    <Screen
      header={
        <NavBar
          title={g.name}
          onBack={() => router.back()}
          right={
            <Tap accessibilityRole="button" accessibilityLabel="Group settings" onPress={() => router.push({ pathname: '/group-settings/[id]', params: { id: g.id } })} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="more" size={22} />
            </Tap>
          }
        />
      }
      footer={
        <View style={{ gap: 8 }}>
          {g.sample && <Txt variant="caption" color="textSecondary" align="center">Sample group · view only</Txt>}
          {g.endedAfterRound !== undefined ? (
            <Button label="Settle Up" onPress={() => router.push({ pathname: '/group-settings/[id]/settle', params: { id: g.id } })} />
          ) : reminding ? (
            <Button label={`Remind ${sum.owing.length} ${sum.owing.length === 1 ? 'Member' : 'Members'}`} disabled={g.sample} onPress={remind} />
          ) : (
            <Button label="Record Payment" disabled={g.sample} onPress={() => router.push({ pathname: '/record', params: { groupId: g.id } })} />
          )}
        </View>
      }
    >
      <HeroCard>
        <Image source={renders[g.render]} style={{ position: 'absolute', right: -19, top: -25, width: 176, height: 176 }} contentFit="contain" accessibilityIgnoresInvertColors />
        <View style={{ gap: 4 }}>
          <Txt variant="caption" color="heroTextSecondary">Pot per round</Txt>
          <Amount value={money(potSize(g))} variant="serifNumber40" color="heroText" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ maxWidth: '62%' }} />
          <Txt variant="caption" color="heroTextSecondary">{money(g.amount)} each · {freq}</Txt>
          <View style={{ height: 10 }} />
          <AvatarStack g={g} round={r} />
          <Txt variant="caption" color="heroTextSecondary">{g.members.length} members</Txt>
        </View>
      </HeroCard>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat label="Round" value={shown === 0 ? 'Not started' : `${shown} of ${roundCount(g)}`} />
        <Stat label={shown === 0 ? 'Starts' : 'Started'} value={dayMonth(roundInfo(g, 1).payoutDate)} />
        <Stat label="Ends" value={dayMonth(ends)} />
      </View>

      <Segmented<Tab> value={t} onChange={setT} options={[{ value: 'members', label: 'Members' }, { value: 'payout', label: 'Payout order' }, { value: 'ledger', label: 'Ledger' }]} />

      <Animated.View key={t} entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)} style={{ gap: 16 }}>
        {t === 'members' && <MembersTab g={g} round={r} show={show} onShow={setShow} onOpen={openMember} />}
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

function MembersTab({ g, round, show, onShow, onOpen }: { g: Group; round: number; show: Show; onShow: (s: Show) => void; onOpen: (id: string) => void }) {
  const { data, today } = useStore();
  const money = useMoney();
  const s = roundSummary(g, data.payments, round, today);
  const paid = s.members.filter((m) => m.left === 0);
  return (
    <>
      <ChoiceGroup<Show> label="Show" value={show} onChange={onShow} fill={false} options={[{ value: 'all', label: `All · ${g.members.length}` }, { value: 'paid', label: `Paid · ${paid.length}` }, { value: 'owing', label: `Owing · ${s.owing.length}` }]} />
      {show !== 'paid' && s.owing.length > 0 && (
        <View style={{ gap: 12 }}>
          <SectionHeader title={`Still owing · ${s.owing.length}`} action={show === 'all' ? 'View all' : undefined} onAction={() => onShow('owing')} />
          <Card padded={false} style={{ padding: 4 }}>
            {s.owing.map((o, i) => {
              const l = owingLabel(o, money);
              return (
                <View key={o.member.id}>
                  {i > 0 && <Divider />}
                  <MemberRow name={o.member.name} you={o.member.isYou} sub={l.sub} right={<OwingPill g={g} o={o} money={money} />} onPress={() => onOpen(o.member.id)} />
                </View>
              );
            })}
          </Card>
        </View>
      )}
      {show !== 'owing' && paid.length > 0 && (
        <View style={{ gap: 12 }}>
          <SectionHeader title={`Paid in full · ${paid.length}`} action={show === 'all' ? 'View all' : undefined} onAction={() => onShow('paid')} />
          <Card padded={false} style={{ padding: 4 }}>
            {paid.map((o, i) => {
              const last = data.payments.filter((p) => p.groupId === g.id && p.memberId === o.member.id && p.round === round).sort((a, b) => (a.paidOn < b.paidOn ? 1 : -1))[0];
              const when = last ? relativeDay(last.paidOn, today) : '';
              const sub = o.member.isYou ? `You · Organiser${when ? ` · ${when}` : ''}` : last ? `${when} · ${methodLabel[last.method]}` : 'Paid';
              return (
                <View key={o.member.id}>
                  {i > 0 && <Divider />}
                  <MemberRow name={o.member.name} sub={sub} you={o.member.isYou} plainName right={<Txt variant="caption" color="textBrand">Paid</Txt>} onPress={() => onOpen(o.member.id)} />
                </View>
              );
            })}
          </Card>
        </View>
      )}
      {(show === 'owing' ? s.owing.length : show === 'paid' ? paid.length : 1) === 0 && (
        <Txt variant="body" color="textSecondary" align="center" style={{ paddingVertical: 24 }}>{show === 'owing' ? `Everyone has paid round ${round}.` : `No one has paid round ${round} in full yet.`}</Txt>
      )}
    </>
  );
}

function LedgerTab({ g }: { g: Group }) {
  const { data, today } = useStore();
  const money = useMoney();
  const [f, setF] = useState<Flow>('all');
  const h = holding(data, [g.id]);
  const days = groupByDay(ledger(data, [g.id], { cancelled: true }).filter((i) => f === 'all' || i.kind === f));
  return (
    <>
      <HeroCard radiusSize={24} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="caption" color="heroTextSecondary">Holding now</Txt>
          <Amount value={money(h.held)} variant="serifNumber28" color="heroText" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} />
          <Txt variant="caption" color="heroTextSecondary">In {money(h.moneyIn)} · Out {money(h.moneyOut)}</Txt>
        </View>
        {h.moneyIn + h.moneyOut > 0 && <Button label="Export" kind="onHero" size="small" onPress={() => router.push({ pathname: '/export', params: { groupId: g.id } })} />}
      </HeroCard>
      <ChoiceGroup<Flow> label="Show" value={f} onChange={setF} fill={false} options={[{ value: 'all', label: 'All' }, { value: 'in', label: 'Money in' }, { value: 'out', label: 'Payouts' }]} />
      {days.length === 0 && <Txt variant="body" color="textSecondary" align="center" style={{ paddingVertical: 24 }}>{f === 'out' ? 'No payouts yet.' : 'Nothing recorded yet. Payments show here as you record them.'}</Txt>}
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
                    onPress={() => router.push({ pathname: '/entry', params: { id: it.id } })}
                    direction={it.kind}
                    struck={!!it.cancelled}
                    title={m ? (m.isYou ? `${m.name} (You)` : m.name) : 'Member'}
                    sub={it.cancelled ? `Round ${it.round} · ${CANCEL_REASON[it.cancelled.reason]}` : it.kind === 'in' ? `Round ${it.round} · ${methodLabel[it.payment.method]}${share(it.amount, g.amount)}` : `Round ${it.round} payout · ${methodLabel[it.payout.method]}`}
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
      <Txt variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Txt>
    </Card>
  );
}

function AvatarStack({ g, round }: { g: Group; round: number }) {
  const { data, today } = useStore();
  const { colors } = useTheme();
  const owing = roundSummary(g, data.payments, round, today).owing.map((o) => o.member.id);
  const first = [g.members.find((m) => m.isYou)?.id, roundInfo(g, round).recipient?.id, ...owing];
  const ordered = [...g.members].sort((a, b) => rank(first, a.id) - rank(first, b.id));
  const shown = ordered.slice(0, 4);
  const more = g.members.length - shown.length;
  return (
    <View style={{ flexDirection: 'row' }}>
      {shown.map((m, i) => (
        <View key={m.id} style={{ marginLeft: i ? -6 : 0, borderRadius: 17, borderWidth: 2, borderColor: colors.hero }}>
          <Avatar name={m.name} size={30} you={m.isYou} />
        </View>
      ))}
      {more > 0 && (
        <View style={{ marginLeft: -6, borderRadius: 17, borderWidth: 2, borderColor: colors.hero }}>
          <MoreBubble n={more} />
        </View>
      )}
    </View>
  );
}

function rank(first: (string | undefined)[], id: string) {
  const i = first.indexOf(id);
  return i === -1 ? first.length : i;
}

function MoreBubble({ n }: { n: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.heroLime }}>
      <Txt variant="micro" color="textOnHeroLime">+{n}</Txt>
    </View>
  );
}
