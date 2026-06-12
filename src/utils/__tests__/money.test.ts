import { assertCents, formatCents, isCents, parseCents } from '../money';

describe('isCents / assertCents', () => {
  it('accepts safe integers', () => {
    expect(isCents(0)).toBe(true);
    expect(isCents(8450)).toBe(true);
    expect(isCents(-50)).toBe(true);
    expect(isCents(Number.MAX_SAFE_INTEGER)).toBe(true);
  });

  it('rejects floats, NaN, infinity, non-numbers, unsafe integers', () => {
    expect(isCents(84.5)).toBe(false);
    expect(isCents(Number.NaN)).toBe(false);
    expect(isCents(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isCents('100')).toBe(false);
    expect(isCents(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
  });

  it('assertCents enforces the minimum', () => {
    expect(() => assertCents(-1, 'amount')).toThrow(RangeError);
    expect(() => assertCents(0.5, 'amount')).toThrow(RangeError);
    expect(() => assertCents(0, 'amount')).not.toThrow();
  });
});

describe('parseCents', () => {
  it.each([
    ['84.50', 8450],
    ['84.5', 8450],
    ['84', 8400],
    ['.5', 50],
    ['12.', 1200],
    ['0.07', 7],
    ['$1,234.56', 123456],
    [' 9 ', 900],
    ['0', 0],
  ])('parses %p as %p cents', (input, expected) => {
    expect(parseCents(input)).toBe(expected);
  });

  it.each([[''], ['.'], ['1.234'], ['1.2.3'], ['12a'], ['-5'], ['1e3']])(
    'rejects malformed input %p',
    (input) => {
      expect(parseCents(input)).toBeNull();
    },
  );
});

describe('formatCents', () => {
  it.each([
    [0, '$0.00'],
    [5, '$0.05'],
    [50, '$0.50'],
    [8450, '$84.50'],
    [100000, '$1,000.00'],
    [123456789, '$1,234,567.89'],
    [-123, '-$1.23'],
  ])('formats %p cents as %p', (cents, expected) => {
    expect(formatCents(cents)).toBe(expected);
  });

  it('round-trips with parseCents', () => {
    for (const cents of [0, 1, 99, 100, 8450, 999999, 123456789]) {
      expect(parseCents(formatCents(cents))).toBe(cents);
    }
  });

  it('rejects non-integer input', () => {
    expect(() => formatCents(1.5)).toThrow(RangeError);
  });
});
