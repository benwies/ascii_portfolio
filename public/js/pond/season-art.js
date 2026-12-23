/** What night and winter paint on top of the pond. All of it holds still. */
import { CELL, TAU } from '../config.js';
import { stage, blob } from './stage.js';

const SNOW = 'rgba(238,247,255,.93)';

/** Cold water with a few thin floes, painted into the still backdrop. */
export function paintIce(g) {
  const { width: W, height: H, cols, rows } = stage;
  g.fillStyle = 'rgba(160,195,235,.26)';
  g.fillRect(0, 0, cols * CELL, rows * CELL);
  const floes = [[0.08, 0.3], [0.92, 0.44], [0.55, 0.16], [0.14, 0.78], [0.5, 0.66], [0.86, 0.84], [0.42, 0.97], [0.02, 0.62]];
  floes.forEach(([x, y], i) => {
    g.fillStyle = 'rgba(215,235,255,.3)';
    g.beginPath();
    g.ellipse(x * W, y * H, 26 + (i % 3) * 16, 11 + (i % 2) * 7, (i % 5) * 0.3 - 0.6, 0, TAU);
    g.fill();
  });
}

/** A cap of snow on the upper side of something round. */
export function snowCap(x, y, r) {
  if (!stage.winter) return;
  // small heaps along the rim, so it reads as snow and not as a label
  for (const [dx, dy, size] of [[-0.6, -0.42, 0.13], [-0.36, -0.62, 0.19], [-0.05, -0.7, 0.22], [0.27, -0.63, 0.16], [0.5, -0.48, 0.1], [-0.18, -0.52, 0.14], [0.22, 0.34, 0.07]]) {
    blob(x + dx * r, y + dy * r, size * r, SNOW);
  }
}

/** Darkens the whole picture and puts the moon and some stars on the water. */
export function paintNight() {
  const { g, width: W, height: H, cols, rows } = stage;
  g.fillStyle = 'rgba(6,12,48,.44)';
  g.fillRect(0, 0, cols * CELL, rows * CELL);
  // on phones the title fills the top, so the moon sits below it on the left
  const x = W < 700 ? W * 0.17 : W * 0.6;
  const y = W < 700 ? H * 0.245 : H * 0.13;
  blob(x, y, 40, 'rgba(190,215,255,.12)');
  blob(x, y, 27, 'rgba(210,230,255,.2)');
  blob(x, y, 17, 'rgba(255,250,220,.95)');
  blob(x + 7, y - 4, 13, 'rgba(120,140,190,.75)'); // the shaded side of a crescent
  for (let i = 0; i < 26; i++) {
    blob(W * ((i * 0.553 + 0.07) % 1), H * ((i * 0.347 + 0.02) % 1), 2.6, 'rgba(215,230,255,.7)');
  }
}
