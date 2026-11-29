import type { NameStorage } from './names';

export const HISTORY_KEY = 'standup-roulette:history';
export const MAX_HISTORY = 10;

export interface HistoryEntry {
  name: string;
  /** Milliseconds since the epoch. */
  time: number;
}

/** Returns a new list with the entry first, keeping the newest MAX_HISTORY entries. */
export function addEntry(history: HistoryEntry[], name: string, time: number): HistoryEntry[] {
  return [{ name, time }, ...history].slice(0, MAX_HISTORY);
}

export function clearHistory(): HistoryEntry[] {
  return [];
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** `Ana, 09:15`: the name, a comma and the local time in 24-hour hours and minutes. */
export function formatEntry(entry: HistoryEntry): string {
  const d = new Date(entry.time);
  return `${entry.name}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.name === 'string' && typeof v.time === 'number' && Number.isFinite(v.time);
}

export function loadHistory(storage: NameStorage | null): HistoryEntry[] {
  try {
    const raw = storage?.getItem(HISTORY_KEY);
    if (raw == null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isEntry)) return [];
    return parsed.slice(0, MAX_HISTORY).map(({ name, time }) => ({ name, time }));
  } catch {
    return [];
  }
}

export function saveHistory(storage: NameStorage | null, history: HistoryEntry[]): void {
  try {
    storage?.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Storage can be full or blocked; the history still works for this visit.
  }
}
