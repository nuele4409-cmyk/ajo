import { currentRound, dueDaysBefore, fixedRounds, holding, isFinished, lastPaidOutRound, roundCount, roundInfo, settlement } from '../ajo';
import { sampleData } from '../sample';
import type { Group } from '../types';

const TODAY = '2026-12-17';
const data = sampleData();
const [ikeja, office, family] = data.groups;

describe('fixed rounds', () => {
  it('locks Ikeja rounds 1–4: three paid out, the fourth being collected', () => {
    expect(lastPaidOutRound(ikeja, data.payouts)).toBe(3);
    expect(fixedRounds(ikeja, data, TODAY)).toBe(4);
  });
  it('locks nothing in a group that has not started', () => expect(fixedRounds(family, data, TODAY)).toBe(0));
});

describe('due-day changes', () => {
  const moved: Group = { ...ikeja, dueChanges: [{ fromRound: 5, daysBefore: 1 }] };
  it('keep earlier rounds on the old day', () => {
    expect(dueDaysBefore(moved, 4)).toBe(4);
    expect(roundInfo(moved, 4).dueDate).toBe(roundInfo(ikeja, 4).dueDate);
  });
  it('move later rounds to the new day', () => {
    expect(dueDaysBefore(moved, 5)).toBe(1);
    expect(roundInfo(moved, 5).dueDate).toBe('2026-12-24');
  });
});

describe('settling up', () => {
  it('balances against the money held', () => {
    for (const g of [ikeja, office]) {
      const s = settlement(g, data);
      expect(s.payBackTotal - s.collectTotal).toBe(holding(data, [g.id]).held);
    }
  });
  it('asks the members who took a pot to repay what they got beyond what they paid', () => {
    const s = settlement(ikeja, data);
    expect(s.collect.map((l) => [l.member.id, l.tookRound])).toEqual([['ade', 1], ['bisi', 2], ['femi', 3]]);
    for (const l of s.collect) expect(l.amount).toBe(l.received - l.paidIn);
    expect(s.payBack.every((l) => l.received === 0)).toBe(true);
  });
});

describe('ending early', () => {
  const ended: Group = { ...ikeja, endedAfterRound: 3, endedOn: TODAY };
  it('finishes the group after its last payout', () => {
    expect(roundCount(ended)).toBe(3);
    expect(currentRound(ended, TODAY)).toBe(4);
    expect(isFinished(ended, TODAY)).toBe(true);
    expect(isFinished(ikeja, TODAY)).toBe(false);
  });
});
