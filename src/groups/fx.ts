/**
 * Currency conversion for group expenses — pure, on-device, no network. An
 * expense can be entered in any currency; we convert it to the group's base
 * currency using a rate the user sets (and the group remembers), then store and
 * split everything in the base. That keeps all balance math single-currency, so
 * the penny-reconciliation invariant holds. No FX API is ever called — nothing
 * leaves the phone.
 */
import { assertCents, type Cents } from '../utils/money';

/**
 * Convert a foreign amount (in its own minor units) to the base currency's
 * minor units, given `rate` = base major units per 1 foreign major unit.
 * Rounds to the nearest base minor unit. Returns 0 for a non-positive or
 * non-finite rate (the UI treats that as "not set yet").
 */
export function convertToBase(
  foreignMinor: Cents,
  foreignDigits: 0 | 2,
  rate: number,
  baseDigits: 0 | 2,
): Cents {
  assertCents(foreignMinor, 'foreignMinor');
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  const foreignMajor = foreignMinor / 10 ** foreignDigits;
  const baseMinor = Math.round(foreignMajor * rate * 10 ** baseDigits);
  return Number.isSafeInteger(baseMinor) ? baseMinor : 0;
}

/** Parses a user-typed rate ("1.45") into a positive number, or null. */
export function parseRate(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === '' || cleaned === '.') return null;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
}
