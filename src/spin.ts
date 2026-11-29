/** Ease-out (cubic): fast at the start, slowing to a stop. Maps 0..1 to 0..1. */
export function easeOut(t: number): number {
  const c = Math.min(Math.max(t, 0), 1);
  return 1 - Math.pow(1 - c, 3);
}

export const SPIN_MS = 4000;
export const REDUCED_SPIN_MS = 800;

/** Spin length in milliseconds; short when the user prefers reduced motion. */
export function spinDuration(reducedMotion: boolean): number {
  return reducedMotion ? REDUCED_SPIN_MS : SPIN_MS;
}

export interface SpinOptions {
  from: number;
  to: number;
  /** Length of the spin in milliseconds. */
  duration: number;
  now: () => number;
  raf: (cb: (time: number) => void) => number;
  caf: (id: number) => void;
  onFrame: (angle: number) => void;
  onDone: () => void;
}

/** Animate from `from` to `to`. Requests a frame only while spinning; returns a cancel function. */
export function startSpin(opts: SpinOptions): () => void {
  const startTime = opts.now();
  let id = 0;
  let stopped = false;

  const step = () => {
    if (stopped) return;
    const t = (opts.now() - startTime) / opts.duration;
    if (t >= 1) {
      stopped = true;
      opts.onFrame(opts.to);
      opts.onDone();
      return;
    }
    opts.onFrame(opts.from + (opts.to - opts.from) * easeOut(t));
    id = opts.raf(step);
  };

  id = opts.raf(step);
  return () => {
    stopped = true;
    opts.caf(id);
  };
}
