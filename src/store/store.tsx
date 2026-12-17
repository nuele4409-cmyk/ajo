import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { todayISO } from '@/domain/dates';
import { sampleData } from '@/domain/sample';
import type { AppData, Group, Payment, Payout } from '@/domain/types';
import { readJSON, writeJSON } from '@/lib/storage';

const KEY = 'ajo.data.v1';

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
  resetToSample: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => readJSON<AppData>(KEY) ?? sampleData());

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
      resetToSample: () => update(() => sampleData()),
    };
  }, [data, update]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
