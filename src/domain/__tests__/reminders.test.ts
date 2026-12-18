import { memberRound } from '../ajo';
import { atKey, groupAlerts, inbox, unread, upcoming } from '../alerts';
import { dueDaysFor } from '../new-group';
import { intlPhone, reminderMessage, smsUrl } from '../remind';
import { sampleData } from '../sample';

const TODAY = '2026-12-17';
const NOW = atKey(TODAY, 10);
const data = sampleData();
const [ikeja] = data.groups;

describe('reminder message', () => {
  it('reads like the Figma example for a member who has paid nothing', () => {
    const mr = memberRound(ikeja, data.payments, 'tunde', 4, TODAY);
    expect(reminderMessage(ikeja, mr, TODAY, 'Ngozi Adeyemi')).toBe(
      'Hi Tunde, a gentle reminder from Ikeja Market Ajo. Your Round 4 contribution of ₦30,000 was due on Mon 14 Dec. Chidi collects tomorrow, Fri 18 Dec. Thank you! – Ngozi',
    );
  });
  it('asks a part payer only for what is left', () => {
    const mr = memberRound(ikeja, data.payments, 'aisha', 4, TODAY);
    expect(reminderMessage(ikeja, mr, TODAY)).toContain('You still owe ₦15,000 of your Round 4 contribution, which was due on Mon 14 Dec.');
  });
  it('builds phone links', () => {
    expect(intlPhone('0803 115 4420')).toBe('2348031154420');
    expect(intlPhone('+44 7700 900123')).toBe('447700900123');
    expect(smsUrl({ id: 'x', name: 'X', phone: '0803 115 4420' }, 'Hi', true)).toBe('sms:08031154420&body=Hi');
  });
});

describe('alerts', () => {
  it('give the Today alerts from the Figma Notifications screen', () => {
    const today = inbox(data, TODAY, NOW).filter((a) => a.date === TODAY);
    expect(today.map((a) => [a.title, a.body, a.hour])).toEqual([
      ['Chidi collects tomorrow', 'Ikeja Market · ₦255,000 in', 8],
      ['Tunde and Aisha are late', 'Ikeja Market · ₦45,000 owed', 8],
    ]);
  });
  it('note the due day at 9:00', () => {
    const due = groupAlerts(ikeja, data, '2026-12-14', '2026-12-14').find((a) => a.kind === 'due');
    expect(due).toMatchObject({ title: 'Contributions due today', body: 'Ikeja Market · ₦30,000 each', hour: 9 });
  });
  it('keep only the latest late alert for a round', () => {
    expect(inbox(data, TODAY, NOW).filter((a) => a.kind === 'late' && a.groupId === 'ikeja')).toHaveLength(1);
  });
  it('count today as unread on a first visit', () => expect(unread(inbox(data, TODAY, NOW), undefined, TODAY)).toHaveLength(2));
  it('respect the reminder switches', () => {
    const quiet = { ...ikeja, alerts: { late: false, payout: false } };
    expect(groupAlerts(quiet, data, TODAY, '2027-01-31').map((a) => a.kind)).toEqual(expect.not.arrayContaining(['late', 'eve']));
    expect(groupAlerts(ikeja, { ...data, prefs: { payoutAlerts: false } }, TODAY, '2027-01-31').some((a) => a.kind === 'eve')).toBe(false);
  });
  it('schedule only the organiser’s own groups, soonest first', () => {
    const next = upcoming(data, TODAY, NOW);
    expect(next.every((a) => a.groupId === 'ikeja')).toBe(true);
    expect(next[0]).toMatchObject({ kind: 'late', date: '2026-12-18' });
    expect(next.length).toBeLessThanOrEqual(60);
  });
  it('hide amounts when asked', () => {
    expect(groupAlerts(ikeja, { ...data, hideAmounts: true }, '2026-12-14', '2026-12-14')[0].body).toBe('Ikeja Market · ₦••••• each');
  });
});

describe('contribution day for new groups', () => {
  it('turns a weekday into days before payout', () => {
    expect(dueDaysFor({ kind: 'weekly', weekday: 5 })).toBe(4); // Monday for a Friday payout
    expect(dueDaysFor({ kind: 'weekly', weekday: 5 }, 5)).toBe(0); // due on payout day
    expect(dueDaysFor({ kind: 'monthly-last', weekday: 5 }, 3)).toBe(2);
  });
});
