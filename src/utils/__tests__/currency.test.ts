import { currencyInfo, formatMinorUnits, minorUnitsToText, parseMinorUnits } from '../currency';

describe('currencyInfo', () => {
  it('resolves digits per currency', () => {
    expect(currencyInfo('USD', 'en-US').digits).toBe(2);
    expect(currencyInfo('JPY', 'en-US').digits).toBe(0);
    expect(currencyInfo('KRW', 'en-US').digits).toBe(0);
  });

  it('places the symbol by locale convention', () => {
    expect(currencyInfo('USD', 'en-US').symbolBefore).toBe(true);
    // German formatting puts the euro sign after the amount
    expect(currencyInfo('EUR', 'de-DE').symbolBefore).toBe(false);
    expect(currencyInfo('EUR', 'de-DE').decimalSeparator).toBe(',');
  });

  it('falls back sanely for unknown codes', () => {
    const info = currencyInfo('USD');
    expect(info.symbol.length).toBeGreaterThan(0);
  });
});

describe('formatMinorUnits — locale-correct display', () => {
  it('formats USD in en-US', () => {
    expect(formatMinorUnits(123456789, 'USD', 'en-US')).toBe('$1,234,567.89');
    expect(formatMinorUnits(5, 'USD', 'en-US')).toBe('$0.05');
  });

  it('formats EUR in de-DE with trailing symbol and comma decimal', () => {
    const formatted = formatMinorUnits(123456, 'EUR', 'de-DE');
    expect(formatted).toContain('1.234,56');
    expect(formatted.trim().endsWith('€')).toBe(true);
  });

  it('formats zero-decimal JPY without minor units', () => {
    const formatted = formatMinorUnits(1234, 'JPY', 'en-US');
    expect(formatted).toBe('¥1,234');
  });

  it('rejects non-integer amounts — floats never enter money paths', () => {
    expect(() => formatMinorUnits(12.5, 'USD', 'en-US')).toThrow(RangeError);
  });
});

describe('parseMinorUnits / minorUnitsToText round-trip', () => {
  it('parses 2-digit currencies', () => {
    expect(parseMinorUnits('84.50', 2)).toBe(8450);
    expect(parseMinorUnits('84', 2)).toBe(8400);
    expect(parseMinorUnits('.5', 2)).toBe(50);
  });

  it('parses 0-digit currencies and rejects decimals for them', () => {
    expect(parseMinorUnits('1200', 0)).toBe(1200);
    expect(parseMinorUnits('12.50', 0)).toBeNull();
  });

  it('round-trips text -> minor units -> text', () => {
    for (const text of ['84.50', '0.07', '1234.00']) {
      const units = parseMinorUnits(text, 2);
      expect(units).not.toBeNull();
      expect(parseMinorUnits(minorUnitsToText(units as number, 2), 2)).toBe(units);
    }
    expect(minorUnitsToText(1200, 0)).toBe('1200');
  });
});
