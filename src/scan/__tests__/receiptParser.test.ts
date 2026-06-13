import { parseReceipt } from '../receiptParser';

const GOOD_RECEIPT = [
  'VIA CAROTA',
  '51 Grove St, New York',
  '--------------------------------',
  'Burrata            14.00',
  'Rigatoni           21.00',
  'Grilled Salmon     26.00',
  '2 Negroni          15.00',
  'Tiramisu            8.50',
  '--------------------------------',
  'Subtotal           84.50',
  'Sales Tax           7.25',
  'TOTAL              91.75',
  'Thank you!',
];

describe('parseReceipt — happy path', () => {
  const parsed = parseReceipt(GOOD_RECEIPT);

  it('extracts every line item with exact cents', () => {
    expect(parsed.items).toEqual([
      { label: 'Burrata', cents: 1400 },
      { label: 'Rigatoni', cents: 2100 },
      { label: 'Grilled Salmon', cents: 2600 },
      { label: '2 Negroni', cents: 1500 },
      { label: 'Tiramisu', cents: 850 },
    ]);
  });

  it('separates tax and total instead of treating them as items', () => {
    expect(parsed.taxCents).toBe(725);
    expect(parsed.totalCents).toBe(9175);
  });

  it('reports high confidence when items + tax reconcile with the total', () => {
    expect(parsed.confidence).toBe('high');
    const sum = parsed.items.reduce((a, b) => a + b.cents, 0) + (parsed.taxCents ?? 0);
    expect(sum).toBe(parsed.totalCents);
  });
});

describe('parseReceipt — graceful degradation', () => {
  it('is low-confidence when items do not reconcile with the printed total', () => {
    const parsed = parseReceipt([
      'Burger 12.00',
      'Fries 5.00',
      'TOTAL 99.99', // way off — OCR likely mangled lines
    ]);
    expect(parsed.confidence).toBe('low');
  });

  it('is low-confidence with fewer than two items', () => {
    expect(parseReceipt(['Coffee 4.50']).confidence).toBe('low');
    expect(parseReceipt(['no prices here at all']).confidence).toBe('low');
    expect(parseReceipt([]).confidence).toBe('low');
  });

  it('handles comma decimal separators from EU receipts', () => {
    const parsed = parseReceipt(['Bruschetta 9,50', 'Aperol Spritz 11,00', 'Pizza 14,00']);
    expect(parsed.items.map((i) => i.cents)).toEqual([950, 1100, 1400]);
  });

  it('skips payment noise lines', () => {
    const parsed = parseReceipt([
      'Tacos 11.00',
      'Horchata 4.00',
      'Guacamole 6.00',
      'CASH 40.00',
      'CHANGE 19.00',
      'VISA **** 1234 0.00',
    ]);
    expect(parsed.items).toHaveLength(3);
  });

  it('ignores trailing currency symbols and dividers in labels', () => {
    const parsed = parseReceipt([
      '* Pad Thai ... $ 13.50',
      '* Spring Rolls .... $ 6.25',
      'Tom Yum 9.00',
    ]);
    expect(parsed.items[0].label).toBe('Pad Thai');
    expect(parsed.items[0].cents).toBe(1350);
  });
});
