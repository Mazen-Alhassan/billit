import { convertToBase, parseRate } from '../fx';

describe('convertToBase', () => {
  it('is identity when the rate is 1 and digits match', () => {
    expect(convertToBase(5000, 2, 1, 2)).toBe(5000);
  });

  it('converts between two 2-digit currencies', () => {
    // €50.00 at 1 EUR = 1.45 base -> 72.50
    expect(convertToBase(5000, 2, 1.45, 2)).toBe(7250);
  });

  it('converts into a 0-digit currency (JPY base)', () => {
    // €50 at 1 EUR = 160 JPY -> ¥8000
    expect(convertToBase(5000, 2, 160, 0)).toBe(8000);
  });

  it('converts out of a 0-digit currency (JPY foreign)', () => {
    // ¥8000 at 1 JPY = 0.0068 base -> 54.40
    expect(convertToBase(8000, 0, 0.0068, 2)).toBe(5440);
  });

  it('rounds to the nearest base cent', () => {
    // £10.00 at 1.234 -> 12.34
    expect(convertToBase(1000, 2, 1.234, 2)).toBe(1234);
    // £10.00 at 1.2345 -> 12.345 -> 1234 or 1235 (rounds to 1235)
    expect(convertToBase(1000, 2, 1.2345, 2)).toBe(1235);
  });

  it('returns 0 for a non-positive or non-finite rate', () => {
    expect(convertToBase(5000, 2, 0, 2)).toBe(0);
    expect(convertToBase(5000, 2, -1, 2)).toBe(0);
    expect(convertToBase(5000, 2, Number.NaN, 2)).toBe(0);
  });
});

describe('parseRate', () => {
  it('accepts positive decimals', () => {
    expect(parseRate('1.45')).toBe(1.45);
    expect(parseRate('160')).toBe(160);
    expect(parseRate('0.0068')).toBe(0.0068);
    expect(parseRate('1,45')).toBe(1.45); // comma decimal
  });

  it('rejects junk and non-positive values', () => {
    expect(parseRate('')).toBeNull();
    expect(parseRate('.')).toBeNull();
    expect(parseRate('0')).toBeNull();
    expect(parseRate('abc')).toBeNull();
  });
});
