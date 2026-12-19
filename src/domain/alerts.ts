import { isFinished, memberRound, potSize, roundCount, roundInfo, roundSummary } from './ajo';
import { addDays, daysBetween, shortDate } from './dates';
import { firstName, mask, naira, shortName } from './format';
import type { AppData, Group, ISODate } from './types';

// One list of alerts drives both the Notifications screen (the ones that have fired)
// and the phone's scheduled notifications (the ones still to come), so they always agree.

export type AlertKind = 'due' | 'late' | 'eve' | 'week' | 'cycle';

export type Alert = {
  id: string;
  kind: AlertKind;
  groupId: string;
  date: ISODate;
  hour: number; // local time it goes off
  at: string; // 'YYYY-MM-DDTHH:MM', sortable against `nowKey`
  title: string;
  body: string;
};

export const DUE_HOUR = 9;
export const LATE_HOUR = 8;
const pad = (n: number) => String(n).padStart(2, '0');
export const atKey = (date: ISODate, hour: number, minute = 0) => `${date}T${pad(hour)}:${pad(minute)}`;
export const nowKey = (now = new Date()) => atKey(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, now.getHours(), now.getMinutes());
export const timeLabel = (a: Pick<Alert, 'hour'>) => `${a.hour}:00`;

const on = (v: boolean | undefined) => v !== false;

/** Names in a sentence: "Tunde", "Tunde and Aisha", "3 members". */
function who(names: string[]) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.length} members`;
}

/** Every alert a group gives between two days, inclusive. */
export function groupAlerts(g: Group, data: Pick<AppData, 'payments' | 'prefs' | 'hideAmounts'>, from: ISODate, to: ISODate): Alert[] {
  const money = (n: number) => (data.hideAmounts ? mask() : naira(n));
  const short = shortName(g.name).replace(/ Ajo$/, '');
  const out: Alert[] = [];
  const push = (kind: AlertKind, date: ISODate, hour: number, title: string, body: string, key = '') => {
    if (date < from || date > to) return;
    out.push({ id: `${g.id}:${kind}:${date}${key}`, kind, groupId: g.id, date, hour, at: atKey(date, hour), title, body });
  };
  const payoutAlerts = on(data.prefs?.payoutAlerts) && on(g.alerts?.payout);

  for (let r = 1; r <= roundCount(g); r++) {
    const info = roundInfo(g, r);
    if (info.payoutDate < from && info.dueDate < from) continue;
    if (info.dueDate > to) break;
    const sum = roundSummary(g, data.payments, r, info.payoutDate);

    push('due', info.dueDate, DUE_HOUR, 'Contributions due today', `${short} · ${money(g.amount)} each`);

    if (on(g.alerts?.late)) {
      // Every morning from the day after it was due until payout day, while anyone still owes.
      for (let d = addDays(info.dueDate, 1); d <= info.payoutDate; d = addDays(d, 1)) {
        const late = sum.members.map((m) => memberRound(g, data.payments, m.member.id, r, d)).filter((m) => m.left > 0 && m.daysLate > 0)
          .sort((a, b) => b.daysLate - a.daysLate || a.paid - b.paid); // longest late, then nothing paid, first
        if (late.length === 0) continue;
        const days = late[0].daysLate;
        const title = late.length === 1 ? `${firstName(late[0].member)} is ${days} ${days === 1 ? 'day' : 'days'} late` : `${who(late.map((m) => firstName(m.member)))} are late`;
        push('late', d, LATE_HOUR, title, `${short} · ${money(late.reduce((s, m) => s + m.left, 0))} owed`);
      }
    }

    if (payoutAlerts && info.recipient) {
      const name = info.recipient.isYou ? 'You collect' : `${firstName(info.recipient)} collects`;
      push('eve', addDays(info.payoutDate, -1), LATE_HOUR, `${name} tomorrow`, `${short} · ${money(sum.collected)} in`);
      // Monthly groups also get a progress check a week out.
      const gap = r > 1 ? daysBetween(roundInfo(g, r - 1).payoutDate, info.payoutDate) : 28;
      if (gap > 14) push('week', addDays(info.payoutDate, -7), DUE_HOUR, `${short}: ${sum.paidInFull} of ${g.order.length} paid`, `Payout ${shortDate(info.payoutDate)} to ${info.recipient.name}`);
    }
  }

  if (g.remindCycleEnd && g.endedAfterRound === undefined) {
    const end = roundInfo(g, roundCount(g)).payoutDate;
    push('cycle', end, DUE_HOUR, `${g.name} ends today`, `Pot was ${money(potSize(g))}. Set a new amount when you start the next cycle.`);
  }
  return out;
}

/** Alerts that have gone off in the last two weeks, newest first. Late alerts show only the latest per round. */
export function inbox(data: AppData, today: ISODate, now: string): Alert[] {
  const from = addDays(today, -14);
  const all = data.groups.flatMap((g) => groupAlerts(g, data, from, today)).filter((a) => a.at <= now);
  const seenLate = new Set<string>();
  return all
    .sort((a, b) => (a.at === b.at ? KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (a.id < b.id ? -1 : 1) : a.at < b.at ? 1 : -1))
    .filter((a) => {
      if (a.kind !== 'late') return true;
      const g = data.groups.find((x) => x.id === a.groupId)!;
      const key = `${a.groupId}:${roundOn(g, a.date)}`;
      if (seenLate.has(key)) return false;
      seenLate.add(key);
      return true;
    });
}

/** Within the same minute: who collects first, then who is late. */
const KIND_ORDER: Record<AlertKind, number> = { eve: 0, late: 1, week: 2, due: 3, cycle: 4 };

const roundOn = (g: Group, d: ISODate) => {
  for (let r = 1; r <= roundCount(g); r++) if (roundInfo(g, r).payoutDate >= d) return r;
  return roundCount(g);
};

/** Alerts not yet seen: newer than the last visit, or from today on a first visit. */
export function unread(items: Alert[], seenAt: string | undefined, today: ISODate) {
  return items.filter((a) => (seenAt ? a.at > seenAt : a.date === today));
}

/**
 * The phone notifications to schedule: the organiser's own groups (never the samples),
 * from now on, earliest first. iOS keeps at most 64, so stop well short of that.
 */
export function upcoming(data: AppData, today: ISODate, now: string, days = 35, max = 60): Alert[] {
  return data.groups
    .filter((g) => !g.sample && !isFinished(g, today))
    .flatMap((g) => groupAlerts(g, data, today, addDays(today, days)))
    .filter((a) => a.at > now)
    .sort((a, b) => (a.at < b.at ? -1 : 1))
    .slice(0, max);
}
