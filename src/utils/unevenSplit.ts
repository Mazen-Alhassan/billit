/**
 * Uneven-split math — pure TypeScript, zero UI dependencies.
 *
 * Two ways to arrive at per-person SUBTOTALS:
 *   · items mode  — line items assigned to one or more people; shared items
 *     divide among their assignees, unassigned items among everyone.
 *   · shares mode — some people are "pinned" to an exact amount (bumped up or
 *     down); everyone unpinned auto-balances the remainder evenly.
 *
 * Tax always distributes proportionally to subtotals; tip distributes
 * proportionally by default or evenly via toggle. Every distribution uses the
 * largest-remainder method, so the reconciliation invariant always holds:
 *
 *   sum(person.owesCents) === subtotal + tax + tip === totalCents
 */
import { calculateSplit, splitEvenly, type TipBase, type TipInput } from './engine';
import { assertCents, type Cents } from './money';

// ---------------------------------------------------------------------------
// Proportional distribution (largest remainder — exact by construction)
// ---------------------------------------------------------------------------

/**
 * Splits `amountCents` across recipients proportionally to `weights`.
 * Each share starts at its floored proportional value; the leftover cents go
 * to the largest fractional remainders (ties broken by index). Zero total
 * weight falls back to an even split. The shares always sum to `amountCents`.
 */
export function distributeProportionally(amountCents: Cents, weights: Cents[]): Cents[] {
  assertCents(amountCents, 'amountCents');
  if (weights.length === 0) {
    throw new RangeError('weights must not be empty');
  }
  weights.forEach((w, i) => assertCents(w, `weights[${i}]`));

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight === 0) {
    return splitEvenly(amountCents, weights.length);
  }

  const shares = weights.map((w) => {
    const exact = amountCents * w; // safe: cents * cents bounded by inputs
    if (!Number.isSafeInteger(exact)) {
      throw new RangeError('distribution overflows safe integers');
    }
    return Math.floor(exact / totalWeight);
  });
  let leftover = amountCents - shares.reduce((a, b) => a + b, 0);

  // Hand the leftover cents to the largest fractional remainders.
  const order = weights
    .map((w, i) => ({ i, remainder: (amountCents * w) % totalWeight }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i);
  for (let k = 0; leftover > 0; k++, leftover--) {
    shares[order[k % order.length].i] += 1;
  }
  return shares;
}

// ---------------------------------------------------------------------------
// Items mode
// ---------------------------------------------------------------------------

export interface LineItem {
  id: string;
  label: string;
  cents: Cents;
  /** Person ids sharing this item; empty = shared by everyone */
  assignedTo: string[];
}

/**
 * Per-person subtotals from line items. Each item splits evenly among its
 * assignees (unknown ids are ignored; empty/fully-unknown assignment means
 * everyone), with remainder cents rotated by item index so no single person
 * systematically collects them.
 */
export function itemSubtotals(items: LineItem[], personIds: string[]): Map<string, Cents> {
  if (personIds.length === 0) {
    throw new RangeError('personIds must not be empty');
  }
  const subtotals = new Map<string, Cents>(personIds.map((id) => [id, 0]));

  items.forEach((item, index) => {
    assertCents(item.cents, `items[${index}].cents`);
    const known = item.assignedTo.filter((id) => subtotals.has(id));
    const sharers = known.length > 0 ? known : personIds;
    const shares = splitEvenly(item.cents, sharers.length);
    // Rotate who receives the extra cent from item to item.
    sharers.forEach((id, i) => {
      const share = shares[(i + index) % sharers.length];
      subtotals.set(id, (subtotals.get(id) ?? 0) + share);
    });
  });

  return subtotals;
}

/** Sum of all line items — in items mode this IS the bill subtotal. */
export function itemsTotal(items: LineItem[]): Cents {
  return items.reduce((sum, item) => sum + item.cents, 0);
}

// ---------------------------------------------------------------------------
// Shares mode (pinned amounts + auto-balancing remainder)
// ---------------------------------------------------------------------------

/**
 * Per-person subtotals where some people are pinned to exact amounts and the
 * rest auto-balance the remainder evenly. `pins` aligns with `personIds`
 * (null = unpinned). Throws if pins exceed the subtotal, or if everyone is
 * pinned but doesn't add up — callers (the UI) must prevent both.
 */
export function pinnedSubtotals(subtotalCents: Cents, pins: (Cents | null)[]): Cents[] {
  assertCents(subtotalCents, 'subtotalCents');
  if (pins.length === 0) {
    throw new RangeError('pins must not be empty');
  }

  let pinnedSum = 0;
  let unpinnedCount = 0;
  pins.forEach((pin, i) => {
    if (pin === null) {
      unpinnedCount += 1;
    } else {
      assertCents(pin, `pins[${i}]`);
      pinnedSum += pin;
    }
  });

  if (pinnedSum > subtotalCents) {
    throw new RangeError(`pinned amounts (${pinnedSum}) exceed the subtotal (${subtotalCents})`);
  }
  if (unpinnedCount === 0) {
    if (pinnedSum !== subtotalCents) {
      throw new RangeError('everyone is pinned but the amounts do not reach the subtotal');
    }
    return pins.map((pin) => pin as Cents);
  }

  const remainder = splitEvenly(subtotalCents - pinnedSum, unpinnedCount);
  let next = 0;
  return pins.map((pin) => (pin === null ? remainder[next++] : pin));
}

// ---------------------------------------------------------------------------
// Full uneven split
// ---------------------------------------------------------------------------

export type TipDistribution = 'proportional' | 'even';

export interface UnevenSplitInput {
  /** Per-person food/drink subtotals, in cents (from items or shares mode) */
  personSubtotals: Cents[];
  taxCents?: Cents;
  tip: TipInput;
  tipBase?: TipBase;
  /** Default 'proportional'. Tax is always proportional. */
  tipDistribution?: TipDistribution;
}

export interface PersonShare {
  subtotalCents: Cents;
  taxCents: Cents;
  tipCents: Cents;
  /** subtotal + tax + tip — what this person owes */
  owesCents: Cents;
}

export interface UnevenSplitResult {
  subtotalCents: Cents;
  taxCents: Cents;
  tipCents: Cents;
  totalCents: Cents;
  /** Sums to totalCents exactly */
  persons: PersonShare[];
}

export function calculateUnevenSplit(input: UnevenSplitInput): UnevenSplitResult {
  const {
    personSubtotals,
    taxCents = 0,
    tip,
    tipBase = 'preTax',
    tipDistribution = 'proportional',
  } = input;

  if (personSubtotals.length === 0) {
    throw new RangeError('personSubtotals must not be empty');
  }
  personSubtotals.forEach((s, i) => assertCents(s, `personSubtotals[${i}]`));

  const subtotalCents = personSubtotals.reduce((a, b) => a + b, 0);

  // Reuse the core engine for the bill-level tip/total math.
  const bill = calculateSplit({
    billCents: subtotalCents + taxCents,
    taxCents,
    tip,
    tipBase,
    people: personSubtotals.length,
  });

  const taxShares = distributeProportionally(taxCents, personSubtotals);
  const tipShares =
    tipDistribution === 'even'
      ? splitEvenly(bill.tipCents, personSubtotals.length)
      : distributeProportionally(bill.tipCents, personSubtotals);

  const persons: PersonShare[] = personSubtotals.map((subtotal, i) => ({
    subtotalCents: subtotal,
    taxCents: taxShares[i],
    tipCents: tipShares[i],
    owesCents: subtotal + taxShares[i] + tipShares[i],
  }));

  return {
    subtotalCents,
    taxCents,
    tipCents: bill.tipCents,
    totalCents: bill.totalCents,
    persons,
  };
}
