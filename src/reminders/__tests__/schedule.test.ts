import type { Iou } from '../../storage/ledger';
import { contentFor, groupBatches, planReminders, reminderDays } from '../schedule';

const DAY_MS = 24 * 60 * 60 * 1000;

function iou(over: Partial<Iou> & Pick<Iou, 'name' | 'batchId'>): Iou {
  return {
    id: `id_${over.name}_${over.batchId}`,
    amountCents: 1000,
    currencyCode: 'USD',
    placeName: 'Via Carota',
    createdAt: 0,
    ...over,
  };
}

describe('groupBatches', () => {
  it('collapses a save into its distinct debtors', () => {
    const batches = groupBatches([
      iou({ name: 'Maya', batchId: 'b1', createdAt: 100 }),
      iou({ name: 'Sam', batchId: 'b1', createdAt: 200 }),
      iou({ name: 'Maya', batchId: 'b1', createdAt: 300 }), // Maya again, same save
    ]);
    expect(batches).toHaveLength(1);
    expect(batches[0].names.sort()).toEqual(['Maya', 'Sam']);
    expect(batches[0].createdAt).toBe(100); // earliest wins
    expect(batches[0].placeName).toBe('Via Carota');
  });

  it('keeps separate saves apart', () => {
    const batches = groupBatches([
      iou({ name: 'Maya', batchId: 'b1' }),
      iou({ name: 'Sam', batchId: 'b2', placeName: 'Lucali' }),
    ]);
    expect(batches).toHaveLength(2);
  });
});

describe('contentFor', () => {
  it('names one person and never reveals the amount', () => {
    const c = contentFor(['Maya Chen'], 'Via Carota');
    expect(c.title).toBe('Did Maya ever pay you back?');
    expect(c.body).toBe('From Via Carota.');
  });

  it('drops the body when there is no place', () => {
    expect(contentFor(['Maya'], null).body).toBeUndefined();
  });

  it('uses a discreet count for exactly two', () => {
    expect(contentFor(['Maya', 'Sam'], 'Via Carota').title).toBe(
      '2 people still owe you from Via Carota.',
    );
  });

  it('uses a count for three or more', () => {
    expect(contentFor(['Maya', 'Sam', 'Priya'], 'Lucali').title).toBe(
      '3 people still owe you from Lucali.',
    );
  });

  it('omits the place when a group has none', () => {
    expect(contentFor(['Maya', 'Sam'], null).title).toBe('2 people still owe you.');
  });
});

describe('reminderDays', () => {
  it('defaults to a nudge at 3 and a follow-up at 7', () => {
    expect(reminderDays(3)).toEqual([3, 7]);
  });

  it('trails the follow-up 4 days after a custom day', () => {
    expect(reminderDays(5)).toEqual([5, 9]);
    expect(reminderDays(2)).toEqual([2, 6]);
  });
});

describe('planReminders', () => {
  const now = Date.parse('2026-07-02T12:00:00'); // local noon

  it('schedules both nudges at 6pm on the right days for a fresh save', () => {
    const planned = planReminders([iou({ name: 'Maya', batchId: 'b1', createdAt: now })], 3, now);
    expect(planned).toHaveLength(2);
    expect(planned.every((p) => p.date.getHours() === 18)).toBe(true);
    // First nudge day 3, follow-up day 7 (measured from the save's calendar day).
    expect(Math.round((planned[0].date.getTime() - now) / DAY_MS)).toBe(3);
    expect(Math.round((planned[1].date.getTime() - now) / DAY_MS)).toBe(7);
  });

  it('honors a custom first day (follow-up trails by 4)', () => {
    const planned = planReminders([iou({ name: 'Maya', batchId: 'b1', createdAt: now })], 5, now);
    expect(Math.round((planned[0].date.getTime() - now) / DAY_MS)).toBe(5);
    expect(Math.round((planned[1].date.getTime() - now) / DAY_MS)).toBe(9);
  });

  it('drops reminders whose fire time has already passed', () => {
    const old = now - 30 * DAY_MS;
    expect(planReminders([iou({ name: 'Maya', batchId: 'b1', createdAt: old })], 3, now)).toEqual(
      [],
    );
  });

  it('schedules nothing when the ledger is empty (all settled)', () => {
    expect(planReminders([], 3, now)).toEqual([]);
  });

  it('reflects a partial settle in the copy', () => {
    // Sam settled — only Maya remains in this save, so it becomes a named nudge.
    const planned = planReminders(
      [iou({ name: 'Maya', batchId: 'b1', createdAt: now, placeName: 'Lucali' })],
      3,
      now,
    );
    expect(planned[0].title).toBe('Did Maya ever pay you back?');
  });

  it('plans each save independently', () => {
    const planned = planReminders(
      [
        iou({ name: 'Maya', batchId: 'b1', createdAt: now }),
        iou({ name: 'Sam', batchId: 'b2', createdAt: now, placeName: 'Lucali' }),
      ],
      3,
      now,
    );
    // 2 saves x 2 nudges each
    expect(planned).toHaveLength(4);
    expect(planned.some((p) => p.title === 'Did Maya ever pay you back?')).toBe(true);
    expect(planned.some((p) => p.title === 'Did Sam ever pay you back?')).toBe(true);
  });
});
