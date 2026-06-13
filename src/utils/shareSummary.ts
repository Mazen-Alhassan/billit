/** Builds the plain-text "who owes what" summary for the share sheet. */
import { formatCents, type Cents } from './money';

export interface ShareLine {
  name: string;
  owesCents: Cents;
}

export interface ShareSummaryInput {
  placeName?: string;
  totalCents: Cents;
  tipCents?: Cents;
  lines: ShareLine[];
  /** Formats integer minor units; defaults to USD for back-compat */
  format?: (cents: Cents) => string;
}

export function buildShareText({
  placeName,
  totalCents,
  tipCents,
  lines,
  format = formatCents,
}: ShareSummaryInput): string {
  const title = placeName ? `🧾 ${placeName}` : '🧾 Bill split';
  const tipNote = tipCents ? ` (incl. ${format(tipCents)} tip)` : '';
  const body = lines.map((l) => `${l.name}: ${format(l.owesCents)}`).join('\n');
  return [
    title,
    `Total ${format(totalCents)}${tipNote}`,
    '',
    body,
    '',
    'Split with Billit',
  ].join('\n');
}
