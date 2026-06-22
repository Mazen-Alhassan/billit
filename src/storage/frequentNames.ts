/**
 * Frequent-people memory: a small most-recently-used list of names persisted
 * locally so quick-add chips survive between sessions.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'billit.frequentNames.v1';
const MAX_NAMES = 12;

export async function loadFrequentNames(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n): n is string => typeof n === 'string') : [];
  } catch {
    return [];
  }
}

/** Moves `name` to the front of the MRU list and persists it. */
export async function rememberName(name: string): Promise<string[]> {
  const trimmed = name.trim();
  const current = await loadFrequentNames();
  if (trimmed.length === 0) return current;
  const next = [trimmed, ...current.filter((n) => n.toLowerCase() !== trimmed.toLowerCase())].slice(
    0,
    MAX_NAMES,
  );
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Non-fatal: quick-add chips just won't persist this session.
  }
  return next;
}

/** Removes `name` from the frequent list and persists. Returns the new list. */
export async function forgetName(name: string): Promise<string[]> {
  const current = await loadFrequentNames();
  const next = current.filter((n) => n.toLowerCase() !== name.trim().toLowerCase());
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Non-fatal
  }
  return next;
}
