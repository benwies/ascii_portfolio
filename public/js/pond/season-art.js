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

/** The moon as the water shows it: cut into strips that sway, trailing off downwards. */
function paintMoon(x, y) {
  const { g, time } = stage;
  const sway = (row) => Math.sin(time * 1.1 + row * 0.9) * (row > 3 ? 7 : 3.5);
  const strip = (from, to, top, color) => {
    const left = Math.round(from / CELL) * CELL;
    g.fillStyle = color;
    g.fillRect(left, top, Math.round((to - from) / CELL) * CELL, CELL);
  };
  blob(x, y, 34, 'rgba(190,215,255,.09)');
  const top = Math.round(y / CELL) * CELL;
  // the crescent: a disc with a second disc taken out of its upper right
  for (let row = -4; row <= 4; row++) {
    const dy = row * CELL;
    const half = Math.sqrt(22 * 22 - dy * dy);
    const bite = 17 * 17 - (dy + 5) ** 2;
    const end = bite > 0 ? Math.min(half, 10 - Math.sqrt(bite)) : half;
    const shift = x + sway(row);
    if (end > -half) strip(shift - half, shift + end, top + dy, `rgba(255,250,220,${row % 3 === 2 ? 0.45 : 0.95})`);
  }
  // broken light further down, narrower and fainter the further it gets
  [30, 22, 26, 14].forEach((long, i) => {
    const shift = x + sway(i + 5) + (i % 2 ? 6 : -5);
    strip(shift - long / 2, shift + long / 2, top + (6 + i * 2) * CELL, `rgba(235,240,225,${0.55 - i * 0.1})`);
  });
}

/** Darkens the whole picture and puts the moon and some stars on the water. */
export function paintNight() {
  const { g, width: W, height: H, cols, rows } = stage;
  g.fillStyle = 'rgba(6,12,48,.44)';
  g.fillRect(0, 0, cols * CELL, rows * CELL);
  // on phones the title fills the top, so the moon sits below it on the left
  const x = W < 700 ? W * 0.17 : W * 0.6;
  const y = W < 700 ? H * 0.245 : H * 0.13;
  paintMoon(x, y);
  for (let i = 0; i < 26; i++) {
    blob(W * ((i * 0.553 + 0.07) % 1), H * ((i * 0.347 + 0.02) % 1), 2.6, 'rgba(215,230,255,.7)');
  }
}

/** The frozen corner top left: corner points as shares of its width and height. */
const SHEET = [[0, 0], [1.02, 0], [0.93, 0.27], [0.99, 0.48], [0.8, 0.66], [0.73, 0.86], [0.49, 0.89], [0.33, 1.02], [0.14, 0.93], [0, 0.99]];

function sheetCorners() {
  const { width: W, height: H } = stage;
  const narrow = W < 700;
  // small enough to leave the lily pads free
  return SHEET.map(([x, y]) => [x * W * (narrow ? 0.6 : 0.29), y * H * (narrow ? 0.25 : 0.34)]);
}

function inside(corners, x, y) {
  let hit = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** Whatever is under the ice can be seen, but not touched or fed. */
export const underIce = (x, y) => stage.winter && inside(sheetCorners(), x, y);

/** A see-through sheet of ice, so the fish show faintly as they pass below. */
export function paintSheet() {
  const { g, angles, cols, rows } = stage;
  const corners = sheetCorners();
  const [width, height] = [corners[1][0], corners[corners.length - 1][1]];
  const trace = (points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  // the dashes on the ice all lie the same way, unlike the moving water
  for (let j = 0, k = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++, k++) {
      if (inside(corners, i * CELL + 3, j * CELL + 3)) angles[k] = -0.55;
    }
  }
  trace(corners);
  g.fillStyle = 'rgba(112,162,208,.34)';
  g.fill();

  // thick white edge, open along the sides of the screen
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(240,250,255,.92)';
  g.lineWidth = 7;
  trace(corners.slice(1));
  g.stroke();

  g.lineWidth = 3;
  g.strokeStyle = 'rgba(228,244,255,.55)';
  const cracks = [[[0.78, 0.66], [0.6, 0.55], [0.55, 0.36], [0.38, 0.3]], [[0.6, 0.55], [0.42, 0.66], [0.2, 0.62]], [[0.93, 0.27], [0.76, 0.2], [0.68, 0.06]]];
  for (const crack of cracks) {
    trace(crack.map(([x, y]) => [x * width, y * height]));
    g.stroke();
  }
  // a few glossy streaks and clumps of snow
  for (const [x, y, long] of [[0.16, 0.2, 0.2], [0.24, 0.27, 0.11], [0.62, 0.74, 0.14]]) {
    trace([[x * width, y * height], [(x + long) * width, (y - long * 0.6) * height]]);
    g.stroke();
  }
  for (const [x, y, r] of [[0.95, 0.27, 9], [0.88, 0.57, 7], [0.74, 0.84, 11], [0.68, 0.87, 7], [0.31, 0.99, 10], [0.06, 0.93, 12], [0.11, 0.95, 8]]) {
    blob(x * width, y * height, r, SNOW);
  }
}

/** A random point well under the ice, for a fish to swim to. */
export function iceSpot() {
  const corners = sheetCorners();
  return { x: corners[1][0] * (0.15 + Math.random() * 0.5), y: corners[corners.length - 1][1] * (0.2 + Math.random() * 0.45) };
}

/** At night the little lights between the lily pads are fireflies. */
export function drawFireflies(pads) {
  const { g, time } = stage;
  for (let i = 1, n = 0; i < pads.length; i++) {
    const p = pads[i - 1];
    const q = pads[i];
    for (let k = 0; k < 2; k++, n++) {
      // the same way from leaf to leaf, but wandering instead of in a line
      const u = (time * 0.07 + k / 2 + n * 0.13) % 1;
      const x = p.x + (q.x - p.x) * u + Math.sin(time * 1.3 + n * 2.1) * 24 + Math.sin(time * 3.1 + n) * 7;
      const y = p.y + (q.y - p.y) * u + Math.cos(time * 1.7 + n * 1.3) * 20 + Math.cos(time * 2.6 + n) * 6;
      // each one glows up and fades at its own pace
      const glow = 0.3 + 0.7 * Math.max(0, Math.sin(time * 1.8 + n * 2.4));
      blob(x, y, 19, `rgba(190,255,90,${0.2 * glow})`);
      blob(x, y, 10, `rgba(215,255,110,${0.45 * glow})`);
      g.fillStyle = `rgba(248,255,170,${0.4 + 0.6 * glow})`;
      g.fillRect(Math.floor(x / CELL) * CELL, Math.floor(y / CELL) * CELL, CELL, CELL);
    }
  }
}
