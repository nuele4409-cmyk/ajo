import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ChoiceGroup, NavBar, Segmented, Sheet } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Avatar, Card, Button, Icon, Pill, Tap, Txt } from '@/components/ui';
import { currentRound, memberById, memberRound, payoutFor, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { addDays, relativeDay, shortDate } from '@/domain/dates';
import { findEntry, sameEntry } from '@/domain/entries';
import { cap, currency, displayName, naira } from '@/domain/format';
import type { PayMethod } from '@/domain/types';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';
import { font, track } from '@/theme/tokens';

type Kind = 'contribution' | 'payout';
type Share = 'full' | 'half' | 'other';

/** Record Payment, or with `edit`, Edit Entry: the corrected entry replaces the original, which stays in the ledger, marked. */
export default function RecordPayment() {
  const params = useLocalSearchParams<{ groupId: string; memberId?: string; kind?: Kind; edit?: string }>();
  const { group, data, today, recordPayment, recordPayout, correctRecord } = useStore();
  const { colors } = useTheme();
  const g = group(params.groupId)!;
  // Kept from the first render: after saving, the original is no longer live.
  const [orig] = useState(() => {
    const f = params.edit ? findEntry(data, params.edit) : undefined;
    return f && !f.cancelled ? f : undefined;
  });
  const editing = !!orig;
  const round = orig ? orig.record.round : Math.min(currentRound(g, today), roundCount(g));
  // When editing, the round's sums leave out the entry being corrected.
  const payments = useMemo(() => (orig ? data.payments.filter((p) => p.id !== orig.record.id) : data.payments), [orig, data.payments]);
  const summary = useMemo(() => roundSummary(g, payments, round, today), [g, payments, round, today]);

  const [kind, setKind] = useState<Kind>(orig ? (orig.kind === 'in' ? 'contribution' : 'payout') : (params.kind ?? 'contribution'));
  const [memberId, setMemberId] = useState(orig?.record.memberId ?? params.memberId ?? summary.owing[0]?.member.id ?? g.order[0]);
  const [share, setShare] = useState<Share>(() => {
    if (!orig || orig.kind !== 'in') return 'full';
    const left = memberRound(g, payments, orig.record.memberId, round, today).left || g.amount;
    return orig.record.amount === left ? 'full' : orig.record.amount === Math.round(left / 2) ? 'half' : 'other';
  });
  const [other, setOther] = useState(orig && share === 'other' ? String(orig.record.amount) : '');
  const [method, setMethod] = useState<PayMethod>(orig?.record.method ?? 'transfer');
  const [paidOn, setPaidOn] = useState(orig?.record.paidOn ?? today);
  const [picker, setPicker] = useState<null | 'member' | 'date'>(null);

  const mr = memberRound(g, payments, memberId, round, today);
  const member = memberById(g, memberId)!;
  const full = mr.left || g.amount;
  const amount = share === 'full' ? full : share === 'half' ? Math.round(full / 2) : Number(other.replace(/[^\d]/g, '')) || 0;

  const recipient = orig?.kind === 'out' ? memberById(g, orig.record.memberId)! : roundInfo(g, round).recipient!;
  const alreadyPaidOut = !orig && !!payoutFor(data.payouts, g.id, round);
  const note = orig?.kind === 'in' ? orig.record.note : undefined;
  const corrected = orig && (orig.kind === 'in' ? { groupId: g.id, memberId, round, amount: Math.min(amount, mr.left), method, paidOn, ...(note ? { note } : {}) } : { ...orig.record, method, paidOn });
  const changed = !orig || !corrected || !sameEntry(orig.record, corrected);
  const canSave = (kind === 'contribution' ? amount > 0 && mr.left > 0 : !alreadyPaidOut) && changed;
  const dates = [...new Set([...Array.from({ length: 7 }, (_, i) => addDays(today, -i)), ...(orig ? [orig.record.paidOn] : [])])].sort().reverse();

  const save = () => {
    if (orig && corrected) {
      const { id: _drop, corrects: _was, ...next } = corrected as typeof corrected & { id?: string; corrects?: string };
      correctRecord(orig.record.id, next);
      router.back();
    } else if (kind === 'contribution') {
      const p = recordPayment({ groupId: g.id, memberId, round, amount: Math.min(amount, mr.left), method, paidOn });
      router.replace({ pathname: '/recorded', params: { id: p.id } });
    } else {
      const p = recordPayout({ groupId: g.id, memberId: recipient.id, round, amount: summary.collected || potSize(g), method, paidOn });
      router.replace({ pathname: '/recorded', params: { id: p.id } });
    }
  };

  return (
    <Screen
      header={<NavBar title={editing ? 'Edit Entry' : 'Record Payment'} onBack={() => router.back()} />}
      footer={<Button label={editing ? 'Save Changes' : kind === 'contribution' ? 'Mark as Paid' : 'Mark as Paid Out'} disabled={!canSave} onPress={save} testID="save" />}
    >
      {!editing && <Segmented<Kind> value={kind} onChange={setKind} options={[{ value: 'contribution', label: 'Contribution' }, { value: 'payout', label: 'Payout' }]} />}

      {kind === 'contribution' ? (
        <Animated.View key="c" entering={FadeIn.duration(200)} style={{ gap: 16 }}>
          <Tap accessibilityRole="button" accessibilityLabel={`Who paid: ${member.name}. Change`} onPress={() => setPicker('member')}>
            <Card padded={false} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={member.name} you={member.isYou} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="caption" color="textSecondary">{editing ? 'Paid by' : 'Who paid?'}</Txt>
                <Txt variant="label">{displayName(member)}</Txt>
              </View>
              {editing ? (mr.left - Math.min(amount, mr.left) === 0 ? <Pill label="Paid" tone="brand" /> : <Pill label={`${naira(mr.left - amount)} left`} />) : mr.left === 0 ? <Pill label="Paid" tone="brand" /> : mr.daysLate > 0 ? <Pill label={`${mr.daysLate} ${mr.daysLate === 1 ? 'day' : 'days'} late`} tone="late" /> : <Pill label={`Due ${shortDate(mr.dueDate)}`} />}
              <Icon name="chevronDown" size={18} color="textSecondary" />
            </Card>
          </Tap>

          <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
            <Txt variant="caption" color="textSecondary">Amount</Txt>
            {share === 'other' ? (
              <TextInput
                accessibilityLabel={`Amount in ${currency().name.toLowerCase()}`}
                autoFocus
                keyboardType="number-pad"
                value={other ? naira(Number(other.replace(/[^\d]/g, '')) || 0) : ''}
                onChangeText={setOther}
                placeholder={naira(0)}
                placeholderTextColor={colors.textTertiary}
                style={{ ...font.medium, fontSize: 48, letterSpacing: track(-1.4), color: colors.textPrimary, textAlign: 'center', minWidth: 200 }}
              />
            ) : (
              <Txt style={{ ...font.medium, fontSize: 48, lineHeight: 54, letterSpacing: track(-1.4) }}>{naira(amount)}</Txt>
            )}
            <Txt variant="caption" color="textSecondary">Round {round} contribution · {g.name}</Txt>
          </View>

          <ChoiceGroup<Share> label="Amount" value={share} onChange={setShare} options={[{ value: 'full', label: `Full ${naira(full)}` }, { value: 'half', label: `Half ${naira(Math.round(full / 2))}` }, { value: 'other', label: 'Other' }]} fill={false} />
          {amount > mr.left && mr.left > 0 && <Txt variant="caption" color="lateText">Only {naira(mr.left)} is owed this round. That is what will be recorded.</Txt>}

          <Txt variant="caption" color="textSecondary">Paid by</Txt>
          <ChoiceGroup<PayMethod> label="Paid by" value={method} onChange={setMethod} options={[{ value: 'cash', label: 'Cash' }, { value: 'transfer', label: 'Transfer' }, { value: 'pos', label: 'POS' }]} />
        </Animated.View>
      ) : (
        <Animated.View key="p" entering={FadeIn.duration(200)} style={{ gap: 16 }}>
          <Card padded={false} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={recipient.name} you={recipient.isYou} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="caption" color="textSecondary">Paid out to · round {round}</Txt>
              <Txt variant="label">{displayName(recipient)}</Txt>
            </View>
            <Pill label={editing ? 'Paid out' : shortDate(roundInfo(g, round).payoutDate)} tone={editing ? 'brand' : 'lime'} />
          </Card>
          <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
            <Txt variant="caption" color="textSecondary">Amount</Txt>
            <Txt style={{ ...font.medium, fontSize: 48, lineHeight: 54, letterSpacing: track(-1.4) }}>{naira(orig ? orig.record.amount : summary.collected || potSize(g))}</Txt>
            <Txt variant="caption" color={!editing && summary.collected < potSize(g) ? 'lateText' : 'textSecondary'}>
              {editing ? `Round ${round} payout · ${g.name}` : alreadyPaidOut ? `Round ${round} is already paid out` : summary.collected < potSize(g) ? `${naira(potSize(g) - summary.collected)} still to collect` : 'Full pot collected'}
            </Txt>
          </View>
          <Txt variant="caption" color="textSecondary">Paid by</Txt>
          <ChoiceGroup<PayMethod> label="Paid by" value={method} onChange={setMethod} options={[{ value: 'cash', label: 'Cash' }, { value: 'transfer', label: 'Transfer' }, { value: 'pos', label: 'POS' }]} />
        </Animated.View>
      )}

      <Tap accessibilityRole="button" accessibilityLabel={`Paid on ${shortDate(paidOn)}. Change`} onPress={() => setPicker('date')}>
        <Card padded={false} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="calendar" size={20} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="caption" color="textSecondary">Paid on</Txt>
            <Txt variant="label">{cap(relativeDay(paidOn, today))}{paidOn === today || paidOn === addDays(today, -1) ? `, ${shortDate(paidOn)}` : ''}</Txt>
          </View>
          <Icon name="chevronRight" size={18} color="textTertiary" />
        </Card>
      </Tap>
      {editing && <Txt variant="caption" color="textSecondary">Saving adds a correction to the ledger. The original entry stays in the history, marked as corrected.</Txt>}

      <Sheet open={picker === 'member'} onClose={() => setPicker(null)} title="Who paid?">
        {summary.members.slice().sort((a, b) => (a.left === 0 ? 1 : 0) - (b.left === 0 ? 1 : 0)).map((o) => (
          <Pressable key={o.member.id} accessibilityRole="button" disabled={o.left === 0} onPress={() => { setMemberId(o.member.id); setShare('full'); setPicker(null); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, opacity: o.left === 0 ? 0.45 : 1 }}>
            <Avatar name={o.member.name} you={o.member.isYou} size={36} />
            <Txt variant="label" style={{ flex: 1 }}>{displayName(o.member)}</Txt>
            <Txt variant="caption" color={o.daysLate ? 'lateText' : 'textSecondary'}>{o.left === 0 ? 'Paid' : `${naira(o.left)} left`}</Txt>
            {o.member.id === memberId && <Icon name="check" size={18} color="textBrand" />}
          </Pressable>
        ))}
      </Sheet>

      <Sheet open={picker === 'date'} onClose={() => setPicker(null)} title="Paid on">
        {dates.map((d) => (
          <Pressable key={d} accessibilityRole="button" onPress={() => { setPaidOn(d); setPicker(null); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4 }}>
            <Txt variant="label" style={{ flex: 1 }}>{cap(relativeDay(d, today))}{d === today || d === addDays(today, -1) ? ` · ${shortDate(d)}` : ''}</Txt>
            {d === paidOn && <Icon name="check" size={18} color="textBrand" />}
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}
