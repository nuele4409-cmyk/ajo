import type { Member, PayMethod } from './types';

export type CurrencyCode = 'NGN' | 'GHS' | 'KES' | 'ZAR' | 'USD' | 'GBP';

/** Settings › Currency. Ajo only changes the symbol; it never converts money. */
export const CURRENCIES: { code: CurrencyCode; name: string; symbol: string }[] = [
  { code: 'NGN', name: 'Naira', symbol: '₦' },
  { code: 'GHS', name: 'Cedi', symbol: 'GH₵' },
  { code: 'KES', name: 'Shilling', symbol: 'KSh' },
  { code: 'ZAR', name: 'Rand', symbol: 'R' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'GBP', name: 'Pound', symbol: '£' },
];

let current = CURRENCIES[0];

/** Set by the store from Settings, before anything renders. */
export function setCurrency(code: CurrencyCode | undefined) {
  current = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export const currency = () => current;

/** "₦" or "KSh " — letter symbols get a space before the number. */
export const symbol = () => (/[A-Za-z]$/.test(current.symbol) ? `${current.symbol} ` : current.symbol);

/** ₦255,000 — whole units, grouped. Negative values get a true minus sign. */
export function naira(n: number, opts: { sign?: boolean } = {}): string {
  const abs = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const s = n < 0 ? '−' : opts.sign && n > 0 ? '+' : '';
  return `${s}${symbol()}${abs}`;
}

/** Shown in place of every amount when Hide Amounts is on. */
export const mask = () => `${symbol()}•••••`;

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
