import { actionLabel, paymentDirection, requestMessage } from '../paymentLinks';

describe('paymentDirection', () => {
  it('detects who the payment involves relative to you', () => {
    expect(paymentDirection(true, false)).toBe('iOwe');
    expect(paymentDirection(false, true)).toBe('owedToMe');
    expect(paymentDirection(false, false)).toBe('other');
  });
});

describe('requestMessage', () => {
  const base = { fromName: 'Sam Rivera', toName: 'You', amount: '$15.00', place: 'Lisbon Trip' };

  it('asks softly when you are owed', () => {
    const msg = requestMessage({ ...base, direction: 'owedToMe' });
    expect(msg).toContain('Sam');
    expect(msg).toContain('$15.00');
    expect(msg).toContain('Lisbon Trip');
    expect(msg).not.toContain('—'); // no em dashes
  });

  it('confirms when you owe', () => {
    const msg = requestMessage({ ...base, fromName: 'You', toName: 'Priya', direction: 'iOwe' });
    expect(msg).toContain('Priya');
    expect(msg.toLowerCase()).toContain('sending you');
  });

  it('is neutral between two other people', () => {
    const msg = requestMessage({
      fromName: 'Sam',
      toName: 'Priya',
      amount: '$8.00',
      place: null,
      direction: 'other',
    });
    expect(msg).toContain('Sam owes Priya $8.00');
    expect(msg).not.toContain('from'); // no place, no trailing "from"
  });

  it('uses first names only', () => {
    const msg = requestMessage({ ...base, direction: 'owedToMe' });
    expect(msg).not.toContain('Rivera');
  });
});

describe('actionLabel', () => {
  it('labels the primary action by direction', () => {
    expect(actionLabel('iOwe')).toBe('Send confirmation');
    expect(actionLabel('owedToMe')).toBe('Send request');
    expect(actionLabel('other')).toBe('Send request');
  });
});
