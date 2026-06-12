import { CURRENCY, LOCALE } from '../constants';

export interface BillBreakdown {
  tipAmount: number;
  total: number;
  perPerson: number;
}

export function calculateBill(
  billAmount: number,
  tipPercent: number,
  splitCount: number,
): BillBreakdown {
  const safeBill = Number.isFinite(billAmount) && billAmount > 0 ? billAmount : 0;
  const safeSplit = Number.isInteger(splitCount) && splitCount >= 1 ? splitCount : 1;

  const tipAmount = roundCurrency(safeBill * tipPercent);
  const total = roundCurrency(safeBill + tipAmount);
  const perPerson = roundCurrency(total / safeSplit);

  return { tipAmount, total, perPerson };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
  }).format(value);
}

export function parseBillInput(input: string): number {
  const cleaned = input.replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}
