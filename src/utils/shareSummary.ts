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
}

export function buildShareText({
  placeName,
  totalCents,
  tipCents,
  lines,
}: ShareSummaryInput): string {
  const title = placeName ? `🧾 ${placeName}` : '🧾 Bill split';
  const tipNote = tipCents ? ` (incl. ${formatCents(tipCents)} tip)` : '';
  const body = lines.map((l) => `${l.name}: ${formatCents(l.owesCents)}`).join('\n');
  return [
    title,
    `Total ${formatCents(totalCents)}${tipNote}`,
    '',
    body,
    '',
    'Split with Billit',
  ].join('\n');
}
