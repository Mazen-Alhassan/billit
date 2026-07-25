import { memberBalances, type Group } from '../balances';
import { decodeGroup, encodeGroup, shareMessage } from '../share';

const sample: Group = {
  id: 'g1',
  name: 'Lisbon Trip',
  currencyCode: 'EUR',
  createdAt: 1000,
  rates: { USD: 0.92 },
  members: [
    { id: 'm1', name: 'You', isMe: true },
    { id: 'm2', name: 'Sam', isMe: false },
    { id: 'm3', name: 'Priya', isMe: false },
  ],
  expenses: [
    {
      id: 'e1',
      payerId: 'm1',
      label: 'Dinner',
      amountCents: 9000,
      splits: [
        { memberId: 'm1', shareCents: 3000 },
        { memberId: 'm2', shareCents: 3000 },
        { memberId: 'm3', shareCents: 3000 },
      ],
      createdAt: 2000,
      originalAmountCents: 9800,
      originalCurrencyCode: 'USD',
    },
    {
      id: 'e2',
      kind: 'settlement',
      payerId: 'm2',
      label: 'Settlement',
      amountCents: 3000,
      splits: [{ memberId: 'm1', shareCents: 3000 }],
      createdAt: 3000,
    },
  ],
};

describe('encode / decode round trip', () => {
  it('preserves the group meaning through a share code', () => {
    const decoded = decodeGroup(encodeGroup(sample));
    expect(decoded).not.toBeNull();
    const g = decoded!;
    expect(g.name).toBe('Lisbon Trip');
    expect(g.currencyCode).toBe('EUR');
    expect(g.rates).toEqual({ USD: 0.92 });
    expect(g.members.map((m) => m.name)).toEqual(['You', 'Sam', 'Priya']);
    expect(g.members.filter((m) => m.isMe)).toHaveLength(1);
    expect(g.expenses).toHaveLength(2);
  });

  it('mints fresh ids that still wire up payer and splits correctly', () => {
    const g = decodeGroup(encodeGroup(sample))!;
    // Ids are regenerated, not copied.
    expect(g.id).not.toBe('g1');
    expect(g.members.every((m) => m.id !== 'm1' && m.id !== 'm2' && m.id !== 'm3')).toBe(true);
    // Balances survive the round trip: You paid 90, split 30 each, then Sam paid 30.
    const by = Object.fromEntries(memberBalances(g).map((b) => [b.memberId, b.netCents]));
    const you = g.members.find((m) => m.isMe)!.id;
    expect(by[you]).toBe(3000); // paid 90, owed 30, minus 30 settlement received => +30
    expect(memberBalances(g).reduce((s, b) => s + b.netCents, 0)).toBe(0);
  });

  it('preserves settlement kind and original currency', () => {
    const g = decodeGroup(encodeGroup(sample))!;
    expect(g.expenses.some((e) => e.kind === 'settlement')).toBe(true);
    const dinner = g.expenses.find((e) => e.label === 'Dinner')!;
    expect(dinner.originalCurrencyCode).toBe('USD');
    expect(dinner.originalAmountCents).toBe(9800);
  });

  it('finds the code inside a surrounding share message', () => {
    expect(decodeGroup(shareMessage(sample))).not.toBeNull();
  });

  it('returns null for junk or missing code', () => {
    expect(decodeGroup('hello there')).toBeNull();
    expect(decodeGroup('billit-group-v1:not-valid-json')).toBeNull();
    expect(decodeGroup('')).toBeNull();
  });
});
