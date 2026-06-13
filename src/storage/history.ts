/**
 * On-device bill history. Native uses SQLite (expo-sqlite); web — which only
 * exists for design review — falls back to localStorage with the same API.
 */
import { Platform } from 'react-native';

import type { HistoryEntry } from '../state/types';

export interface HistoryStore {
  list(): Promise<HistoryEntry[]>;
  add(entry: HistoryEntry): Promise<void>;
  remove(id: string): Promise<void>;
}

// --- SQLite (iOS/Android) ---------------------------------------------------

function createSqliteStore(): HistoryStore {
  // Lazy import so the web bundle never touches the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const SQLite = require('expo-sqlite') as typeof import('expo-sqlite');

  const ready = (async () => {
    const db = await SQLite.openDatabaseAsync('billit.db');
    await db.execAsync(
      `CREATE TABLE IF NOT EXISTS history (
        id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL,
        place_name TEXT,
        total_cents INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_history_created ON history (created_at DESC);`,
    );
    return db;
  })();

  return {
    async list() {
      const db = await ready;
      const rows = await db.getAllAsync<{ payload: string }>(
        'SELECT payload FROM history ORDER BY created_at DESC',
      );
      return rows.map((row) => JSON.parse(row.payload) as HistoryEntry);
    },
    async add(entry) {
      const db = await ready;
      await db.runAsync(
        'INSERT OR REPLACE INTO history (id, created_at, place_name, total_cents, payload) VALUES (?, ?, ?, ?, ?)',
        entry.id,
        entry.createdAt,
        entry.placeName,
        entry.totalCents,
        JSON.stringify(entry),
      );
    },
    async remove(id) {
      const db = await ready;
      await db.runAsync('DELETE FROM history WHERE id = ?', id);
    },
  };
}

// --- localStorage (web design review only) ----------------------------------

const WEB_KEY = 'billit.history.v1';

function createWebStore(): HistoryStore {
  const read = (): HistoryEntry[] => {
    try {
      const raw = globalThis.localStorage?.getItem(WEB_KEY);
      return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    } catch {
      return [];
    }
  };
  const write = (entries: HistoryEntry[]) => {
    try {
      globalThis.localStorage?.setItem(WEB_KEY, JSON.stringify(entries));
    } catch {
      // best-effort on web
    }
  };

  return {
    async list() {
      return read().sort((a, b) => b.createdAt - a.createdAt);
    },
    async add(entry) {
      write([entry, ...read().filter((e) => e.id !== entry.id)]);
    },
    async remove(id) {
      write(read().filter((e) => e.id !== id));
    },
  };
}

let store: HistoryStore | null = null;

export function getHistoryStore(): HistoryStore {
  if (!store) {
    store = Platform.OS === 'web' ? createWebStore() : createSqliteStore();
  }
  return store;
}
