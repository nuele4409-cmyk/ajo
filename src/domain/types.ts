import type { BackupEvery } from './backup';
import type { CurrencyCode } from './format';
// Calendar dates are 'YYYY-MM-DD' strings: an ajo runs on days, not instants.
export type ISODate = string;

export type PayMethod = 'cash' | 'transfer' | 'pos';

export type Schedule =
  | { kind: 'weekly'; weekday: number } // 0 = Sunday … 6 = Saturday; payout day
  | { kind: 'monthly-last'; weekday: number } // last <weekday> of each month
  | { kind: 'monthly-date'; day: number }; // same date each month (clamped to month end)

export type Member = {
  id: string;
  name: string;
  phone?: string;
  isYou?: boolean;
};

export type Group = {
  id: string;
  name: string;
  amount: number; // each member's contribution per round, in naira
  schedule: Schedule;
  firstPayout: ISODate; // payout date of round 1
  dueDaysBefore: number; // contributions are due this many days before payout
  order: string[]; // member ids in payout order: order[0] collects round 1
  members: Member[];
  accent: 'brand' | 'coral' | 'lime';
  render: 'pot' | 'receipt' | 'ring' | 'cards';
  sample?: boolean; // sample groups are read-only
  createdAt: ISODate;
  /** Set when the organiser ends the group early: the last round that was paid out (0 = none). */
  endedAfterRound?: number;
  endedOn?: ISODate;
  /** Due-day changes, oldest first. Each applies from its round on, so nobody already owing becomes late. */
  dueChanges?: { fromRound: number; daysBefore: number }[];
  /** Group Settings › Reminders. Missing means on. */
  alerts?: { late?: boolean; payout?: boolean };
  /** "Remind Me" on the Contribution screen: an alert on the day the cycle ends. */
  remindCycleEnd?: boolean;
};

export type Payment = {
  id: string;
  groupId: string;
  memberId: string;
  round: number;
  amount: number;
  method: PayMethod;
  paidOn: ISODate;
  note?: string;
  /** Set on a corrected entry: the id of the entry it replaces. */
  corrects?: string;
};

export type Payout = {
  id: string;
  groupId: string;
  memberId: string;
  round: number;
  amount: number;
  method: PayMethod;
  paidOn: ISODate;
  corrects?: string;
};

export type CancelReason = 'duplicate' | 'wrong-member' | 'other' | 'corrected';

/** An entry taken out of the totals. It stays in the ledger, marked, so the history is complete. */
export type Cancelled =
  | { kind: 'in'; record: Payment; on: ISODate; reason: CancelReason; replacedBy?: string }
  | { kind: 'out'; record: Payout; on: ISODate; reason: CancelReason; replacedBy?: string };

export type AppData = {
  version: 1;
  groups: Group[];
  payments: Payment[];
  payouts: Payout[];
  /** Cancelled and corrected entries. Never counted; shown in the ledger, marked. */
  cancelled?: Cancelled[];
  hideAmounts: boolean;
  onboarded?: boolean; // false until the organiser leaves the welcome screens (older saves count as onboarded)
  organiser?: { name: string };
  /** Settings › Reminders. Missing values mean the defaults. */
  prefs?: {
    payoutAlerts?: boolean; // the day before each payout; default on
    dueWeekday?: number; // day new groups collect on, 0 = Sunday; default Monday
    currency?: CurrencyCode; // symbol shown on amounts; default naira
    lock?: boolean; // Face ID / passcode lock; the passcode itself is kept in the secure store
  };
  /** Settings › Backup. `every` missing means daily; `last` is the newest backup this phone made or restored. */
  backup?: { every?: BackupEvery; last?: { at: string; groups: number; entries: number } };
  /** When the Notifications list was last opened, as 'YYYY-MM-DDTHH:MM' local time. */
  alertsSeenAt?: string;
};
