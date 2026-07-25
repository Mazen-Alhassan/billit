/**
 * Share a group without accounts or a server. A group is encoded into a compact
 * text code the user shares through any channel they like (Messages, email);
 * the recipient pastes it to import a copy. Nothing is uploaded — billit only
 * builds the string; the user chooses where it goes.
 *
 * The payload references members by index (not id) so an import can mint fresh
 * ids cleanly with no collisions against the recipient's existing groups.
 */
import type { ExpenseSplit, Group, GroupExpense, Member } from './balances';

const PREFIX = 'billit-group-v1:';

interface WireExpense {
  p: number; // payer member index
  l: string; // label
  a: number; // amountCents (base)
  s: [number, number][]; // [memberIndex, shareCents]
  t: number; // createdAt
  k?: 'settlement';
  oa?: number; // originalAmountCents
  oc?: string; // originalCurrencyCode
}

interface WirePayload {
  v: 1;
  n: string; // name
  c: string; // currencyCode
  r?: Record<string, number>; // rates
  m: [string, 0 | 1][]; // [name, isMe]
  e: WireExpense[];
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Encode a group into a shareable code. */
export function encodeGroup(group: Group): string {
  const index = new Map(group.members.map((m, i) => [m.id, i]));
  const payload: WirePayload = {
    v: 1,
    n: group.name,
    c: group.currencyCode,
    ...(group.rates && Object.keys(group.rates).length ? { r: group.rates } : {}),
    m: group.members.map((m) => [m.name, m.isMe ? 1 : 0]),
    e: group.expenses.map((ex) => ({
      p: index.get(ex.payerId) ?? 0,
      l: ex.label,
      a: ex.amountCents,
      s: ex.splits.map((sp) => [index.get(sp.memberId) ?? 0, sp.shareCents] as [number, number]),
      t: ex.createdAt,
      ...(ex.kind === 'settlement' ? { k: 'settlement' as const } : {}),
      ...(ex.originalCurrencyCode
        ? { oa: ex.originalAmountCents, oc: ex.originalCurrencyCode }
        : {}),
    })),
  };
  return `${PREFIX}${encodeURIComponent(JSON.stringify(payload))}`;
}

function isWirePayload(x: unknown): x is WirePayload {
  if (!x || typeof x !== 'object') return false;
  const p = x as WirePayload;
  return (
    p.v === 1 &&
    typeof p.n === 'string' &&
    typeof p.c === 'string' &&
    Array.isArray(p.m) &&
    p.m.length > 0 &&
    Array.isArray(p.e)
  );
}

/**
 * Decode a pasted code into a ready-to-store Group with fresh ids, or null if
 * the text doesn't contain a valid billit group code. Tolerant of surrounding
 * text (e.g. a shared message) — it locates the code by its prefix.
 */
export function decodeGroup(text: string): Group | null {
  const at = text.indexOf(PREFIX);
  if (at < 0) return null;
  const encoded = text.slice(at + PREFIX.length).trim();
  let payload: unknown;
  try {
    payload = JSON.parse(decodeURIComponent(encoded));
  } catch {
    return null;
  }
  if (!isWirePayload(payload)) return null;

  const members: Member[] = payload.m.map(([name, isMe]) => ({
    id: newId('m'),
    name: String(name),
    isMe: isMe === 1,
  }));
  if (members.length === 0) return null;
  if (!members.some((m) => m.isMe)) members[0].isMe = true;

  const idAt = (i: number): string => members[i]?.id ?? members[0].id;

  const expenses: GroupExpense[] = payload.e
    .filter((ex) => ex && typeof ex.a === 'number' && Array.isArray(ex.s))
    .map((ex) => {
      const splits: ExpenseSplit[] = ex.s.map(([mi, share]) => ({
        memberId: idAt(mi),
        shareCents: share,
      }));
      return {
        id: newId('e'),
        payerId: idAt(ex.p),
        label: typeof ex.l === 'string' ? ex.l : '',
        amountCents: ex.a,
        splits,
        createdAt: typeof ex.t === 'number' ? ex.t : Date.now(),
        ...(ex.k === 'settlement' ? { kind: 'settlement' as const } : {}),
        ...(ex.oc ? { originalAmountCents: ex.oa, originalCurrencyCode: ex.oc } : {}),
      };
    });

  return {
    id: newId('g'),
    name: payload.n || 'Shared group',
    currencyCode: payload.c || 'USD',
    members,
    expenses,
    createdAt: Date.now(),
    archivedAt: null,
    ...(payload.r ? { rates: payload.r } : {}),
  };
}

/** A friendly message wrapping the code for sharing. */
export function shareMessage(group: Group): string {
  return `Join "${group.name}" on billit. Open the app, tap Groups, and paste this:\n\n${encodeGroup(group)}`;
}
