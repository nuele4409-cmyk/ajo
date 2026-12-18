import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, SlideInLeft, SlideInRight } from 'react-native-reanimated';

import { ChoiceGroup, NavBar, Sheet } from '@/components/controls';
import { Calendar, Field, PickerField, StepBar, TextField } from '@/components/form';
import { OrderList } from '@/components/order-list';
import { MemberRow, PayoutRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Card, Divider, Icon, Tap, Txt } from '@/components/ui';
import { addDays, payoutDate, shortDate, toDate } from '@/domain/dates';
import { displayName, naira } from '@/domain/format';
import { defaultFirstPayout, parseMemberInput, scheduleFor, scheduleHint, shuffle, type Often } from '@/domain/new-group';
import type { Member } from '@/domain/types';
import { newId, useStore } from '@/store/store';
import { springs } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

type Mode = 'random' | 'manual';

const withYear = (d: string) => `${shortDate(d)} ${toDate(d).getUTCFullYear()}`;
const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const buzz = () => Platform.OS !== 'web' && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
const enter = (dir: number) => (dir > 0 ? SlideInRight : SlideInLeft).springify().mass(1).stiffness(springs.nav.stiffness).damping(springs.nav.damping);

export default function NewGroup() {
  const { today, organiserName, createGroup } = useStore();
  const { colors } = useTheme();

  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);

  // Step 1 — the pot
  const [name, setName] = useState('');
  const [nameLeft, setNameLeft] = useState(false);
  const [amount, setAmount] = useState('');
  const [amountLeft, setAmountLeft] = useState(false);
  const [often, setOften] = useState<Often>('monthly');
  const [firstPayout, setFirstPayout] = useState(() => defaultFirstPayout('monthly', today));
  const [datePicked, setDatePicked] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [draftDate, setDraftDate] = useState(firstPayout);

  // Step 2 — members
  const [yourName, setYourName] = useState(organiserName ?? '');
  const [youId] = useState(() => newId('m'));
  const [others, setOthers] = useState<Member[]>([]);
  const [entry, setEntry] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);
  const [clash, setClash] = useState<string | null>(null);
  const entryRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Step 3 — payout order
  const [mode, setMode] = useState<Mode>('random');
  const [order, setOrder] = useState<string[]>([]);

  const value = Number(amount) || 0;
  const you: Member = { id: youId, name: yourName.trim() || 'You', isYou: true };
  const members = [you, ...others];
  const pot = value * members.length;
  const schedule = scheduleFor(often, firstPayout);
  const unit = often === 'weekly' ? 'week' : 'month';

  const nameError = nameLeft && !name.trim() ? 'Give the group a name members will recognise.' : null;
  const amountError = amountLeft && value <= 0 ? 'Enter how much each member pays every round.' : null;
  const step1ok = !!name.trim() && value > 0;
  const step2ok = !!yourName.trim() && others.length >= 1;

  const goto = (s: number) => {
    if (s === 3 && (order.length !== members.length || members.some((m) => !order.includes(m.id)))) setOrder(shuffle(members.map((m) => m.id)));
    setDir(s > step ? 1 : -1);
    setStep(s);
  };
  const back = () => {
    if (step > 1) return goto(step - 1);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const pickOften = (o: Often) => {
    setOften(o);
    if (!datePicked) setFirstPayout(defaultFirstPayout(o, today));
  };

  const add = () => {
    const parsed = parseMemberInput(entry, members);
    if ('error' in parsed) {
      setEntryError(parsed.error);
      const hit = others.find((m) => parsed.error.startsWith(m.name));
      setClash(hit?.id ?? null);
      buzz();
      return;
    }
    setOthers((xs) => [...xs, { id: newId('m'), ...parsed }]);
    setEntry('');
    setEntryError(null);
    setClash(null);
    entryRef.current?.focus();
  };
  const remove = (id: string) => setOthers((xs) => xs.filter((m) => m.id !== id));

  const create = () => {
    const g = createGroup({ name, amount: value, often, firstPayout, members, order });
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace({ pathname: '/group-created', params: { id: g.id } });
  };

  const footer =
    step === 1 ? (
      <Button label="Continue" disabled={!step1ok} onPress={() => goto(2)} testID="continue" />
    ) : step === 2 ? (
      <Button label="Continue" disabled={!step2ok} onPress={() => goto(3)} testID="continue" />
    ) : (
      <View style={{ gap: 10 }}>
        <Button label="Create Group" onPress={create} testID="create" />
        {mode === 'random' && <Button label="Draw Again" kind="soft" icon="shuffle" onPress={() => setOrder(shuffle(order))} />}
      </View>
    );

  const memberById = (id: string) => members.find((m) => m.id === id)!;

  return (
    <Screen header={<NavBar title="New Group" onBack={back} />} footer={footer} bottomSpace={step === 3 && mode === 'random' ? 200 : 140}>
      <StepBar step={step} total={3} />
      <Animated.View key={step} entering={enter(dir)} style={{ gap: 20 }}>
        {step === 1 && (
          <>
            <Headline a="Set up the" b="pot." />
            <Field label="Group name" error={nameError}>
              <TextField value={name} onChangeText={setName} onBlur={() => setNameLeft(true)} placeholder="e.g. Ikeja Market Ajo" error={!!nameError} returnKeyType="next" testID="group-name" />
            </Field>
            <Field label="Each member pays" error={amountError}>
              <TextField value={grouped(amount)} onChangeText={(t) => setAmount(t.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9))} onBlur={() => setAmountLeft(true)} placeholder="₦20,000" prefix="₦" keyboardType="number-pad" error={!!amountError} testID="amount" accessibilityLabel="Each member pays, in naira" />
            </Field>
            <ChoiceGroup<Often> label="How often" value={often} onChange={pickOften} options={[{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
            <Field label="First payout" hint={scheduleHint(schedule)}>
              <PickerField
                value={withYear(firstPayout)}
                icon="calendar"
                accessibilityLabel={`First payout, ${withYear(firstPayout)}. Change date`}
                onPress={() => {
                  setDraftDate(firstPayout);
                  setSheet(true);
                }}
              />
            </Field>
            <View style={{ backgroundColor: colors.brandTint, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}>
              <Txt variant="caption" color="textBrand">
                {value <= 0
                  ? `Everyone pays the same amount each ${unit}; one person collects the whole pot.`
                  : members.length > 1
                    ? `Pot of ${naira(pot)} each ${unit} with ${members.length} members.`
                    : `Each member pays ${naira(value)} a ${unit}. The pot grows with every member you add.`}
              </Txt>
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Headline a="Who's" b="in?" />
            {!organiserName && (
              <Field label="Your name" hint="You’re in the group too, as the organiser.">
                <TextField value={yourName} onChangeText={setYourName} placeholder="e.g. Ngozi Adeyemi" testID="your-name" />
              </Field>
            )}
            <Field label="Add a member" error={entryError} hint="Type a name, then their phone number if you have it.">
              <TextField
                inputRef={entryRef}
                value={entry}
                onChangeText={(t) => {
                  setEntry(t);
                  if (entryError) {
                    setEntryError(null);
                    setClash(null);
                  }
                }}
                placeholder="Name and phone number"
                error={!!entryError}
                returnKeyType="done"
                onSubmit={add}
                testID="member-entry"
                right={
                  <Tap accessibilityRole="button" accessibilityLabel="Add member" onPress={add} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="plus" size={20} color={entry.trim() ? 'textBrand' : 'textTertiary'} />
                  </Tap>
                }
              />
            </Field>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Txt variant="title">{members.length} {members.length === 1 ? 'member' : 'members'}</Txt>
              {value > 0 && <Txt variant="caption" color="textSecondary">Pot {naira(pot)}</Txt>}
            </View>
            <Card padded={false} style={{ padding: 4 }}>
              <MemberRow name={yourName.trim() || 'You'} sub={yourName.trim() ? 'You · Organiser' : 'Organiser'} you={!!yourName.trim()} />
              {others.map((m) => (
                <Animated.View key={m.id} entering={FadeInDown.springify().stiffness(springs.state.stiffness).damping(springs.state.damping)} exiting={FadeOut.duration(150)} layout={LinearTransition.springify().stiffness(springs.state.stiffness).damping(springs.state.damping)}>
                  <Divider />
                  <View style={clash === m.id ? { backgroundColor: colors.lateTint, borderRadius: 16 } : undefined}>
                    <MemberRow
                      name={m.name}
                      sub={m.phone ?? 'No phone number'}
                      right={
                        <Tap accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} onPress={() => remove(m.id)} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="close" size={18} color="textTertiary" />
                        </Tap>
                      }
                    />
                  </View>
                </Animated.View>
              ))}
            </Card>
            {others.length === 0 && (
              <Animated.View entering={FadeIn}>
                <Txt variant="caption" color="textSecondary" align="center">Add at least one more person to start the group.</Txt>
              </Animated.View>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Headline a="Who collects" b="first?" />
            <ChoiceGroup<Mode> label="Payout order" value={mode} onChange={setMode} options={[{ value: 'random', label: 'Draw at Random' }, { value: 'manual', label: 'Set Manually' }]} />
            {mode === 'manual' ? (
              <View style={{ gap: 8 }}>
                <Txt variant="caption" color="textSecondary">Hold a name and drag it up or down.</Txt>
                <OrderList
                  ids={order}
                  onReorder={setOrder}
                  renderRow={(id, i) => <PayoutRow round={i + 1} name={displayName(memberById(id))} sub={`Round ${i + 1} · ${shortDate(payoutDate(schedule, firstPayout, i + 1))}`} state="upcoming" meta="" last={i === order.length - 1} />}
                />
              </View>
            ) : (
              <View>
                {order.map((id, i) => (
                  <Animated.View key={id} layout={LinearTransition.springify().stiffness(springs.nav.stiffness).damping(springs.nav.damping)}>
                    <PayoutRow round={i + 1} name={displayName(memberById(id))} sub={`Round ${i + 1} · ${shortDate(payoutDate(schedule, firstPayout, i + 1))}`} state="upcoming" meta={naira(pot)} last={i === order.length - 1} />
                  </Animated.View>
                ))}
              </View>
            )}
          </>
        )}
      </Animated.View>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="First payout">
        <View style={{ gap: 14 }}>
          <Calendar value={draftDate} min={addDays(today, 1)} onChange={setDraftDate} />
          <Txt variant="caption" color="textSecondary">{scheduleHint(scheduleFor(often, draftDate))}</Txt>
          <Button
            label="Done"
            onPress={() => {
              setFirstPayout(draftDate);
              setDatePicked(true);
              setSheet(false);
            }}
          />
        </View>
      </Sheet>
    </Screen>
  );
}

/** Two-line headline: plain first line, semibold second, as in Figma ("Set up the / pot."). */
function Headline({ a, b }: { a: string; b: string }) {
  return (
    <Txt variant="display" accessibilityRole="header" style={{ fontSize: 40, lineHeight: 44, letterSpacing: -1.2 }}>
      {a}
      {'\n'}
      <Txt variant="display" style={{ fontSize: 40, lineHeight: 44, letterSpacing: -1.2, fontFamily: 'Inter_600SemiBold' }}>{b}</Txt>
    </Txt>
  );
}

