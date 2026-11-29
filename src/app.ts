import { drawWheel } from './draw';
import { pickIndex } from './pick';
import { startSpin } from './spin';
import { MAX_NAMES, MAX_NAME_LENGTH, addName, buildShareUrl, loadNames, removeName, saveNames, type NameStorage } from './names';
import { nextTarget } from './wheel';
import { addEntry, clearHistory, formatEntry, loadHistory, saveHistory } from './history';

export const APP_TITLE = 'Standup Roulette';
export const EMPTY_MESSAGE = 'Add some names to get started';
export const DEFAULT_NAMES = ['Ana', 'Ben', 'Chi', 'Dara', 'Eli', 'Fay'];

const WHEEL_SIZE = 400;
const SPIN_MS = 4000;

export interface Env {
  random: () => number;
  now: () => number;
  /** Wall-clock time in milliseconds since the epoch, for the history. */
  date?: () => number;
  raf: (cb: (time: number) => void) => number;
  caf: (id: number) => void;
}

const browserEnv = (): Env => ({
  random: Math.random,
  now: () => performance.now(),
  date: () => Date.now(),
  raf: (cb) => requestAnimationFrame(cb),
  caf: (id) => cancelAnimationFrame(id),
});

const ERRORS = {
  empty: 'Type a name first.',
  duplicate: 'That name is already in the list.',
  'too-long': `A name can have at most ${MAX_NAME_LENGTH} characters.`,
  full: `The list can have at most ${MAX_NAMES} names.`,
} as const;

const browserStorage = (): NameStorage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function render(
  root: HTMLElement,
  initial?: string[],
  env: Env = browserEnv(),
  storage: NameStorage | null = browserStorage(),
): void {
  let names = initial ? [...initial] : loadNames(storage, DEFAULT_NAMES);
  let history = loadHistory(storage);
  let rotation = 0;
  let spinning = false;
  let ctx: CanvasRenderingContext2D | null = null;

  const heading = document.createElement('h1');
  heading.textContent = APP_TITLE;

  const stage = document.createElement('div');
  stage.className = 'stage';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'spin';
  button.textContent = 'Spin';
  button.style.cssText = 'display:block;margin:16px auto;padding:8px 24px;font-size:18px';

  const result = document.createElement('p');
  result.className = 'result';
  result.setAttribute('aria-live', 'polite');
  result.style.cssText = 'text-align:center;font-size:20px;font-weight:bold;min-height:1.5em';

  const form = document.createElement('form');
  form.style.cssText = 'display:flex;gap:8px;justify-content:center;margin:16px auto;max-width:400px';
  form.noValidate = true;
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Add a name';
  input.setAttribute('aria-label', 'Name to add');
  input.style.cssText = 'flex:1;min-width:0;padding:6px 8px;font-size:16px';
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'add';
  add.textContent = 'Add';
  form.append(input, add);

  const error = document.createElement('p');
  error.className = 'error';
  error.setAttribute('role', 'alert');
  error.style.cssText = 'text-align:center;color:#b00020;min-height:1.5em;margin:0';

  const list = document.createElement('ul');
  list.className = 'names';
  list.style.cssText = 'list-style:none;padding:0;margin:16px auto;max-width:400px';

  const share = document.createElement('button');
  share.type = 'button';
  share.className = 'share';
  share.textContent = 'Copy share link';
  share.style.cssText = 'display:block;margin:8px auto;padding:6px 16px;font-size:14px';
  const shareStatus = document.createElement('p');
  shareStatus.className = 'share-status';
  shareStatus.setAttribute('aria-live', 'polite');
  shareStatus.style.cssText = 'text-align:center;min-height:1.5em;margin:0;overflow-wrap:anywhere';

  const historyTitle = document.createElement('h2');
  historyTitle.textContent = 'Last winners';
  historyTitle.style.cssText = 'text-align:center;font-size:18px;margin:24px 0 8px';
  const historyList = document.createElement('ul');
  historyList.className = 'history';
  historyList.style.cssText = 'list-style:none;padding:0;margin:8px auto;max-width:400px;text-align:center';
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'clear-history';
  clear.textContent = 'Clear history';
  clear.style.cssText = 'display:block;margin:8px auto;padding:6px 16px;font-size:14px';

  root.replaceChildren(heading, stage, button, result, form, error, list, share, shareStatus, historyTitle, historyList, clear);

  function drawStage(): void {
    if (names.length === 0) {
      ctx = null;
      const message = document.createElement('p');
      message.className = 'empty';
      message.textContent = EMPTY_MESSAGE;
      stage.replaceChildren(message);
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
    stage.replaceChildren(wrap);
    ctx = canvas.getContext('2d');
    if (ctx) drawWheel(ctx, names, rotation);
  }

  function drawList(): void {
    list.replaceChildren(
      ...names.map((name, i) => {
        const li = document.createElement('li');
        li.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:4px 0';
        const label = document.createElement('span');
        label.className = 'name';
        label.textContent = name;
        label.style.cssText = 'overflow-wrap:anywhere';
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Remove ${name}`);
        remove.disabled = spinning;
        remove.addEventListener('click', () => {
          if (spinning) return;
          change(removeName(names, i));
          const buttons = list.querySelectorAll<HTMLButtonElement>('.remove');
          (buttons[Math.min(i, buttons.length - 1)] ?? input).focus();
        });
        li.append(label, remove);
        return li;
      }),
    );
  }

  function drawHistory(): void {
    historyList.replaceChildren(
      ...history.map((entry) => {
        const li = document.createElement('li');
        li.textContent = formatEntry(entry);
        li.style.cssText = 'overflow-wrap:anywhere;padding:2px 0';
        return li;
      }),
    );
    clear.disabled = history.length === 0;
  }

  function syncControls(): void {
    button.disabled = spinning || names.length < 2;
    add.disabled = spinning;
    share.disabled = names.length === 0;
    input.disabled = spinning;
  }

  function change(next: string[]): void {
    names = next;
    saveNames(storage, names);
    result.textContent = '';
    error.textContent = '';
    shareStatus.textContent = '';
    drawStage();
    drawList();
    syncControls();
  }

  function submit(): void {
    if (spinning) return;
    const r = addName(names, input.value);
    if (!r.ok) {
      error.textContent = ERRORS[r.reason];
      return;
    }
    input.value = '';
    change(r.names);
  }

  add.addEventListener('click', submit);
  form.addEventListener('submit', (e) => e.preventDefault());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  });

  share.addEventListener('click', () => {
    const link = buildShareUrl(window.location.href, names);
    const failed = (): void => {
      shareStatus.textContent = `Could not copy. Copy this link: ${link}`;
    };
    try {
      navigator.clipboard.writeText(link).then(() => {
        shareStatus.textContent = 'Link copied.';
      }, failed);
    } catch {
      failed();
    }
  });

  button.addEventListener('click', () => {
    if (button.disabled) return;
    const winner = pickIndex(names.length, env.random);
    const target = nextTarget(rotation, winner, names.length);
    const winnerName = names[winner].trim();
    spinning = true;
    result.textContent = '';
    drawList();
    syncControls();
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
        rotation %= 2 * Math.PI; // keep the angle small; the wheel looks the same
        result.textContent = `${winnerName} goes first!`;
        history = addEntry(history, winnerName, (env.date ?? Date.now)());
        saveHistory(storage, history);
        drawHistory();
        spinning = false;
        drawList();
        syncControls();
      },
    });
  });

  clear.addEventListener('click', () => {
    history = clearHistory();
    saveHistory(storage, history);
    drawHistory();
  });

  drawStage();
  drawList();
  drawHistory();
  syncControls();
}
