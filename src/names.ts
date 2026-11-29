export const STORAGE_KEY = 'standup-roulette:names';
export const MAX_NAME_LENGTH = 30;
export const MAX_NAMES = 30;

export interface NameStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type AddResult =
  | { ok: true; names: string[] }
  | { ok: false; reason: 'empty' | 'duplicate' | 'too-long' | 'full' };

export function addName(names: string[], input: string): AddResult {
  const name = input.trim();
  if (name === '') return { ok: false, reason: 'empty' };
  if (name.length > MAX_NAME_LENGTH) return { ok: false, reason: 'too-long' };
  const lower = name.toLowerCase();
  if (names.some((n) => n.trim().toLowerCase() === lower)) return { ok: false, reason: 'duplicate' };
  if (names.length >= MAX_NAMES) return { ok: false, reason: 'full' };
  return { ok: true, names: [...names, name] };
}

export function removeName(names: string[], index: number): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= names.length) return [...names];
  return names.filter((_, i) => i !== index);
}

function isValidList(value: unknown): value is string[] {
  if (!Array.isArray(value) || value.length > MAX_NAMES) return false;
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') return false;
    const name = item.trim();
    if (name === '' || name.length > MAX_NAME_LENGTH) return false;
    const lower = name.toLowerCase();
    if (seen.has(lower)) return false;
    seen.add(lower);
  }
  return true;
}

export function loadNames(storage: NameStorage | null, defaults: string[]): string[] {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw == null) return [...defaults];
    const parsed: unknown = JSON.parse(raw);
    return isValidList(parsed) ? parsed : [...defaults];
  } catch {
    return [...defaults];
  }
}

export function saveNames(storage: NameStorage | null, names: string[]): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(names));
  } catch {
    // Storage can be full or blocked; the list still works for this visit.
  }
}
