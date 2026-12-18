import { addDays, toDate, toISO } from './dates';
import type { Group, ISODate, Member, Schedule } from './types';

export type Often = 'weekly' | 'monthly';

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Contributions fall due this many days before each payout: Monday for a Friday payout. */
export const DUE_DAYS_BEFORE = 4;

function isLastWeekdayOfMonth(d: ISODate): boolean {
  const x = toDate(d);
  return toDate(addDays(d, 7)).getUTCMonth() !== x.getUTCMonth();
}

/** The schedule a group follows from its first payout date. */
export function scheduleFor(often: Often, firstPayout: ISODate): Schedule {
  const x = toDate(firstPayout);
  if (often === 'weekly') return { kind: 'weekly', weekday: x.getUTCDay() };
  return isLastWeekdayOfMonth(firstPayout) ? { kind: 'monthly-last', weekday: x.getUTCDay() } : { kind: 'monthly-date', day: x.getUTCDate() };
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${s}`;
}

/** "Pays out every Friday." / "Pays out on the last Friday of each month." / "Pays out on the 15th of each month." */
export function scheduleHint(s: Schedule): string {
  switch (s.kind) {
    case 'weekly':
      return `Pays out every ${WEEKDAY[s.weekday]}.`;
    case 'monthly-last':
      return `Pays out on the last ${WEEKDAY[s.weekday]} of each month.`;
    case 'monthly-date':
      return `Pays out on the ${ordinal(s.day)} of each month.`;
  }
}

/** A sensible first payout: a Friday at least a week away, or the last Friday of next month. */
export function defaultFirstPayout(often: Often, today: ISODate): ISODate {
  if (often === 'weekly') {
    const t = toDate(addDays(today, 7));
    return addDays(toISO(t), (5 - t.getUTCDay() + 7) % 7);
  }
  const t = toDate(today);
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 2, 0));
  last.setUTCDate(last.getUTCDate() - ((last.getUTCDay() - 5 + 7) % 7));
  return toISO(last);
}

/** Phone digits only, with a Nigerian +234 prefix folded to a leading 0, for spotting duplicates. */
export function phoneKey(phone: string): string {
  const d = phone.replace(/\D/g, '');
  return d.startsWith('234') && d.length === 13 ? '0' + d.slice(3) : d;
}

export type ParsedMember = { name: string; phone?: string } | { error: string };

/**
 * Reads what the organiser typed in "Add a member": a name, optionally followed by a phone number.
 * "Funke Adeyemi 0803 412 7781" → name and phone; "Funke" → name only.
 */
export function parseMemberInput(text: string, members: Pick<Member, 'name' | 'phone'>[]): ParsedMember {
  const t = text.trim().replace(/\s+/g, ' ');
  if (!t) return { error: 'Type a name, then the phone number if you have it.' };
  const m = t.match(/^(.*?)[\s,]*(\+?\d[\d\s-]{6,})$/);
  const name = (m ? m[1] : t).trim().replace(/[,\s]+$/, '');
  const phone = m ? m[2].trim() : undefined;
  if (!name) return { error: 'Add a name before the number, e.g. Funke 0803 412 7781.' };
  if (phone) {
    const k = phoneKey(phone);
    if (k.length < 10 || k.length > 14) return { error: 'That phone number looks too short or too long.' };
    const same = members.find((x) => x.phone && phoneKey(x.phone) === k);
    if (same) return { error: `${same.name} already has this number in the group.` };
  }
  const sameName = members.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (sameName) return { error: `${sameName.name} is already in the group. Add a surname to tell them apart.` };
  return { name: titleCase(name), ...(phone ? { phone: formatPhone(phone) } : {}) };
}

function titleCase(s: string): string {
  return s.replace(/(^|[\s'\-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}

/** "08034127781" → "0803 412 7781"; anything else is kept as typed. */
export function formatPhone(p: string): string {
  const k = phoneKey(p);
  return k.length === 11 && k.startsWith('0') ? `${k.slice(0, 4)} ${k.slice(4, 7)} ${k.slice(7)}` : p.trim();
}

/** Fisher–Yates shuffle; `rand` is injectable for tests. */
export function shuffle<T>(xs: T[], rand = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type GroupDraft = {
  name: string;
  amount: number;
  often: Often;
  firstPayout: ISODate;
  members: Member[]; // includes the organiser (isYou)
  order: string[];
};

const ACCENTS: Group['accent'][] = ['brand', 'coral', 'lime'];
const RENDERS: Group['render'][] = ['pot', 'ring', 'receipt', 'cards'];

/** Days before payout that contributions fall due, from Settings › Contribution Day (Monday unless changed). */
export function dueDaysFor(schedule: Schedule, dueWeekday = 1): number {
  if (schedule.kind === 'monthly-date') return DUE_DAYS_BEFORE;
  return (schedule.weekday - dueWeekday + 7) % 7;
}

export function buildGroup(d: GroupDraft, id: string, today: ISODate, existing: number, dueWeekday?: number): Group {
  const schedule = scheduleFor(d.often, d.firstPayout);
  return {
    id,
    name: d.name.trim(),
    amount: d.amount,
    schedule,
    firstPayout: d.firstPayout,
    dueDaysBefore: dueDaysFor(schedule, dueWeekday),
    order: d.order,
    members: d.members,
    accent: ACCENTS[existing % ACCENTS.length],
    render: RENDERS[existing % RENDERS.length],
    createdAt: today,
  };
}
