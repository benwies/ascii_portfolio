/** What night and winter paint on top of the pond. All of it holds still. */
import { CELL, TAU, WIDE } from '../config.js';
import { stage, blob } from './stage.js';

const SNOW = 'rgba(238,247,255,.93)';

/** Phones stay free of ice, upright or sideways. */
export const hasIce = () => Math.min(stage.width, stage.height) >= 500;

/** Cold water with a few thin floes, painted into the still backdrop. */
export function paintIce(g) {
  const { width: W, height: H, cols, rows } = stage;
  g.fillStyle = 'rgba(160,195,235,.26)';
  g.fillRect(0, 0, cols * CELL, rows * CELL);
  const floes = [[0.08, 0.3], [0.92, 0.44], [0.55, 0.16], [0.14, 0.78], [0.5, 0.66], [0.86, 0.84], [0.42, 0.97], [0.02, 0.62]];
  if (hasIce()) floes.forEach(([x, y], i) => {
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

const MOON = 104; // width and height of the moon's own canvas, glow included
let moon = null;

/** Glow, disc and the shaded side of a crescent, painted once. */
function moonPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MOON;
  const g = canvas.getContext('2d');
  const c = MOON / 2;
  for (const [dx, dy, r, color] of [[0, 0, 50, 'rgba(190,215,255,.12)'], [0, 0, 34, 'rgba(210,230,255,.2)'], [0, 0, 22, 'rgba(255,250,220,.95)'], [9, -5, 17, 'rgba(120,140,190,.75)']]) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(c + dx, c + dy, r, 0, TAU);
    g.fill();
  }
  return canvas;
}

/** It lies on the water, so every strip of it sways a little differently. */
function paintMoon(x, y) {
  const { g, time } = stage;
  moon ??= moonPicture();
  const left = x - MOON / 2;
  const top = y - MOON / 2;
  for (let dy = 0; dy < MOON; dy += CELL) {
    const sway = Math.sin(time * 2.1 + dy * 0.11) * 6 + Math.sin(time * 3.4 + dy * 0.29) * 2.5;
    const height = Math.min(CELL, MOON - dy);
    g.drawImage(moon, 0, dy, MOON, height, left + sway, top + dy, MOON, height);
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
  paintMoon(x, y);
  for (let i = 0; i < 26; i++) {
    blob(W * ((i * 0.553 + 0.07) % 1), H * ((i * 0.347 + 0.02) % 1), 2.6, 'rgba(215,230,255,.7)');
  }
}

/**
 * The frozen corner top left. All points are shares of the sheet's own width and
 * height. `size` is that width and height as shares of the window.
 */
const SMALL_ICE = {
  outline: [[0, 0], [1.02, 0], [0.93, 0.27], [0.99, 0.48], [0.8, 0.66], [0.73, 0.86], [0.49, 0.89], [0.33, 1.02], [0.14, 0.93], [0, 0.99]],
  cracks: [[[0.78, 0.66], [0.6, 0.55], [0.55, 0.36], [0.38, 0.3]], [[0.6, 0.55], [0.42, 0.66], [0.2, 0.62]], [[0.93, 0.27], [0.76, 0.2], [0.68, 0.06]]],
  streaks: [[0.16, 0.2, 0.2], [0.24, 0.27, 0.11], [0.62, 0.74, 0.14]],
  clumps: [[0.95, 0.27, 9], [0.88, 0.57, 7], [0.74, 0.84, 11], [0.68, 0.87, 7], [0.31, 0.99, 10], [0.06, 0.93, 12], [0.11, 0.95, 8]],
};

// large screens: a long shelf that stops short of the willow, whose first branch starts at 0.56
const LARGE_ICE = {
  size: [0.52, 0.32],
  outline: [[0, 0], [1, 0], [0.94, 0.16], [0.88, 0.31], [0.71, 0.33], [0.56, 0.37], [0.53, 0.54], [0.48, 0.75], [0.44, 0.85], [0.35, 0.89], [0.27, 0.91], [0.17, 1], [0.08, 0.94], [0, 0.99]],
  cracks: [[[0.53, 0.54], [0.42, 0.42], [0.38, 0.25], [0.25, 0.2]], [[0.42, 0.42], [0.28, 0.54], [0.12, 0.5]], [[0.88, 0.31], [0.72, 0.19], [0.66, 0.04]]],
  streaks: [[0.08, 0.22, 0.09], [0.12, 0.29, 0.05], [0.33, 0.74, 0.07]],
  clumps: [[0.94, 0.16, 9], [0.8, 0.32, 7], [0.56, 0.38, 11], [0.52, 0.56, 7], [0.28, 0.91, 10], [0.04, 0.96, 12], [0.08, 0.95, 8]],
};

function sheet() {
  const { width: W, height: H } = stage;
  // small windows keep the small corner, which leaves the lily pads free
  const shape = W >= WIDE ? LARGE_ICE : SMALL_ICE;
  const [sx, sy] = shape.size ?? (W < 700 ? [0.6, 0.25] : [0.29, 0.34]);
  const width = sx * W;
  const height = sy * H;
  const place = ([x, y]) => [x * width, y * height];
  return { ...shape, width, height, place, corners: shape.outline.map(place) };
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
export const underIce = (x, y) => stage.winter && hasIce() && inside(sheet().corners, x, y);

/** A see-through sheet of ice, so the fish show faintly as they pass below. */
export function paintSheet() {
  const { g, angles, cols, rows } = stage;
  const { corners, width, height, place, cracks, streaks, clumps } = sheet();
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
  for (const crack of cracks) {
    trace(crack.map(place));
    g.stroke();
  }
  // a few glossy streaks and clumps of snow
  for (const [x, y, long] of streaks) {
    trace([[x * width, y * height], [(x + long) * width, (y - long * 0.6) * height]]);
    g.stroke();
  }
  for (const [x, y, r] of clumps) {
    blob(x * width, y * height, r, SNOW);
  }
}

/** A random point well under the ice, for a fish to swim to. */
export function iceSpot() {
  const { corners, width, height } = sheet();
  let spot;
  do {
    spot = { x: width * (0.1 + Math.random() * 0.55), y: height * (0.15 + Math.random() * 0.6) };
  } while (!inside(corners, spot.x, spot.y));
  return spot;
}

const STAR_FIRST = 20; // seconds until the first shooting star
const STAR_EVERY = 160;
const STAR_SECONDS = 1.2;

/** Now and then a shooting star crosses the water, mirrored like the moon. */
export function drawShootingStar() {
  const { width: W, height: H, time } = stage;
  const since = time - STAR_FIRST;
  const t = (since % STAR_EVERY) / STAR_SECONDS;
  if (since < 0 || t > 1) return;
  const n = Math.floor(since / STAR_EVERY); // a different path each time
  const x = W * (0.55 + ((n * 0.37) % 0.4)) - t * W * 0.45;
  const y = H * (0.2 + ((n * 0.23) % 0.3)) + t * H * 0.12;
  const fade = Math.sin(t * Math.PI);
  for (let i = 0; i < 14; i++) {
    const wave = Math.sin(i * 0.9 + time * 9) * 3; // the water breaks the line up
    blob(x + i * 9, y - i * 2.4 + wave, 4.5 - i * 0.25, `rgba(235,245,255,${fade * (1 - i / 14)})`);
  }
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
