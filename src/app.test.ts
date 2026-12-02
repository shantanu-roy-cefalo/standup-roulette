import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_NAMES, EMPTY_MESSAGE, render, type Env } from './app';
import { MAX_NAME_LENGTH, STORAGE_KEY, type NameStorage } from './names';
import { HISTORY_KEY } from './history';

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
    const env: Env = {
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
    const button = root.querySelector('.spin') as HTMLButtonElement;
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

  it('requests no animation frame after the wheel and the confetti stop', () => {
    const { root, button, tick, requested, pending } = setup();
    button.click();
    tick(5000);
    expect(root.querySelector('.result')?.textContent).toBe('Dara goes first!');
    tick(2500); // the confetti burst is over
    const n = requested();
    expect(pending()).toBe(0);
    tick(1000);
    expect(requested()).toBe(n);
  });

  it('finishes in under one second when the user prefers reduced motion', () => {
    const { root, button, tick, env } = setup();
    env.reducedMotion = () => true;
    button.click();
    tick(999);
    expect(root.querySelector('.result')?.textContent).toBe('Dara goes first!');
    expect(button.disabled).toBe(false);
  });

  describe('confetti', () => {
    beforeEach(() => document.querySelectorAll('canvas.confetti').forEach((c) => c.remove()));
    const confetti = () => document.querySelectorAll('canvas.confetti');

    it('shows no confetti while the wheel is spinning', () => {
      const { button, tick } = setup();
      button.click();
      tick(2000);
      expect(confetti()).toHaveLength(0);
      tick(2100);
    });

    it('shows one full-page confetti canvas that ignores the pointer once the winner is announced', () => {
      const { root, button, tick } = setup();
      button.click();
      tick(5000);
      expect(root.querySelector('.result')?.textContent).toBe('Dara goes first!');
      expect(confetti()).toHaveLength(1);
      expect(confetti()[0].getAttribute('aria-hidden')).toBe('true');
    });

    it('removes the canvas after about two seconds and requests no more frames', () => {
      const { button, tick, requested, pending } = setup();
      button.click();
      tick(5000);
      tick(1000);
      expect(confetti()).toHaveLength(1);
      tick(1100);
      expect(confetti()).toHaveLength(0);
      const n = requested();
      expect(pending()).toBe(0);
      tick(1000);
      expect(requested()).toBe(n);
    });

    it('shows confetti once for each spin', () => {
      const { button, tick } = setup();
      button.click();
      tick(5000);
      tick(2500);
      expect(confetti()).toHaveLength(0);
      button.click();
      tick(5000);
      expect(confetti()).toHaveLength(1);
      tick(2500);
      expect(confetti()).toHaveLength(0);
    });

    it('removes the old confetti when the next spin starts', () => {
      const { button, tick } = setup();
      button.click();
      tick(5000);
      expect(confetti()).toHaveLength(1);
      button.click();
      expect(confetti()).toHaveLength(0);
      tick(1000);
      expect(confetti()).toHaveLength(0);
    });

    it('skips the confetti when the user prefers reduced motion', () => {
      const { button, tick, env, pending } = setup();
      env.reducedMotion = () => true;
      button.click();
      tick(1000);
      expect(confetti()).toHaveLength(0);
      expect(pending()).toBe(0);
    });
  });

  it('has a disabled Spin button when there are no names', () => {
    const root = document.createElement('main');
    render(root, []);
    expect((root.querySelector('.spin') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('names list', () => {
  const memory = (initial: Record<string, string> = {}): NameStorage & { data: Record<string, string> } => {
    const data = { ...initial };
    return {
      data,
      getItem: (k) => (k in data ? data[k] : null),
      setItem: (k, v) => void (data[k] = v),
    };
  };
  const setup = (storage = memory(), names?: string[]) => {
    const root = document.createElement('main');
    render(root, names, undefined, storage);
    const input = root.querySelector('input') as HTMLInputElement;
    const add = root.querySelector('.add') as HTMLButtonElement;
    const spin = () => root.querySelector('.spin') as HTMLButtonElement;
    const items = () => [...root.querySelectorAll('.names li')].map((li) => li.querySelector('.name')?.textContent);
    const type = (v: string) => {
      input.value = v;
    };
    return { root, input, add, spin, items, type, storage };
  };

  it('lists the default names when nothing is saved', () => {
    expect(setup().items()).toEqual(DEFAULT_NAMES);
  });

  it('adds a name with the Add button, clears the input and redraws the wheel label', () => {
    const { root, input, add, items, type } = setup();
    type('  Gus ');
    add.click();
    expect(items()).toEqual([...DEFAULT_NAMES, 'Gus']);
    expect(input.value).toBe('');
    expect(root.querySelector('canvas')?.getAttribute('aria-label')).toBe('Wheel with 7 names');
  });

  it('adds a name with the Enter key', () => {
    const { input, items, type } = setup();
    type('Gus');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(items()).toContain('Gus');
  });

  it('shows a message and keeps the list for an empty, duplicate or too long name', () => {
    const { root, add, items, type } = setup();
    for (const [value, text] of [
      ['  ', 'Type a name first'],
      ['ana', 'is already in the list'],
      ['x'.repeat(MAX_NAME_LENGTH + 1), `${MAX_NAME_LENGTH} characters`],
    ]) {
      type(value);
      add.click();
      expect(root.querySelector('.error')?.textContent).toContain(text);
    }
    expect(items()).toEqual(DEFAULT_NAMES);
  });

  it('clears the message after a name is added', () => {
    const { root, add, type } = setup();
    type('');
    add.click();
    type('Gus');
    add.click();
    expect(root.querySelector('.error')?.textContent ?? '').toBe('');
  });

  it('removes a name with its remove button', () => {
    const { root, items } = setup();
    (root.querySelectorAll('.names .remove')[1] as HTMLButtonElement).click();
    expect(items()).toEqual(['Ana', 'Chi', 'Dara', 'Eli', 'Fay']);
    expect(root.querySelector('canvas')?.getAttribute('aria-label')).toBe('Wheel with 5 names');
  });

  it('moves focus to a neighbouring remove button, or the input, after a removal', () => {
    const { root, input } = setup(memory(), ['Ana', 'Ben']);
    document.body.append(root);
    (root.querySelectorAll('.names .remove')[0] as HTMLButtonElement).click();
    expect(document.activeElement).toBe(root.querySelector('.names .remove'));
    (root.querySelector('.names .remove') as HTMLButtonElement).click();
    expect(document.activeElement).toBe(input);
    root.remove();
  });

  it('clears an old error message when a name is removed', () => {
    const { root, add, type } = setup();
    type('ana');
    add.click();
    (root.querySelector('.names .remove') as HTMLButtonElement).click();
    expect(root.querySelector('.error')?.textContent).toBe('');
  });

  it('disables Spin with exactly one name', () => {
    expect(setup(memory(), ['Ana']).spin().disabled).toBe(true);
  });

  it('gives each remove button a label that names the person', () => {
    const { root } = setup();
    expect(root.querySelector('.names .remove')?.getAttribute('aria-label')).toBe('Remove Ana');
  });

  it('saves changes and loads them in a new render (reload)', () => {
    const { add, type, storage, root } = setup();
    type('Gus');
    add.click();
    (root.querySelector('.names .remove') as HTMLButtonElement).click();
    expect(storage.data[STORAGE_KEY]).toBe(JSON.stringify(['Ben', 'Chi', 'Dara', 'Eli', 'Fay', 'Gus']));
    expect(setup(storage).items()).toEqual(['Ben', 'Chi', 'Dara', 'Eli', 'Fay', 'Gus']);
  });

  it('falls back to the defaults for a corrupt saved value', () => {
    expect(setup(memory({ [STORAGE_KEY]: '{bad' })).items()).toEqual(DEFAULT_NAMES);
  });

  it('shows the empty message and a disabled Spin when the last name is removed', () => {
    const { root, spin } = setup(memory(), ['Ana']);
    expect(spin().disabled).toBe(true);
    (root.querySelector('.names .remove') as HTMLButtonElement).click();
    expect(root.textContent).toContain(EMPTY_MESSAGE);
    expect(root.querySelector('canvas')).toBeNull();
    expect(spin().disabled).toBe(true);
  });

  it('enables Spin again once there are two names', () => {
    const { add, spin, type } = setup(memory(), ['Ana']);
    expect(spin().disabled).toBe(true);
    type('Ben');
    add.click();
    expect(spin().disabled).toBe(false);
  });

  it('shows names as text, never as HTML', () => {
    const { root, add, type, items } = setup();
    type('<img src=x onerror=alert(1)>');
    add.click();
    expect(root.querySelector('.names img')).toBeNull();
    expect(items()).toContain('<img src=x onerror=alert(1)>');
  });

  it('keeps the input and its text when the list changes', () => {
    const { root, input } = setup();
    input.value = 'half';
    (root.querySelector('.names .remove') as HTMLButtonElement).click();
    expect(root.querySelector('input')).toBe(input);
    expect(input.value).toBe('half');
  });

  it('does not add a name when Enter confirms an IME composition', () => {
    const { input, items, type } = setup();
    type('Gus');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
    expect(items()).toEqual(DEFAULT_NAMES);
  });

  it('locks Add and remove during a spin and unlocks them afterwards', () => {
    const root = document.createElement('main');
    let t = 0;
    const pending: ((x: number) => void)[] = [];
    render(root, ['Ana', 'Ben'], {
      random: () => 0.5,
      now: () => t,
      raf: (cb) => (pending.push(cb), pending.length),
      caf: () => {},
    }, memory());
    const input = root.querySelector('input') as HTMLInputElement;
    const add = root.querySelector('.add') as HTMLButtonElement;
    const names = () => [...root.querySelectorAll('.names .name')].map((n) => n.textContent);
    const removes = () => [...root.querySelectorAll('.names .remove')] as HTMLButtonElement[];

    (root.querySelector('.spin') as HTMLButtonElement).click();
    expect(add.disabled).toBe(true);
    expect(input.disabled).toBe(true);
    expect(removes().every((b) => b.disabled)).toBe(true);

    input.value = 'Cy';
    add.click();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    removes().forEach((b) => b.click());
    expect(names()).toEqual(['Ana', 'Ben']);

    t = 10000;
    pending.splice(0).forEach((cb) => cb(t));
    expect(add.disabled).toBe(false);
    expect(input.disabled).toBe(false);
    expect(removes().every((b) => !b.disabled)).toBe(true);
  });

  it('winner still comes from the current list after an edit', () => {
    const root = document.createElement('main');
    let t = 0;
    const pending: ((x: number) => void)[] = [];
    render(root, ['Ana', 'Ben'], {
      random: () => 0.99,
      now: () => t,
      raf: (cb) => (pending.push(cb), pending.length),
      caf: () => {},
    }, memory());
    const input = root.querySelector('input') as HTMLInputElement;
    input.value = 'Cy';
    (root.querySelector('.add') as HTMLButtonElement).click();
    (root.querySelector('.spin') as HTMLButtonElement).click();
    t = 10000;
    pending.splice(0).forEach((cb) => cb(t));
    expect(root.querySelector('.result')?.textContent).toBe('Cy goes first!');
  });
});

describe('share link', () => {
  const setClipboard = (value: unknown): void => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
  };
  afterEach(() => setClipboard(undefined));

  it('copies a link with the current names and shows HTML names as text', async () => {
    const copied: string[] = [];
    setClipboard({ writeText: (t: string) => (copied.push(t), Promise.resolve()) });
    const root = document.createElement('main');
    render(root, ['Ana', '<b>Ben</b>'], undefined, null);
    expect(root.querySelector('b')).toBeNull();
    (root.querySelector('.share') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector('.share-status')?.textContent).toBe('Link copied.'));
    expect(new URL(copied[0]).searchParams.get('names')).toBe('Ana,<b>Ben</b>');
  });

  it('shows the link as text when copying is not possible', async () => {
    setClipboard(undefined);
    const root = document.createElement('main');
    render(root, ['Ana', 'Ben'], undefined, null);
    (root.querySelector('.share') as HTMLButtonElement).click();
    expect(root.querySelector('.share-status')?.textContent).toContain('names=Ana%2CBen');
    setClipboard({ writeText: () => Promise.reject(new Error('denied')) });
    (root.querySelector('.share') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector('.share-status')?.textContent).toContain('Could not copy'));
  });

  it('disables the button with no names and clears the status when the list changes', async () => {
    setClipboard({ writeText: () => Promise.resolve() });
    const empty = document.createElement('main');
    render(empty, [], undefined, null);
    expect((empty.querySelector('.share') as HTMLButtonElement).disabled).toBe(true);

    const root = document.createElement('main');
    render(root, ['Ana', 'Ben'], undefined, null);
    (root.querySelector('.share') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector('.share-status')?.textContent).toBe('Link copied.'));
    (root.querySelector('.remove') as HTMLButtonElement).click();
    expect(root.querySelector('.share-status')?.textContent).toBe('');
  });
});

describe('winner history', () => {
  const memory = (initial: Record<string, string> = {}): NameStorage & { data: Record<string, string> } => {
    const data = { ...initial };
    return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v) };
  };
  const setup = (storage = memory(), names: string[] = ['Ana', 'Ben'], date = new Date(2026, 0, 5, 9, 15).getTime()) => {
    let time = 0;
    let id = 0;
    const pending = new Map<number, (t: number) => void>();
    const env = {
      random: () => 0,
      now: () => time,
      date: () => date,
      raf: (cb: (t: number) => void) => (pending.set(++id, cb), id),
      caf: (i: number) => void pending.delete(i),
    };
    const root = document.createElement('main');
    render(root, names, env, storage);
    const spinOnce = () => {
      (root.querySelector('.spin') as HTMLButtonElement).click();
      for (let i = 0; i < 3; i++) {
        time += 5000;
        const cbs = [...pending.values()];
        pending.clear();
        cbs.forEach((cb) => cb(time));
      }
    };
    const entries = () => [...root.querySelectorAll('.history li')].map((li) => li.textContent);
    return { root, storage, spinOnce, entries };
  };

  it('starts empty', () => {
    const { entries } = setup();
    expect(entries()).toEqual([]);
  });

  it('adds the winner and the time after each spin, newest first', () => {
    const { spinOnce, entries } = setup();
    spinOnce();
    expect(entries()).toEqual(['Ana, 09:15']);
    spinOnce();
    expect(entries()).toHaveLength(2);
  });

  it('shows at most 10 entries', () => {
    const { spinOnce, entries } = setup();
    for (let i = 0; i < 12; i++) spinOnce();
    expect(entries()).toHaveLength(10);
  });

  it('is still there after a reload', () => {
    const storage = memory();
    setup(storage).spinOnce();
    expect(JSON.parse(storage.data[HISTORY_KEY])).toHaveLength(1);
    expect(setup(storage).entries()).toEqual(['Ana, 09:15']);
  });

  it('clears the history and the saved copy with the Clear history button', () => {
    const storage = memory();
    const { root, spinOnce, entries } = setup(storage);
    spinOnce();
    const clear = root.querySelector('.clear-history') as HTMLButtonElement;
    expect(clear.textContent).toBe('Clear history');
    clear.click();
    expect(entries()).toEqual([]);
    expect(JSON.parse(storage.data[HISTORY_KEY])).toEqual([]);
  });

  it('shows names as text only', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const { root, spinOnce, entries } = setup(memory(), [evil, 'Ben']);
    spinOnce();
    expect(root.querySelector('.history img')).toBeNull();
    expect(entries()).toEqual([`${evil}, 09:15`]);
  });

  it('ignores bad saved history', () => {
    const { entries } = setup(memory({ [HISTORY_KEY]: 'nope' }));
    expect(entries()).toEqual([]);
  });
});

describe('high-density screens', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sizes the canvas bitmap by the pixel ratio and draws at that scale, also during a spin', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    const calls: number[] = [];
    const ctx = new Proxy(
      { canvas: { width: 800, height: 800 }, setTransform: (a: number) => calls.push(a) },
      { get: (t, k) => (k in t ? (t as Record<string | symbol, unknown>)[k] : () => {}), set: () => true },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    let time = 0;
    const frame: { cb?: (t: number) => void } = {};
    const env: Env = { random: () => 0.5, now: () => time, raf: (f) => ((frame.cb = f), 1), caf: () => {} };
    const root = document.createElement('main');
    render(root, DEFAULT_NAMES, env);
    const canvas = root.querySelector('canvas') as HTMLCanvasElement;
    expect([canvas.width, canvas.height]).toEqual([800, 800]);
    expect(calls).toEqual([2]);
    (root.querySelector('.spin') as HTMLButtonElement).click();
    time = 1000;
    frame.cb?.(time);
    expect(calls).toEqual([2, 2]);
  });
});
