/**
 * Multi-currency support. Arithmetic stays in integer MINOR UNITS everywhere
 * (the engine's `Cents` type); this module only knows how to describe a
 * currency (its minor-unit digits, symbol, separators) and how to format
 * integer minor units for display in the user's locale. Nothing here ever
 * feeds floats back into the math.
 */

export interface CurrencyInfo {
  code: string;
  /** e.g. '$', '€', '¥' */
  symbol: string;
  /** Minor-unit digits: 2 for USD/EUR, 0 for JPY/KRW */
  digits: 0 | 2;
  /** Whether the symbol renders before the number in the active locale */
  symbolBefore: boolean;
  /** Locale decimal separator, e.g. '.' or ',' */
  decimalSeparator: string;
}

/** Curated picker list — code, fallback symbol, minor-unit digits. */
export const SUPPORTED_CURRENCIES: { code: string; symbol: string; digits: 0 | 2 }[] = [
  { code: 'USD', symbol: '$', digits: 2 },
  { code: 'EUR', symbol: '€', digits: 2 },
  { code: 'GBP', symbol: '£', digits: 2 },
  { code: 'CAD', symbol: '$', digits: 2 },
  { code: 'AUD', symbol: '$', digits: 2 },
  { code: 'JPY', symbol: '¥', digits: 0 },
  { code: 'MXN', symbol: '$', digits: 2 },
  { code: 'INR', symbol: '₹', digits: 2 },
  { code: 'BRL', symbol: 'R$', digits: 2 },
  { code: 'CHF', symbol: 'CHF', digits: 2 },
  { code: 'SEK', symbol: 'kr', digits: 2 },
  { code: 'KRW', symbol: '₩', digits: 0 },
];

const infoCache = new Map<string, CurrencyInfo>();

/** Resolves locale-aware presentation details for a currency code (cached). */
export function currencyInfo(code: string, locale?: string): CurrencyInfo {
  const key = `${code}|${locale ?? ''}`;
  const cached = infoCache.get(key);
  if (cached) return cached;
  const info = resolveCurrencyInfo(code, locale);
  infoCache.set(key, info);
  return info;
}

function resolveCurrencyInfo(code: string, locale?: string): CurrencyInfo {
  const fallback = SUPPORTED_CURRENCIES.find((c) => c.code === code) ?? SUPPORTED_CURRENCIES[0];
  try {
    const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: code });
    const parts = formatter.formatToParts(1234.5);
    const symbol = parts.find((p) => p.type === 'currency')?.value ?? fallback.symbol;
    const symbolBefore = parts.findIndex((p) => p.type === 'currency') === 0;
    const decimalSeparator = parts.find((p) => p.type === 'decimal')?.value ?? '.';
    const digits = (formatter.resolvedOptions().maximumFractionDigits === 0 ? 0 : 2) as 0 | 2;
    return { code, symbol, digits, symbolBefore, decimalSeparator };
  } catch {
    return {
      code: fallback.code,
      symbol: fallback.symbol,
      digits: fallback.digits,
      symbolBefore: true,
      decimalSeparator: '.',
    };
  }
}

/**
 * Formats integer minor units in the user's locale (symbol position,
 * grouping, decimal separator). The division by 10^digits happens only at
 * the display boundary — never in calculation paths.
 */
export function formatMinorUnits(amount: number, code: string, locale?: string): string {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`amount must be integer minor units, got ${String(amount)}`);
  }
  const info = currencyInfo(code, locale);
  const major = amount / 10 ** info.digits;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: info.digits,
      maximumFractionDigits: info.digits,
    }).format(major);
  } catch {
    const sign = amount < 0 ? '-' : '';
    const abs = Math.abs(amount);
    const whole = String(Math.floor(abs / 10 ** info.digits)).replace(
      /\B(?=(\d{3})+(?!\d))/g,
      ',',
    );
    const frac = info.digits === 0 ? '' : `.${String(abs % 100).padStart(2, '0')}`;
    return `${sign}${info.symbol}${whole}${frac}`;
  }
}

/**
 * Parses keypad text ("84.50", "1200") into integer minor units for the given
 * digit count. Pure string math; returns null when malformed.
 */
export function parseMinorUnits(input: string, digits: 0 | 2): number | null {
  const cleaned = input.replace(/[\s,]/g, '');
  if (cleaned.length === 0) return null;
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') return null;

  const [whole = '', fraction = ''] = cleaned.split('.');
  if (fraction.length > digits) return null;

  const wholeUnits = (whole.length > 0 ? Number.parseInt(whole, 10) : 0) * 10 ** digits;
  const fracUnits = fraction.length > 0 ? Number.parseInt(fraction.padEnd(digits, '0'), 10) : 0;
  const total = wholeUnits + fracUnits;
  return Number.isSafeInteger(total) ? total : null;
}

/** Renders minor units back to canonical keypad text ("8450" -> "84.50"). */
export function minorUnitsToText(amount: number, digits: 0 | 2): string {
  if (amount <= 0) return '';
  if (digits === 0) return String(amount);
  const whole = Math.floor(amount / 100);
  return `${whole}.${String(amount % 100).padStart(2, '0')}`;
}
