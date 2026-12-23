/**
 * Extra planting for wide screens. Everything is painted once per size and then
 * only copied onto each frame, so the detail costs next to nothing to show.
 */
import { CELL, TAU } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';
import { lilyPad, lotus } from './plants.js';
import { snowCap } from './season-art.js';
import { random, makeStrand, drawStrands, brushStrand, swingStrand, STRAND_STEP } from './hanging.js';

let front = null;
let willows = [];

const TILE = 16;

/** The parts of a layer that hold anything, so empty water is never copied. */
function usedAreas(g, cols, rows) {
  const data = g.getImageData(0, 0, cols, rows).data;
  const areas = [];
  let [left, top, right, bottom] = [cols, rows, 0, 0];
  for (let y = 0; y < rows; y += TILE) {
    let run = null;
    for (let x = 0; x < cols; x += TILE) {
      let used = false;
      for (let j = y; j < Math.min(rows, y + TILE); j++) {
        for (let i = x; i < Math.min(cols, x + TILE); i++) {
          if (!data[(j * cols + i) * 4 + 3]) continue;
          used = true;
          [left, top, right, bottom] = [Math.min(left, i), Math.min(top, j), Math.max(right, i + 1), Math.max(bottom, j + 1)];
        }
      }
      if (!used) run = null;
      else if (run) run[2] = Math.min(cols, x + TILE) - run[0];
      else areas.push((run = [x, y, Math.min(TILE, cols - x), Math.min(TILE, rows - y)]));
    }
  }
  return { areas, box: [left, top, Math.max(1, right - left), Math.max(1, bottom - top)] };
}

/** Runs the drawing helpers against an own canvas and remembers dash angles. */
export function makeLayer(paint) {
  const { cols, rows } = stage;
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);

  const main = { g: stage.g, angles: stage.angles };
  Object.assign(stage, { g, angles: new Float32Array(cols * rows).fill(NaN) });
  paint();
  const cells = [];
  stage.angles.forEach((angle, k) => { if (!Number.isNaN(angle)) cells.push([k, angle]); });
  Object.assign(stage, main);

  return {
    canvas,
    ...usedAreas(g, cols, rows),
    index: Int32Array.from(cells, ([k]) => k),
    angle: Float32Array.from(cells, ([, angle]) => angle),
  };
}

/** Puts a layer on the current frame. `lean` shears it, fixed at the top edge. */
export function stamp(layer, lean) {
  const { g, angles, cols } = stage;
  g.setTransform(1, 0, lean, 1, 0, 0);
  // a leaning layer is copied in one piece, otherwise the pieces would show seams
  for (const [x, y, w, h] of lean ? [layer.box] : layer.areas) g.drawImage(layer.canvas, x, y, w, h, x, y, w, h);
  g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
  const { index, angle } = layer;
  for (let n = 0; n < index.length; n++) {
    const k = index[n];
    angles[k + Math.round(lean * ((k / cols) | 0))] = angle[n];
  }
}

/** Pebbles and water weed on the ground, painted into the still water. */
export function paintBed(g) {
  const { width: W, height: H } = stage;
  const heaps = [[0.05, 0.93], [0.2, 0.99], [0.34, 0.95], [0.52, 1], [0.7, 0.93], [0.9, 0.97], [0.99, 0.72], [0.02, 0.56]];
  const tones = ['rgba(120,128,96,.34)', 'rgba(152,126,82,.3)', 'rgba(78,112,104,.4)', 'rgba(8,24,22,.45)'];
  heaps.forEach(([x, y], h) => {
    for (let i = 0; i < 26; i++) {
      const s = h * 40 + i;
      g.fillStyle = tones[i % tones.length];
      g.beginPath();
      g.ellipse(x * W + (random(s) - 0.5) * 230, y * H + (random(s + 0.3) - 0.5) * 100,
        7 + random(s + 0.5) * 15, 5 + random(s + 0.7) * 9, random(s + 0.9) * 3, 0, TAU);
      g.fill();
    }
  });

  g.lineCap = 'round';
  const tufts = [[0.03, 0.86], [0.17, 1.01], [0.29, 1.02], [0.47, 1.01], [0.62, 1.02], [0.76, 0.99], [0.96, 0.66], [0.12, 0.46], [0.56, 0.6]];
  tufts.forEach(([x, y], t) => {
    for (let i = 0; i < 17; i++) {
      const s = t * 30 + i + 500;
      const bend = (random(s) - 0.5) * 120;
      const length = 45 + random(s + 0.4) * 95;
      g.strokeStyle = i % 3 ? 'rgba(64,122,78,.55)' : 'rgba(126,160,82,.45)';
      g.lineWidth = 4 + random(s + 0.2) * 3;
      g.beginPath();
      g.moveTo(x * W + (i - 8) * 5, y * H);
      g.quadraticCurveTo(x * W + bend * 0.2, y * H - length * 0.7, x * W + bend, y * H - length);
      g.stroke();
    }
  });
}

function padCluster([x, y], seed) {
  const { width, height } = stage;
  const spots = [[0, 0, 40], [54, 24, 27], [-42, 34, 22], [22, -40, 17], [-30, -26, 13], [70, -18, 11]];
  spots.forEach(([dx, dy, r], i) => {
    const s = seed * 20 + i;
    lilyPad(x * width + dx + (random(s) - 0.5) * 18, y * height + dy + (random(s + 0.5) - 0.5) * 18, r, random(s + 0.2) * TAU, true);
  });
  if (seed % 2 === 0) lotus(x * width + 36, y * height - 14, 24, '#d8687f', '#f2a4ae');
  else lotus(x * width - 24, y * height + 4, 17, '#e9d9c4', '#fff4e2');
}

function reeds(x, spread, count, seed) {
  const { height } = stage;
  for (let i = 0; i < count; i++) {
    const s = seed + i;
    const base = x + (random(s) - 0.5) * spread;
    const length = height * (0.09 + random(s + 0.3) * 0.17);
    const tip = base + (random(s + 0.6) - 0.5) * 70;
    const top = height - length;
    curve([base, height + 6, base, height - length * 0.6, tip, top], 4 + random(s + 0.8) * 3, i % 3 ? '#5f8f4a' : '#94ae55');
    orient(tip, top + length * 0.2, 9, 1.57);
    if (i % 4 === 0) {
      ellipse(tip, top, 6, 18, (tip - base) / 260, '#8a5a32');
      orient(tip, top, 14, 1.57);
      snowCap(tip, top - 6, 13);
    } else if (stage.winter) {
      blob(tip, top, 4, '#eaf4ff');
    }
  }
}

function duckweed([x, y], seed) {
  const { width, height } = stage;
  for (let i = 0; i < 38; i++) {
    const s = seed * 50 + i;
    const distance = random(s) ** 0.7 * 66;
    const a = random(s + 0.5) * TAU;
    blob(x * width + Math.cos(a) * distance * 1.5, y * height + Math.sin(a) * distance * 0.7,
      2.5 + random(s + 0.2) * 3, i % 3 ? 'rgba(146,192,88,.85)' : 'rgba(196,214,110,.85)');
  }
}

const lean = (i) => Math.sin(stage.time * 0.8 + i * 1.7) * 0.03;

/** A branch arching in from the right, with strands hanging along it. */
function willowBranch([from, rise, to, fall, reach, seed]) {
  const { width, height } = stage;
  const start = [width + 30, rise * height];
  const bend = [width * (from + to) / 2, -0.02 * height];
  const end = [width * from, fall * height];
  const point = (t) => [0, 1].map((k) => (1 - t) ** 2 * start[k] + 2 * (1 - t) * t * bend[k] + t ** 2 * end[k]);
  const count = Math.round(((to - from) * width) / 25);
  const strands = Array.from({ length: count }, (_, i) => {
    const s = seed + i * 3.7;
    const [x, y] = point((i + random(s) * 0.7) / count);
    const long = random(s + 0.4) > 0.75 ? 1.35 : 0.45 + random(s + 0.7) * 0.6;
    return makeStrand(x, y, height * reach * long, (random(s + 0.9) - 0.5) * 34, s);
  });
  const wood = () => {
    curve([...start, ...bend, ...end], 7, '#4a3f24');
    if (stage.winter) curve([start[0], start[1] - 5, bend[0], bend[1] - 5, end[0], end[1] - 4], 4, '#eef7ff');
    for (let i = 0; i < 60; i++) {
      const s = seed + i + 900;
      const [x, y] = point(random(s));
      ellipse(x + (random(s + 0.3) - 0.5) * 30, y + (random(s + 0.6) - 0.5) * 18, 10, 3.5,
        0.6 + random(s + 0.2) * 1.9, i % 2 ? '#6f8132' : '#a7ab44');
    }
  };
  return {
    strands,
    wood: makeLayer(wood),
    still: makeLayer(() => {
      drawStrands(strands, 0);
      wood();
    }),
  };
}

export const willowMoving = () => willows.some(({ strands }) => strands.some((strand) => strand.moving));

/** The held mouse moved from a to b. */
export function brushWillow(ax, ay, bx, by) {
  willows.forEach(({ strands }, i) => {
    const shear = lean(i);
    strands.forEach((strand) => brushStrand(strand, ax - shear * ay, ay, bx - shear * by, by));
  });
}

let owed = 0; // time not yet turned into physics steps

export function swingWillow(dt) {
  if (!willowMoving()) return void (owed = 0);
  owed += dt;
  const steps = Math.floor(owed / STRAND_STEP);
  owed -= steps * STRAND_STEP;
  willows.forEach(({ strands }) => strands.forEach((strand) => swingStrand(strand, steps)));
}

export function buildScenery() {
  const { width } = stage;
  front = makeLayer(() => {
    [[0.07, 0.34], [0.13, 0.89], [0.57, 0.93], [0.86, 0.78], [0.47, 0.13], [0.975, 0.5]].forEach(padCluster);
    [[0.2, 0.22], [0.49, 0.52], [0.3, 0.71], [0.8, 0.6], [0.72, 0.86], [0.02, 0.8]].forEach(duckweed);
    reeds(width * 0.77, 130, 24, 40);
    reeds(width * 0.265, 110, 16, 90);
  });
  // [left end, height at the right edge, right end, height at the left end, strand length, seed]
  willows = [[0.56, 0.015, 1, 0.07, 0.11, 7], [0.7, 0.1, 1, 0.045, 0.15, 71], [0.85, 0.2, 1, 0.1, 0.14, 137]]
    .map(willowBranch);
}

export function drawScenery() {
  stamp(front, 0);
  const moving = willowMoving();
  willows.forEach(({ strands, wood, still }, i) => {
    const shear = lean(i);
    if (!moving) return stamp(still, shear);
    stage.g.setTransform(1 / CELL, 0, shear / CELL, 1 / CELL, 0, 0);
    drawStrands(strands, shear);
    stamp(wood, shear);
  });
}
