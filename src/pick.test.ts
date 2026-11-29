import { describe, expect, it } from 'vitest';
import { pick, pickIndex } from './pick';

describe('pickIndex', () => {
  it('picks the first index when random returns 0', () => {
    expect(pickIndex(6, () => 0)).toBe(0);
  });
  it('picks the middle index for a middle random value', () => {
    expect(pickIndex(6, () => 0.5)).toBe(3);
  });
  it('picks the last index when random is just below 1', () => {
    expect(pickIndex(6, () => 0.999999)).toBe(5);
  });
  it('never goes out of range even if random returns 1', () => {
    expect(pickIndex(6, () => 1)).toBe(5);
  });
  it('gives each index an equal share of the 0..1 range', () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) counts[pickIndex(4, () => (i + 0.5) / 400)]++;
    expect(counts).toEqual([100, 100, 100, 100]);
  });
  it('throws for an empty list', () => {
    expect(() => pickIndex(0, () => 0)).toThrow();
  });
});

describe('pick', () => {
  const names = ['Ana', 'Ben', 'Chi', 'Dara'];
  it('returns the first, middle and last names for controlled random values', () => {
    expect(pick(names, () => 0)).toBe('Ana');
    expect(pick(names, () => 0.5)).toBe('Chi');
    expect(pick(names, () => 0.99)).toBe('Dara');
  });
});
