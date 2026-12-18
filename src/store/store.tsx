import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { todayISO } from '@/domain/dates';
import { buildGroup, type GroupDraft } from '@/domain/new-group';
import { sampleData } from '@/domain/sample';
import type { AppData, Group, Payment, Payout } from '@/domain/types';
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
  recordPayout: (p: Omit<Payout, 'id'>) => Payout;
  removeRecord: (id: string) => void;
  setHideAmounts: (v: boolean) => void;
  /** Leave the welcome screens with either the sample groups or an empty app. */
  finishOnboarding: (start: 'sample' | 'empty') => void;
  setOrganiserName: (name: string) => void;
  createGroup: (d: GroupDraft) => Group;
  /** Remove everything and return to the welcome screens. */
  eraseAll: () => void;
  /** The organiser's own name, from their profile or their member row in any group. */
  organiserName: string | undefined;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((d) => {
      const next = fn(d);
      writeJSON(KEY, next);
      return next;
    });
  }, []);

  const store = useMemo<Store>(() => {
    const today = todayISO();
    return {
      data,
      today,
      group: (id) => data.groups.find((g) => g.id === id),
      recordPayment: (p) => {
        const rec = { ...p, id: newId('p') };
        update((d) => ({ ...d, payments: [...d.payments, rec] }));
        return rec;
      },
      recordPayout: (p) => {
        const rec = { ...p, id: newId('o') };
        update((d) => ({ ...d, payouts: [...d.payouts, rec] }));
        return rec;
      },
      removeRecord: (id) =>
        update((d) => ({ ...d, payments: d.payments.filter((x) => x.id !== id), payouts: d.payouts.filter((x) => x.id !== id) })),
      setHideAmounts: (v) => update((d) => ({ ...d, hideAmounts: v })),
      finishOnboarding: (start) => update((d) => (start === 'sample' ? { ...sampleData(), organiser: d.organiser, onboarded: true } : { ...d, onboarded: true })),
      setOrganiserName: (name) => update((d) => ({ ...d, organiser: { name: name.trim() } })),
      createGroup: (draft) => {
        const g = buildGroup(draft, newId('g'), today, data.groups.length);
        const you = draft.members.find((m) => m.isYou);
        update((d) => ({ ...d, groups: [...d.groups, g], onboarded: true, organiser: you ? { name: you.name } : d.organiser }));
        return g;
      },
      eraseAll: () => update(() => fresh(false)),
      organiserName: data.organiser?.name ?? data.groups.flatMap((g) => g.members).find((m) => m.isYou)?.name,
    };
  }, [data, update]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
