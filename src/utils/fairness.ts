/** Fairness extras: nice-number suggestions and reverse tip solving. */
import { assertCents, type Cents } from './money';

export interface NiceTotalSuggestion {
  targetCents: Cents;
  /** Extra tip needed to reach the target */
  deltaCents: Cents;
}

/**
 * Suggests bumping the total to a "nice" round number — the next multiple of
 * $10 or $5 when it's close (≤ $2.50 away), otherwise the next whole unit.
 * Returns null when the total is already nice or too small to bother.
 */
export function suggestNiceTotal(
  totalCents: Cents,
  minorUnitsPerWhole = 100,
): NiceTotalSuggestion | null {
  assertCents(totalCents, 'totalCents');
  if (totalCents < 5 * minorUnitsPerWhole) return null;

  const unit = minorUnitsPerWhole;
  for (const step of [10 * unit, 5 * unit]) {
    const target = Math.ceil(totalCents / step) * step;
    const delta = target - totalCents;
    if (delta > 0 && delta <= 2.5 * unit) return { targetCents: target, deltaCents: delta };
  }
  const target = Math.ceil(totalCents / unit) * unit;
  const delta = target - totalCents;
  return delta > 0 ? { targetCents: target, deltaCents: delta } : null;
}

export interface ReverseTipResult {
  tipCents: Cents;
  totalCents: Cents;
  /** False when the desired per-person amount doesn't even cover the bill */
  coversBill: boolean;
}

/**
 * Reverse mode: given what each person should pay, back-solve the tip.
 * tip = perPerson × people − bill, floored at zero (coversBill goes false).
 */
export function reverseTipFromPerPerson(
  billCents: Cents,
  perPersonCents: Cents,
  people: number,
): ReverseTipResult {
  assertCents(billCents, 'billCents');
  assertCents(perPersonCents, 'perPersonCents');
  if (!Number.isSafeInteger(people) || people < 1) {
    throw new RangeError(`people must be an integer >= 1, got ${String(people)}`);
  }
  const totalCents = perPersonCents * people;
  if (!Number.isSafeInteger(totalCents)) {
    throw new RangeError('desired total overflows safe integers');
  }
  const rawTip = totalCents - billCents;
  return {
    tipCents: Math.max(0, rawTip),
    totalCents: Math.max(totalCents, billCents),
    coversBill: rawTip >= 0,
  };
}
