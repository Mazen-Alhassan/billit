import {
  equalSplit,
  memberBalances,
  splitsAreValid,
  type Group,
  type GroupExpense,
  type Member,
} from '../balances';

function member(id: string, name = id, isMe = false): Member {
  return { id, name, isMe };
}

function expense(
  over: Partial<GroupExpense> & Pick<GroupExpense, 'payerId' | 'amountCents' | 'splits'>,
): GroupExpense {
  return { id: `e_${Math.random()}`, label: 'x', createdAt: 0, ...over };
}

function group(members: Member[], expenses: GroupExpense[]): Group {
  return { id: 'g1', name: 'Trip', currencyCode: 'USD', members, expenses, createdAt: 0 };
}

describe('equalSplit', () => {
  it('divides evenly and reconciles to the penny', () => {
    const splits = equalSplit(1000, ['a', 'b', 'c']);
    const total = splits.reduce((s, x) => s + x.shareCents, 0);
    expect(total).toBe(1000);
    const shares = splits.map((s) => s.shareCents);
    expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1); // 334/333/333
  });

  it('handles a single member', () => {
    expect(equalSplit(500, ['a'])).toEqual([{ memberId: 'a', shareCents: 500 }]);
  });

  it('throws on no members', () => {
    expect(() => equalSplit(500, [])).toThrow();
  });
});

describe('splitsAreValid', () => {
  it('accepts splits that sum to the amount', () => {
    expect(splitsAreValid(1000, equalSplit(1000, ['a', 'b', 'c']))).toBe(true);
  });

  it('rejects splits that do not sum', () => {
    expect(splitsAreValid(1000, [{ memberId: 'a', shareCents: 900 }])).toBe(false);
  });

  it('rejects empty splits', () => {
    expect(splitsAreValid(0, [])).toBe(false);
  });
});

describe('memberBalances', () => {
  const [you, sam, priya] = [
    member('you', 'You', true),
    member('sam', 'Sam'),
    member('priya', 'Priya'),
  ];

  it('credits the payer and debits each share', () => {
    // You paid 30, split equally three ways (10 each).
    const g = group(
      [you, sam, priya],
      [
        expense({
          payerId: 'you',
          amountCents: 3000,
          splits: equalSplit(3000, ['you', 'sam', 'priya']),
        }),
      ],
    );
    const balances = memberBalances(g);
    const by = Object.fromEntries(balances.map((b) => [b.memberId, b.netCents]));
    expect(by.you).toBe(2000); // paid 30, owes 10
    expect(by.sam).toBe(-1000);
    expect(by.priya).toBe(-1000);
  });

  it('nets across multiple payers and sums to zero', () => {
    const g = group(
      [you, sam, priya],
      [
        expense({
          payerId: 'you',
          amountCents: 3000,
          splits: equalSplit(3000, ['you', 'sam', 'priya']),
        }),
        expense({
          payerId: 'sam',
          amountCents: 1500,
          splits: equalSplit(1500, ['you', 'sam', 'priya']),
        }),
      ],
    );
    const balances = memberBalances(g);
    const by = Object.fromEntries(balances.map((b) => [b.memberId, b.netCents]));
    // paid: you 30, sam 15, priya 0. owed: each 15. net: you +15, sam 0, priya -15.
    expect(by.you).toBe(1500);
    expect(by.sam).toBe(0);
    expect(by.priya).toBe(-1500);
    expect(balances.reduce((s, b) => s + b.netCents, 0)).toBe(0); // invariant
  });

  it('is all zeros for a group with no expenses', () => {
    const balances = memberBalances(group([you, sam], []));
    expect(balances.every((b) => b.netCents === 0 && b.paidCents === 0 && b.owedCents === 0)).toBe(
      true,
    );
  });

  it('tracks paid and owed separately', () => {
    const g = group(
      [you, sam],
      [expense({ payerId: 'you', amountCents: 1000, splits: equalSplit(1000, ['you', 'sam']) })],
    );
    const you0 = memberBalances(g).find((b) => b.memberId === 'you')!;
    expect(you0.paidCents).toBe(1000);
    expect(you0.owedCents).toBe(500);
    expect(you0.netCents).toBe(500);
  });
});
