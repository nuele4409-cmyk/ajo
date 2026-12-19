import { holding, ledger } from '../ajo';
import { backupData } from '../backup';
import { cancelEntry, correctEntry, findEntry, latestVersion, sameEntry } from '../entries';
import { exportItems } from '../export';
import { sampleData } from '../sample';
import type { Payment } from '../types';

const data = sampleData();
const ikeja = data.groups.find((g) => !g.sample)!;
const pay = data.payments.find((p) => p.groupId === ikeja.id)!;
const out = data.payouts.find((p) => p.groupId === ikeja.id)!;
const TODAY = '2026-12-19';

test('cancelling takes an entry out of the totals but keeps it in the ledger', () => {
  const before = holding(data, [ikeja.id]);
  const d = cancelEntry(data, pay.id, 'duplicate', TODAY);
  expect(d.payments.some((p) => p.id === pay.id)).toBe(false);
  expect(holding(d, [ikeja.id]).moneyIn).toBe(before.moneyIn - pay.amount);
  expect(ledger(d, [ikeja.id]).some((i) => i.id === pay.id)).toBe(false);
  const shown = ledger(d, [ikeja.id], { cancelled: true }).find((i) => i.id === pay.id);
  expect(shown?.cancelled?.reason).toBe('duplicate');
  expect(findEntry(d, pay.id)?.cancelled?.on).toBe(TODAY);
  // Exports and statements count live entries only.
  expect(exportItems(d, { groupId: ikeja.id, period: 'all' }, TODAY).some((i) => i.id === pay.id)).toBe(false);
});

test('a payout can be cancelled too, and cancelling twice changes nothing', () => {
  const d = cancelEntry(data, out.id, 'other', TODAY);
  expect(findEntry(d, out.id)?.kind).toBe('out');
  expect(holding(d, [ikeja.id]).moneyOut).toBe(holding(data, [ikeja.id]).moneyOut - out.amount);
  expect(cancelEntry(d, out.id, 'other', TODAY)).toBe(d);
});

test('correcting keeps the original, marked, and adds the corrected entry', () => {
  const next: Payment = { ...pay, id: 'pnew0001', amount: pay.amount / 2, method: 'pos' };
  const d = correctEntry(data, pay.id, next, TODAY);
  expect(d.payments.find((p) => p.id === 'pnew0001')?.corrects).toBe(pay.id);
  expect(findEntry(d, pay.id)?.cancelled).toMatchObject({ reason: 'corrected', replacedBy: 'pnew0001' });
  expect(holding(d, [ikeja.id]).moneyIn).toBe(holding(data, [ikeja.id]).moneyIn - pay.amount / 2);
  expect(latestVersion(d, pay.id)).toBe('pnew0001');
  // A second correction follows on from the first.
  const d2 = correctEntry(d, 'pnew0001', { ...next, id: 'pnew0002', amount: pay.amount }, TODAY);
  expect(latestVersion(d2, pay.id)).toBe('pnew0002');
  expect(d2.payments.filter((p) => p.groupId === ikeja.id).length).toBe(data.payments.filter((p) => p.groupId === ikeja.id).length);
  // A cancelled entry can't be corrected.
  expect(correctEntry(d2, pay.id, { ...next, id: 'pnew0003' }, TODAY)).toBe(d2);
});

test('sameEntry spots a correction that changes nothing', () => {
  const { id: _id, ...rest } = pay;
  expect(sameEntry(pay, rest)).toBe(true);
  expect(sameEntry(pay, { ...rest, method: pay.method === 'cash' ? 'transfer' : 'cash' })).toBe(false);
});

test('backups keep cancelled entries of the groups they keep', () => {
  const d = cancelEntry(data, pay.id, 'duplicate', TODAY);
  expect(backupData(d).cancelled?.map((c) => c.record.id)).toEqual([pay.id]);
  expect(backupData(data).cancelled).toBeUndefined();
});
