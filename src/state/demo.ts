/** Seed data for design review screenshots and first-run demos (dev only). */
import { getHistoryStore } from '../storage/history';
import {
  defaultSnapshot,
  type CalculatorSnapshot,
  type HistoryEntry,
  type SplitMode,
} from './types';

export function demoSnapshot(splitMode: SplitMode = 'even'): CalculatorSnapshot {
  return {
    ...defaultSnapshot(),
    billText: '84.50',
    taxText: '7.25',
    tipPercent: 18,
    splitMode,
    placeName: 'Via Carota',
    people: [
      { id: 'p1', name: 'You' },
      { id: 'p2', name: 'Maya' },
      { id: 'p3', name: 'Sam' },
      { id: 'p4', name: 'Priya' },
    ],
    // Items sum to the same $84.50 bill so modes feel consistent
    items: [
      { id: 'i1', label: 'Burrata', cents: 1400, assignedTo: ['p1', 'p2'] },
      { id: 'i2', label: 'Rigatoni', cents: 2100, assignedTo: ['p1'] },
      { id: 'i3', label: 'Salmon', cents: 2600, assignedTo: ['p2'] },
      { id: 'i4', label: 'Negroni ×2', cents: 1500, assignedTo: ['p3'] },
      { id: 'i5', label: 'Tiramisu', cents: 850, assignedTo: [] },
    ],
    pins: splitMode === 'shares' ? { p3: 3000 } : {},
  };
}

export async function seedDemoHistory(): Promise<void> {
  const store = getHistoryStore();
  const existing = await store.list();
  if (existing.length > 0) return;

  const day = 24 * 60 * 60 * 1000;
  const entries: HistoryEntry[] = [
    {
      id: 'demo1',
      createdAt: Date.now() - day,
      placeName: 'Via Carota',
      totalCents: 10565,
      tipCents: 1390,
      breakdown: [
        { name: 'You', owesCents: 4090 },
        { name: 'Maya', owesCents: 4140 },
        { name: 'Sam', owesCents: 2335 },
      ],
      snapshot: demoSnapshot('items'),
    },
    {
      id: 'demo2',
      createdAt: Date.now() - 4 * day,
      placeName: 'Lucali',
      totalCents: 7320,
      tipCents: 1220,
      breakdown: [
        { name: 'You', owesCents: 3660 },
        { name: 'Jordan', owesCents: 3660 },
      ],
      snapshot: demoSnapshot('even'),
    },
    {
      id: 'demo3',
      createdAt: Date.now() - 11 * day,
      placeName: null,
      totalCents: 18804,
      tipCents: 2880,
      breakdown: [
        { name: 'You', owesCents: 4701 },
        { name: 'Maya', owesCents: 4701 },
        { name: 'Sam', owesCents: 4701 },
        { name: 'Priya', owesCents: 4701 },
      ],
      snapshot: demoSnapshot('even'),
    },
  ];
  for (const entry of entries) {
    await store.add(entry);
  }
}
