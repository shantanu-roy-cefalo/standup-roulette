import { describe, expect, it } from 'vitest';
import {
  MAX_NAMES,
  MAX_NAME_LENGTH,
  STORAGE_KEY,
  addName,
  loadNames,
  removeName,
  saveNames,
  type NameStorage,
} from './names';

const DEFAULTS = ['Ana', 'Ben'];

function memoryStorage(initial: Record<string, string> = {}): NameStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => void (data[k] = v),
  };
}

describe('addName', () => {
  it('adds a trimmed name at the end', () => {
    expect(addName(['Ana'], '  Ben  ')).toEqual({ ok: true, names: ['Ana', 'Ben'] });
  });

  it('rejects an empty or blank name', () => {
    expect(addName(['Ana'], '')).toEqual({ ok: false, reason: 'empty' });
    expect(addName(['Ana'], '   ')).toEqual({ ok: false, reason: 'empty' });
  });

  it('rejects a duplicate, ignoring case and surrounding space', () => {
    expect(addName(['Ana'], ' ANA ')).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('rejects a name longer than the limit after trimming', () => {
    expect(addName([], 'x'.repeat(MAX_NAME_LENGTH + 1))).toEqual({ ok: false, reason: 'too-long' });
    expect(addName([], ` ${'x'.repeat(MAX_NAME_LENGTH)} `).ok).toBe(true);
  });

  it('rejects a name when the list is full', () => {
    const full = Array.from({ length: MAX_NAMES }, (_, i) => `n${i}`);
    expect(addName(full, 'extra')).toEqual({ ok: false, reason: 'full' });
  });

  it('does not change the input list', () => {
    const list = ['Ana'];
    addName(list, 'Ben');
    expect(list).toEqual(['Ana']);
  });

  it('keeps markup as plain text', () => {
    expect(addName([], '<b>x</b>')).toEqual({ ok: true, names: ['<b>x</b>'] });
  });
});

describe('removeName', () => {
  it('removes the name at the index', () => {
    expect(removeName(['Ana', 'Ben', 'Chi'], 1)).toEqual(['Ana', 'Chi']);
  });

  it('returns the list unchanged for an out-of-range index', () => {
    expect(removeName(['Ana'], 5)).toEqual(['Ana']);
    expect(removeName(['Ana'], -1)).toEqual(['Ana']);
  });
});

describe('saveNames and loadNames', () => {
  it('round-trips a list under the agreed key', () => {
    const s = memoryStorage();
    saveNames(s, ['Ana', 'Ben']);
    expect(STORAGE_KEY).toBe('standup-roulette:names');
    expect(s.data[STORAGE_KEY]).toBe('["Ana","Ben"]');
    expect(loadNames(s, DEFAULTS)).toEqual(['Ana', 'Ben']);
  });

  it('keeps an empty saved list', () => {
    const s = memoryStorage();
    saveNames(s, []);
    expect(loadNames(s, DEFAULTS)).toEqual([]);
  });

  it('uses the defaults when nothing is saved', () => {
    expect(loadNames(memoryStorage(), DEFAULTS)).toEqual(DEFAULTS);
  });

  it.each([
    ['not JSON', '{oops'],
    ['not an array', '{"a":1}'],
    ['array with a non-string', '["Ana", 3]'],
    ['array with a blank name', '["Ana", "  "]'],
    ['array with a too-long name', JSON.stringify(['x'.repeat(31)])],
    ['array with duplicates', '["Ana","ana"]'],
    ['array over the limit', JSON.stringify(Array.from({ length: 31 }, (_, i) => `n${i}`))],
  ])('uses the defaults for a corrupt value: %s', (_label, raw) => {
    expect(loadNames(memoryStorage({ [STORAGE_KEY]: raw }), DEFAULTS)).toEqual(DEFAULTS);
  });

  it('uses the defaults when storage is missing or throws', () => {
    expect(loadNames(null, DEFAULTS)).toEqual(DEFAULTS);
    const throwing: NameStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadNames(throwing, DEFAULTS)).toEqual(DEFAULTS);
    expect(() => saveNames(throwing, ['Ana'])).not.toThrow();
    expect(() => saveNames(null, ['Ana'])).not.toThrow();
  });

  it('returns a copy of the defaults', () => {
    const out = loadNames(memoryStorage(), DEFAULTS);
    expect(out).not.toBe(DEFAULTS);
  });
});
