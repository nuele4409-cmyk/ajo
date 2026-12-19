// Export Ledger: the records for one group or all of them, as a PDF to print or a CSV for Excel.
import { displayRound, ledger, memberById, type LedgerItem } from './ajo';
import { shortDate } from './dates';
import { currency, methodLabel, naira } from './format';
import type { AppData, ISODate } from './types';

export type ExportPeriod = 'round' | '3m' | 'all';
export type ExportFormat = 'pdf' | 'csv';
export type ExportPick = { groupId: string | 'all'; period: ExportPeriod };

const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The same day three months back, kept inside short months: 31 May → 28 Feb. */
export function monthsBack(today: ISODate, n: number): ISODate {
  const [y, m, d] = today.split('-').map(Number);
  const t = y * 12 + (m - 1) - n;
  const yy = Math.floor(t / 12);
  const mm = (t % 12) + 1;
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** The chosen records, oldest first, as a statement reads. "This round" means each group's current round. */
export function exportItems(data: AppData, pick: ExportPick, today: ISODate): LedgerItem[] {
  const groups = data.groups.filter((g) => pick.groupId === 'all' || g.id === pick.groupId);
  const rounds = new Map(groups.map((g) => [g.id, displayRound(g, data, today)]));
  const from = pick.period === '3m' ? monthsBack(today, 3) : '';
  return ledger(data, groups.map((g) => g.id))
    .filter((i) => (pick.period === 'round' ? i.round === rounds.get(i.groupId) : i.date >= from))
    .reverse();
}

/** "26 Oct – 17 Dec 2026", "11–17 Dec 2026"; the year shows twice only when the range crosses one. */
export function dateRange(items: { date: ISODate }[]): string {
  if (!items.length) return '';
  const day = (d: ISODate) => `${Number(d.slice(8, 10))} ${MO[Number(d.slice(5, 7)) - 1]}`;
  const a = items[0].date;
  const b = items.at(-1)!.date;
  if (a === b) return `${day(a)} ${a.slice(0, 4)}`;
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8, 10))}–${day(b)} ${b.slice(0, 4)}`;
  return a.slice(0, 4) === b.slice(0, 4) ? `${day(a)} – ${day(b)} ${b.slice(0, 4)}` : `${day(a)} ${a.slice(0, 4)} – ${day(b)} ${b.slice(0, 4)}`;
}

export function exportTitle(data: AppData, pick: ExportPick) {
  return pick.groupId === 'all' ? 'All groups' : (data.groups.find((g) => g.id === pick.groupId)?.name ?? 'Group');
}

/** "Ajo ledger - Ikeja Market Ajo - 2026-12-19.csv": no characters a file system might refuse. */
export function exportFileName(title: string, today: ISODate, format: ExportFormat) {
  const safe = title.replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim();
  return `Ajo ledger - ${safe} - ${today}.${format}`;
}

type Row = { date: ISODate; group: string; round: number; member: string; type: 'Money in' | 'Payout'; method: string; amount: number; note: string };

function rows(data: AppData, items: LedgerItem[]): Row[] {
  return items.map((i) => {
    const g = data.groups.find((x) => x.id === i.groupId)!;
    return {
      date: i.date,
      group: g.name,
      round: i.round,
      member: memberById(g, i.memberId)?.name ?? 'Member',
      type: i.kind === 'in' ? 'Money in' : 'Payout',
      method: methodLabel[i.kind === 'in' ? i.payment.method : i.payout.method],
      amount: i.amount,
      note: i.kind === 'in' ? (i.payment.note ?? '') : '',
    };
  });
}

const cell = (v: string | number) => {
  const s = String(v);
  // Quote anything with a comma, quote or line break; a leading = + - @ would run as a formula in Excel.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV that opens cleanly in Excel: a byte-order mark for ₦ and names, plain numbers for amounts so they sum. */
export function ledgerCSV(data: AppData, items: LedgerItem[]): string {
  const code = currency().code;
  const head = ['Date', 'Group', 'Round', 'Member', 'Type', 'Method', `Money in (${code})`, `Paid out (${code})`, 'Note'];
  const body = rows(data, items).map((r) => [r.date, r.group, r.round, r.member, r.type, r.method, r.type === 'Money in' ? r.amount : '', r.type === 'Payout' ? r.amount : '', r.note]);
  return '\uFEFF' + [head, ...body].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function totals(items: LedgerItem[]) {
  const moneyIn = items.filter((i) => i.kind === 'in').reduce((s, i) => s + i.amount, 0);
  const moneyOut = items.filter((i) => i.kind === 'out').reduce((s, i) => s + i.amount, 0);
  return { moneyIn, moneyOut, net: moneyIn - moneyOut };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PERIOD: Record<ExportPeriod, string> = { round: 'This round', '3m': 'Last 3 months', all: 'All time' };

/** A printable A4 statement for the PDF. */
export function ledgerHTML(data: AppData, pick: ExportPick, items: LedgerItem[], today: ISODate): string {
  const title = exportTitle(data, pick);
  const t = totals(items);
  const many = pick.groupId === 'all';
  const body = rows(data, items)
    .map(
      (r) =>
        `<tr><td>${esc(shortDate(r.date))}</td><td>${esc(r.member)}${r.note ? `<div class="note">${esc(r.note)}</div>` : ''}</td>${many ? `<td>${esc(r.group)}</td>` : ''}<td>${r.round}</td><td>${esc(r.type === 'Payout' ? 'Payout' : r.method)}</td><td class="amt ${r.type === 'Payout' ? 'out' : 'in'}">${esc(naira(r.type === 'Payout' ? -r.amount : r.amount, { sign: true }))}</td></tr>`,
    )
    .join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(exportFileName(title, today, 'pdf'))}</title><style>
@page { size: A4; margin: 18mm 16mm; }
* { box-sizing: border-box; }
body { font-family: -apple-system, 'Helvetica Neue', Roboto, Arial, sans-serif; color: #111113; font-size: 10.5pt; margin: 0; }
h1 { font-size: 22pt; letter-spacing: -0.02em; margin: 0 0 2pt; }
.sub { color: #6e6e73; margin: 0 0 16pt; }
.bar { height: 4pt; width: 56pt; background: #0b5d43; border-radius: 2pt; margin-bottom: 14pt; }
.sum { display: flex; gap: 8pt; margin-bottom: 16pt; }
.sum div { flex: 1; background: #f4f4f5; border-radius: 10pt; padding: 10pt 12pt; }
.sum span { display: block; color: #6e6e73; font-size: 9pt; margin-bottom: 3pt; }
.sum b { font-size: 14pt; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; color: #6e6e73; font-weight: 500; font-size: 9pt; padding: 6pt 6pt; border-bottom: 1pt solid #d9d9dc; }
td { padding: 6pt; border-bottom: 0.5pt solid #ececee; vertical-align: top; }
tr { page-break-inside: avoid; }
.amt { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 600; }
th.amt { font-weight: 500; }
.in { color: #0b5d43; }
.note { color: #6e6e73; font-size: 9pt; }
.foot { color: #8e8e93; font-size: 8.5pt; margin-top: 16pt; }
</style></head><body>
<div class="bar"></div>
<h1>Ajo ledger · ${esc(title)}</h1>
<p class="sub">${PERIOD[pick.period]} · ${esc(dateRange(items))} · ${items.length} ${items.length === 1 ? 'entry' : 'entries'}${data.organiser?.name ? ` · Kept by ${esc(data.organiser.name)}` : ''}</p>
<div class="sum"><div><span>Money in</span><b>${esc(naira(t.moneyIn))}</b></div><div><span>Paid out</span><b>${esc(naira(t.moneyOut))}</b></div><div><span>Difference</span><b>${esc(naira(t.net))}</b></div></div>
<table><thead><tr><th>Date</th><th>Member</th>${many ? '<th>Group</th>' : ''}<th>Round</th><th>Method</th><th class="amt">Amount</th></tr></thead><tbody>${body}</tbody></table>
<p class="foot">Exported from Ajo on ${esc(shortDate(today))}. Ajo keeps the record. It never holds or moves money.</p>
</body></html>`;
}
