import { describe, expect, it, vi } from 'vitest';
import { drawWheel, PALETTE } from './draw';

function mockCtx() {
  const fills: string[] = [];
  const texts: string[] = [];
  const ctx = {
    canvas: { width: 400, height: 400 },
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(function (this: { fillStyle: string }) {
      fills.push(this.fillStyle);
    }),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    setTransform: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn((t: string) => texts.push(t)),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills, texts, raw: ctx };
}

describe('drawWheel', () => {
  it('draws one segment and one label per name, using the palette', () => {
    const { ctx, fills, texts, raw } = mockCtx();
    drawWheel(ctx, ['Ana', 'Ben', 'Chi', 'Dara', 'Eli', 'Fay'], 0);
    expect(raw.arc).toHaveBeenCalledTimes(6);
    expect(texts).toEqual(['Ana', 'Ben', 'Chi', 'Dara', 'Eli', 'Fay']);
    expect(fills).toEqual(PALETTE);
  });

  it('truncates a very long name instead of squashing it', () => {
    const { ctx, texts } = mockCtx();
    drawWheel(ctx, ['A'.repeat(60)], 0);
    expect(texts[0].length).toBeLessThan(60);
    expect(texts[0].endsWith('…')).toBe(true);
  });

  it('draws in CSS pixels on a high-density canvas', () => {
    const { ctx, raw } = mockCtx();
    raw.canvas.width = 800;
    raw.canvas.height = 800;
    drawWheel(ctx, ['Ana', 'Ben'], 0, 2);
    expect(raw.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(raw.arc.mock.calls[0].slice(0, 3)).toEqual([200, 200, 196]);
  });

  it('draws nothing for an empty list', () => {
    const { ctx, texts } = mockCtx();
    drawWheel(ctx, [], 0);
    expect(texts).toEqual([]);
  });
});

describe('PALETTE', () => {
  const luminance = (hex: string): number => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  it('gives white labels at least 4.5:1 contrast (WCAG AA) on every segment colour', () => {
    for (const colour of PALETTE) {
      expect(1.05 / (luminance(colour) + 0.05), colour).toBeGreaterThanOrEqual(4.5);
    }
  });
});
