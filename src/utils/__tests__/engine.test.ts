import { calculateSplit, splitEvenly, type SplitInput } from '../engine';

/** Shorthand for a common case: simple percent tip, no tax. */
function percentSplit(billCents: number, percent: number, people = 1, extra?: Partial<SplitInput>) {
  return calculateSplit({
    billCents,
    tip: { type: 'percent', value: percent },
    people,
    ...extra,
  });
}

describe('tip as percent vs flat', () => {
  it('computes a percent tip', () => {
    const result = percentSplit(8450, 18);
    expect(result.baseTipCents).toBe(1521);
    expect(result.totalCents).toBe(9971);
  });

  it('supports fractional percentages (18.5%)', () => {
    // 84.50 * 18.5% = 15.6325 -> 15.63 (half up)
    expect(percentSplit(8450, 18.5).tipCents).toBe(1563);
  });

  it('rounds percent tips half up at the cent boundary', () => {
    // 0.25 * 10% = 0.025 -> 0.03
    expect(percentSplit(25, 10).tipCents).toBe(3);
  });

  it('rejects sub-basis-point percent precision instead of silently rounding', () => {
    expect(() => percentSplit(8450, 18.505)).toThrow(RangeError);
  });

  it('computes a flat tip regardless of base', () => {
    const result = calculateSplit({
      billCents: 8450,
      taxCents: 700,
      tip: { type: 'flat', cents: 1000 },
      tipBase: 'preTax',
      people: 2,
    });
    expect(result.tipCents).toBe(1000);
    expect(result.totalCents).toBe(9450);
  });

  it('allows a 0% tip and a $0 flat tip', () => {
    expect(percentSplit(8450, 0).totalCents).toBe(8450);
    expect(
      calculateSplit({ billCents: 8450, tip: { type: 'flat', cents: 0 }, people: 3 }).tipCents,
    ).toBe(0);
  });
});

describe('tip base: pre-tax vs post-tax', () => {
  const bill = { billCents: 11300, taxCents: 1300 }; // $100 food + $13 tax

  it('tips on the pre-tax subtotal by default', () => {
    const result = calculateSplit({ ...bill, tip: { type: 'percent', value: 20 }, people: 1 });
    expect(result.subtotalCents).toBe(10000);
    expect(result.tipCents).toBe(2000); // 20% of $100
    expect(result.totalCents).toBe(13300);
  });

  it('tips on the full receipt when postTax', () => {
    const result = calculateSplit({
      ...bill,
      tip: { type: 'percent', value: 20 },
      tipBase: 'postTax',
      people: 1,
    });
    expect(result.tipCents).toBe(2260); // 20% of $113
    expect(result.totalCents).toBe(13560);
  });

  it('pre/post tax makes no difference without tax', () => {
    expect(percentSplit(8450, 18, 1, { tipBase: 'postTax' }).tipCents).toBe(
      percentSplit(8450, 18, 1, { tipBase: 'preTax' }).tipCents,
    );
  });
});

describe('rounding modes', () => {
  it('none: keeps the exact total', () => {
    const result = percentSplit(8450, 18, 3);
    expect(result.totalCents).toBe(9971);
    expect(result.roundingAdjustmentCents).toBe(0);
  });

  it('roundTotalUp: bumps the tip so the total is a whole dollar', () => {
    const result = percentSplit(8450, 18, 3, { rounding: 'roundTotalUp' });
    expect(result.totalCents).toBe(10000);
    expect(result.tipCents).toBe(1550); // 1521 + 29
    expect(result.roundingAdjustmentCents).toBe(29);
  });

  it('roundTotalUp: leaves an already-even total alone', () => {
    const result = calculateSplit({
      billCents: 8000,
      tip: { type: 'flat', cents: 2000 },
      people: 2,
      rounding: 'roundTotalUp',
    });
    expect(result.totalCents).toBe(10000);
    expect(result.roundingAdjustmentCents).toBe(0);
  });

  it('roundPerPersonUp: everyone pays the same whole-dollar share, overage tips', () => {
    const result = percentSplit(8450, 18, 3, { rounding: 'roundPerPersonUp' });
    // raw total 9971 / 3 = 3323.67 -> $34 each
    expect(result.perPersonCents).toEqual([3400, 3400, 3400]);
    expect(result.totalCents).toBe(10200);
    expect(result.tipCents).toBe(1521 + 229);
    expect(result.roundingAdjustmentCents).toBe(229);
  });

  it('roundTipToDollar: rounds the tip itself to the nearest dollar, half up', () => {
    expect(percentSplit(8450, 18, 1, { rounding: 'roundTipToDollar' }).tipCents).toBe(1500); // 1521 down
    expect(percentSplit(8450, 19, 1, { rounding: 'roundTipToDollar' }).tipCents).toBe(1600); // 1606 up
    const half = calculateSplit({
      billCents: 10000,
      tip: { type: 'flat', cents: 1550 },
      people: 1,
      rounding: 'roundTipToDollar',
    });
    expect(half.tipCents).toBe(1600); // exactly $15.50 rounds up
    expect(half.roundingAdjustmentCents).toBe(50);
  });

  it('roundTipToDollar can adjust downward and reports it', () => {
    const result = percentSplit(8450, 18, 1, { rounding: 'roundTipToDollar' });
    expect(result.roundingAdjustmentCents).toBe(-21);
    expect(result.totalCents).toBe(8450 + 1500);
  });
});

describe('splitting across N people — drift invariants', () => {
  it('splits an uneven total without losing a cent', () => {
    expect(splitEvenly(10000, 3)).toEqual([3334, 3333, 3333]);
  });

  it('handles people = 1 as identity', () => {
    const result = percentSplit(9971, 0, 1);
    expect(result.perPersonCents).toEqual([9971]);
  });

  it('never loses or gains a cent across an exhaustive sweep', () => {
    for (let total = 0; total <= 500; total++) {
      for (let people = 1; people <= 12; people++) {
        const shares = splitEvenly(total, people);
        const sum = shares.reduce((a, b) => a + b, 0);
        expect(sum).toBe(total);
        expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
        expect(shares).toHaveLength(people);
      }
    }
  });

  it('keeps the invariant on awkward primes and large totals', () => {
    for (const total of [1, 7, 99, 101, 9971, 123457, 99999999, 987654321]) {
      for (const people of [1, 2, 3, 7, 11, 29, 50]) {
        const sum = splitEvenly(total, people).reduce((a, b) => a + b, 0);
        expect(sum).toBe(total);
      }
    }
  });

  it('full engine results always satisfy sum(perPerson) === total, every rounding mode', () => {
    const roundings = ['none', 'roundTotalUp', 'roundPerPersonUp', 'roundTipToDollar'] as const;
    for (const rounding of roundings) {
      for (const billCents of [1, 999, 8450, 9971, 123456]) {
        for (const people of [1, 2, 3, 5, 9]) {
          const result = calculateSplit({
            billCents,
            taxCents: Math.floor(billCents / 10),
            tip: { type: 'percent', value: 18.5 },
            rounding,
            people,
          });
          const sum = result.perPersonCents.reduce((a, b) => a + b, 0);
          expect(sum).toBe(result.totalCents);
          expect(result.totalCents).toBe(billCents + result.tipCents);
          expect(Number.isSafeInteger(result.tipCents)).toBe(true);
        }
      }
    }
  });

  it('zero bill splits to zeros', () => {
    const result = percentSplit(0, 20, 4);
    expect(result.perPersonCents).toEqual([0, 0, 0, 0]);
    expect(result.totalCents).toBe(0);
  });
});

describe('input validation — floats and nonsense are rejected', () => {
  it.each([
    [{ billCents: 84.5, tip: { type: 'percent', value: 18 }, people: 1 }],
    [{ billCents: -100, tip: { type: 'percent', value: 18 }, people: 1 }],
    [{ billCents: 8450, taxCents: 12.5, tip: { type: 'percent', value: 18 }, people: 1 }],
    [{ billCents: 8450, taxCents: 9000, tip: { type: 'percent', value: 18 }, people: 1 }],
    [{ billCents: 8450, tip: { type: 'percent', value: -5 }, people: 1 }],
    [{ billCents: 8450, tip: { type: 'percent', value: Number.NaN }, people: 1 }],
    [{ billCents: 8450, tip: { type: 'flat', cents: 10.5 }, people: 1 }],
    [{ billCents: 8450, tip: { type: 'flat', cents: -100 }, people: 1 }],
    [{ billCents: 8450, tip: { type: 'percent', value: 18 }, people: 0 }],
    [{ billCents: 8450, tip: { type: 'percent', value: 18 }, people: 2.5 }],
    [{ billCents: 8450, tip: { type: 'percent', value: 18 }, people: -3 }],
  ])('throws RangeError for %j', (input) => {
    expect(() => calculateSplit(input as SplitInput)).toThrow(RangeError);
  });

  it('throws on basis-point overflow instead of returning garbage', () => {
    expect(() =>
      calculateSplit({
        billCents: Number.MAX_SAFE_INTEGER - 1,
        tip: { type: 'percent', value: 99.99 },
        people: 2,
      }),
    ).toThrow(RangeError);
  });
});

describe('effectiveTipPercent (display only)', () => {
  it('reports the effective rate after rounding', () => {
    const result = percentSplit(8450, 18, 3, { rounding: 'roundTotalUp' });
    expect(result.effectiveTipPercent).toBeCloseTo((1550 / 8450) * 100, 6);
  });

  it('is 0 when the tip base is 0', () => {
    expect(percentSplit(0, 18).effectiveTipPercent).toBe(0);
  });
});
