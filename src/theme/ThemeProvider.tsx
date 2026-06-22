import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { darkTheme, lightTheme, type Theme } from './tokens';

const KEY = 'billit.theme.v1';

const ThemeContext = createContext<Theme>(darkTheme);
const ThemeModeContext = createContext<{ isDark: boolean; setDark: (v: boolean) => void }>({
  isDark: true,
  setDark: () => {},
});

/**
 * Theme is user-controlled (not system): dark by default, toggleable in Options,
 * persisted on-device. Falls back to dark if nothing is stored.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light') setIsDark(false);
      })
      .catch(() => {});
  }, []);

  const setDark = useCallback((v: boolean) => {
    setIsDark(v);
    AsyncStorage.setItem(KEY, v ? 'dark' : 'light').catch(() => {});
  }, []);

  const theme = isDark ? darkTheme : lightTheme;
  return (
    <ThemeContext.Provider value={theme}>
      <ThemeModeContext.Provider value={{ isDark, setDark }}>{children}</ThemeModeContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}
