import { drawWheel } from './draw';
import { pickIndex } from './pick';
import { startSpin } from './spin';
import { finalAngle } from './wheel';

export const APP_TITLE = 'Standup Roulette';
export const EMPTY_MESSAGE = 'Add some names to get started';
export const DEFAULT_NAMES = ['Ana', 'Ben', 'Chi', 'Dara', 'Eli', 'Fay'];

const WHEEL_SIZE = 400;
const SPIN_MS = 4000;

export interface Env {
  random: () => number;
  now: () => number;
  raf: (cb: (time: number) => void) => number;
  caf: (id: number) => void;
}

const browserEnv = (): Env => ({
  random: Math.random,
  now: () => performance.now(),
  raf: (cb) => requestAnimationFrame(cb),
  caf: (id) => cancelAnimationFrame(id),
});

export function render(
  root: HTMLElement,
  names: string[] = DEFAULT_NAMES,
  env: Env = browserEnv(),
): void {
  const heading = document.createElement('h1');
  heading.textContent = APP_TITLE;

  if (names.length === 0) {
    const message = document.createElement('p');
    message.className = 'empty';
    message.textContent = EMPTY_MESSAGE;
    root.replaceChildren(heading, message);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'wheel-wrap';
  wrap.style.cssText = `position:relative;width:${WHEEL_SIZE}px;max-width:100%;margin:0 auto;padding-top:28px;box-sizing:border-box`;

  const canvas = document.createElement('canvas');
  canvas.width = WHEEL_SIZE;
  canvas.height = WHEEL_SIZE;
  canvas.style.cssText = 'display:block;width:100%;height:auto';
  canvas.setAttribute('aria-label', `Wheel with ${names.length} names`);

  const pointer = document.createElement('div');
  pointer.className = 'pointer';
  pointer.setAttribute('aria-hidden', 'true');
  pointer.style.cssText =
    'position:absolute;top:0;left:50%;transform:translateX(-50%);width:0;height:0;' +
    'border-left:14px solid transparent;border-right:14px solid transparent;' +
    'border-top:28px solid #222';

  wrap.append(canvas, pointer);

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Spin';
  button.style.cssText = 'display:block;margin:16px auto;padding:8px 24px;font-size:18px';

  const result = document.createElement('p');
  result.className = 'result';
  result.setAttribute('aria-live', 'polite');
  result.style.cssText = 'text-align:center;font-size:20px;font-weight:bold;min-height:1.5em';

  root.replaceChildren(heading, wrap, button, result);

  const ctx = canvas.getContext('2d');
  let rotation = 0;
  if (ctx) drawWheel(ctx, names, rotation);

  button.addEventListener('click', () => {
    if (button.disabled) return;
    const winner = pickIndex(names.length, env.random);
    // Start from the current angle; the target is always a whole number of turns ahead.
    const target = rotation + finalAngle(winner, names.length) - (rotation % (2 * Math.PI));
    button.disabled = true;
    result.textContent = '';
    startSpin({
      from: rotation,
      to: target,
      duration: SPIN_MS,
      ...env,
      onFrame: (angle) => {
        rotation = angle;
        if (ctx) drawWheel(ctx, names, rotation);
      },
      onDone: () => {
        result.textContent = `${names[winner].trim()} goes first!`;
        button.disabled = false;
      },
    });
  });
}
