/**
 * Pure group-ledger logic — no native modules, no storage, so it's fully
 * unit-testable (mirrors reminders/schedule.ts). A "group" holds members and
 * expenses; each expense records who paid and how the amount splits among
 * members. From that we derive each member's net balance.
 *
 * Reconciliation invariant: if every expense's splits sum to its amount, then
 * the members' net balances sum to exactly zero (total paid === total owed).
 */
import { splitEvenly } from '../utils/engine';
import { assertCents, type Cents } from '../utils/money';

export interface Member {
  id: string;
  name: string;
  /** The one member that represents the app's owner ("you"). Exactly one. */
  isMe: boolean;
}

export interface ExpenseSplit {
  memberId: string;
  /** This member's share of the expense, in cents. Splits sum to the amount. */
  shareCents: Cents;
}

export interface GroupExpense {
  id: string;
  /** Member who paid for this expense */
  payerId: string;
  label: string;
  /** Always in the group's BASE currency (foreign amounts are converted first). */
  amountCents: Cents;
  splits: ExpenseSplit[];
  createdAt: number;
  /** Original amount as entered, when a foreign currency was used (display only). */
  originalAmountCents?: Cents;
  /** Currency the expense was entered in, if not the group base (display only). */
  originalCurrencyCode?: string;
  /**
   * 'settlement' is a payment between two members (a debtor paying a creditor),
   * modeled as an expense the payer covers entirely for the recipient — so it
   * nets balances correctly through the same math. Undefined means a normal
   * expense.
   */
  kind?: 'expense' | 'settlement';
}

export interface Group {
  id: string;
  name: string;
  /** The base currency all balances are computed and settled in. */
  currencyCode: string;
  members: Member[];
  expenses: GroupExpense[];
  createdAt: number;
  /** Set when the group is archived (kept for history, hidden from the active list). */
  archivedAt?: number | null;
  /** Remembered exchange rates: foreign code -> base major units per foreign unit. */
  rates?: Record<string, number>;
}

/**
 * Split `amountCents` equally across the given members, penny-exact. Reuses the
 * engine's even-split so leftover cents are distributed deterministically.
 */
export function equalSplit(amountCents: Cents, memberIds: string[]): ExpenseSplit[] {
  assertCents(amountCents, 'amountCents');
  if (memberIds.length === 0) {
    throw new RangeError('memberIds must not be empty');
  }
  const shares = splitEvenly(amountCents, memberIds.length);
  return memberIds.map((memberId, i) => ({ memberId, shareCents: shares[i] }));
}

/** True when the splits reconcile exactly to the expense amount. */
export function splitsAreValid(amountCents: Cents, splits: ExpenseSplit[]): boolean {
  if (splits.length === 0) return false;
  const sum = splits.reduce((total, s) => total + s.shareCents, 0);
  return sum === amountCents;
}

export interface MemberBalance {
  memberId: string;
  /** Total this member paid out across the group's expenses */
  paidCents: Cents;
  /** Total of this member's shares across the group's expenses */
  owedCents: Cents;
  /** paidCents - owedCents. Positive: owed to them. Negative: they owe. */
  netCents: Cents;
}

/**
 * Net balance per member: what they paid minus their share of everything.
 * Payer/split ids not present in `members` are ignored defensively (the UI
 * shouldn't produce them). Returns one entry per member, in member order.
 */
export function memberBalances(group: Group): MemberBalance[] {
  const paid = new Map<string, Cents>();
  const owed = new Map<string, Cents>();
  for (const member of group.members) {
    paid.set(member.id, 0);
    owed.set(member.id, 0);
  }

  for (const expense of group.expenses) {
    if (paid.has(expense.payerId)) {
      paid.set(expense.payerId, (paid.get(expense.payerId) ?? 0) + expense.amountCents);
    }
    for (const split of expense.splits) {
      if (owed.has(split.memberId)) {
        owed.set(split.memberId, (owed.get(split.memberId) ?? 0) + split.shareCents);
      }
    }
  }

  return group.members.map((member) => {
    const paidCents = paid.get(member.id) ?? 0;
    const owedCents = owed.get(member.id) ?? 0;
    return { memberId: member.id, paidCents, owedCents, netCents: paidCents - owedCents };
  });
}
