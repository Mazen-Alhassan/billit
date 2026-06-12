/**
 * Billit's calculation engine — pure TypeScript, zero UI dependencies.
 *
 * All arithmetic is integer cents. Percentages are converted to integer basis
 * points before multiplying, and every division distributes its remainder
 * explicitly, so the core invariant always holds:
 *
 *   sum(perPersonCents) === totalCents   — a split never loses or gains a cent.
 */
import { assertCents, type Cents } from './money';

// ---------------------------------------------------------------------------
// Input model
// ---------------------------------------------------------------------------

export type TipInput =
  | { type: 'percent'; value: number } // e.g. 18 or 18.5 (max 2 decimal places)
  | { type: 'flat'; cents: Cents };

/**
 * What a percent tip is computed on. `billCents` is the receipt total
 * (including tax); when `taxCents` is given, 'preTax' tips on the food/drink
 * subtotal only, 'postTax' tips on the full receipt.
 */
export type TipBase = 'preTax' | 'postTax';

export type RoundingMode =
  | 'none'
  | 'roundTotalUp' // bump the tip so the grand total is a whole dollar
  | 'roundPerPersonUp' // everyone pays the same whole-dollar amount; overage tips
  | 'roundTipToDollar'; // tip itself rounds to the nearest whole dollar

export interface SplitInput {
  /** Receipt total in cents, tax included */
  billCents: Cents;
  /** Portion of billCents that is tax (default 0) */
  taxCents?: Cents;
  tip: TipInput;
  /** Default 'preTax'. Only affects percent tips. */
  tipBase?: TipBase;
  /** Default 'none' */
  rounding?: RoundingMode;
  /** Number of people splitting, integer >= 1 */
  people: number;
}

export interface SplitResult {
  /** billCents - taxCents */
  subtotalCents: Cents;
  taxCents: Cents;
  /** Tip before any rounding adjustment */
  baseTipCents: Cents;
  /** Final tip, including rounding adjustment */
  tipCents: Cents;
  /** tipCents - baseTipCents (negative when rounding-to-dollar rounds down) */
  roundingAdjustmentCents: Cents;
  /** billCents + tipCents */
  totalCents: Cents;
  /** One share per person; sums to totalCents exactly */
  perPersonCents: Cents[];
  /**
   * Display-only convenience: the final tip as a percentage of the tip base
   * (e.g. 18.6 after round-up). Not money — do not do arithmetic with it.
   */
  effectiveTipPercent: number;
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export function calculateSplit(input: SplitInput): SplitResult {
  const { billCents, taxCents = 0, tip, tipBase = 'preTax', rounding = 'none', people } = input;

  assertCents(billCents, 'billCents');
  assertCents(taxCents, 'taxCents');
  if (taxCents > billCents) {
    throw new RangeError(`taxCents (${taxCents}) cannot exceed billCents (${billCents})`);
  }
  if (!Number.isSafeInteger(people) || people < 1) {
    throw new RangeError(`people must be an integer >= 1, got ${String(people)}`);
  }

  const subtotalCents = billCents - taxCents;
  const tipBaseCents = tipBase === 'preTax' ? subtotalCents : billCents;
  const baseTipCents = computeTip(tip, tipBaseCents);

  let tipCents = baseTipCents;
  if (rounding === 'roundTipToDollar') {
    tipCents = roundToNearestDollar(baseTipCents);
  } else if (rounding === 'roundTotalUp') {
    tipCents = baseTipCents + (ceilToDollar(billCents + baseTipCents) - (billCents + baseTipCents));
  }

  let totalCents = billCents + tipCents;
  let perPersonCents: Cents[];

  if (rounding === 'roundPerPersonUp') {
    // Everyone pays the same whole-dollar share that covers the total;
    // the collected overage goes to the tip.
    const shareCents = ceilToDollar(ceilDiv(totalCents, people));
    const collectedCents = shareCents * people;
    tipCents += collectedCents - totalCents;
    totalCents = collectedCents;
    perPersonCents = Array.from({ length: people }, () => shareCents);
  } else {
    perPersonCents = splitEvenly(totalCents, people);
  }

  return {
    subtotalCents,
    taxCents,
    baseTipCents,
    tipCents,
    roundingAdjustmentCents: tipCents - baseTipCents,
    totalCents,
    perPersonCents,
    effectiveTipPercent: tipBaseCents > 0 ? (tipCents / tipBaseCents) * 100 : 0,
  };
}

/**
 * Splits `totalCents` across `people` with no drift: the first
 * `totalCents % people` shares carry one extra cent, so shares differ by at
 * most one cent and always sum to the total exactly.
 */
export function splitEvenly(totalCents: Cents, people: number): Cents[] {
  assertCents(totalCents, 'totalCents');
  if (!Number.isSafeInteger(people) || people < 1) {
    throw new RangeError(`people must be an integer >= 1, got ${String(people)}`);
  }
  const base = floorDiv(totalCents, people);
  const remainder = totalCents - base * people;
  return Array.from({ length: people }, (_, i) => (i < remainder ? base + 1 : base));
}

// ---------------------------------------------------------------------------
// Integer helpers
// ---------------------------------------------------------------------------

function computeTip(tip: TipInput, tipBaseCents: Cents): Cents {
  if (tip.type === 'flat') {
    assertCents(tip.cents, 'tip.cents');
    return tip.cents;
  }
  if (!Number.isFinite(tip.value) || tip.value < 0) {
    throw new RangeError(`tip.value must be a finite percentage >= 0, got ${String(tip.value)}`);
  }
  // Convert the percentage to integer basis points (18.5% -> 1850) so the
  // multiplication stays in integers; reject sub-basis-point precision
  // rather than silently changing what the user asked for.
  const basisPoints = Math.round(tip.value * 100);
  if (Math.abs(basisPoints - tip.value * 100) > 1e-6) {
    throw new RangeError(`tip.value supports at most 2 decimal places, got ${tip.value}`);
  }
  const product = tipBaseCents * basisPoints;
  if (!Number.isSafeInteger(product)) {
    throw new RangeError(`tip of ${tip.value}% on ${tipBaseCents} cents overflows safe integers`);
  }
  return divRoundHalfUp(product, 10_000);
}

/**
 * Exact floor division for non-negative safe integers. Float division can be
 * off by one near the safe-integer ceiling, so the quotient is corrected
 * against exact integer multiplication.
 */
function floorDiv(numerator: number, denominator: number): number {
  let quotient = Math.floor(numerator / denominator);
  while (quotient * denominator > numerator) quotient -= 1;
  while ((quotient + 1) * denominator <= numerator) quotient += 1;
  return quotient;
}

/** Integer division rounding half up. `denominator` must be even. */
function divRoundHalfUp(numerator: number, denominator: number): number {
  return floorDiv(numerator + denominator / 2, denominator);
}

/** Integer division rounding up. */
function ceilDiv(numerator: number, denominator: number): number {
  const quotient = floorDiv(numerator, denominator);
  return quotient * denominator === numerator ? quotient : quotient + 1;
}

function ceilToDollar(cents: Cents): Cents {
  return ceilDiv(cents, 100) * 100;
}

function roundToNearestDollar(cents: Cents): Cents {
  return divRoundHalfUp(cents, 100) * 100;
}
