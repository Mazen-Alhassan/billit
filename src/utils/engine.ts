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

/** Integer division rounding half up (denominator may be odd). */
function divRoundHalfUp(numerator: number, denominator: number): number {
  return floorDiv(2 * numerator + denominator, 2 * denominator);
}

/** Integer division rounding up. */
function ceilDiv(numerator: number, denominator: number): number {
  const quotient = floorDiv(numerator, denominator);
  return quotient * denominator === numerator ? quotient : quotient + 1;
}

function ceilToDollar(cents: Cents): Cents {
  return ceilDiv(cents, 100) * 100;
}

// ---------------------------------------------------------------------------
// Tax-rate presets — rates are integer "milli-percent" (8.875% -> 8875) so
// real-world rates like NYC's stay exact in integer math.
// ---------------------------------------------------------------------------

function assertRateMilli(rateMilli: number): void {
  if (!Number.isSafeInteger(rateMilli) || rateMilli < 0 || rateMilli > 100_000) {
    throw new RangeError(`rateMilli must be an integer in [0, 100000], got ${String(rateMilli)}`);
  }
}

/**
 * Tax portion of a TAX-INCLUSIVE bill: subtotal = bill / (1 + r), tax = rest.
 * E.g. a $108.88 receipt at 8.875% -> $8.88 tax (half-up on the subtotal).
 */
export function taxFromInclusiveRate(billCents: Cents, rateMilli: number): Cents {
  assertCents(billCents, 'billCents');
  assertRateMilli(rateMilli);
  const scaled = billCents * 100_000;
  if (!Number.isSafeInteger(scaled)) {
    throw new RangeError('bill too large for rate math');
  }
  const subtotal = divRoundHalfUp(scaled, 100_000 + rateMilli);
  return billCents - subtotal;
}

/** Tax ADDED ON TOP of a pre-tax subtotal: tax = subtotal × r (half up). */
export function taxFromExclusiveRate(subtotalCents: Cents, rateMilli: number): Cents {
  assertCents(subtotalCents, 'subtotalCents');
  assertRateMilli(rateMilli);
  const scaled = subtotalCents * rateMilli;
  if (!Number.isSafeInteger(scaled)) {
    throw new RangeError('subtotal too large for rate math');
  }
  return divRoundHalfUp(scaled, 100_000);
}

/** Parses rate text like "8.875" into milli-percent (8875); null if invalid. */
export function parseRateMilli(input: string): number | null {
  const cleaned = input.trim();
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const value =
    Number.parseInt(whole, 10) * 1000 + Number.parseInt(fraction.padEnd(3, '0') || '0', 10);
  return value <= 100_000 ? value : null;
}

function roundToNearestDollar(cents: Cents): Cents {
  return divRoundHalfUp(cents, 100) * 100;
}
