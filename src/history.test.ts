import { describe, expect, it } from 'vitest';
import {
  HISTORY_KEY,
  MAX_HISTORY,
  addEntry,
  clearHistory,
  formatEntry,
  loadHistory,
  saveHistory,
  type HistoryEntry,
} from './history';
import type { NameStorage } from './names';

const at = (h: number, m: number) => new Date(2026, 0, 5, h, m, 30).getTime();

const memory = (): NameStorage & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

describe('addEntry', () => {
  it('puts the new entry first', () => {
    const one = addEntry([], 'Ana', at(9, 15));
    const two = addEntry(one, 'Ben', at(9, 16));
    expect(two.map((e) => e.name)).toEqual(['Ben', 'Ana']);
  });

  it('keeps only the newest 10 entries', () => {
    let h: HistoryEntry[] = [];
    for (let i = 0; i < 12; i++) h = addEntry(h, `N${i}`, at(9, i));
    expect(MAX_HISTORY).toBe(10);
    expect(h).toHaveLength(10);
    expect(h[0].name).toBe('N11');
    expect(h[9].name).toBe('N2');
  });

  it('does not change the list it is given', () => {
    const h: HistoryEntry[] = [];
    addEntry(h, 'Ana', at(9, 0));
    expect(h).toEqual([]);
  });
});

describe('clearHistory', () => {
  it('returns an empty list', () => {
    expect(clearHistory()).toEqual([]);
  });
});

describe('formatEntry', () => {
  it('shows the name, a comma and 24-hour time with zero padding', () => {
    expect(formatEntry({ name: 'Ana', time: at(9, 5) })).toBe('Ana, 09:05');
    expect(formatEntry({ name: 'Ben', time: at(18, 40) })).toBe('Ben, 18:40');
    expect(formatEntry({ name: 'Chi', time: at(0, 7) })).toBe('Chi, 00:07');
  });
});

describe('storage', () => {
  it('saves under standup-roulette:history and loads it back', () => {
    const s = memory();
    const h = addEntry([], 'Ana', at(9, 15));
    saveHistory(s, h);
    expect(HISTORY_KEY).toBe('standup-roulette:history');
    expect(s.data[HISTORY_KEY]).toBe(JSON.stringify(h));
    expect(loadHistory(s)).toEqual(h);
  });

  it('returns an empty list for missing, broken or invalid data', () => {
    const s = memory();
    expect(loadHistory(s)).toEqual([]);
    expect(loadHistory(null)).toEqual([]);
    for (const bad of ['{', '{"a":1}', '[1,2]', '[{"name":5,"time":1}]', '[{"name":"A","time":"x"}]']) {
      s.data[HISTORY_KEY] = bad;
      expect(loadHistory(s)).toEqual([]);
    }
  });

  it('trims stored data to 10 entries', () => {
    const s = memory();
    s.data[HISTORY_KEY] = JSON.stringify(Array.from({ length: 15 }, (_, i) => ({ name: `N${i}`, time: i })));
    expect(loadHistory(s)).toHaveLength(10);
  });

  it('does not throw when storage fails', () => {
    const bad: NameStorage = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
    };
    expect(loadHistory(bad)).toEqual([]);
    expect(() => saveHistory(bad, [])).not.toThrow();
    expect(() => saveHistory(null, [])).not.toThrow();
  });
});
