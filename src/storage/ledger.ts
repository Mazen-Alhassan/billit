/**
 * The IOU ledger: a small on-device record of money people owe you. When you
 * save a split you paid for, everyone else's share becomes an IOU here, so the
 * empty calculator can remind you who still owes what. Stays on the phone —
 * nothing is ever uploaded.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'billit.ledger.v1';

export interface Iou {
  id: string;
  /** Who owes you */
  name: string;
  amountCents: number;
  currencyCode: string;
  /** Where the split happened, if named */
  placeName: string | null;
  createdAt: number;
  /** Groups every IOU created by one save, so reminders can batch per restaurant. */
  batchId: string;
}

export type NewIou = Omit<Iou, 'id' | 'createdAt' | 'batchId'>;

function newId(): string {
  return `iou_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function newBatchId(): string {
  return `batch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function loadIous(): Promise<Iou[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return (
      parsed
        .filter(
          (i): i is Iou =>
            !!i &&
            typeof i === 'object' &&
            typeof (i as Iou).id === 'string' &&
            typeof (i as Iou).name === 'string' &&
            typeof (i as Iou).amountCents === 'number',
        )
        // IOUs saved by an older app version predate batchId; give each its own so
        // grouping still works. They're past-dated, so they never schedule anything.
        .map((i) => ({
          ...i,
          batchId: typeof i.batchId === 'string' ? i.batchId : `legacy_${i.id}`,
        }))
    );
  } catch {
    return [];
  }
}

async function write(ious: Iou[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(ious));
  } catch {
    // Non-fatal: the ledger just won't persist this change.
  }
}

/** Record new IOUs (newest first). No-ops on an empty list. */
export async function addIous(items: NewIou[]): Promise<void> {
  if (items.length === 0) return;
  const batchId = newBatchId();
  const stamped: Iou[] = items.map((it) => ({
    ...it,
    id: newId(),
    createdAt: Date.now(),
    batchId,
  }));
  const current = await loadIous();
  await write([...stamped, ...current]);
}

/** Mark everything a given person owes (in one currency) as settled. */
export async function settlePerson(name: string, currencyCode: string): Promise<Iou[]> {
  const current = await loadIous();
  const next = current.filter((i) => !(i.name === name && i.currencyCode === currencyCode));
  await write(next);
  return next;
}

export async function clearLedger(): Promise<void> {
  await write([]);
}

// --- Aggregation -----------------------------------------------------------

export interface DebtGroup {
  name: string;
  currencyCode: string;
  totalCents: number;
  count: number;
  /** Most recent place this person owes from, if any */
  lastPlace: string | null;
  lastAt: number;
}

/** Collapses raw IOUs into one row per person+currency, biggest debt first. */
export function groupDebts(ious: Iou[]): DebtGroup[] {
  const map = new Map<string, DebtGroup>();
  for (const iou of ious) {
    const key = `${iou.name}|||${iou.currencyCode}`;
    const existing = map.get(key);
    if (existing) {
      existing.totalCents += iou.amountCents;
      existing.count += 1;
      if (iou.createdAt > existing.lastAt) {
        existing.lastAt = iou.createdAt;
        existing.lastPlace = iou.placeName;
      }
    } else {
      map.set(key, {
        name: iou.name,
        currencyCode: iou.currencyCode,
        totalCents: iou.amountCents,
        count: 1,
        lastPlace: iou.placeName,
        lastAt: iou.createdAt,
      });
    }
  }
  return [...map.values()].sort((a, b) => b.totalCents - a.totalCents);
}
