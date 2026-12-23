/** The opening splash: the pond appears behind a wave from the middle. */
import { CELL, TAU } from '../config.js';
import { stage } from './stage.js';

export const SPLASH_SECONDS = 1.2;

/** Covers what the wave has not reached yet and paints the wave itself. */
export function paintSplash(seconds) {
  const { g, angles, cols, rows, width, height } = stage;
  const progress = Math.min(1, seconds / SPLASH_SECONDS);
  const x = width / 2;
  const y = height / 2;
  const radius = (1 - (1 - progress) ** 2) * (Math.hypot(x, y) + 60);

  g.fillStyle = '#0d211d';
  g.beginPath();
  g.rect(0, 0, cols * CELL, rows * CELL);
  g.arc(x, y, radius, 0, TAU);
  g.fill('evenodd');

  g.lineWidth = 11;
  for (const [inset, strength] of [[4, 0.95], [34, 0.5], [70, 0.25]]) {
    if (radius <= inset) continue;
    g.strokeStyle = `rgba(205,255,230,${strength * (1 - progress * 0.7)})`;
    g.beginPath();
    g.arc(x, y, radius - inset, 0, TAU);
    g.stroke();
  }

  // dashes near the wave front point away from the middle
  for (let j = 0, k = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++, k++) {
      const dx = i * CELL - x;
      const dy = j * CELL - y;
      const behind = radius - Math.hypot(dx, dy);
      if (behind > 0 && behind < 90) angles[k] = Math.atan2(dy, dx);
    }
  }
}
