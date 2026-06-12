/**
 * Integer-cents money primitives. Every amount in Billit is a non-negative
 * (or, for display helpers, any) integer number of cents — floats never
 * represent money anywhere in the engine.
 */

/** An integer number of cents. The type alias documents intent. */
export type Cents = number;

/** True when `value` is a safe integer (positive, negative, or zero). */
export function isCents(value: unknown): value is Cents {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

/** Throws RangeError unless `value` is an integer cents amount >= `min`. */
export function assertCents(value: unknown, name: string, min = 0): asserts value is Cents {
  if (!isCents(value)) {
    throw new RangeError(`${name} must be an integer number of cents, got ${String(value)}`);
  }
  if (value < min) {
    throw new RangeError(`${name} must be >= ${min}, got ${value}`);
  }
}

/**
 * Parses user-entered text ("84.50", "$1,234.5", ".5", "12.") into cents.
 * Returns null for anything malformed (more than 2 decimals, multiple dots,
 * stray characters). Built on string math — the input never touches floats.
 */
export function parseCents(input: string): Cents | null {
  const cleaned = input.replace(/[$,\s]/g, '');
  if (cleaned.length === 0) return null;
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') return null;

  const [whole = '', fraction = ''] = cleaned.split('.');
  if (fraction.length > 2) return null;

  const dollars = whole.length > 0 ? Number.parseInt(whole, 10) : 0;
  const cents = fraction.length > 0 ? Number.parseInt(fraction.padEnd(2, '0'), 10) : 0;

  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

/**
 * Formats cents as US currency exactly, e.g. 123456789 -> "$1,234,567.89".
 * Pure integer/string math so huge values never pick up float error.
 */
export function formatCents(cents: Cents): string {
  assertCents(cents, 'cents', Number.MIN_SAFE_INTEGER);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, '0');
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${grouped}.${fraction}`;
}
