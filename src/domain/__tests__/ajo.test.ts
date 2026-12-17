import { currentRound, displayRound, holding, ledger, memberStats, paidLateBy, roundInfo, roundSummary } from '../ajo';
import { countdown, payoutDate, shortDate } from '../dates';
import { initials, naira } from '../format';
import { sampleData } from '../sample';

const TODAY = '2026-12-17';
const data = sampleData();
const [ikeja, office, family] = data.groups;

describe('schedule', () => {
  it('runs Ikeja weekly: due Monday, paid out Friday', () => {
    expect(roundInfo(ikeja, 4)).toMatchObject({ payoutDate: '2026-12-18', dueDate: '2026-12-14' });
    expect(shortDate(roundInfo(ikeja, 4).dueDate)).toBe('Mon 14 Dec');
  });
  it('pays Office out on the last Friday of each month', () => {
    const dates = [1, 2, 3, 4, 5, 6, 7, 8].map((r) => shortDate(payoutDate(office.schedule, office.firstPayout, r)));
    expect(dates).toEqual(['Fri 30 Oct', 'Fri 27 Nov', 'Fri 25 Dec', 'Fri 29 Jan', 'Fri 26 Feb', 'Fri 26 Mar', 'Fri 30 Apr', 'Fri 28 May']);
  });
  it('knows the current round', () => {
    expect(currentRound(ikeja, TODAY)).toBe(4);
    expect(currentRound(office, TODAY)).toBe(3);
    expect(displayRound(family, data, TODAY)).toBe(0);
    expect(countdown(roundInfo(ikeja, 4).payoutDate, TODAY)).toBe('Tomorrow');
    expect(countdown(roundInfo(office, 3).payoutDate, TODAY)).toBe('In 8 days');
  });
});

describe('Ikeja round 4 (matches the Home screen)', () => {
  const s = roundSummary(ikeja, data.payments, 4, TODAY);
  it('has collected ₦255,000 of ₦300,000 with 8 paid in full', () => {
    expect(naira(s.collected)).toBe('₦255,000');
    expect(naira(s.target)).toBe('₦300,000');
    expect(s.paidInFull).toBe(8);
  });
  it('lists Tunde (3 days late) before Aisha (₦15,000 left)', () => {
    expect(s.owing.map((o) => [o.member.id, o.state, o.daysLate, o.left])).toEqual([
      ['tunde', 'late', 3, 30_000],
      ['aisha', 'partial', 3, 15_000],
    ]);
  });
  it('records Tunde paying round 2 one day late', () => {
    const p = data.payments.find((x) => x.memberId === 'tunde' && x.round === 2)!;
    expect(paidLateBy(ikeja, p)).toBe(1);
  });
});

describe('money held', () => {
  it('Ikeja holds ₦255,000', () => expect(holding(data, ['ikeja']).held).toBe(255_000));
  it('Office: in ₦1,000,000, out ₦800,000, holding ₦200,000', () =>
    expect(holding(data, ['office'])).toEqual({ moneyIn: 1_000_000, moneyOut: 800_000, held: 200_000 }));
  it('Family has nothing yet', () => expect(holding(data, ['family']).held).toBe(0));
});

describe('member page', () => {
  it('Tunde: ₦90,000 paid, 3 of 4 rounds, collects round 6', () =>
    expect(memberStats(ikeja, data, 'tunde', TODAY)).toMatchObject({ paidSoFar: 90_000, roundsPaid: 3, roundsSoFar: 4, collectsRound: 6 }));
  it('Ronke has collected round 1', () => expect(memberStats(office, data, 'ronke', TODAY).payout?.round).toBe(1));
  it('Family members have no rounds yet', () => expect(memberStats(family, data, 'bimpe', TODAY).roundsSoFar).toBe(0));
});

describe('ledger', () => {
  it('lists newest first', () => {
    const l = ledger(data);
    expect(l[0].date).toBe(TODAY);
    expect(l.every((x, i) => i === 0 || l[i - 1].date >= x.date)).toBe(true);
  });
});

describe('format', () => {
  it('formats naira', () => {
    expect(naira(-400000)).toBe('−₦400,000');
    expect(naira(50000, { sign: true })).toBe('+₦50,000');
  });
  it('takes initials', () => expect(initials('Ngozi Adeyemi (You)')).toBe('NA'));
});
