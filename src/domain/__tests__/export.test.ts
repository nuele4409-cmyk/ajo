import { displayRound } from '../ajo';
import { dateRange, exportFileName, exportItems, ledgerCSV, ledgerHTML, monthsBack, totals } from '../export';
import { setCurrency } from '../format';
import { sampleData } from '../sample';
import type { AppData } from '../types';

const today = '2026-12-17';
const data = sampleData();
const ikeja = data.groups.find((g) => !g.sample)!;

afterEach(() => setCurrency('NGN'));

test('three months back stays inside short months', () => {
  expect(monthsBack('2026-12-17', 3)).toBe('2026-09-17');
  expect(monthsBack('2026-05-31', 3)).toBe('2026-02-28');
  expect(monthsBack('2026-02-10', 3)).toBe('2025-11-10');
});

test('periods pick the right records, oldest first', () => {
  const all = exportItems(data, { groupId: 'all', period: 'all' }, today);
  expect(all.length).toBe(data.payments.length + data.payouts.length);
  expect(all[0].date <= all.at(-1)!.date).toBe(true);
  const three = exportItems(data, { groupId: 'all', period: '3m' }, today);
  expect(three.every((i) => i.date >= '2026-09-17')).toBe(true);
  const round = exportItems(data, { groupId: ikeja.id, period: 'round' }, today);
  expect(round.length).toBeGreaterThan(0);
  expect(round.every((i) => i.groupId === ikeja.id && i.round === displayRound(ikeja, data, today))).toBe(true);
});

test('date ranges read naturally', () => {
  expect(dateRange([{ date: '2026-10-26' }, { date: '2026-12-17' }])).toBe('26 Oct – 17 Dec 2026');
  expect(dateRange([{ date: '2025-12-30' }, { date: '2026-01-02' }])).toBe('30 Dec 2025 – 2 Jan 2026');
  expect(dateRange([{ date: '2026-12-11' }, { date: '2026-12-17' }])).toBe('11–17 Dec 2026');
  expect(dateRange([{ date: '2026-12-17' }])).toBe('17 Dec 2026');
  expect(dateRange([])).toBe('');
});

test('file names are safe', () => {
  expect(exportFileName('Mama/Papa: Ajo?', today, 'csv')).toBe('Ajo ledger - Mama Papa Ajo - 2026-12-17.csv');
});

test('CSV opens cleanly in Excel', () => {
  setCurrency('KES');
  const d: AppData = { ...data, payments: [{ ...data.payments[0], note: '=SUM(A1), "cash"' }], payouts: [] };
  const csv = ledgerCSV(d, exportItems(d, { groupId: 'all', period: 'all' }, today));
  expect(csv.startsWith('\uFEFFDate,Group,Round,Member,Type,Method,Money in (KES),Paid out (KES),Note\r\n')).toBe(true);
  const line = csv.split('\r\n')[1];
  expect(line).toContain(`,Money in,`);
  expect(line).toContain(`,${data.payments[0].amount},,`);
  expect(line.endsWith(`"'=SUM(A1), ""cash"""`)).toBe(true);
});

test('the PDF statement has totals and escapes names', () => {
  const d: AppData = { ...data, groups: data.groups.map((g) => (g.id === ikeja.id ? { ...g, members: g.members.map((m, i) => (i === 0 ? { ...m, name: '<b>Ada</b>' } : m)) } : g)) };
  const items = exportItems(d, { groupId: ikeja.id, period: 'all' }, today);
  const t = totals(items);
  const html = ledgerHTML(d, { groupId: ikeja.id, period: 'all' }, items, today);
  expect(html).toContain(`Ajo ledger · ${ikeja.name}`);
  expect(html).toContain(`₦${t.moneyIn.toLocaleString('en-US')}`);
  expect(html).not.toContain('<b>Ada</b>');
  expect(html).not.toContain('<th>Group</th>'); // one group: no group column
});
