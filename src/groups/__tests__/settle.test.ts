import type { MemberBalance } from '../balances';
import { simplifyDebts } from '../settle';

/** Build balances from a {id: net} map (nets must sum to zero). */
function balances(nets: Record<string, number>): MemberBalance[] {
  return Object.entries(nets).map(([memberId, netCents]) => ({
    memberId,
    paidCents: Math.max(netCents, 0),
    owedCents: Math.max(-netCents, 0),
    netCents,
  }));
}

const totalMoved = (ps: { amountCents: number }[]) => ps.reduce((s, p) => s + p.amountCents, 0);

describe('simplifyDebts', () => {
  it('returns nothing when everyone is square', () => {
    expect(simplifyDebts(balances({ a: 0, b: 0, c: 0 }))).toEqual([]);
    expect(simplifyDebts([])).toEqual([]);
  });

  it('settles one debtor and one creditor in a single payment', () => {
    const payments = simplifyDebts(balances({ you: 1500, sam: -1500 }));
    expect(payments).toEqual([{ fromMemberId: 'sam', toMemberId: 'you', amountCents: 1500 }]);
  });

  it('collapses two debtors paying one creditor', () => {
    // You covered 30; Sam and Priya owe 10 each (you net +20).
    const payments = simplifyDebts(balances({ you: 2000, sam: -1000, priya: -1000 }));
    expect(payments).toHaveLength(2);
    expect(payments.every((p) => p.toMemberId === 'you')).toBe(true);
    expect(totalMoved(payments)).toBe(2000);
  });

  it('skips members who are already even', () => {
    const payments = simplifyDebts(balances({ you: 1500, sam: 0, priya: -1500 }));
    expect(payments).toEqual([{ fromMemberId: 'priya', toMemberId: 'you', amountCents: 1500 }]);
  });

  it('never needs more than (members - 1) payments', () => {
    const nets = { a: 5000, b: 2500, c: -3000, d: -2000, e: -2500 };
    const payments = simplifyDebts(balances(nets));
    expect(payments.length).toBeLessThanOrEqual(Object.keys(nets).length - 1);
  });

  it('moves exactly what is owed, and every payment is positive', () => {
    const nets = { a: 5000, b: 2500, c: -3000, d: -2000, e: -2500 };
    const payments = simplifyDebts(balances(nets));

    expect(payments.every((p) => p.amountCents > 0)).toBe(true);
    // Total moved equals the sum of what creditors are owed.
    expect(totalMoved(payments)).toBe(7500);

    // Each member's net position is exactly cleared by the plan: money received
    // minus money paid out should equal what they were owed (or owe).
    const movement: Record<string, number> = {};
    for (const p of payments) {
      movement[p.fromMemberId] = (movement[p.fromMemberId] ?? 0) - p.amountCents;
      movement[p.toMemberId] = (movement[p.toMemberId] ?? 0) + p.amountCents;
    }
    for (const [id, net] of Object.entries(nets)) {
      expect(movement[id] ?? 0).toBe(net);
    }
  });

  it('handles odd penny amounts exactly', () => {
    const nets = { a: 3334, b: -1667, c: -1667 };
    const payments = simplifyDebts(balances(nets));
    expect(totalMoved(payments)).toBe(3334);
    expect(payments.every((p) => Number.isInteger(p.amountCents))).toBe(true);
  });

  it('is deterministic for the same input', () => {
    const nets = { a: 5000, b: 2500, c: -3000, d: -2000, e: -2500 };
    expect(simplifyDebts(balances(nets))).toEqual(simplifyDebts(balances(nets)));
  });
});
