import { reverseTipFromPerPerson, suggestNiceTotal } from '../fairness';

describe('suggestNiceTotal', () => {
  it('suggests the next $5/$10 multiple when close', () => {
    // $49.60 -> even $50 for 40¢
    expect(suggestNiceTotal(4960)).toEqual({ targetCents: 5000, deltaCents: 40 });
    // $98.41 -> $100 for $1.59
    expect(suggestNiceTotal(9841)).toEqual({ targetCents: 10000, deltaCents: 159 });
  });

  it('falls back to the next whole dollar when $5 is too far', () => {
    // $41.30: $50 is $8.70 away, $45 is $3.70 away — both too far; next dollar
    expect(suggestNiceTotal(4130)).toEqual({ targetCents: 4200, deltaCents: 70 });
  });

  it('stays quiet when the total is already nice or tiny', () => {
    expect(suggestNiceTotal(5000)).toBeNull();
    expect(suggestNiceTotal(4200)).toBeNull();
    expect(suggestNiceTotal(350)).toBeNull(); // under $5 — don't pester
    expect(suggestNiceTotal(0)).toBeNull();
  });

  it('works for zero-decimal currencies (¥100 as the whole-unit step)', () => {
    // ¥4,960 -> ¥5,000 for ¥40
    expect(suggestNiceTotal(4960, 100)).toEqual({ targetCents: 5000, deltaCents: 40 });
  });
});

describe('reverseTipFromPerPerson', () => {
  it('back-solves the tip from a desired per-person amount', () => {
    // $84.50 bill, 3 people want to pay $33 each -> $99 total, $14.50 tip
    expect(reverseTipFromPerPerson(8450, 3300, 3)).toEqual({
      tipCents: 1450,
      totalCents: 9900,
      coversBill: true,
    });
  });

  it('flags when the desired amount cannot cover the bill', () => {
    const result = reverseTipFromPerPerson(8450, 2000, 3); // $60 < $84.50
    expect(result.coversBill).toBe(false);
    expect(result.tipCents).toBe(0);
    expect(result.totalCents).toBe(8450);
  });

  it('exact-cover means zero tip', () => {
    expect(reverseTipFromPerPerson(9000, 3000, 3)).toEqual({
      tipCents: 0,
      totalCents: 9000,
      coversBill: true,
    });
  });

  it('validates inputs', () => {
    expect(() => reverseTipFromPerPerson(8450, 33.5, 3)).toThrow(RangeError);
    expect(() => reverseTipFromPerPerson(8450, 3300, 0)).toThrow(RangeError);
  });
});
