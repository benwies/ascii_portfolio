/**
 * The dot renderer. A picture is painted at one pixel per cell and then drawn
 * as short dashes, written straight into a single pixel buffer per frame.
 */
import { CELL } from '../config.js';

const cache = new Map();

/** 36 dash shapes (3 sizes x 12 angles) as alpha masks for a cell of px pixels. */
function masks(px) {
  if (cache.has(px)) return cache.get(px);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const shapes = Array.from({ length: 36 }, (_, n) => {
    const size = (n / 12) | 0;
    const angle = ((n % 12) / 12) * Math.PI;
    const length = [0.7, 1.2, 1.7][size];
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    ctx.scale(px / CELL, px / CELL);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = [2, 2.5, 2.9][size];
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(CELL / 2 - dx, CELL / 2 - dy);
    ctx.lineTo(CELL / 2 + dx, CELL / 2 + dy);
    ctx.stroke();
    const data = ctx.getImageData(0, 0, px, px).data;
    return Uint8Array.from({ length: px * px }, (_, i) => data[i * 4 + 3]);
  });
  cache.set(px, shapes);
  return shapes;
}

/** A dim square with a brighter dash on top. */
function drawDot(buffer, stride, x0, y0, px, r, g, b, glyph, mask) {
  const boost = 1.02 + ((glyph / 12) | 0) * 0.1;
  const r0 = r >> 1;
  const g0 = g >> 1;
  const b0 = b >> 1;
  const dr = Math.min(255, r * boost + 10) - r0;
  const dg = Math.min(255, g * boost + 10) - g0;
  const db = Math.min(255, b * boost + 10) - b0;
  const base = 0xff000000 | (b0 << 16) | (g0 << 8) | r0;
  for (let y = 0, n = 0; y < px; y++) {
    let offset = (y0 + y) * stride + x0;
    for (let x = 0; x < px; x++, n++, offset++) {
      // most pixels of a cell are plain background
      if (mask[n] === 0) { buffer[offset] = base; continue; }
      const a = mask[n] / 255;
      buffer[offset] = 0xff000000 | ((b0 + db * a) << 16) | ((g0 + dg * a) << 8) | (r0 + dr * a);
    }
  }
}

/**
 * Creates a painter for one visible canvas. Only changed cells are redrawn.
 * `angleAt(i, j, k)` returns the dash direction of a cell in radians.
 */
export function createDotCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  let image, buffer, previous, cols, rows, px;

  return {
    resize(newCols, newRows, newPx) {
      [cols, rows, px] = [newCols, newRows, newPx];
      canvas.width = cols * px;
      canvas.height = rows * px;
      canvas.style.width = `${cols * CELL}px`;
      canvas.style.height = `${rows * CELL}px`;
      image = ctx.createImageData(canvas.width, canvas.height);
      buffer = new Uint32Array(image.data.buffer);
      previous = new Int32Array(cols * rows).fill(-1);
    },

    draw(source, angleAt) {
      const data = source.getImageData(0, 0, cols, rows).data;
      const shapes = masks(px);
      let changed = false;
      for (let j = 0, k = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++, k++) {
          const o = k * 4;
          if (data[o + 3] < 128) continue; // see-through cells stay see-through
          const r = data[o] & 248;
          const g = data[o + 1] & 248;
          const b = data[o + 2] & 248;
          const light = (r * 0.3 + g * 0.6 + b * 0.1) / 255;
          const size = light < 0.27 ? 0 : light < 0.52 ? 1 : 2;
          const direction = ((Math.round((angleAt(i, j, k) / Math.PI) * 12) % 12) + 12) % 12;
          const glyph = size * 12 + direction;
          const key = ((r >> 3) << 16) | ((g >> 3) << 11) | ((b >> 3) << 6) | glyph;
          if (previous[k] === key) continue;
          previous[k] = key;
          changed = true;
          drawDot(buffer, canvas.width, i * px, j * px, px, r, g, b, glyph, shapes[glyph]);
        }
      }
      if (changed) ctx.putImageData(image, 0, 0);
    },
  };
}
