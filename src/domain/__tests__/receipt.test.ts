import { groupCode, receiptDate, receiptFor, receiptNumber, receiptText, recordedAt } from '../receipt';
import { sampleData } from '../sample';
import type { AppData } from '../types';

const data = sampleData();
const ikeja = data.groups.find((g) => !g.sample)!;

test('group codes', () => {
  expect(groupCode('Ikeja Market Ajo')).toBe('IKM');
  expect(groupCode('Family Ajo')).toBe('FAM');
  expect(groupCode('Office Esusu')).toBe('OFE');
  expect(groupCode('Lagos Office Thrift Club')).toBe('LOT');
  expect(groupCode('Ajo')).toBe('AJO');
  expect(groupCode('Yo')).toBe('YOX');
});

test('the save time comes from the record id', () => {
  const at = new Date(2026, 11, 17, 10, 58);
  const id = `p${at.getTime().toString(36)}ab12`;
  expect(recordedAt(id)?.getTime()).toBe(at.getTime());
  expect(recordedAt('0p0001')).toBeNull(); // sample ids carry no time
  expect(receiptDate({ id, paidOn: '2026-12-17' })).toBe('Thu 17 Dec 2026, 10:58');
  expect(receiptDate({ id, paidOn: '2026-12-15' })).toBe('Tue 15 Dec 2026'); // paid earlier, recorded later
  expect(receiptDate({ id: '0p0001', paidOn: '2026-12-15' })).toBe('Tue 15 Dec 2026');
});

test('receipt numbers count payments within the round, oldest first', () => {
  const r4 = data.payments.filter((p) => p.groupId === ikeja.id && p.round === 1).sort((a, b) => (a.paidOn === b.paidOn ? (a.id < b.id ? -1 : 1) : a.paidOn < b.paidOn ? -1 : 1));
  expect(receiptNumber(ikeja, data, r4[0], 'in')).toBe('IKM-01-001');
  expect(receiptNumber(ikeja, data, r4[2], 'in')).toBe('IKM-01-003');
  const payout = data.payouts.find((p) => p.groupId === ikeja.id && p.round === 1)!;
  expect(receiptNumber(ikeja, data, payout, 'out')).toBe('IKM-01-P');
});

test('a payment receipt reads like the design', () => {
  const d: AppData = { ...data, organiser: { name: 'Ngozi Adeyemi' } };
  const p = d.payments.find((x) => x.groupId === ikeja.id)!;
  const r = receiptFor(d, p.id)!;
  expect(r.title).toBe('Payment receipt');
  expect(r.line).toMatch(/^received from /);
  expect(r.rows.map((x) => x.label)).toEqual(['For', 'Method', 'Date', 'Receipt no.', 'Recorded by']);
  expect(r.rows[0].value).toBe(`Round ${p.round} contribution${p.amount < ikeja.amount ? (p.amount * 2 === ikeja.amount ? ' · half' : ' · part') : ''}`);
  expect(receiptText(r)).toContain('not a bank receipt');
  expect(receiptFor(d, 'missing')).toBeNull();
});

test('a payout receipt', () => {
  const p = data.payouts[0];
  const r = receiptFor({ ...data, organiser: undefined }, p.id)!;
  expect(r.title).toBe('Payout receipt');
  expect(r.line).toMatch(/^paid out to /);
  expect(r.rows.some((x) => x.label === 'Recorded by' || x.label === 'Paid by')).toBe(false);
});
