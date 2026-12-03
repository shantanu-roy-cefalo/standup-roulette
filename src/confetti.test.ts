import { describe, expect, it } from 'vitest';
import { BURST_MS, GRAVITY, createParticles, stepParticle, type Particle } from './confetti';

const particle = (over: Partial<Particle> = {}): Particle => ({
  x: 10,
  y: 20,
  vx: 100,
  vy: -200,
  rotation: 0,
  spin: 2,
  size: 8,
  color: '#fff',
  age: 0,
  life: 1,
  ...over,
});

describe('stepParticle', () => {
  it('moves the particle by its velocity and applies gravity after one step', () => {
    const next = stepParticle(particle(), 0.1);
    expect(next).not.toBeNull();
    expect(next!.x).toBeCloseTo(10 + 100 * 0.1);
    expect(next!.y).toBeCloseTo(20 + -200 * 0.1);
    expect(next!.vy).toBeCloseTo(-200 + GRAVITY * 0.1);
    expect(next!.vx).toBe(100);
    expect(next!.rotation).toBeCloseTo(0.2);
    expect(next!.age).toBeCloseTo(0.1);
  });

  it('does not change the particle it was given', () => {
    const p = particle();
    stepParticle(p, 0.1);
    expect(p.x).toBe(10);
    expect(p.age).toBe(0);
  });

  it('returns null when the particle reaches the end of its life', () => {
    expect(stepParticle(particle({ age: 0.95 }), 0.1)).toBeNull();
    expect(stepParticle(particle({ age: 0 }), 1)).toBeNull();
  });

  it('keeps the particle while it is still alive', () => {
    expect(stepParticle(particle({ age: 0.5 }), 0.1)).not.toBeNull();
  });
});

describe('createParticles', () => {
  it.each([0, 0.5, 0.999])('makes the requested number of particles above the page, none outliving the burst (random=%s)', (r) => {
    const ps = createParticles(40, 800, 600, () => r);
    expect(ps).toHaveLength(40);
    for (const p of ps) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(800);
      expect(p.y).toBeLessThanOrEqual(0);
      expect(p.life).toBeGreaterThan(0);
      expect(p.life * 1000).toBeLessThanOrEqual(BURST_MS);
    }
  });
});
