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
};

export type Payout = {
  id: string;
  groupId: string;
  memberId: string;
  round: number;
  amount: number;
  method: PayMethod;
  paidOn: ISODate;
};

export type AppData = {
  version: 1;
  groups: Group[];
  payments: Payment[];
  payouts: Payout[];
  hideAmounts: boolean;
  onboarded?: boolean; // false until the organiser leaves the welcome screens (older saves count as onboarded)
  organiser?: { name: string };
};
