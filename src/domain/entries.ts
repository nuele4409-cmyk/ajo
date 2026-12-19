import { shortDate } from './dates';
import type { AppData, Cancelled, CancelReason, ISODate, Payment, Payout } from './types';

/**
 * Fixing an entry never deletes it. Cancelling moves it out of the totals and into `cancelled`,
 * where the ledger still shows it, marked. Correcting cancels it the same way and adds the
 * corrected entry in its place.
 */

export const CANCEL_REASON: Record<CancelReason, string> = {
  duplicate: 'Duplicate',
  'wrong-member': 'Wrong member',
  other: 'Other',
  corrected: 'Corrected',
};

export type FoundEntry =
  | { kind: 'in'; record: Payment; cancelled?: Cancelled }
  | { kind: 'out'; record: Payout; cancelled?: Cancelled };

export function findEntry(data: AppData, id: string): FoundEntry | undefined {
  const p = data.payments.find((x) => x.id === id);
  if (p) return { kind: 'in', record: p };
  const o = data.payouts.find((x) => x.id === id);
  if (o) return { kind: 'out', record: o };
  const c = (data.cancelled ?? []).find((x) => x.record.id === id);
  if (!c) return undefined;
  return c.kind === 'in' ? { kind: 'in', record: c.record, cancelled: c } : { kind: 'out', record: c.record, cancelled: c };
}

/** The entry a corrected one became, following later corrections too. */
export function latestVersion(data: AppData, id: string): string {
  let cur = id;
  for (let i = 0; i < 20; i++) {
    const next = (data.cancelled ?? []).find((c) => c.record.id === cur)?.replacedBy;
    if (!next) break;
    cur = next;
  }
  return cur;
}

function take(d: AppData, id: string): { rest: AppData; c: Omit<Cancelled, 'on' | 'reason'> } | undefined {
  const p = d.payments.find((x) => x.id === id);
  if (p) return { rest: { ...d, payments: d.payments.filter((x) => x.id !== id) }, c: { kind: 'in', record: p } };
  const o = d.payouts.find((x) => x.id === id);
  if (o) return { rest: { ...d, payouts: d.payouts.filter((x) => x.id !== id) }, c: { kind: 'out', record: o } };
  return undefined;
}

export function cancelEntry(d: AppData, id: string, reason: CancelReason, on: ISODate, replacedBy?: string): AppData {
  const t = take(d, id);
  if (!t) return d;
  const entry = { ...t.c, on, reason, ...(replacedBy ? { replacedBy } : {}) } as Cancelled;
  return { ...t.rest, cancelled: [...(t.rest.cancelled ?? []), entry] };
}

/** Replace a live entry with `next` (a new id, same kind). The old one stays visible as corrected. */
export function correctEntry(d: AppData, oldId: string, next: Payment | Payout, on: ISODate): AppData {
  const found = findEntry(d, oldId);
  if (!found || found.cancelled) return d;
  const moved = cancelEntry(d, oldId, 'corrected', on, next.id);
  const rec = { ...next, corrects: oldId };
  return found.kind === 'in' ? { ...moved, payments: [...moved.payments, rec as Payment] } : { ...moved, payouts: [...moved.payouts, rec as Payout] };
}

/** Did the correction change anything worth saving? */
export function sameEntry(a: Payment | Payout, b: Omit<Payment, 'id'> | Omit<Payout, 'id'>) {
  const note = (x: object) => ('note' in x ? (x as Payment).note ?? '' : '');
  return a.memberId === b.memberId && a.amount === b.amount && a.method === b.method && a.paidOn === b.paidOn && a.round === b.round && note(a) === note(b);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The id the entry was first saved under: a correction keeps the original's save time. */
export function firstId(data: AppData, id: string): string {
  let cur = id;
  for (let i = 0; i < 20; i++) {
    const f = findEntry(data, cur);
    if (!f?.record.corrects) break;
    cur = f.record.corrects;
  }
  return cur;
}

/** "Thu 17 Dec, 9:15" when it was saved on the day it was paid; otherwise "Tue 15 Dec". */
export function entryDate(paidOn: ISODate, savedAt: Date | null): string {
  if (!savedAt) return shortDate(paidOn);
  const local = `${savedAt.getFullYear()}-${pad(savedAt.getMonth() + 1)}-${pad(savedAt.getDate())}`;
  return local === paidOn ? `${shortDate(paidOn)}, ${savedAt.getHours()}:${pad(savedAt.getMinutes())}` : shortDate(paidOn);
}
