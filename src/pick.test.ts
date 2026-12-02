import { describe, expect, it } from 'vitest';
import { pick, pickIndex } from './pick';

describe('pickIndex', () => {
  it('picks the first index when random returns 0', () => {
    expect(pickIndex(6, () => 0)).toBe(0);
  });
  it('picks index 3 of 6 when random is 0.5', () => {
    expect(pickIndex(6, () => 0.5)).toBe(3);
  });
  it('hits every index the same number of times for equal steps through [0, 1)', () => {
    for (const count of [2, 3, 6, 7]) {
      const steps = count * 100;
      const counts = new Array(count).fill(0);
      for (let i = 0; i < steps; i++) counts[pickIndex(count, () => i / steps)]++;
      expect(counts).toEqual(new Array(count).fill(100));
    }
  });
  it('picks the last index when random is just below 1', () => {
    expect(pickIndex(6, () => 0.999999)).toBe(5);
  });
  it('never goes out of range even if random returns 1', () => {
    expect(pickIndex(6, () => 1)).toBe(5);
  });
  it('always picks index 0 for a single name', () => {
    expect(pickIndex(1, () => 0)).toBe(0);
    expect(pickIndex(1, () => 0.999999)).toBe(0);
    expect(pickIndex(1, () => 1)).toBe(0);
  });
  it('throws for an empty list', () => {
    expect(() => pickIndex(0, () => 0)).toThrow();
  });
});

describe('pick', () => {
  const names = ['Ana', 'Ben', 'Chi', 'Dara'];
  it('returns the expected names for controlled random values', () => {
    expect(pick(names, () => 0)).toBe('Ana');
    expect(pick(names, () => 0.5)).toBe('Chi');
    expect(pick(names, () => 0.25)).toBe('Ben');
    expect(pick(names, () => 0.99)).toBe('Dara');
  });
});
