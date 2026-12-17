import type { ISODate, Schedule } from './types';

// All arithmetic in UTC so a phone's time zone never shifts a due date.
export const toDate = (d: ISODate) => new Date(d + 'T00:00:00Z');
export const toISO = (d: Date): ISODate => d.toISOString().slice(0, 10);

export function todayISO(now = new Date()): ISODate {
  // The organiser's local calendar day.
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d: ISODate, n: number): ISODate {
  const x = toDate(d);
  x.setUTCDate(x.getUTCDate() + n);
  return toISO(x);
}

export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

function lastWeekdayOfMonth(year: number, month: number, weekday: number): ISODate {
  const last = new Date(Date.UTC(year, month + 1, 0));
  const back = (last.getUTCDay() - weekday + 7) % 7;
  last.setUTCDate(last.getUTCDate() - back);
  return toISO(last);
}

/** Payout date of a round (1-based). */
export function payoutDate(schedule: Schedule, firstPayout: ISODate, round: number): ISODate {
  if (round <= 1) return firstPayout;
  const first = toDate(firstPayout);
  switch (schedule.kind) {
    case 'weekly':
      return addDays(firstPayout, 7 * (round - 1));
    case 'monthly-last': {
      const m = first.getUTCMonth() + (round - 1);
      return lastWeekdayOfMonth(first.getUTCFullYear(), m, schedule.weekday);
    }
    case 'monthly-date': {
      const y = first.getUTCFullYear();
      const m = first.getUTCMonth() + (round - 1);
      const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      return toISO(new Date(Date.UTC(y, m, Math.min(schedule.day, end))));
    }
  }
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Fri 18 Dec" */
export function shortDate(d: ISODate): string {
  const x = toDate(d);
  return `${WD[x.getUTCDay()]} ${x.getUTCDate()} ${MO[x.getUTCMonth()]}`;
}

/** "18 Dec" */
export function dayMonth(d: ISODate): string {
  const x = toDate(d);
  return `${x.getUTCDate()} ${MO[x.getUTCMonth()]}`;
}

/** "today", "yesterday", "tomorrow", or "Fri 18 Dec" */
export function relativeDay(d: ISODate, today: ISODate): string {
  const n = daysBetween(today, d);
  if (n === 0) return 'today';
  if (n === -1) return 'yesterday';
  if (n === 1) return 'tomorrow';
  return shortDate(d);
}

/** Countdown label for a future date: "Today", "Tomorrow", "In 8 days", "In 6 weeks". */
export function countdown(d: ISODate, today: ISODate): string {
  const n = daysBetween(today, d);
  if (n <= 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 14) return `In ${n} days`;
  return `In ${Math.round(n / 7)} weeks`;
}

/** Header for a day of entries: "Today · Thu 17 Dec", or just "Mon 14 Dec" when the relative name is the date itself. */
export function dayHeader(iso: string, today: string): string {
  const rel = relativeDay(iso, today);
  const date = shortDate(iso);
  return rel === date ? date : `${rel.charAt(0).toUpperCase()}${rel.slice(1)} · ${date}`;
}
