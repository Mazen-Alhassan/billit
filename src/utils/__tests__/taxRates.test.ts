import { parseRateMilli, taxFromExclusiveRate, taxFromInclusiveRate } from '../engine';

describe('parseRateMilli', () => {
  it('parses real-world rates exactly', () => {
    expect(parseRateMilli('8.875')).toBe(8875); // NYC
    expect(parseRateMilli('7.25')).toBe(7250); // California base
    expect(parseRateMilli('20')).toBe(20000); // UK VAT
    expect(parseRateMilli('0')).toBe(0);
  });

  it('rejects malformed rates', () => {
    expect(parseRateMilli('')).toBeNull();
    expect(parseRateMilli('8.8755')).toBeNull();
    expect(parseRateMilli('abc')).toBeNull();
    expect(parseRateMilli('-5')).toBeNull();
    expect(parseRateMilli('150')).toBeNull(); // > 100%
  });
});

describe('taxFromInclusiveRate — receipt total already includes tax', () => {
  it('extracts NYC tax from an inclusive total', () => {
    // $108.88 total at 8.875%: subtotal $100.00, tax $8.88
    expect(taxFromInclusiveRate(10888, 8875)).toBe(888);
  });

  it('is exact for clean rates', () => {
    // $110 at 10% inclusive -> $10 tax
    expect(taxFromInclusiveRate(11000, 10000)).toBe(1000);
  });

  it('returns 0 for a 0% rate and 0 bill', () => {
    expect(taxFromInclusiveRate(10000, 0)).toBe(0);
    expect(taxFromInclusiveRate(0, 8875)).toBe(0);
  });

  it('never produces tax exceeding the bill', () => {
    for (const bill of [1, 99, 10888, 999999]) {
      for (const rate of [0, 1, 8875, 25000, 100000]) {
        const tax = taxFromInclusiveRate(bill, rate);
        expect(tax).toBeGreaterThanOrEqual(0);
        expect(tax).toBeLessThanOrEqual(bill);
      }
    }
  });
});

describe('taxFromExclusiveRate — tax added on a known subtotal', () => {
  it('computes NYC tax on a subtotal', () => {
    expect(taxFromExclusiveRate(10000, 8875)).toBe(888); // $100 -> $8.88 (887.5 half-up)
  });

  it('inclusive and exclusive forms are consistent', () => {
    // subtotal + exclusive tax, run back through inclusive extraction
    for (const subtotal of [1000, 8450, 12345]) {
      for (const rate of [5000, 7250, 8875, 20000]) {
        const tax = taxFromExclusiveRate(subtotal, rate);
        const recovered = taxFromInclusiveRate(subtotal + tax, rate);
        expect(Math.abs(recovered - tax)).toBeLessThanOrEqual(1); // ≤1 minor unit of rounding
      }
    }
  });

  it('validates inputs', () => {
    expect(() => taxFromExclusiveRate(10.5, 8875)).toThrow(RangeError);
    expect(() => taxFromExclusiveRate(1000, -1)).toThrow(RangeError);
    expect(() => taxFromInclusiveRate(1000, 8875.5)).toThrow(RangeError);
  });
});
