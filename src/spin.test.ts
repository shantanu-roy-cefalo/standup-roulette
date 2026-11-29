import { describe, expect, it } from 'vitest';
import { REDUCED_SPIN_MS, SPIN_MS, easeOut, spinDuration, startSpin } from './spin';

function fakeClock() {
  let time = 0;
  let nextId = 1;
  const pending = new Map<number, (t: number) => void>();
  let requested = 0;
  return {
    now: () => time,
    raf: (cb: (t: number) => void) => {
      requested++;
      const id = nextId++;
      pending.set(id, cb);
      return id;
    },
    caf: (id: number) => void pending.delete(id),
    tick(ms: number) {
      time += ms;
      const cbs = [...pending.values()];
      pending.clear();
      cbs.forEach((cb) => cb(time));
    },
    get requested() {
      return requested;
    },
    get pending() {
      return pending.size;
    },
  };
}

describe('easeOut', () => {
  it('runs from 0 to 1 and slows down', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
    expect(easeOut(0.9) - easeOut(0.8)).toBeLessThan(easeOut(0.2) - easeOut(0.1));
  });
});

describe('startSpin', () => {
  it('ends exactly on the target angle and calls onDone once', () => {
    const clock = fakeClock();
    const angles: number[] = [];
    let done = 0;
    startSpin({ from: 0, to: 10, duration: 4000, ...clock, onFrame: (a) => angles.push(a), onDone: () => done++ });
    clock.tick(1000);
    clock.tick(1000);
    clock.tick(2000);
    expect(angles[angles.length - 1]).toBe(10);
    expect(done).toBe(1);
  });

  it('requests no animation frame after the wheel stops', () => {
    const clock = fakeClock();
    startSpin({ from: 0, to: 10, duration: 4000, ...clock, onFrame: () => {}, onDone: () => {} });
    clock.tick(4000);
    const requestedAtStop = clock.requested;
    expect(clock.pending).toBe(0);
    clock.tick(1000);
    clock.tick(1000);
    expect(clock.requested).toBe(requestedAtStop);
  });

  it('keeps requesting frames while spinning', () => {
    const clock = fakeClock();
    startSpin({ from: 0, to: 10, duration: 4000, ...clock, onFrame: () => {}, onDone: () => {} });
    clock.tick(1000);
    expect(clock.pending).toBe(1);
  });
});

describe('spinDuration', () => {
  it('is the normal length by default', () => {
    expect(spinDuration(false)).toBe(SPIN_MS);
    expect(SPIN_MS).toBe(4000);
  });

  it('is under one second when the user prefers reduced motion', () => {
    expect(spinDuration(true)).toBe(REDUCED_SPIN_MS);
    expect(REDUCED_SPIN_MS).toBeGreaterThan(0);
    expect(REDUCED_SPIN_MS).toBeLessThan(1000);
  });
});
