import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { lastPaidOutRound } from '@/domain/ajo';
import { nowKey } from '@/domain/alerts';
import { todayISO } from '@/domain/dates';
import type { BackupEvery } from '@/domain/backup';
import { setCurrency } from '@/domain/format';
import { cancelEntry, correctEntry, findEntry } from '@/domain/entries';
import { buildGroup, type GroupDraft } from '@/domain/new-group';
import { sampleData } from '@/domain/sample';
import type { AppData, CancelReason, Group, Payment, Payout } from '@/domain/types';
import { clearPasscode } from '@/lib/passcode';
import { readJSON, writeJSON } from '@/lib/storage';

const KEY = 'ajo.data.v1';

const fresh = (onboarded: boolean): AppData => ({ version: 1, groups: [], payments: [], payouts: [], hideAmounts: false, onboarded });

function load(): AppData {
  const saved = readJSON<AppData>(KEY);
  if (!saved) return fresh(false); // first launch: show the welcome screens
  return { ...saved, onboarded: saved.onboarded ?? true };
}

/** Time-ordered id: later records sort after earlier ones. */
export const newId = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type Store = {
  data: AppData;
  today: string;
  group: (id: string) => Group | undefined;
  recordPayment: (p: Omit<Payment, 'id'>) => Payment;
  /** One-tap "paid in full" from Home: records what is left with the member's usual method. Undo from the toast. */
  markPaid: (groupId: string, memberId: string, round: number, amount: number) => void;
  recordPayout: (p: Omit<Payout, 'id'>) => Payout;
  removeRecord: (id: string) => void;
  /** Take an entry out of the totals. It stays in the ledger, marked. Undo from the toast. */
  cancelRecord: (id: string, reason: CancelReason) => void;
  /** Replace an entry with a corrected copy; the original stays in the ledger, marked. */
  correctRecord: (id: string, next: Omit<Payment, 'id'> | Omit<Payout, 'id'>) => string | undefined;
  setHideAmounts: (v: boolean) => void;
  /** Leave the welcome screens with either the sample groups or an empty app. */
  finishOnboarding: (start: 'sample' | 'empty') => void;
  setOrganiserName: (name: string) => void;
  createGroup: (d: GroupDraft) => Group;
  /** Remove everything and return to the welcome screens. */
  eraseAll: () => void;
  /** The organiser's own name, from their profile or their member row in any group. */
  organiserName: string | undefined;
  renameGroup: (id: string, name: string) => void;
  /** Contributions due this many days before payout, from `fromRound` on. */
  setDueDays: (id: string, daysBefore: number, fromRound: number) => void;
  /** Swap the payout turns of two members. */
  swapTurns: (id: string, a: string, b: string) => void;
  /** Stop the group after its last payout; Settle Up shows who owes what. */
  endGroup: (id: string) => void;
  /** Remove a group and its payments and payouts. Undo from the toast brings them back. */
  deleteGroup: (id: string) => void;
  /** The app-wide toast after an undoable change. Kept in memory only. */
  notice: { key: number; message: string; undoable: boolean } | undefined;
  undoNotice: () => void;
  clearNotice: () => void;
  /** A plain toast with no Undo, such as "Reminder sent to Tunde". */
  notify: (message: string) => void;
  setGroupAlerts: (id: string, alerts: { late?: boolean; payout?: boolean }) => void;
  setCycleReminder: (id: string, on: boolean) => void;
  setPrefs: (prefs: NonNullable<AppData['prefs']>) => void;
  setBackupEvery: (every: BackupEvery) => void;
  /** Note a backup this phone made, for the Backup screen and the next automatic one. */
  markBackedUp: (last: { at: string; groups: number; entries: number }) => void;
  /** Replace everything on this phone with a restored backup. */
  replaceData: (d: AppData, last: { at: string; groups: number; entries: number }) => void;
  /** Mark the Notifications list as read now; returns when it was last read. */
  markAlertsSeen: () => string | undefined;
};

type Notice = { key: number; message: string; before?: AppData };

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load);
  const [notice, setNotice] = useState<Notice | undefined>();
  const clearNotice = useCallback(() => setNotice(undefined), []);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((d) => {
      const next = fn(d);
      writeJSON(KEY, next);
      return next;
    });
  }, []);

  const store = useMemo<Store>(() => {
    setCurrency(data.prefs?.currency); // every amount below and in the screens uses this symbol
    const today = todayISO();
    const edit = (id: string, fn: (g: Group, d: AppData) => Group) =>
      update((d) => ({ ...d, groups: d.groups.map((g) => (g.id === id && !g.sample ? fn(g, d) : g)) }));
    return {
      data,
      today,
      group: (id) => data.groups.find((g) => g.id === id),
      recordPayment: (p) => {
        const rec = { ...p, id: newId('p') };
        update((d) => ({ ...d, payments: [...d.payments, rec] }));
        return rec;
      },
      markPaid: (groupId, memberId, round, amount) => {
        const g = data.groups.find((x) => x.id === groupId);
        const m = g?.members.find((x) => x.id === memberId);
        if (!g || g.sample || !m || amount <= 0) return;
        const last = [...data.payments].reverse().find((p) => p.groupId === groupId && p.memberId === memberId);
        const rec: Payment = { id: newId('p'), groupId, memberId, round, amount, method: last?.method ?? 'cash', paidOn: today };
        setNotice({ key: Date.now(), message: `Marked ${m.name} paid`, before: data });
        update((d) => ({ ...d, payments: [...d.payments, rec] }));
      },
      recordPayout: (p) => {
        const rec = { ...p, id: newId('o') };
        update((d) => ({ ...d, payouts: [...d.payouts, rec] }));
        return rec;
      },
      removeRecord: (id) =>
        update((d) => ({ ...d, payments: d.payments.filter((x) => x.id !== id), payouts: d.payouts.filter((x) => x.id !== id) })),
      cancelRecord: (id, reason) => {
        const found = findEntry(data, id);
        if (!found || found.cancelled) return;
        const g = data.groups.find((x) => x.id === found.record.groupId);
        if (!g || g.sample) return;
        const who = g.members.find((m) => m.id === found.record.memberId)?.name.split(' ')[0];
        setNotice({ key: Date.now(), message: who ? `${who}’s entry cancelled` : 'Entry cancelled', before: data });
        update((d) => cancelEntry(d, id, reason, today));
      },
      correctRecord: (id, next) => {
        const found = findEntry(data, id);
        const g = found && data.groups.find((x) => x.id === found.record.groupId);
        if (!found || found.cancelled || !g || g.sample) return undefined;
        const rec = { ...next, id: newId(found.kind === 'in' ? 'p' : 'o') } as Payment | Payout;
        setNotice({ key: Date.now(), message: 'Entry corrected', before: data });
        update((d) => correctEntry(d, id, rec, today));
        return rec.id;
      },
      setHideAmounts: (v) => update((d) => ({ ...d, hideAmounts: v })),
      finishOnboarding: (start) => update((d) => (start === 'sample' ? { ...sampleData(), organiser: d.organiser, onboarded: true } : { ...d, onboarded: true })),
      setOrganiserName: (name) => update((d) => ({ ...d, organiser: { name: name.trim() } })),
      createGroup: (draft) => {
        const g = buildGroup(draft, newId('g'), today, data.groups.length, data.prefs?.dueWeekday);
        const you = draft.members.find((m) => m.isYou);
        update((d) => ({ ...d, groups: [...d.groups, g], onboarded: true, organiser: you ? { name: you.name } : d.organiser }));
        return g;
      },
      eraseAll: () => {
        clearPasscode();
        update(() => fresh(false));
      },
      organiserName: data.organiser?.name ?? data.groups.flatMap((g) => g.members).find((m) => m.isYou)?.name,
      renameGroup: (id, name) => edit(id, (g) => ({ ...g, name: name.trim() || g.name })),
      setDueDays: (id, daysBefore, fromRound) =>
        edit(id, (g) => {
          const kept = (g.dueChanges ?? []).filter((c) => c.fromRound < fromRound);
          // Before the first round, the change simply becomes the group's rule.
          if (fromRound <= 1) return { ...g, dueDaysBefore: daysBefore, dueChanges: undefined };
          return { ...g, dueChanges: [...kept, { fromRound, daysBefore }] };
        }),
      swapTurns: (id, a, b) => {
        const g0 = data.groups.find((g) => g.id === id);
        const names = [a, b].map((m) => g0?.members.find((x) => x.id === m)?.name.split(' ')[0]);
        setNotice({ key: Date.now(), message: `${names[0]} and ${names[1]} swapped turns`, before: data });
        edit(id, (g) => {
          const ia = g.order.indexOf(a);
          const ib = g.order.indexOf(b);
          if (ia < 0 || ib < 0) return g;
          const order = [...g.order];
          [order[ia], order[ib]] = [order[ib], order[ia]];
          return { ...g, order };
        });
      },
      endGroup: (id) => edit(id, (g, d) => ({ ...g, endedAfterRound: lastPaidOutRound(g, d.payouts), endedOn: today })),
      deleteGroup: (id) => {
        const group = data.groups.find((g) => g.id === id);
        if (!group || group.sample) return;
        setNotice({ key: Date.now(), message: `${group.name} deleted`, before: data });
        update((d) => ({ ...d, groups: d.groups.filter((g) => g.id !== id), payments: d.payments.filter((p) => p.groupId !== id), payouts: d.payouts.filter((p) => p.groupId !== id), cancelled: d.cancelled?.filter((c) => c.record.groupId !== id) }));
      },
      notice: notice && { key: notice.key, message: notice.message, undoable: !!notice.before },
      // The toast lasts a few seconds, so going back to the saved state undoes just that change.
      undoNotice: () => {
        const before = notice?.before;
        if (before) update(() => before);
        setNotice(undefined);
      },
      clearNotice,
      notify: (message) => setNotice({ key: Date.now(), message }),
      setGroupAlerts: (id, alerts) => edit(id, (g) => ({ ...g, alerts: { ...g.alerts, ...alerts } })),
      setCycleReminder: (id, on) => edit(id, (g) => ({ ...g, remindCycleEnd: on || undefined })),
      setBackupEvery: (every) => update((d) => ({ ...d, backup: { ...d.backup, every } })),
      markBackedUp: (last) => update((d) => ({ ...d, backup: { ...d.backup, last } })),
      replaceData: (restored, last) => update(() => ({ ...restored, version: 1, onboarded: true, backup: { ...restored.backup, last } })),
      setPrefs: (prefs) => update((d) => ({ ...d, prefs: { ...d.prefs, ...prefs } })),
      markAlertsSeen: () => {
        const before = data.alertsSeenAt;
        update((d) => ({ ...d, alertsSeenAt: nowKey() }));
        return before;
      },
    };
  }, [data, update, notice, clearNotice]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
