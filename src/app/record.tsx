import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ChoiceGroup, NavBar, Segmented, Sheet } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Avatar, Card, Button, Icon, Pill, Tap, Txt } from '@/components/ui';
import { currentRound, memberById, memberRound, payoutFor, potSize, roundCount, roundInfo, roundSummary } from '@/domain/ajo';
import { addDays, relativeDay, shortDate } from '@/domain/dates';
import { cap, currency, displayName, naira } from '@/domain/format';
import type { PayMethod } from '@/domain/types';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

type Kind = 'contribution' | 'payout';
type Share = 'full' | 'half' | 'other';

export default function RecordPayment() {
  const params = useLocalSearchParams<{ groupId: string; memberId?: string; kind?: Kind }>();
  const { group, data, today, recordPayment, recordPayout } = useStore();
  const { colors } = useTheme();
  const g = group(params.groupId)!;
  const round = Math.min(currentRound(g, today), roundCount(g));
  const summary = useMemo(() => roundSummary(g, data.payments, round, today), [g, data.payments, round, today]);

  const [kind, setKind] = useState<Kind>(params.kind ?? 'contribution');
  const [memberId, setMemberId] = useState(params.memberId ?? summary.owing[0]?.member.id ?? g.order[0]);
  const [share, setShare] = useState<Share>('full');
  const [other, setOther] = useState('');
  const [method, setMethod] = useState<PayMethod>('transfer');
  const [paidOn, setPaidOn] = useState(today);
  const [picker, setPicker] = useState<null | 'member' | 'date'>(null);

  const mr = memberRound(g, data.payments, memberId, round, today);
  const member = memberById(g, memberId)!;
  const full = mr.left || g.amount;
  const amount = share === 'full' ? full : share === 'half' ? Math.round(full / 2) : Number(other.replace(/[^\d]/g, '')) || 0;

  const recipient = roundInfo(g, round).recipient!;
  const alreadyPaidOut = !!payoutFor(data.payouts, g.id, round);
  const canSave = kind === 'contribution' ? amount > 0 && mr.left > 0 : !alreadyPaidOut;

  const save = () => {
    if (kind === 'contribution') {
      const p = recordPayment({ groupId: g.id, memberId, round, amount: Math.min(amount, mr.left), method, paidOn });
      router.replace({ pathname: '/recorded', params: { id: p.id } });
    } else {
      const p = recordPayout({ groupId: g.id, memberId: recipient.id, round, amount: summary.collected || potSize(g), method, paidOn });
      router.replace({ pathname: '/recorded', params: { id: p.id } });
    }
  };

  return (
    <Screen
      header={<NavBar title="Record Payment" onBack={() => router.back()} />}
      footer={<Button label={kind === 'contribution' ? 'Mark as Paid' : 'Mark as Paid Out'} disabled={!canSave} onPress={save} testID="save" />}
    >
      <Segmented<Kind> value={kind} onChange={setKind} options={[{ value: 'contribution', label: 'Contribution' }, { value: 'payout', label: 'Payout' }]} />

      {kind === 'contribution' ? (
        <Animated.View key="c" entering={FadeIn.duration(200)} style={{ gap: 16 }}>
          <Tap accessibilityRole="button" accessibilityLabel={`Who paid: ${member.name}. Change`} onPress={() => setPicker('member')}>
            <Card padded={false} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={member.name} you={member.isYou} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="caption" color="textSecondary">Who paid?</Txt>
                <Txt variant="label">{displayName(member)}</Txt>
              </View>
              {mr.left === 0 ? <Pill label="Paid" tone="brand" /> : mr.daysLate > 0 ? <Pill label={`${mr.daysLate} ${mr.daysLate === 1 ? 'day' : 'days'} late`} tone="late" /> : <Pill label={`Due ${shortDate(mr.dueDate)}`} />}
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
                style={{ fontFamily: 'Inter_500Medium', fontSize: 48, letterSpacing: -1.4, color: colors.textPrimary, textAlign: 'center', minWidth: 200 }}
              />
            ) : (
              <Txt style={{ fontFamily: 'Inter_500Medium', fontSize: 48, lineHeight: 54, letterSpacing: -1.4 }}>{naira(amount)}</Txt>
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
            <Pill label={shortDate(roundInfo(g, round).payoutDate)} tone="lime" />
          </Card>
          <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
            <Txt variant="caption" color="textSecondary">Amount</Txt>
            <Txt style={{ fontFamily: 'Inter_500Medium', fontSize: 48, lineHeight: 54, letterSpacing: -1.4 }}>{naira(summary.collected || potSize(g))}</Txt>
            <Txt variant="caption" color={summary.collected < potSize(g) ? 'lateText' : 'textSecondary'}>
              {alreadyPaidOut ? `Round ${round} is already paid out` : summary.collected < potSize(g) ? `${naira(potSize(g) - summary.collected)} still to collect` : 'Full pot collected'}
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
        {Array.from({ length: 7 }, (_, i) => addDays(today, -i)).map((d) => (
          <Pressable key={d} accessibilityRole="button" onPress={() => { setPaidOn(d); setPicker(null); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4 }}>
            <Txt variant="label" style={{ flex: 1 }}>{cap(relativeDay(d, today))}{d === today || d === addDays(today, -1) ? ` · ${shortDate(d)}` : ''}</Txt>
            {d === paidOn && <Icon name="check" size={18} color="textBrand" />}
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}
