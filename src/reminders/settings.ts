/**
 * On-device storage for payback-reminder settings (AsyncStorage), mirroring how
 * the theme preference is stored. The pure config/types live in `schedule.ts` so
 * they stay testable without pulling in native modules; we re-export them here so
 * callers have a single settings entry point.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_REMINDER_SETTINGS, REMINDER_DAY_OPTIONS, type ReminderSettings } from './schedule';

export {
  DEFAULT_REMINDER_SETTINGS,
  FOLLOWUP_GAP_DAYS,
  REMINDER_DAY_OPTIONS,
  REMINDER_HOUR,
  type ReminderSettings,
} from './schedule';

const ENABLED_KEY = 'billit.reminders.enabled.v1';
const DAY_KEY = 'billit.reminders.firstDay.v1';

export async function loadReminderSettings(): Promise<ReminderSettings> {
  try {
    const [enabledRaw, dayRaw] = await Promise.all([
      AsyncStorage.getItem(ENABLED_KEY),
      AsyncStorage.getItem(DAY_KEY),
    ]);
    const enabled = enabledRaw === null ? DEFAULT_REMINDER_SETTINGS.enabled : enabledRaw === '1';
    const parsedDay = dayRaw ? parseInt(dayRaw, 10) : NaN;
    const firstDay = (REMINDER_DAY_OPTIONS as readonly number[]).includes(parsedDay)
      ? parsedDay
      : DEFAULT_REMINDER_SETTINGS.firstDay;
    return { enabled, firstDay };
  } catch {
    return { ...DEFAULT_REMINDER_SETTINGS };
  }
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.setItem(ENABLED_KEY, settings.enabled ? '1' : '0'),
      AsyncStorage.setItem(DAY_KEY, String(settings.firstDay)),
    ]);
  } catch {
    // Non-fatal: the setting just won't persist this change.
  }
}
