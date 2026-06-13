/** Serializable calculator state — no UI imports, safe for storage. */
import type { RoundingMode, TipBase } from '../utils/engine';
import type { LineItem, TipDistribution } from '../utils/unevenSplit';

export interface Person {
  id: string;
  /** Empty string = unnamed; UI shows "Person N" */
  name: string;
}

export type SplitMode = 'even' | 'items' | 'shares';

export interface CalculatorSnapshot {
  /** Bill total as typed (even/shares modes); items mode derives it */
  billText: string;
  taxText: string;
  tipType: 'percent' | 'flat';
  tipPercent: number;
  tipFlatText: string;
  tipBase: TipBase;
  rounding: RoundingMode;
  tipDistribution: TipDistribution;
  splitMode: SplitMode;
  people: Person[];
  items: LineItem[];
  /** personId -> pinned cents (shares mode) */
  pins: Record<string, number>;
  placeName: string;
}

export interface HistoryBreakdownLine {
  name: string;
  owesCents: number;
}

export interface HistoryEntry {
  id: string;
  createdAt: number;
  placeName: string | null;
  totalCents: number;
  tipCents: number;
  breakdown: HistoryBreakdownLine[];
  snapshot: CalculatorSnapshot;
}

export function defaultSnapshot(): CalculatorSnapshot {
  return {
    billText: '',
    taxText: '',
    tipType: 'percent',
    tipPercent: 18,
    tipFlatText: '',
    tipBase: 'preTax',
    rounding: 'none',
    tipDistribution: 'proportional',
    splitMode: 'even',
    people: [{ id: 'p1', name: 'You' }],
    items: [],
    pins: {},
    placeName: '',
  };
}
