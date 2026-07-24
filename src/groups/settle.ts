/**
 * Debt simplification — turn a group's net balances into the fewest payments
 * that clear everyone. Pure logic, no storage or native modules.
 *
 * The classic greedy match: repeatedly settle the largest debtor against the
 * largest creditor. Finding the true minimum is NP-hard, but greedy always
 * produces at most (members - 1) payments and is what every split app ships.
 * Because balances net to zero by construction, the loop always drains both
 * sides exactly — no cents are invented or lost.
 */
import type { MemberBalance } from './balances';
import type { Cents } from '../utils/money';

export interface Payment {
  /** Member who pays (was in debt) */
  fromMemberId: string;
  /** Member who receives (was owed) */
  toMemberId: string;
  amountCents: Cents;
}

interface Side {
  id: string;
  amount: Cents;
}

/**
 * The minimal-ish set of payments that settles the group. Returns an empty list
 * when everyone is already square.
 */
export function simplifyDebts(balances: MemberBalance[]): Payment[] {
  // Sort biggest-first so the largest obligations collapse into single payments.
  // Ties break by id so the output is deterministic (stable across renders).
  const byAmountThenId = (a: Side, b: Side) =>
    b.amount - a.amount || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  const debtors: Side[] = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ id: b.memberId, amount: -b.netCents }))
    .sort(byAmountThenId);
  const creditors: Side[] = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ id: b.memberId, amount: b.netCents }))
    .sort(byAmountThenId);

  const payments: Payment[] = [];
  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const amount = Math.min(debtors[d].amount, creditors[c].amount);
    if (amount > 0) {
      payments.push({
        fromMemberId: debtors[d].id,
        toMemberId: creditors[c].id,
        amountCents: amount,
      });
      debtors[d].amount -= amount;
      creditors[c].amount -= amount;
    }
    if (debtors[d].amount === 0) d += 1;
    if (creditors[c].amount === 0) c += 1;
  }

  return payments;
}
