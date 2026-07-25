/**
 * Pure helpers for the payment hand-off: what a settle-up nudge should say,
 * framed from the app owner's point of view. No network, no accounts — billit
 * never sees a payment; it just composes a message the user chooses to send.
 */
export type PaymentDirection = 'iOwe' | 'owedToMe' | 'other';

/** Which way a payment points relative to "you" (the isMe member). */
export function paymentDirection(fromIsMe: boolean, toIsMe: boolean): PaymentDirection {
  if (fromIsMe) return 'iOwe';
  if (toIsMe) return 'owedToMe';
  return 'other';
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name.trim();
}

export interface RequestMessageInput {
  direction: PaymentDirection;
  /** Debtor's name (the one paying) */
  fromName: string;
  /** Creditor's name (the one being paid) */
  toName: string;
  /** Already-formatted amount, e.g. "$15.00" */
  amount: string;
  /** Group name, if any */
  place?: string | null;
}

/**
 * A calm, natural nudge. No em dashes, no pressure. "you owe me … whenever you
 * get a sec" when you're owed; "sending you …" when you owe; a neutral note
 * between two other people.
 */
export function requestMessage(input: RequestMessageInput): string {
  const from = firstName(input.fromName);
  const to = firstName(input.toName);
  const where = input.place ? ` from ${input.place}` : '';
  switch (input.direction) {
    case 'iOwe':
      return `Hey ${to}, sending you ${input.amount}${where} for what I owe. Thanks for covering it. (via billit)`;
    case 'owedToMe':
      return `Hey ${from}, you owe me ${input.amount}${where} whenever you get a sec. (via billit)`;
    default:
      return `${from} owes ${to} ${input.amount}${where}. (via billit)`;
  }
}

/** The button label for the primary hand-off action, by direction. */
export function actionLabel(direction: PaymentDirection): string {
  return direction === 'iOwe' ? 'Send confirmation' : 'Send request';
}
