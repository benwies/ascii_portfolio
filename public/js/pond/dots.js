/**
 * The dot renderer. A picture is painted at one pixel per cell and then drawn
 * as short dashes, written straight into a single pixel buffer per frame.
 */
import { CELL } from '../config.js';

export const TURN = 12 / Math.PI;
const cache = new Map();

/** 36 dash shapes (3 sizes x 12 angles) as alpha masks for a cell of px pixels. */
export function dashMasks(px) {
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

/** A dim square with a brighter dash on top, as px * px pixels. */
function makeTile(px, r, g, b, glyph, mask) {
  const tile = new Uint32Array(px * px);
  const boost = 1.02 + ((glyph / 12) | 0) * 0.1;
  const r0 = r >> 1;
  const g0 = g >> 1;
  const b0 = b >> 1;
  const dr = Math.min(255, r * boost + 10) - r0;
  const dg = Math.min(255, g * boost + 10) - g0;
  const db = Math.min(255, b * boost + 10) - b0;
  const base = 0xff000000 | (b0 << 16) | (g0 << 8) | r0;
  for (let n = 0; n < tile.length; n++) {
    const a = mask[n] / 255;
    tile[n] = a === 0 ? base : 0xff000000 | ((b0 + db * a) << 16) | ((g0 + dg * a) << 8) | (r0 + dr * a);
  }
  return tile;
}

/** The same few thousand colour and dash pairs repeat, so each is built once. */
const MAX_TILES = 12000;

function copyTile(buffer, offset, stride, px, tile) {
  for (let y = 0, n = 0; y < px; y++, offset += stride - px) {
    for (let x = 0; x < px; x++) buffer[offset++] = tile[n++];
  }
}

/**
 * Creates a painter for one visible canvas. Only changed cells are redrawn.
 * `angleAt(i, j, k)` returns the dash direction of a cell in radians.
 */
export function createDotCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  let image, buffer, previous, cols, rows, px;
  const tiles = new Map();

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
      tiles.clear();
    },

    draw(source, angleAt) {
      const data = source.getImageData(0, 0, cols, rows).data;
      const shapes = dashMasks(px);
      let changed = false;
      for (let j = 0, k = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++, k++) {
          const o = k * 4;
          if (data[o + 3] < 128) {
            // see-through cells stay see-through, or become so again
            if (previous[k] === -1) continue;
            previous[k] = -1;
            changed = true;
            for (let y = 0; y < px; y++) buffer.fill(0, (j * px + y) * canvas.width + i * px, (j * px + y) * canvas.width + (i + 1) * px);
            continue;
          }
          const r = data[o] & 248;
          const g = data[o + 1] & 248;
          const b = data[o + 2] & 248;
          const light = (r * 0.3 + g * 0.6 + b * 0.1) / 255;
          const size = light < 0.27 ? 0 : light < 0.52 ? 1 : 2;
          // nearest of 12 directions; the offset keeps the number positive
          const direction = ((angleAt(i, j, k) * TURN + 1200.5) | 0) % 12;
          const glyph = size * 12 + direction;
          const key = ((r >> 3) << 16) | ((g >> 3) << 11) | ((b >> 3) << 6) | glyph;
          if (previous[k] === key) continue;
          previous[k] = key;
          changed = true;
          let tile = tiles.get(key);
          if (!tile) {
            if (tiles.size >= MAX_TILES) tiles.clear();
            tile = makeTile(px, r, g, b, glyph, shapes[glyph]);
            tiles.set(key, tile);
          }
          copyTile(buffer, j * px * canvas.width + i * px, canvas.width, px, tile);
        }
      }
      if (changed) ctx.putImageData(image, 0, 0);
    },
  };
}
