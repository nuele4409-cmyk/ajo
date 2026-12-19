import { router, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { LedgerEntry } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Avatar, Button, Card, Divider, Txt } from '@/components/ui';
import { currentRound, memberById, memberRound, memberStats, paidLateBy, roundCount, roundInfo } from '@/domain/ajo';
import { countdown, relativeDay, shortDate } from '@/domain/dates';
import { CANCEL_REASON } from '@/domain/entries';
import { cap, displayName, firstName, methodLabel } from '@/domain/format';
import { reminderMessage, whatsAppUrl } from '@/domain/remind';
import { useMoney } from '@/store/hooks';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function MemberPage() {
  const { groupId, memberId } = useLocalSearchParams<{ groupId: string; memberId: string }>();
  const { group, data, today, organiserName } = useStore();
  const { colors } = useTheme();
  const money = useMoney();
  const g = group(groupId);
  const m = g && memberById(g, memberId);
  if (!g || !m) return <Screen><NavBar title="Member not found" onBack={() => router.back()} /></Screen>;

  const r = Math.min(currentRound(g, today), roundCount(g));
  const now = memberRound(g, data.payments, m.id, r, today);
  const stats = memberStats(g, data, m.id, today);
  const collects = roundInfo(g, stats.collectsRound);
  const started = stats.roundsSoFar > 0;

  // Status card
  let title: string;
  let sub: string;
  let tone: 'good' | 'late' | 'neutral';
  if (!started) {
    title = 'Nothing due yet';
    sub = `First ${money(g.amount)} due ${shortDate(roundInfo(g, 1).dueDate)}`;
    tone = 'neutral';
  } else if (now.left === 0) {
    title = 'All paid up';
    sub = `Round ${r} paid ${now.lastPaidOn ? relativeDay(now.lastPaidOn, today) : ''}`;
    tone = 'good';
  } else if (now.daysLate > 0) {
    title = `Owes ${money(now.left)}`;
    sub = now.paid > 0 ? `Round ${r} · paid ${money(now.paid)} of ${money(g.amount)}` : `Round ${r} · due ${shortDate(now.dueDate)} · ${now.daysLate} ${now.daysLate === 1 ? 'day' : 'days'} late`;
    tone = 'late';
  } else {
    title = `Owes ${money(now.left)}`;
    sub = `Round ${r} · due ${shortDate(now.dueDate)} · ${countdown(now.dueDate, today).toLowerCase()}`;
    tone = 'neutral';
  }
  const statusBg = tone === 'good' ? colors.brandTint : tone === 'late' ? colors.lateTint : colors.subtle;
  const statusFg = tone === 'good' ? 'textBrand' : tone === 'late' ? 'lateText' : 'textPrimary';

  // History: this member's payments and payout, newest first; plus what's still due this round.
  type Row = { key: string; date: string; title: string; sub: string; amount: string; dir: 'in' | 'out' | 'due'; late?: boolean; struck?: boolean };
  const history: Row[] = [
    ...data.payments.filter((p) => p.groupId === g.id && p.memberId === m.id).map((p) => ({ key: p.id, date: p.paidOn, title: `Round ${p.round}`, sub: `Paid ${relativeDay(p.paidOn, today)} · ${paidLateBy(g, p) ? `${paidLateBy(g, p)} ${paidLateBy(g, p) === 1 ? 'day' : 'days'} late` : methodLabel[p.method]}`, amount: money(p.amount, { sign: true }), dir: 'in' as const })),
    ...data.payouts.filter((p) => p.groupId === g.id && p.memberId === m.id).map((p) => ({ key: p.id, date: p.paidOn, title: `Round ${p.round} payout`, sub: `Collected ${relativeDay(p.paidOn, today)} · ${methodLabel[p.method]}`, amount: money(-p.amount), dir: 'out' as const })),
    ...(data.cancelled ?? []).filter((c) => c.record.groupId === g.id && c.record.memberId === m.id).map((c) => ({ key: c.record.id, date: c.record.paidOn, title: c.kind === 'in' ? `Round ${c.record.round}` : `Round ${c.record.round} payout`, sub: CANCEL_REASON[c.reason], amount: money(c.kind === 'in' ? c.record.amount : -c.record.amount, { sign: c.kind === 'in' }), dir: c.kind, struck: true })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));
  if (started && now.left > 0) history.unshift({ key: 'due', date: now.dueDate, title: `Round ${r}`, sub: `Due ${shortDate(now.dueDate)} · ${now.daysLate ? 'not paid' : countdown(now.dueDate, today).toLowerCase()}`, amount: now.daysLate ? 'Owing' : money(now.left), dir: 'due', late: now.daysLate > 0 });

  const phone = m.phone?.replace(/\s/g, '');
  const reminder = reminderMessage(g, now, today, organiserName);

  return (
    <Screen
      header={<NavBar title={g.name} onBack={() => router.back()} />}
      footer={
        now.left > 0 || !started ? (
          <Button label="Record Payment" disabled={g.sample} onPress={() => router.push({ pathname: '/record', params: { groupId: g.id, memberId: m.id } })} />
        ) : (
          <Button label={`Round ${r} paid`} disabled />
        )
      }
    >
      <View style={{ alignItems: 'center', gap: 6, paddingTop: 8 }}>
        <Avatar name={m.name} size={72} you={m.isYou} />
        <Txt variant="heading" style={{ marginTop: 6 }}>{displayName(m)}</Txt>
        <Txt variant="caption" color="textSecondary">
          {m.phone ? `${m.phone} · ` : ''}
          {stats.payout ? `Collected ${shortDate(stats.payout.paidOn)}` : `Collects ${shortDate(collects.payoutDate)}`}
        </Txt>
      </View>

      {!m.isYou && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button label="Call" kind="soft" size="small" flex disabled={!phone} onPress={() => Linking.openURL(`tel:${phone}`)} />
          <Button label="WhatsApp" kind="soft" size="small" flex disabled={!phone} onPress={() => Linking.openURL(whatsAppUrl(m, now.left > 0 ? reminder : `Hi ${firstName(m)}`))} />
          <Button label="Remind" kind="soft" size="small" flex disabled={now.left === 0 || g.sample} onPress={() => router.push({ pathname: '/remind', params: { groupId: g.id, memberId: m.id } })} />
        </View>
      )}

      <View style={{ backgroundColor: statusBg, borderRadius: 20, padding: 16, gap: 2 }}>
        <Txt variant="status" color={statusFg}>{title}</Txt>
        <Txt variant="caption" color={tone === 'late' ? 'lateText' : 'textSecondary'}>{cap(sub.trim())}</Txt>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <MiniStat label="Paid so far" value={money(stats.paidSoFar)} />
        <MiniStat label="Rounds paid" value={started ? `${stats.roundsPaid} of ${stats.roundsSoFar}` : 'None yet'} />
        <MiniStat label={stats.payout ? 'Collected' : 'Collects'} value={stats.payout ? `Round ${stats.collectsRound}` : stats.collectsRound === r && started ? countdown(collects.payoutDate, today) : `Round ${stats.collectsRound}`} />
      </View>

      <Txt variant="caption" color="textSecondary" style={{ marginTop: 4 }}>History</Txt>
      <Card padded={false} style={{ padding: 4 }}>
        {history.length === 0 && <Txt variant="body" color="textSecondary" style={{ padding: 16 }}>No payments yet.</Txt>}
        {history.map((h, i) => (
          <View key={h.key}>
            {i > 0 && <Divider />}
            <LedgerEntry title={h.title} sub={h.sub} amount={h.amount} direction={h.dir} late={h.late} struck={h.struck} onPress={h.key === 'due' ? undefined : () => router.push({ pathname: '/entry', params: { id: h.key } })} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <Card padded={false} radiusSize={18} style={{ flex: 1, padding: 12, gap: 2 }}>
      <Txt variant="caption" color="textSecondary">{label}</Txt>
      <Txt variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Txt>
    </Card>
  );
}
