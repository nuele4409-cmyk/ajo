import { backupData, backupDue, backupName, backupTime, extraBackups, hasBackupContent, makeBackup, parseBackupName, readBackup, sortBackups } from '../backup';
import { sampleData } from '../sample';
import type { AppData } from '../types';

// The sample set: one editable group (Ikeja Market Ajo) and two view-only ones.
const sample = sampleData();
const viewOnly: AppData = { ...sample, groups: sample.groups.filter((g) => g.sample) };
const own = sample.groups.find((g) => !g.sample)!;
const mine: AppData = {
  ...viewOnly,
  groups: [...viewOnly.groups, { ...own, id: 'mine', name: 'Office Ajo' }],
  payments: [...sample.payments, { ...sample.payments[0], id: 'pm1', groupId: 'mine' }],
};

test('file names carry the time and counts, and read back', () => {
  const name = backupName('2026-12-19T08:12', { groups: 3, entries: 64 });
  expect(name).toBe('ajo-20261219-0812-3g-64e.json');
  expect(parseBackupName(name)).toEqual({ name, at: '2026-12-19T08:12', groups: 3, entries: 64 });
  expect(parseBackupName('notes.txt')).toBeNull();
});

test('newest first, and only the newest three are kept', () => {
  const names = ['ajo-20261210-0800-1g-1e.json', 'ajo-20261219-0812-1g-4e.json', 'junk.json', 'ajo-20261218-0900-1g-3e.json', 'ajo-20261212-0800-1g-2e.json'];
  expect(sortBackups(names).map((b) => b.at)).toEqual(['2026-12-19T08:12', '2026-12-18T09:00', '2026-12-12T08:00', '2026-12-10T08:00']);
  expect(extraBackups(names)).toEqual(['ajo-20261210-0800-1g-1e.json']);
  expect(extraBackups(names.slice(0, 3))).toEqual([]);
  // the file just written can show up in the listing too
  expect(extraBackups([...names.slice(0, 4), names[1]])).toEqual([]);
});

test('view-only sample groups are never backed up', () => {
  expect(hasBackupContent(viewOnly)).toBe(false);
  expect(hasBackupContent(sample)).toBe(true);
  expect(hasBackupContent(mine)).toBe(true);
  const d = backupData(mine);
  expect(d.groups.map((g) => g.id)).toEqual(['mine']);
  expect(d.payments.every((p) => p.groupId === 'mine')).toBe(true);
  expect(d.payouts).toEqual([]);
});

test('a backup reads back, and anything else is refused', () => {
  const b = makeBackup(mine, '2026-12-19T08:12');
  expect(b.meta).toMatchObject({ groups: 1, entries: 1 });
  expect(b.name).toBe('ajo-20261219-0812-1g-1e.json');
  expect(readBackup(b.json).data.groups[0].name).toBe('Office Ajo');
  expect(() => readBackup('{"app":"other"}')).toThrow('Not an Ajo backup');
  expect(() => readBackup('{"app":"ajo","format":1,"data":{"groups":[]}}')).toThrow('Not an Ajo backup');
});

test('when an automatic backup is due', () => {
  const now = '2026-12-19T08:00';
  expect(backupDue(undefined, 'day', now)).toBe(true);
  expect(backupDue('2026-12-19T07:00', 'day', now)).toBe(false);
  expect(backupDue('2026-12-18T23:59', 'day', now)).toBe(true);
  expect(backupDue('2026-12-13T09:00', 'week', now)).toBe(false);
  expect(backupDue('2026-12-12T09:00', 'week', now)).toBe(true);
  expect(backupDue(undefined, 'manual', now)).toBe(false);
});

test('backup times read naturally', () => {
  expect(backupTime('2026-12-19T08:12', '2026-12-19')).toBe('Today, 08:12');
  expect(backupTime('2026-12-19T08:12', '2026-12-19', false)).toBe('Today 08:12');
  expect(backupTime('2026-12-14T08:10', '2026-12-19')).toMatch(/14 Dec, 08:10$/);
});
