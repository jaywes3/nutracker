import type { FoodLogEntry } from '../types';

/** Copy one historical log entry to the device's current local day and hour. */
export function copyLogToCurrentTime(entry: FoodLogEntry, now: Date = new Date()): FoodLogEntry {
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const randomId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    ...entry,
    id: `copy-${randomId}`,
    date,
    hour: now.getHours(),
    micros: entry.micros ? { ...entry.micros } : entry.micros,
  };
}
