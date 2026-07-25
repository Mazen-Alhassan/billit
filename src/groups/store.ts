/**
 * On-device persistence for group ledgers (AsyncStorage), mirroring
 * storage/ledger.ts. Nothing leaves the phone. The CRUD helpers each load the
 * current list, apply one change, persist, and return the new list so the
 * context can update its state from a single source of truth. Pure types/logic
 * live in balances.ts and are re-exported here for a single import surface.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ExpenseSplit, Group, GroupExpense, Member } from './balances';

export type { ExpenseSplit, Group, GroupExpense, Member, MemberBalance } from './balances';

const KEY = 'billit.groups.v1';

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function loadGroups(): Promise<Group[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is Group =>
        !!g &&
        typeof g === 'object' &&
        typeof (g as Group).id === 'string' &&
        typeof (g as Group).name === 'string' &&
        Array.isArray((g as Group).members) &&
        Array.isArray((g as Group).expenses),
    );
  } catch {
    return [];
  }
}

async function persist(groups: Group[]): Promise<Group[]> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(groups));
  } catch {
    // Non-fatal: this change just won't persist.
  }
  return groups;
}

/** Build members from names, guaranteeing exactly one is flagged "me". */
export function buildMembers(names: { name: string; isMe?: boolean }[]): Member[] {
  const cleaned = names
    .map((n) => ({ name: n.name.trim(), isMe: !!n.isMe }))
    .filter((n) => n.name.length > 0);
  const hasMe = cleaned.some((n) => n.isMe);
  return cleaned.map((n, i) => ({
    id: newId('m'),
    name: n.name,
    isMe: hasMe ? n.isMe : i === 0,
  }));
}

export async function createGroup(input: {
  name: string;
  currencyCode: string;
  members: { name: string; isMe?: boolean }[];
}): Promise<Group[]> {
  const group: Group = {
    id: newId('g'),
    name: input.name.trim() || 'Group',
    currencyCode: input.currencyCode,
    members: buildMembers(input.members),
    expenses: [],
    createdAt: Date.now(),
    archivedAt: null,
  };
  const current = await loadGroups();
  return persist([group, ...current]);
}

async function mutateGroup(groupId: string, fn: (g: Group) => Group): Promise<Group[]> {
  const current = await loadGroups();
  return persist(current.map((g) => (g.id === groupId ? fn(g) : g)));
}

export async function updateGroupMeta(
  groupId: string,
  patch: {
    name?: string;
    currencyCode?: string;
    members?: Member[];
    archivedAt?: number | null;
    rates?: Record<string, number>;
  },
): Promise<Group[]> {
  return mutateGroup(groupId, (g) => ({
    ...g,
    ...patch,
    rates: patch.rates ? { ...g.rates, ...patch.rates } : g.rates,
  }));
}

export async function deleteGroup(groupId: string): Promise<Group[]> {
  const current = await loadGroups();
  return persist(current.filter((g) => g.id !== groupId));
}

/** Add a group that was decoded from a shared code (already has fresh ids). */
export async function importGroup(group: Group): Promise<Group[]> {
  const current = await loadGroups();
  return persist([group, ...current]);
}

export interface ExpenseInput {
  payerId: string;
  label: string;
  amountCents: number;
  splits: ExpenseSplit[];
  originalAmountCents?: number;
  originalCurrencyCode?: string;
}

export async function addExpense(groupId: string, input: ExpenseInput): Promise<Group[]> {
  const expense: GroupExpense = {
    id: newId('e'),
    payerId: input.payerId,
    label: input.label.trim(),
    amountCents: input.amountCents,
    splits: input.splits,
    createdAt: Date.now(),
    ...(input.originalCurrencyCode
      ? {
          originalAmountCents: input.originalAmountCents,
          originalCurrencyCode: input.originalCurrencyCode,
        }
      : {}),
  };
  return mutateGroup(groupId, (g) => ({ ...g, expenses: [expense, ...g.expenses] }));
}

/** Record a payment from one member to another (settles part of the ledger). */
export async function recordSettlement(
  groupId: string,
  input: { fromId: string; toId: string; amountCents: number },
): Promise<Group[]> {
  const settlement: GroupExpense = {
    id: newId('s'),
    kind: 'settlement',
    payerId: input.fromId,
    label: 'Settlement',
    amountCents: input.amountCents,
    splits: [{ memberId: input.toId, shareCents: input.amountCents }],
    createdAt: Date.now(),
  };
  return mutateGroup(groupId, (g) => ({ ...g, expenses: [settlement, ...g.expenses] }));
}

export async function updateExpense(
  groupId: string,
  expenseId: string,
  patch: Partial<
    Pick<
      GroupExpense,
      | 'payerId'
      | 'label'
      | 'amountCents'
      | 'splits'
      | 'originalAmountCents'
      | 'originalCurrencyCode'
    >
  >,
): Promise<Group[]> {
  return mutateGroup(groupId, (g) => ({
    ...g,
    expenses: g.expenses.map((e) => (e.id === expenseId ? { ...e, ...patch } : e)),
  }));
}

export async function deleteExpense(groupId: string, expenseId: string): Promise<Group[]> {
  return mutateGroup(groupId, (g) => ({
    ...g,
    expenses: g.expenses.filter((e) => e.id !== expenseId),
  }));
}
