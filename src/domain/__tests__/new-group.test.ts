import { roundCount, roundInfo } from '../ajo';
import { buildGroup, defaultFirstPayout, formatPhone, parseMemberInput, scheduleFor, scheduleHint, shuffle } from '../new-group';

describe('new group schedule', () => {
  it('reads the last Friday of a month as a monthly-last schedule (Figma: Fri 29 Jan 2027)', () => {
    expect(scheduleFor('monthly', '2027-01-29')).toEqual({ kind: 'monthly-last', weekday: 5 });
    expect(scheduleHint(scheduleFor('monthly', '2027-01-29'))).toBe('Pays out on the last Friday of each month.');
  });

  it('reads any other date as the same date each month', () => {
    expect(scheduleFor('monthly', '2027-01-15')).toEqual({ kind: 'monthly-date', day: 15 });
    expect(scheduleHint({ kind: 'monthly-date', day: 22 })).toBe('Pays out on the 22nd of each month.');
  });

  it('reads a weekly date as its weekday', () => {
    expect(scheduleFor('weekly', '2026-12-25')).toEqual({ kind: 'weekly', weekday: 5 });
    expect(scheduleHint({ kind: 'weekly', weekday: 5 })).toBe('Pays out every Friday.');
  });

  it('suggests a Friday at least a week away, or the last Friday of next month', () => {
    expect(defaultFirstPayout('weekly', '2026-12-17')).toBe('2026-12-25');
    expect(defaultFirstPayout('weekly', '2026-12-18')).toBe('2026-12-25');
    expect(defaultFirstPayout('monthly', '2026-12-17')).toBe('2027-01-29');
  });

  it('gives the Figma payout dates for Family Ajo', () => {
    const members = ['Bimpe', 'Segun', 'Ngozi', 'Uche', 'Funke', 'Tola'].map((n, i) => ({ id: 'm' + i, name: n, ...(n === 'Ngozi' ? { isYou: true } : {}) }));
    const g = buildGroup({ name: ' Family Ajo ', amount: 20000, often: 'monthly', firstPayout: '2027-01-29', members, order: members.map((m) => m.id) }, 'g1', '2026-12-17', 0);
    expect(g.name).toBe('Family Ajo');
    expect(roundCount(g)).toBe(6);
    expect([1, 2, 3, 4, 5].map((r) => roundInfo(g, r).payoutDate)).toEqual(['2027-01-29', '2027-02-26', '2027-03-26', '2027-04-30', '2027-05-28']);
    expect(roundInfo(g, 1).dueDate).toBe('2027-01-25'); // "We'll remind you on Mon 25 Jan"
  });
});

describe('adding members', () => {
  const group = [{ name: 'Funke Adeyemi', phone: '0803 412 7781' }];

  it('splits a name and a phone number', () => {
    expect(parseMemberInput('tola adeyemi 08162200934', group)).toEqual({ name: 'Tola Adeyemi', phone: '0816 220 0934' });
    expect(parseMemberInput('Uche Okoro', group)).toEqual({ name: 'Uche Okoro' });
  });

  it('catches a number already in the group (Figma error copy)', () => {
    expect(parseMemberInput('Funmi 0803 412 7781', group)).toEqual({ error: 'Funke Adeyemi already has this number in the group.' });
    expect(parseMemberInput('Funmi +234 803 412 7781', group)).toEqual({ error: 'Funke Adeyemi already has this number in the group.' });
  });

  it('asks for a name when only a number is typed', () => {
    expect(parseMemberInput('0803 000 1111', group)).toHaveProperty('error');
  });

  it('catches a repeated name', () => {
    expect(parseMemberInput('funke adeyemi', group)).toHaveProperty('error');
  });

  it('formats Nigerian numbers', () => {
    expect(formatPhone('+2348034127781')).toBe('0803 412 7781');
  });
});

describe('drawing the payout order', () => {
  it('keeps every member exactly once', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    const out = shuffle(ids, rand);
    expect([...out].sort()).toEqual(ids);
    expect(out).not.toEqual(ids);
  });
});
