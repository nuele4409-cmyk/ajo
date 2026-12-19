// Help › How it works. Amounts follow Settings › Currency.
import { naira } from './format';

export type Guide = { id: string; row: string; title: { a: string; b: string }; intro: string; sections: { title: string; body: string }[] };

export function guides(os: 'ios' | 'android' | 'web' | string): Guide[] {
  const cloud = os === 'android' ? 'Google Drive' : 'iCloud';
  const account = os === 'android' ? 'Google account' : 'Apple ID';
  return [
    {
      id: 'rounds',
      row: 'How rounds and payouts work',
      title: { a: 'How rounds', b: 'work.' },
      intro: 'Every round, each member pays the same amount. The whole pot goes to one person, in the order you set when you created the group.',
      sections: [
        { title: 'An example', body: `10 members pay ${naira(30000)} every Friday. The pot is ${naira(300000)}. Ade collects in Round 1, Bisi in Round 2, and so on until all 10 have collected.` },
        { title: 'If someone pays late', body: 'Pay out what you collected. When the late money arrives, it goes to that round’s collector. Ajo keeps track of who is still owed.' },
        { title: 'When it ends', body: 'The group finishes when everyone has collected once, so everyone has taken out exactly what they paid in.' },
      ],
    },
    {
      id: 'part-payments',
      row: 'Part payments and advances',
      title: { a: 'Part payments and', b: 'advances.' },
      intro: 'Members don’t always pay everything at once. Record what they gave and Ajo shows what’s left.',
      sections: [
        { title: 'Part payments', body: `Aisha paid ${naira(15000)} of ${naira(30000)}. She shows as “${naira(15000)} left” until the rest comes in.` },
        { title: 'Paying more than owed', body: 'Keep the extra as an advance on their next round, or change the amount you typed.' },
        { title: 'Corrections', body: 'Entries are never deleted. A correction adds a new entry, so the history always adds up.' },
      ],
    },
    {
      id: 'late-money',
      row: 'Late money and short pots',
      title: { a: 'Late money and', b: 'short pots.' },
      intro: 'Sometimes the pot isn’t full on payout day.',
      sections: [
        { title: 'Pay out what you have', body: 'Record the payout with what you collected. Ajo notes how much that collector is still owed.' },
        { title: 'When late money arrives', body: 'It goes straight to that round’s collector, not into the next pot.' },
        { title: 'Reminders', body: 'Ajo flags anyone who is late and lets you send a polite reminder on WhatsApp or SMS.' },
      ],
    },
    {
      id: 'backups',
      row: 'Backups and restoring',
      title: { a: 'Backups and', b: 'restoring.' },
      intro: `Your ledger lives on this phone. Backups keep a copy in your own ${cloud}.`,
      sections: [
        { title: 'Automatic backups', body: 'Ajo backs up once a day when you open it, and keeps your last three backups. You can also back up any time in Settings › Backup.' },
        { title: 'Restoring', body: 'On a new phone, tap Restore from Backup on the welcome screen and pick a backup.' },
        { title: 'Privacy', body: `Backups never come to us. Only your ${account} can open them.` },
      ],
    },
  ];
}
