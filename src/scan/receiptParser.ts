/**
 * Receipt-text parser — pure TypeScript, fully testable without OCR.
 * Takes raw OCR lines and extracts candidate line items, a tax amount, and a
 * receipt total, with an overall confidence verdict so the UI can fall back
 * gracefully instead of pre-filling garbage.
 */
import type { Cents } from '../utils/money';

export interface ParsedItem {
  label: string;
  cents: Cents;
}

export interface ParsedReceipt {
  items: ParsedItem[];
  taxCents: Cents | null;
  totalCents: Cents | null;
  /** 'low' means: show a warning and let the user add items manually */
  confidence: 'high' | 'low';
}

const PRICE_AT_END = /([0-9]{1,5})[.,]([0-9]{2})\s*$/;
const NON_ITEM =
  /\b(sub\s?total|total|tax|tip|gratuity|service|balance|amount\s*due|cash|card|credit|debit|change|visa|mastercard|amex|payment|due)\b/i;
const TAX_LINE = /\b(sales\s*)?tax\b/i;
const TOTAL_LINE = /\b(grand\s*)?total\b/i;
const SUBTOTAL_LINE = /\bsub\s?total\b/i;

function priceFrom(line: string): Cents | null {
  const match = PRICE_AT_END.exec(line);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 100 + Number.parseInt(match[2], 10);
}

function labelFrom(line: string): string {
  return line
    .replace(PRICE_AT_END, '')
    .replace(/\.{2,}/g, ' ') // dot leaders between label and price
    .replace(/[$€£¥₹*•·…|]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function parseReceipt(lines: string[]): ParsedReceipt {
  const items: ParsedItem[] = [];
  let taxCents: Cents | null = null;
  let totalCents: Cents | null = null;
  let pricedLines = 0;

  for (const raw of lines) {
    const line = raw.trim();
    if (line.length === 0) continue;

    const price = priceFrom(line);
    if (price === null) continue;
    pricedLines += 1;

    if (SUBTOTAL_LINE.test(line)) continue;
    if (TAX_LINE.test(line)) {
      taxCents = taxCents ?? price;
      continue;
    }
    if (TOTAL_LINE.test(line)) {
      // Keep the largest "total" seen — receipts often print total twice
      totalCents = totalCents === null ? price : Math.max(totalCents, price);
      continue;
    }
    if (NON_ITEM.test(line)) continue;

    const label = labelFrom(line);
    if (label.length < 2 || price === 0) continue;
    items.push({ label: titleCase(label), cents: price });
  }

  return {
    items,
    taxCents,
    totalCents,
    confidence: judge(items, taxCents, totalCents, pricedLines),
  };
}

function judge(
  items: ParsedItem[],
  taxCents: Cents | null,
  totalCents: Cents | null,
  pricedLines: number,
): 'high' | 'low' {
  if (items.length < 2) return 'low';
  if (pricedLines > 0 && items.length / pricedLines < 0.4) return 'low';

  // Strongest signal: items (+ tax) reconcile with the printed total.
  if (totalCents !== null) {
    const sum = items.reduce((a, b) => a + b.cents, 0) + (taxCents ?? 0);
    const drift = Math.abs(sum - totalCents);
    // Allow a small gap (a missed line or printed gratuity) before bailing
    return drift <= Math.max(100, totalCents * 0.02) ? 'high' : 'low';
  }
  return items.length >= 3 ? 'high' : 'low';
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}
