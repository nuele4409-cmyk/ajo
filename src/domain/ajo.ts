import { addDays, daysBetween, payoutDate } from './dates';
import type { AppData, Cancelled, Group, ISODate, Member, Payment, Payout } from './types';

// ---- Rounds -------------------------------------------------------------

/** Rounds the group runs for: every member's turn, or fewer if it was ended early. */
export const roundCount = (g: Group) => g.endedAfterRound ?? g.order.length;
export const potSize = (g: Group) => g.amount * g.order.length;

/** Days before payout that contributions are due, for a round. */
export function dueDaysBefore(g: Group, round: number): number {
  let days = g.dueDaysBefore;
  for (const c of g.dueChanges ?? []) if (round >= c.fromRound) days = c.daysBefore;
  return days;
}

/** The due-day rule that applies to rounds not yet fixed. */
export const latestDueDaysBefore = (g: Group) => g.dueChanges?.at(-1)?.daysBefore ?? g.dueDaysBefore;

export type RoundInfo = {
  round: number;
  payoutDate: ISODate;
  dueDate: ISODate;
  recipient: Member | undefined;
};

export function roundInfo(g: Group, round: number): RoundInfo {
  const pd = payoutDate(g.schedule, g.firstPayout, round);
  return {
    round,
    payoutDate: pd,
    dueDate: addDays(pd, -dueDaysBefore(g, round)),
    recipient: memberById(g, g.order[round - 1]),
  };
}

export function memberById(g: Group, id: string | undefined): Member | undefined {
  return id ? g.members.find((m) => m.id === id) : undefined;
}

/** The round being collected now: the first round whose payout day is today or later. */
export function currentRound(g: Group, today: ISODate): number {
  if (g.endedAfterRound !== undefined) return roundCount(g) + 1;
  for (let r = 1; r <= roundCount(g); r++) {
    if (roundInfo(g, r).payoutDate >= today) return r;
  }
  return roundCount(g) + 1; // every payout day has passed
}

export const isFinished = (g: Group, today: ISODate) => currentRound(g, today) > roundCount(g);

export function hasStarted(g: Group, data: Pick<AppData, 'payments'>, today: ISODate) {
  return today >= roundInfo(g, 1).dueDate || data.payments.some((p) => p.groupId === g.id);
}

/** "Round 4 of 10" number to show; 0 before a group starts. */
export function displayRound(g: Group, data: Pick<AppData, 'payments'>, today: ISODate) {
  if (!hasStarted(g, data, today)) return 0;
  return Math.min(currentRound(g, today), roundCount(g));
}

// ---- Who owes what -----------------------------------------------------

export type MemberRoundState = 'paid' | 'partial' | 'owing' | 'late';

export type MemberRound = {
  member: Member;
  round: number;
  paid: number;
  left: number;
  state: MemberRoundState;
  daysLate: number; // > 0 when past the due day with money still owed
  dueDate: ISODate;
  lastPaidOn?: ISODate;
};

const paymentsFor = (payments: Payment[], groupId: string) => payments.filter((p) => p.groupId === groupId);

export function memberRound(g: Group, payments: Payment[], memberId: string, round: number, today: ISODate): MemberRound {
  const member = memberById(g, memberId)!;
  const mine = payments.filter((p) => p.groupId === g.id && p.memberId === memberId && p.round === round);
  const paid = mine.reduce((s, p) => s + p.amount, 0);
  const left = Math.max(0, g.amount - paid);
  const { dueDate } = roundInfo(g, round);
  const daysLate = left > 0 ? Math.max(0, daysBetween(dueDate, today)) : 0;
  const state: MemberRoundState = left === 0 ? 'paid' : paid > 0 ? 'partial' : daysLate > 0 ? 'late' : 'owing';
  const lastPaidOn = mine.map((p) => p.paidOn).sort().at(-1);
  return { member, round, paid, left, state, daysLate, dueDate, lastPaidOn };
}

export type RoundSummary = {
  round: number;
  collected: number;
  target: number;
  paidInFull: number;
  members: MemberRound[];
  owing: MemberRound[]; // late first, longest late first; then part-paid; then not yet due
};

export function roundSummary(g: Group, payments: Payment[], round: number, today: ISODate): RoundSummary {
  const members = g.order.map((id) => memberRound(g, payments, id, round, today));
  const owing = members
    .filter((m) => m.left > 0)
    .sort((a, b) => b.daysLate - a.daysLate || rank(a) - rank(b));
  return {
    round,
    collected: members.reduce((s, m) => s + m.paid, 0),
    target: potSize(g),
    paidInFull: members.filter((m) => m.state === 'paid').length,
    members,
    owing,
  };
}
const rank = (m: MemberRound) => ({ late: 0, partial: 1, owing: 2, paid: 3 })[m.state];

// ---- Money held -------------------------------------------------------

export function holding(data: Pick<AppData, 'payments' | 'payouts'>, groupIds?: string[]) {
  const inG = (id: string) => !groupIds || groupIds.includes(id);
  const moneyIn = data.payments.filter((p) => inG(p.groupId)).reduce((s, p) => s + p.amount, 0);
  const moneyOut = data.payouts.filter((p) => inG(p.groupId)).reduce((s, p) => s + p.amount, 0);
  return { moneyIn, moneyOut, held: moneyIn - moneyOut };
}

export function payoutFor(payouts: Payout[], groupId: string, round: number) {
  return payouts.find((p) => p.groupId === groupId && p.round === round);
}

// ---- Member page ------------------------------------------------------

export function memberStats(g: Group, data: Pick<AppData, 'payments' | 'payouts'>, memberId: string, today: ISODate) {
  const rounds = Math.min(currentRound(g, today), roundCount(g));
  const started = hasStarted(g, data, today);
  const paidSoFar = paymentsFor(data.payments, g.id)
    .filter((p) => p.memberId === memberId)
    .reduce((s, p) => s + p.amount, 0);
  let roundsPaid = 0;
  for (let r = 1; r <= rounds; r++) if (memberRound(g, data.payments, memberId, r, today).left === 0) roundsPaid++;
  const collectsRound = g.order.indexOf(memberId) + 1;
  const payout = payoutFor(data.payouts, g.id, collectsRound);
  return { paidSoFar, roundsPaid, roundsSoFar: started ? rounds : 0, collectsRound, payout };
}

// ---- Ledger -----------------------------------------------------------

type ItemBase = { id: string; date: ISODate; groupId: string; memberId: string; round: number; amount: number; cancelled?: Cancelled };
export type LedgerItem = (ItemBase & { kind: 'in'; payment: Payment }) | (ItemBase & { kind: 'out'; payout: Payout });

const inItem = (p: Payment, cancelled?: Cancelled): LedgerItem => ({ kind: 'in', id: p.id, date: p.paidOn, groupId: p.groupId, memberId: p.memberId, round: p.round, amount: p.amount, payment: p, cancelled });
const outItem = (p: Payout, cancelled?: Cancelled): LedgerItem => ({ kind: 'out', id: p.id, date: p.paidOn, groupId: p.groupId, memberId: p.memberId, round: p.round, amount: p.amount, payout: p, cancelled });

/** Live entries, newest first. With `cancelled`, cancelled and corrected ones too, marked, in their original place. */
export function ledger(data: Pick<AppData, 'payments' | 'payouts' | 'cancelled'>, groupIds?: string[], opts?: { cancelled?: boolean }): LedgerItem[] {
  const inG = (id: string) => !groupIds || groupIds.includes(id);
  const items: LedgerItem[] = [
    ...data.payments.filter((p) => inG(p.groupId)).map((p) => inItem(p)),
    ...data.payouts.filter((p) => inG(p.groupId)).map((p) => outItem(p)),
    ...(opts?.cancelled ? (data.cancelled ?? []).filter((c) => inG(c.record.groupId)).map((c) => (c.kind === 'in' ? inItem(c.record, c) : outItem(c.record, c))) : []),
  ];
  // Newest day first; within a day, newest record first (ids increase over time).
  return items.sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
}

export function groupByDay<T extends { date: ISODate }>(items: T[]): { date: ISODate; items: T[] }[] {
  const out: { date: ISODate; items: T[] }[] = [];
  for (const it of items) {
    const last = out.at(-1);
    if (last && last.date === it.date) last.items.push(it);
    else out.push({ date: it.date, items: [it] });
  }
  return out;
}

/** Days a payment came after its due day (0 when on time). */
export function paidLateBy(g: Group, p: Payment) {
  return Math.max(0, daysBetween(roundInfo(g, p.round).dueDate, p.paidOn));
}

// ---- Group settings ---------------------------------------------------

/** The last round that has been paid out (0 when none has). */
export function lastPaidOutRound(g: Group, payouts: Payout[]): number {
  return payouts.filter((p) => p.groupId === g.id).reduce((n, p) => Math.max(n, p.round), 0);
}

/**
 * Rounds that can no longer move: paid out, or being collected now.
 * Turns after this can be swapped, and a due-day change starts after it.
 */
export function fixedRounds(g: Group, data: Pick<AppData, 'payments' | 'payouts'>, today: ISODate): number {
  const inProgress = hasStarted(g, data, today) ? Math.min(currentRound(g, today), roundCount(g)) : 0;
  return Math.max(lastPaidOutRound(g, data.payouts), inProgress);
}

export type SettleLine = { member: Member; amount: number; paidIn: number; received: number; tookRound?: number };

/**
 * Who owes the group and who is owed back if it stops now. Members who took a pot
 * repay what they got beyond what they paid in; everyone else gets back what they paid.
 * Pay back minus collect always equals the money the organiser is holding.
 */
export function settlement(g: Group, data: Pick<AppData, 'payments' | 'payouts'>) {
  const collect: SettleLine[] = [];
  const payBack: SettleLine[] = [];
  for (const id of g.order) {
    const member = memberById(g, id)!;
    const paidIn = data.payments.filter((p) => p.groupId === g.id && p.memberId === id).reduce((s, p) => s + p.amount, 0);
    const outs = data.payouts.filter((p) => p.groupId === g.id && p.memberId === id);
    const received = outs.reduce((s, p) => s + p.amount, 0);
    const line = { member, paidIn, received, tookRound: outs[0]?.round, amount: Math.abs(paidIn - received) };
    if (received > paidIn) collect.push(line);
    else if (paidIn > received) payBack.push(line);
  }
  const total = (l: SettleLine[]) => l.reduce((s, x) => s + x.amount, 0);
  return { collect, payBack, collectTotal: total(collect), payBackTotal: total(payBack), held: holding(data, [g.id]).held };
}
