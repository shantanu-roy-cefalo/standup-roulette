import { BURST_MS, createParticles, stepParticle, type Particle } from './confetti';

export interface ConfettiEnv {
  random: () => number;
  now: () => number;
  raf: (cb: (time: number) => void) => number;
  caf: (id: number) => void;
}

const COUNT = 120;

/**
 * Show a burst of confetti on a full-page canvas that ignores the pointer.
 * The canvas is removed and no more frames are requested when the burst ends.
 * Returns a function that stops the burst early.
 */
export function startConfetti(env: ConfettiEnv): () => void {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = window.innerWidth || 1;
  canvas.height = window.innerHeight || 1;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');

  let particles: Particle[] = createParticles(COUNT, canvas.width, canvas.height, env.random);
  const start = env.now();
  let last = start;
  let id = 0;
  let stopped = false;

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    env.caf(id);
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    canvas.remove();
  };

  const step = (): void => {
    if (stopped) return;
    const now = env.now();
    if (now - start >= BURST_MS) {
      stop();
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    particles = particles.flatMap((p) => stepParticle(p, dt) ?? []);
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    }
    id = env.raf(step);
  };

  id = env.raf(step);
  return stop;
}
