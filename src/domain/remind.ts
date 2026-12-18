import { roundInfo, type MemberRound } from './ajo';
import { daysBetween, shortDate } from './dates';
import { firstName, naira } from './format';
import type { Group, ISODate, Member } from './types';

/** The message a member gets: their own amount, due day and who collects next, in the organiser's voice. */
export function reminderMessage(g: Group, mr: MemberRound, today: ISODate, organiser?: string): string {
  const { member, round, paid, left, dueDate } = mr;
  const n = daysBetween(today, dueDate);
  const when = n < 0 ? `was due on ${shortDate(dueDate)}` : n === 0 ? 'is due today' : `is due on ${shortDate(dueDate)}`;
  const owed = paid > 0 ? `You still owe ${naira(left)} of your Round ${round} contribution, which ${when}.` : `Your Round ${round} contribution of ${naira(left)} ${when}.`;
  const { recipient, payoutDate } = roundInfo(g, round);
  const p = daysBetween(today, payoutDate);
  const day = p === 0 ? 'today' : p === 1 ? `tomorrow, ${shortDate(payoutDate)}` : `on ${shortDate(payoutDate)}`;
  const collects = !recipient ? '' : recipient.id === member.id ? ` Your payout is ${day}.` : ` ${recipient.isYou ? 'I collect' : `${firstName(recipient)} collects`} ${day}.`;
  const sign = organiser ? ` – ${organiser.split(' ')[0]}` : '';
  return `Hi ${firstName(member)}, a gentle reminder from ${g.name}. ${owed}${collects} Thank you!${sign}`;
}

/** "0803 115 4420" → "2348031154420"; numbers already in international form keep their code. */
export function intlPhone(phone: string): string {
  const d = phone.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  if (d.startsWith('0') && d.length === 11) return `234${d.slice(1)}`;
  return d;
}

export const hasPhone = (m: Member) => !!m.phone && m.phone.replace(/\D/g, '').length >= 7;

export const whatsAppUrl = (m: Member, text: string) => `https://wa.me/${intlPhone(m.phone ?? '')}?text=${encodeURIComponent(text)}`;

/** iOS joins the body with "&", Android with "?". */
export const smsUrl = (m: Member, text: string, ios: boolean) => `sms:${(m.phone ?? '').replace(/[^\d+]/g, '')}${ios ? '&' : '?'}body=${encodeURIComponent(text)}`;
