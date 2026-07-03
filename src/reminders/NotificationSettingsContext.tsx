/**
 * Exposes the payback-reminder settings to the UI (the toggle + day chips in
 * Options) and keeps the on-device schedule in sync: it rebuilds on launch, on
 * every return to the foreground, and whenever a setting changes.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { configureNotifications, ensureReminderPermission, syncReminders } from './notifications';
import {
  DEFAULT_REMINDER_SETTINGS,
  loadReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from './settings';

interface NotificationSettingsValue extends ReminderSettings {
  setEnabled: (value: boolean) => void;
  setFirstDay: (value: number) => void;
}

const NotificationSettingsContext = createContext<NotificationSettingsValue>({
  ...DEFAULT_REMINDER_SETTINGS,
  setEnabled: () => {},
  setFirstDay: () => {},
});

export function NotificationSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER_SETTINGS);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    configureNotifications();
    loadReminderSettings()
      .then(setSettings)
      .catch(() => {});
    // Reconcile the schedule on launch and each time the app comes back to front
    // (permissions may have changed in system settings, dates may have passed).
    syncReminders().catch(() => {});
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') syncReminders().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  const setEnabled = useCallback((value: boolean) => {
    const next = { ...settingsRef.current, enabled: value };
    setSettings(next);
    void (async () => {
      await saveReminderSettings(next);
      if (value) await ensureReminderPermission();
      await syncReminders();
    })();
  }, []);

  const setFirstDay = useCallback((value: number) => {
    const next = { ...settingsRef.current, firstDay: value };
    setSettings(next);
    void (async () => {
      await saveReminderSettings(next);
      await syncReminders();
    })();
  }, []);

  return (
    <NotificationSettingsContext.Provider value={{ ...settings, setEnabled, setFirstDay }}>
      {children}
    </NotificationSettingsContext.Provider>
  );
}

export function useNotificationSettings(): NotificationSettingsValue {
  return useContext(NotificationSettingsContext);
}
