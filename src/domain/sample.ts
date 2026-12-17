import { addDays } from './dates';
import { roundInfo } from './ajo';
import type { AppData, Group, Member, PayMethod, Payment, Payout } from './types';

// The three groups from the Figma file. Ikeja Market Ajo is the organiser's own
// group; Office Esusu and Family Ajo are read-only samples.

let seq = 0;
// Sample ids start with "0" so records the organiser adds later (time-based ids) sort after them.
const sid = (p: string) => `0${p}${String(++seq).padStart(4, '0')}`;

const m = (id: string, name: string, phone: string, isYou = false): Member => ({ id, name, phone, ...(isYou ? { isYou } : {}) });

export function sampleData(): AppData {
  seq = 0;
  const you = m('you', 'Ngozi Adeyemi', '0803 555 0142', true);

  const ikeja: Group = {
    id: 'ikeja',
    name: 'Ikeja Market Ajo',
    amount: 30_000,
    schedule: { kind: 'weekly', weekday: 5 },
    firstPayout: '2026-11-27',
    dueDaysBefore: 4, // due Monday, paid out Friday
    members: [
      m('ade', 'Ade Ogunleye', '0802 314 7720'),
      m('bisi', 'Bisi Lawal', '0805 118 9043'),
      m('femi', 'Femi Adebayo', '0813 662 0187'),
      m('chidi', 'Chidi Okafor', '0806 774 2219'),
      m('aisha', 'Aisha Bello', '0809 223 4410'),
      m('tunde', 'Tunde Bakare', '0812 448 1975'),
      you,
      m('kemi', 'Kemi Oladipo', '0816 230 9981'),
      m('yusuf', 'Yusuf Ibrahim', '0703 915 6602'),
      m('emeka', 'Emeka Nwosu', '0817 540 3318'),
    ],
    order: ['ade', 'bisi', 'femi', 'chidi', 'aisha', 'tunde', 'you', 'kemi', 'yusuf', 'emeka'],
    accent: 'brand',
    render: 'pot',
    createdAt: '2026-11-16',
  };

  const office: Group = {
    id: 'office',
    name: 'Office Esusu',
    amount: 50_000,
    schedule: { kind: 'monthly-last', weekday: 5 },
    firstPayout: '2026-10-30',
    dueDaysBefore: 0,
    members: [
      m('ronke', 'Ronke Bello', '0803 412 7765'),
      m('tayo', 'Tayo Martins', '0809 551 2034'),
      m('kola', 'Kola Adewale', '0812 776 4410'),
      you,
      m('ifeoma', 'Ifeoma Obi', '0817 903 2286'),
      m('sola', 'Sola Akande', '0806 228 9157'),
      m('bayo', 'Bayo Ojo', '0705 664 1302'),
      m('zainab', 'Zainab Musa', '0811 340 7728'),
    ],
    order: ['ronke', 'tayo', 'kola', 'you', 'ifeoma', 'sola', 'bayo', 'zainab'],
    accent: 'coral',
    render: 'pot',
    sample: true,
    createdAt: '2026-10-01',
  };

  const family: Group = {
    id: 'family',
    name: 'Family Ajo',
    amount: 20_000,
    schedule: { kind: 'monthly-last', weekday: 5 },
    firstPayout: '2027-01-29',
    dueDaysBefore: 0,
    members: [
      m('bimpe', 'Bimpe Okoro', '0802 117 5590'),
      m('segun', 'Segun Adeyemi', '0813 448 2761'),
      you,
      m('uche', 'Uche Okoro', '0708 925 3314'),
      m('funke', 'Funke Adeyemi', '0805 671 2208'),
      m('tola', 'Tola Adeyemi', '0816 732 0945'),
    ],
    order: ['bimpe', 'segun', 'you', 'uche', 'funke', 'tola'],
    accent: 'lime',
    render: 'ring',
    sample: true,
    createdAt: '2026-12-10',
  };

  const payments: Payment[] = [];
  const payouts: Payout[] = [];
  const pay = (g: Group, memberId: string, round: number, paidOn: string, method: PayMethod, amount = g.amount) =>
    payments.push({ id: sid('p'), groupId: g.id, memberId, round, amount, method, paidOn });
  const out = (g: Group, round: number, method: PayMethod = 'transfer') => {
    const r = roundInfo(g, round);
    payouts.push({ id: sid('o'), groupId: g.id, memberId: g.order[round - 1], round, amount: g.amount * g.order.length, method, paidOn: r.payoutDate });
  };

  // Ikeja: rounds 1–3 complete, round 4 (pays out Fri 18 Dec) still collecting.
  const ikejaHabit: Record<string, [number, PayMethod]> = {
    ade: [2, 'cash'], bisi: [2, 'transfer'], femi: [1, 'pos'], chidi: [1, 'transfer'], aisha: [0, 'cash'],
    you: [2, 'cash'], kemi: [0, 'transfer'], yusuf: [1, 'transfer'], emeka: [0, 'cash'],
  };
  for (let r = 1; r <= 3; r++) {
    const due = roundInfo(ikeja, r).dueDate;
    for (const id of ikeja.order) {
      if (id === 'tunde') continue;
      const [early, method] = ikejaHabit[id];
      pay(ikeja, id, r, addDays(due, -early), method);
    }
    pay(ikeja, 'tunde', r, r === 1 ? '2026-11-22' : r === 2 ? '2026-12-01' : '2026-12-07', 'transfer');
    out(ikeja, r);
  }
  pay(ikeja, 'ade', 4, '2026-12-12', 'cash');
  pay(ikeja, 'bisi', 4, '2026-12-12', 'transfer');
  pay(ikeja, 'you', 4, '2026-12-12', 'cash');
  pay(ikeja, 'femi', 4, '2026-12-13', 'pos');
  pay(ikeja, 'chidi', 4, '2026-12-13', 'transfer');
  pay(ikeja, 'yusuf', 4, '2026-12-14', 'transfer');
  pay(ikeja, 'emeka', 4, '2026-12-14', 'cash');
  pay(ikeja, 'kemi', 4, '2026-12-17', 'transfer');
  pay(ikeja, 'aisha', 4, '2026-12-17', 'cash', 15_000);

  // Office: rounds 1–2 paid out; round 3 (Fri 25 Dec) half collected.
  for (const r of [1, 2]) {
    const due = roundInfo(office, r).dueDate;
    for (const id of office.order) pay(office, id, r, addDays(due, id === 'you' ? -4 : -7), id === 'you' ? 'cash' : 'transfer');
    out(office, r);
  }
  pay(office, 'tayo', 3, '2026-12-11', 'transfer');
  pay(office, 'you', 3, '2026-12-14', 'cash');
  pay(office, 'ronke', 3, '2026-12-17', 'transfer');
  pay(office, 'kola', 3, '2026-12-17', 'transfer');

  return { version: 1, groups: [ikeja, office, family], payments, payouts, hideAmounts: false };
}
