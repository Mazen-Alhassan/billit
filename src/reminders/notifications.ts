/**
 * Payback reminders: gentle, on-device local notifications a few days after you
 * save a split, nudging you about anyone who hasn't settled up. Nothing is ever
 * uploaded — these are scheduled locally with expo-notifications.
 *
 * The whole schedule is a pure function of the ledger, so we never try to update
 * a single notification. Any time the ledger changes (a save, a settle) or the
 * settings change, we cancel everything and rebuild from scratch. That keeps
 * batching and cancel-on-settle correct even though a notification's text is
 * frozen the moment it's scheduled (nothing runs at 6pm to recount).
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { loadIous } from '../storage/ledger';
import { planReminders } from './schedule';
import { loadReminderSettings } from './settings';

let handlerConfigured = false;

/** Call once at launch so a reminder still shows if the app is foregrounded. */
export function configureNotifications(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Ask for notification permission if we haven't yet. Only call this from an
 * explicit user action (saving a split, flipping the toggle on) — never on a
 * cold launch.
 */
export async function ensureReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

async function hasPermission(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Rebuild the entire reminder schedule from the current ledger + settings.
 * Safe to call from anywhere and as often as you like.
 */
export async function syncReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    // We own every scheduled notification, so a clean slate is the simplest way
    // to guarantee no stale/orphaned reminders survive a save or settle.
    await Notifications.cancelAllScheduledNotificationsAsync();

    const settings = await loadReminderSettings();
    if (!settings.enabled) return;
    if (!(await hasPermission())) return;

    const planned = planReminders(await loadIous(), settings.firstDay, Date.now());
    for (const { title, body, date } of planned) {
      await Notifications.scheduleNotificationAsync({
        content: body ? { title, body } : { title },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
      });
    }
  } catch {
    // Non-fatal: reminders just won't update this time around.
  }
}

/**
 * After a save (a user action), request permission if reminders are on, then
 * rebuild the schedule so the fresh IOUs get their nudges.
 */
export async function syncRemindersAfterSave(): Promise<void> {
  if (Platform.OS === 'web') return;
  const settings = await loadReminderSettings();
  if (settings.enabled) await ensureReminderPermission();
  await syncReminders();
}
