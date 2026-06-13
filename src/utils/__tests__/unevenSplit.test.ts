import {
  calculateUnevenSplit,
  distributeProportionally,
  itemSubtotals,
  itemsTotal,
  pinnedSubtotals,
  type LineItem,
} from '../unevenSplit';

const item = (id: string, cents: number, assignedTo: string[] = []): LineItem => ({
  id,
  label: id,
  cents,
  assignedTo,
});

describe('distributeProportionally', () => {
  it('distributes proportionally to weights', () => {
    expect(distributeProportionally(1000, [300, 100])).toEqual([750, 250]);
  });

  it('never loses a cent on awkward ratios', () => {
    const shares = distributeProportionally(1000, [333, 333, 334]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it('falls back to an even split when all weights are zero', () => {
    expect(distributeProportionally(101, [0, 0, 0])).toEqual([34, 34, 33]);
  });

  it('gives zero-weight people nothing when others have weight', () => {
    expect(distributeProportionally(900, [0, 300])).toEqual([0, 900]);
  });

  it('is exact across a sweep of amounts and weight shapes', () => {
    const weightSets = [[1], [1, 1], [1, 2, 3], [999, 1], [7, 11, 13, 17], [0, 5, 0, 5]];
    for (let amount = 0; amount <= 300; amount += 7) {
      for (const weights of weightSets) {
        const shares = distributeProportionally(amount, weights);
        expect(shares.reduce((a, b) => a + b, 0)).toBe(amount);
        shares.forEach((s) => expect(s).toBeGreaterThanOrEqual(0));
      }
    }
  });
});

describe('itemSubtotals', () => {
  const people = ['you', 'maya', 'sam'];

  it('assigns solo items to their person', () => {
    const subtotals = itemSubtotals([item('burger', 1500, ['maya'])], people);
    expect(subtotals.get('maya')).toBe(1500);
    expect(subtotals.get('you')).toBe(0);
  });

  it('splits shared items among assignees', () => {
    const subtotals = itemSubtotals([item('nachos', 1000, ['you', 'sam'])], people);
    expect(subtotals.get('you')).toBe(500);
    expect(subtotals.get('sam')).toBe(500);
    expect(subtotals.get('maya')).toBe(0);
  });

  it('treats unassigned items as shared by everyone', () => {
    const subtotals = itemSubtotals([item('fries', 900)], people);
    expect([...subtotals.values()]).toEqual([300, 300, 300]);
  });

  it('rotates odd cents between items instead of stacking them on one person', () => {
    // Two $0.01-remainder items shared by the same pair
    const subtotals = itemSubtotals(
      [item('a', 501, ['you', 'maya']), item('b', 501, ['you', 'maya'])],
      people,
    );
    expect(subtotals.get('you')).toBe(501);
    expect(subtotals.get('maya')).toBe(501);
  });

  it('item subtotals always reconcile with the items total', () => {
    const items = [
      item('a', 1234, ['you']),
      item('b', 999, ['you', 'maya']),
      item('c', 1501, ['you', 'maya', 'sam']),
      item('d', 333),
      item('e', 7, ['sam']),
    ];
    const subtotals = itemSubtotals(items, people);
    const sum = [...subtotals.values()].reduce((a, b) => a + b, 0);
    expect(sum).toBe(itemsTotal(items));
  });

  it('ignores assignments to unknown people', () => {
    const subtotals = itemSubtotals([item('ghost', 600, ['nobody'])], people);
    expect([...subtotals.values()]).toEqual([200, 200, 200]);
  });
});

describe('pinnedSubtotals', () => {
  it('balances the remainder across unpinned people', () => {
    // $90 bill, you bump yourself to $40; other two balance $50
    expect(pinnedSubtotals(9000, [4000, null, null])).toEqual([4000, 2500, 2500]);
  });

  it('handles uneven remainders without drift', () => {
    const shares = pinnedSubtotals(10000, [3333, null, null]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(10000);
    expect(shares).toEqual([3333, 3334, 3333]);
  });

  it('accepts an all-pinned split that adds up exactly', () => {
    expect(pinnedSubtotals(9000, [4000, 3000, 2000])).toEqual([4000, 3000, 2000]);
  });

  it('rejects pins that exceed the subtotal', () => {
    expect(() => pinnedSubtotals(9000, [9500, null])).toThrow(RangeError);
  });

  it('rejects an all-pinned split that does not add up', () => {
    expect(() => pinnedSubtotals(9000, [4000, 4000])).toThrow(RangeError);
  });
});

describe('calculateUnevenSplit — totals reconcile to the penny', () => {
  it('distributes tax and tip proportionally by default', () => {
    const result = calculateUnevenSplit({
      personSubtotals: [6000, 3000, 1000], // 60/30/10 split of $100
      taxCents: 1300,
      tip: { type: 'percent', value: 20 }, // 20% pre-tax = $20
    });
    expect(result.tipCents).toBe(2000);
    expect(result.totalCents).toBe(10000 + 1300 + 2000);
    expect(result.persons.map((p) => p.taxCents)).toEqual([780, 390, 130]);
    expect(result.persons.map((p) => p.tipCents)).toEqual([1200, 600, 200]);
    expect(result.persons.map((p) => p.owesCents)).toEqual([7980, 3990, 1330]);
  });

  it('splits the tip evenly when toggled, tax stays proportional', () => {
    const result = calculateUnevenSplit({
      personSubtotals: [6000, 3000, 1000],
      taxCents: 1300,
      tip: { type: 'percent', value: 20 },
      tipDistribution: 'even',
    });
    expect(result.persons.map((p) => p.tipCents)).toEqual([667, 667, 666]);
    expect(result.persons.map((p) => p.taxCents)).toEqual([780, 390, 130]);
    const owed = result.persons.reduce((a, p) => a + p.owesCents, 0);
    expect(owed).toBe(result.totalCents);
  });

  it('supports post-tax percent tips and flat tips', () => {
    const postTax = calculateUnevenSplit({
      personSubtotals: [5000, 5000],
      taxCents: 1000,
      tip: { type: 'percent', value: 10 },
      tipBase: 'postTax',
    });
    expect(postTax.tipCents).toBe(1100); // 10% of $110

    const flat = calculateUnevenSplit({
      personSubtotals: [5000, 5000],
      tip: { type: 'flat', cents: 777 },
    });
    expect(flat.tipCents).toBe(777);
    expect(flat.persons.map((p) => p.tipCents)).toEqual([389, 388]);
  });

  it('END-TO-END RECONCILIATION: every person-sum equals the engine total exactly', () => {
    // Sweep item layouts, party sizes, tip styles, and distribution modes.
    const people = ['a', 'b', 'c', 'd', 'e'];
    const itemLayouts: LineItem[][] = [
      [item('x', 9971, ['a'])],
      [item('x', 1234, ['a']), item('y', 5678, ['b', 'c'])],
      [item('x', 999), item('y', 1001, ['a', 'b', 'c', 'd', 'e']), item('z', 7, ['e'])],
      [item('x', 1, ['a']), item('y', 1, ['b']), item('z', 1, ['c'])],
      [],
    ];
    const tips = [
      { type: 'percent', value: 18.5 } as const,
      { type: 'percent', value: 0 } as const,
      { type: 'flat', cents: 1003 } as const,
    ];

    for (const items of itemLayouts) {
      for (const partySize of [1, 2, 3, 5]) {
        const ids = people.slice(0, partySize);
        const subtotals = [...itemSubtotals(items, ids).values()];
        for (const tip of tips) {
          for (const tipDistribution of ['proportional', 'even'] as const) {
            for (const taxCents of [0, 137, 1300]) {
              const result = calculateUnevenSplit({
                personSubtotals: subtotals,
                taxCents,
                tip,
                tipDistribution,
              });
              const owed = result.persons.reduce((a, p) => a + p.owesCents, 0);
              expect(owed).toBe(result.totalCents);
              expect(result.totalCents).toBe(result.subtotalCents + taxCents + result.tipCents);
              result.persons.forEach((p) => {
                expect(p.owesCents).toBe(p.subtotalCents + p.taxCents + p.tipCents);
                expect(Number.isSafeInteger(p.owesCents)).toBe(true);
                expect(p.owesCents).toBeGreaterThanOrEqual(0);
              });
            }
          }
        }
      }
    }
  });

  it('pinned shares feed through with the same guarantee', () => {
    const subtotals = pinnedSubtotals(9971, [4000, null, null, null]);
    const result = calculateUnevenSplit({
      personSubtotals: subtotals,
      taxCents: 897,
      tip: { type: 'percent', value: 18 },
    });
    const owed = result.persons.reduce((a, p) => a + p.owesCents, 0);
    expect(owed).toBe(result.totalCents);
  });
});
