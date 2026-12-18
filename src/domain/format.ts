import type { Member, PayMethod } from './types';

/** ₦255,000 — whole naira, grouped. Negative values get a true minus sign. */
export function naira(n: number, opts: { sign?: boolean } = {}): string {
  const abs = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const s = n < 0 ? '−' : opts.sign && n > 0 ? '+' : '';
  return `${s}₦${abs}`;
}

export const MASK = '₦•••••';

export const methodLabel: Record<PayMethod, string> = { cash: 'Cash', transfer: 'Transfer', pos: 'POS' };

export function initials(name: string): string {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase();
}

export const displayName = (m: Member) => (m.isYou ? `${m.name} (You)` : m.name);
export const firstName = (m: Member) => m.name.split(' ')[0];

export function plural(n: number, one: string, many = one + 's') {
  return `${n} ${n === 1 ? one : many}`;
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "Ikeja Market Ajo" → "Ikeja Market" for tight rows; names that are only "X Ajo" stay whole. */
export function shortName(groupName: string) {
  const short = groupName.replace(/ Ajo$/, '');
  return short.includes(' ') ? short : groupName;
}

/** " · Half" or " · Part" when a payment is less than the full contribution. */
export function share(amount: number, full: number) {
  if (amount >= full) return '';
  return amount * 2 === full ? ' · Half' : ' · Part';
}
