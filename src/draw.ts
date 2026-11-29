import { colorIndex, fitName, fontSizeFor } from './wheel';

export const PALETTE = ['#c8102e', '#1e7b34', '#3a50c4', '#b5510a', '#911eb4', '#1a7a6e'];

export function drawWheel(
  ctx: CanvasRenderingContext2D,
  names: string[],
  rotation: number,
  scale = 1,
): void {
  // The canvas bitmap is `scale` times the CSS size, so draw in CSS pixels and let the transform enlarge them.
  if (scale !== 1) ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const width = ctx.canvas.width / scale;
  const height = ctx.canvas.height / scale;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(cx, cy) - 4;
  ctx.clearRect(0, 0, width, height);

  const count = names.length;
  for (let i = 0; i < count; i++) {
    const size = 6.283185307179586 / count;
    const offset = rotation - 1.5707963267948966 - 3.141592653589793 / count;
    const start = i * size + offset;
    const end = (i === count - 1 ? 6.283185307179586 : (i + 1) * size) + offset;
    const mid = (start + end) / 2;
    const a = ((mid % 6.283185307179586) + 6.283185307179586) % 6.283185307179586;

    if (a > 1.5707963267948966 && a < 4.71238898038469) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = PALETTE[colorIndex(i, count, PALETTE.length)];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid + 3.141592653589793);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${fontSizeFor(count)}px sans-serif`;
      ctx.fillText(fitName(names[i], 14), -(radius - 14), 0);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = PALETTE[colorIndex(i, count, PALETTE.length)];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${fontSizeFor(count)}px sans-serif`;
      ctx.fillText(fitName(names[i], 14), radius - 14, 0);
      ctx.restore();
    }
  }
}
