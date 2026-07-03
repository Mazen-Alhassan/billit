/**
 * Pure scheduling logic for payback reminders — no native modules, so it's
 * unit-testable in isolation. Given the current ledger and settings it decides
 * which reminders to fire, when, and what they say. `notifications.ts` wraps this
 * with expo-notifications to actually schedule them.
 */
import type { Iou } from '../storage/ledger';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReminderSettings {
  enabled: boolean;
  firstDay: number;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { enabled: true, firstDay: 3 };
/** Day choices offered in Options (the first nudge). */
export const REMINDER_DAY_OPTIONS = [2, 3, 5, 7] as const;
/** The follow-up nudge trails the first one by this many days. */
export const FOLLOWUP_GAP_DAYS = 4;
/** 6pm local — a calm, end-of-day time to be reminded. */
export const REMINDER_HOUR = 18;

export interface SaveBatch {
  placeName: string | null;
  /** People from this save who still owe you (already reflects any settles). */
  names: string[];
  createdAt: number;
}

/** One batch per save; collapses that save's IOUs into its distinct debtors. */
export function groupBatches(ious: Iou[]): SaveBatch[] {
  const map = new Map<
    string,
    { placeName: string | null; names: Set<string>; createdAt: number }
  >();
  for (const iou of ious) {
    const existing = map.get(iou.batchId);
    if (existing) {
      existing.names.add(iou.name);
      existing.createdAt = Math.min(existing.createdAt, iou.createdAt);
    } else {
      map.set(iou.batchId, {
        placeName: iou.placeName,
        names: new Set([iou.name]),
        createdAt: iou.createdAt,
      });
    }
  }
  return [...map.values()].map((b) => ({
    placeName: b.placeName,
    names: [...b.names],
    createdAt: b.createdAt,
  }));
}

function firstName(name: string): string {
  return name.trim().split(' ')[0] || name.trim();
}

export interface ReminderContent {
  title: string;
  body?: string;
}

/**
 * Copy is deliberately vague for groups so a glance at your lock screen never
 * spells out who owes you: one person shows their name, two or more just a count.
 */
export function contentFor(names: string[], placeName: string | null): ReminderContent {
  if (names.length === 1) {
    return {
      title: `Did ${firstName(names[0])} ever pay you back?`,
      body: placeName ? `From ${placeName}.` : undefined,
    };
  }
  const where = placeName ? ` from ${placeName}` : '';
  return { title: `${names.length} people still owe you${where}.`, body: 'Want to follow up?' };
}

/** The calendar day `days` after `createdAt`, pinned to 6pm local. */
export function fireAt(createdAt: number, days: number): Date {
  const when = new Date(createdAt + days * DAY_MS);
  when.setHours(REMINDER_HOUR, 0, 0, 0);
  return when;
}

/** The two nudge offsets (in days): the chosen day and a follow-up trailing it. */
export function reminderDays(firstDay: number): number[] {
  return [firstDay, firstDay + FOLLOWUP_GAP_DAYS];
}

export interface PlannedReminder extends ReminderContent {
  date: Date;
}

/**
 * The full set of reminders to schedule for a ledger, given the first-nudge day
 * and "now". Past fire times are dropped, so already-settled or expired batches
 * naturally produce nothing.
 */
export function planReminders(ious: Iou[], firstDay: number, now: number): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  const days = reminderDays(firstDay);
  for (const batch of groupBatches(ious)) {
    if (batch.names.length === 0) continue;
    const content = contentFor(batch.names, batch.placeName);
    for (const day of days) {
      const date = fireAt(batch.createdAt, day);
      if (date.getTime() > now) planned.push({ ...content, date });
    }
  }
  return planned;
}
