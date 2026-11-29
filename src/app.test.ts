import { describe, expect, it } from 'vitest';
import { DEFAULT_NAMES, EMPTY_MESSAGE, render } from './app';

describe('render', () => {
  it('puts the app title in a heading inside the root element', () => {
    const root = document.createElement('main');
    render(root);
    expect(root.querySelector('h1')?.textContent).toBe('Standup Roulette');
  });

  it('shows six default names, a canvas wheel and a pointer', () => {
    const root = document.createElement('main');
    render(root);
    expect(DEFAULT_NAMES).toHaveLength(6);
    expect(root.querySelector('canvas')).not.toBeNull();
    expect(root.querySelector('.pointer')).not.toBeNull();
    expect(root.textContent).not.toContain(EMPTY_MESSAGE);
  });

  it('shows the empty message in place of the wheel when there are no names', () => {
    const root = document.createElement('main');
    render(root, []);
    expect(root.textContent).toContain('Add some names to get started');
    expect(root.querySelector('canvas')).toBeNull();
    expect(root.querySelector('.pointer')).toBeNull();
  });
});

describe('spin', () => {
  function setup(random = () => 0.5) {
    let time = 0;
    let id = 0;
    const pending = new Map<number, (t: number) => void>();
    let requested = 0;
    const env = {
      random,
      now: () => time,
      raf: (cb: (t: number) => void) => {
        requested++;
        pending.set(++id, cb);
        return id;
      },
      caf: (i: number) => void pending.delete(i),
    };
    const root = document.createElement('main');
    render(root, DEFAULT_NAMES, env);
    const button = root.querySelector('button') as HTMLButtonElement;
    const tick = (ms: number) => {
      time += ms;
      const cbs = [...pending.values()];
      pending.clear();
      cbs.forEach((cb) => cb(time));
    };
    return { root, button, tick, env, requested: () => requested, pending: () => pending.size };
  }

  it('has an enabled Spin button and no result before spinning', () => {
    const { root, button } = setup();
    expect(button.textContent).toBe('Spin');
    expect(button.disabled).toBe(false);
    expect(root.querySelector('.result')?.textContent ?? '').toBe('');
  });

  it('disables the button during the spin and enables it after', () => {
    const { button, tick } = setup();
    button.click();
    expect(button.disabled).toBe(true);
    tick(2000);
    expect(button.disabled).toBe(true);
    tick(2100);
    expect(button.disabled).toBe(false);
  });

  it('announces the winner below the wheel only when the spin ends', () => {
    const { root, button, tick } = setup(() => 0.5); // index 3 = Dara
    button.click();
    tick(1000);
    expect(root.querySelector('.result')?.textContent).toBe('');
    tick(3100);
    expect(root.querySelector('.result')?.textContent).toBe('Dara goes first!');
  });

  it('ignores clicks during a spin', () => {
    const { button, tick, requested } = setup();
    button.click();
    const afterFirst = requested();
    button.click();
    expect(requested()).toBe(afterFirst);
    tick(5000);
  });

  it('requests no animation frame after the wheel stops', () => {
    const { button, tick, requested, pending } = setup();
    button.click();
    tick(5000);
    const n = requested();
    expect(pending()).toBe(0);
    tick(1000);
    expect(requested()).toBe(n);
  });

  it('has no Spin button when there are no names', () => {
    const root = document.createElement('main');
    render(root, []);
    expect(root.querySelector('button')).toBeNull();
  });
});
