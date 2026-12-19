// Share Receipt: what one payment or payout looks like as a receipt the organiser can send.
import { memberById } from './ajo';
import { shortDate } from './dates';
import { methodLabel, naira } from './format';
import type { AppData, Group, Payment, Payout } from './types';

export type Receipt = {
  group: string;
  kind: 'in' | 'out';
  title: string; // "Payment receipt" / "Payout receipt"
  amount: number;
  line: string; // "received from Tunde Bakare"
  rows: { label: string; value: string }[];
  number: string;
  memberName: string;
  phone?: string;
};

/** "Ikeja Market Ajo" → "IKM", "Family Ajo" → "FAM", "Lagos Office Thrift Club" → "LOT". */
export function groupCode(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && w !== 'AJO');
  if (!words.length) return 'AJO';
  if (words.length === 1) return words[0].slice(0, 3).padEnd(3, 'X');
  if (words.length === 2) return (words[0].slice(0, 2) + words[1][0]).padEnd(3, 'X');
  return words.slice(0, 3).map((w) => w[0]).join('');
}

/** Records added in the app carry their save time in the id ("p" + base-36 milliseconds + 4 random characters). */
export function recordedAt(id: string): Date | null {
  const ms = parseInt(id.slice(1, -4), 36);
  if (!/^[a-z][0-9a-z]{8,}$/.test(id) || !Number.isFinite(ms)) return null;
  return ms > Date.UTC(2024, 0, 1) && ms < Date.UTC(2100, 0, 1) ? new Date(ms) : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "Thu 17 Dec 2026, 10:58" when the record was saved on its paid-on day; otherwise just the date. */
export function receiptDate(rec: { id: string; paidOn: string }): string {
  const day = `${shortDate(rec.paidOn)} ${rec.paidOn.slice(0, 4)}`;
  const at = recordedAt(rec.id);
  if (!at) return day;
  const local = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  return local === rec.paidOn ? `${day}, ${pad(at.getHours())}:${pad(at.getMinutes())}` : day;
}

/** "IKM-04-006": group, round, then this payment's place among the round's payments. Payouts end in "P". */
export function receiptNumber(g: Group, data: Pick<AppData, 'payments'>, rec: Payment | Payout, kind: 'in' | 'out'): string {
  const base = `${groupCode(g.name)}-${pad(rec.round)}`;
  if (kind === 'out') return `${base}-P`;
  const inRound = data.payments.filter((p) => p.groupId === g.id && p.round === rec.round).sort((a, b) => (a.paidOn === b.paidOn ? (a.id < b.id ? -1 : 1) : a.paidOn < b.paidOn ? -1 : 1));
  return `${base}-${String(inRound.findIndex((p) => p.id === rec.id) + 1).padStart(3, '0')}`;
}

export function receiptFor(data: AppData, id: string): Receipt | null {
  const payment = data.payments.find((p) => p.id === id);
  const payout = payment ? undefined : data.payouts.find((p) => p.id === id);
  const rec = payment ?? payout;
  const g = rec && data.groups.find((x) => x.id === rec.groupId);
  if (!rec || !g) return null;
  const m = memberById(g, rec.memberId);
  const name = m?.name ?? 'Member';
  const kind = payment ? 'in' : 'out';
  const part = payment && payment.amount < g.amount ? (payment.amount * 2 === g.amount ? ' · half' : ' · part') : '';
  const rows = [
    { label: 'For', value: `Round ${rec.round} ${kind === 'in' ? 'contribution' : 'payout'}${part}` },
    { label: 'Method', value: methodLabel[rec.method] },
    { label: 'Date', value: receiptDate(rec) },
    { label: 'Receipt no.', value: receiptNumber(g, data, rec, kind) },
    ...(data.organiser?.name ? [{ label: kind === 'in' ? 'Recorded by' : 'Paid by', value: data.organiser.name }] : []),
    ...(payment?.note ? [{ label: 'Note', value: payment.note }] : []),
  ];
  return {
    group: g.name,
    kind,
    title: kind === 'in' ? 'Payment receipt' : 'Payout receipt',
    amount: rec.amount,
    line: kind === 'in' ? `received from ${name}` : `paid out to ${name}`,
    rows,
    number: rows[3].value,
    memberName: name,
    phone: m?.phone,
  };
}

export const RECEIPT_FOOT = 'Recorded with Ajo. A record of payment, not a bank receipt.';

/** The same receipt as plain text, for where an image can't go. */
export function receiptText(r: Receipt): string {
  return [`${r.group} · ${r.title}`, `${naira(r.amount)} ${r.line}`, ...r.rows.map((x) => `${x.label}: ${x.value}`), RECEIPT_FOOT].join('\n');
}
