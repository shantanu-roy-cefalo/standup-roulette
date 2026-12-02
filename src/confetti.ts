/** Pure confetti logic: particle creation and one animation step. No DOM here. */

export const BURST_MS = 2000;
/** Downward pull in pixels per second squared. */
export const GRAVITY = 600;

const COLORS = ['#4338ca', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899'];

export interface Particle {
  x: number;
  y: number;
  /** Velocity in pixels per second. */
  vx: number;
  vy: number;
  rotation: number;
  /** Rotation speed in radians per second. */
  spin: number;
  size: number;
  color: string;
  /** Seconds lived so far. */
  age: number;
  /** Seconds this particle lives. */
  life: number;
}

/** Make `count` particles that start in a band across the top of the page and fall. */
export function createParticles(count: number, width: number, height: number, random: () => number): Particle[] {
  const maxLife = BURST_MS / 1000;
  return Array.from({ length: count }, () => ({
    x: random() * width,
    y: -random() * height * 0.2,
    vx: (random() - 0.5) * 300,
    vy: random() * 200,
    rotation: random() * Math.PI * 2,
    spin: (random() - 0.5) * 10,
    size: 6 + random() * 6,
    color: COLORS[Math.floor(random() * COLORS.length)],
    age: 0,
    life: maxLife * (0.6 + random() * 0.4),
  }));
}

/** Advance a particle by `dt` seconds. Returns a new particle, or null when its life is over. */
export function stepParticle(p: Particle, dt: number): Particle | null {
  const age = p.age + dt;
  if (age >= p.life) return null;
  return {
    ...p,
    x: p.x + p.vx * dt,
    y: p.y + p.vy * dt,
    vy: p.vy + GRAVITY * dt,
    rotation: p.rotation + p.spin * dt,
    age,
  };
}
