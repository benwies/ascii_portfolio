/** A cat on a stone in the bottom right corner that swipes at fish. */
import { CELL, TAU, WIDE } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';

const STRIKE_SECONDS = 0.9;
const LANDS = 0.55; // share of the swipe after which the paw hits the water
const ARM = 38; // how far the paw gets from the shoulder, in cat units
const SHOULDER = [-13, -34];
const PAW_REST = [-14, -2];
const PAW_RAISED = [-37, -54];
const HEART_SECONDS = 1.4;
const JOY_SECONDS = 1.8; // how long she wiggles after being petted
const HEART_PAUSE = 3; // petting again sooner does nothing
const HEART = ['01010', '11111', '01110', '00100'];
const REST_SECONDS = 2.5; // pause between two swipes
const FUR = '#f4e8d0';
const GINGER = '#e58d3e';
const DARK = '#4b3a30';

export const createCat = () => ({ strike: 0, rest: 1, target: null, splashes: [], hearts: [], petted: -HEART_PAUSE });

/** Where she sits. Everything of the cat is measured from this point. */
function seat() {
  const scale = stage.width >= WIDE ? 1.72 : 1.14;
  return { x: stage.width - 62 * scale, y: stage.height - 24 * scale, scale };
}

export function touchesCat(x, y) {
  const at = seat();
  return Math.abs(x - at.x) < 40 * at.scale && y > at.y - 105 * at.scale && y < at.y + 20 * at.scale;
}

/** A few hearts rise from her head, but not again right away. */
export function petCat(cat) {
  if (stage.time - cat.petted < HEART_PAUSE) return;
  cat.petted = stage.time;
  const { x, y, scale } = seat();
  cat.hearts = [-20, 2, -8].map((dx, i) => ({ x: x + dx * scale, y: y - 100 * scale, age: -i * 0.22 }));
}

/**
 * Lets time pass. When a fish comes within reach she strikes, and `onHit`
 * is told which fish got splashed and where.
 */
export function moveCat(cat, dt, fish, onHit) {
  cat.splashes.forEach((splash) => { splash.age += dt; });
  cat.splashes = cat.splashes.filter((splash) => splash.age < 0.8);
  cat.hearts.forEach((heart) => { heart.age += dt; });
  cat.hearts = cat.hearts.filter((heart) => heart.age < HEART_SECONDS);

  if (cat.strike > 0) {
    const before = cat.strike;
    cat.strike = Math.max(0, cat.strike - dt);
    const lands = STRIKE_SECONDS * (1 - LANDS); // counted down, like the strike
    if (before > lands && cat.strike <= lands) {
      cat.splashes.push({ ...cat.target, age: 0 });
      const { x, y, scale } = seat();
      onHit(cat.prey, { x, y: y - 30 * scale });
    }
    return;
  }
  cat.rest = Math.max(0, cat.rest - dt);
  if (cat.rest) return;

  const { x, y, scale } = seat();
  const sx = x + SHOULDER[0] * scale;
  const sy = y + SHOULDER[1] * scale;
  const near = (part) => part.x < x && Math.hypot(part.x - sx, part.y - sy) < (ARM + 24) * scale;
  const prey = fish.find((one) => !one.scared && one.body.slice(0, 7).some(near));
  if (!prey) return;
  const part = prey.body.slice(0, 7).find(near);
  // the paw only gets as far as her arm is long
  const short = Math.min(1, (ARM * scale) / Math.hypot(part.x - sx, part.y - sy));
  cat.prey = prey;
  cat.target = { x: sx + (part.x - sx) * short, y: sy + (part.y - sy) * short };
  cat.strike = STRIKE_SECONDS;
  cat.rest = REST_SECONDS;
}

const smooth = (t) => t * t * (3 - 2 * t);
const between = (from, to, t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];

/** Where the paw is, `p` running from 0 to 1 through one swipe. */
function pawAt(p, hit) {
  if (p < 0.38) return between(PAW_REST, PAW_RAISED, smooth(p / 0.38));
  if (p < LANDS) return between(PAW_RAISED, hit, ((p - 0.38) / (LANDS - 0.38)) ** 2);
  if (p < 0.68) return hit;
  return between(hit, PAW_REST, smooth((p - 0.68) / 0.32));
}

export function drawCat(cat) {
  const { g, time } = stage;
  const { x, y, scale: s } = seat();
  const at = (dx, dy) => [x + dx * s, y + dy * s];
  /** Fur patch with its own dash direction. */
  const patch = (dx, dy, rx, ry, turn, color, dash) => {
    ellipse(...at(dx, dy), rx * s, ry * s, turn, color);
    orient(...at(dx, dy), Math.min(rx, ry) * s, dash);
  };
  const line = (from, bend, to, width, color) => curve([...at(...from), ...at(...bend), ...at(...to)], width * s, color);
  const triangle = (a, b, c, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(...at(...a));
    g.lineTo(...at(...b));
    g.lineTo(...at(...c));
    g.fill();
  };

  const progress = cat.strike > 0 ? 1 - cat.strike / STRIKE_SECONDS : null;
  const lean = progress === null ? 0 : -4 * Math.sin(progress * Math.PI);
  const breath = Math.sin(time * 1.9) * 0.9;
  // petted: she rocks her head, bounces and wags, fading in and out
  const since = time - cat.petted;
  const joy = since < JOY_SECONDS ? Math.sin((since / JOY_SECONDS) * Math.PI) : 0;
  const rock = Math.sin(since * 8) * joy;
  const hop = Math.abs(Math.sin(since * 8)) * 4 * joy;
  const sway = Math.sin(time * 1.3) * 11 + Math.sin(since * 11) * 13 * joy;
  const twitch = time % 5.3 < 0.25 ? 4 : 0;
  const blink = time % 3.7 < 0.16;

  // stone
  ellipse(...at(2, 8), 58 * s, 17 * s, 0, 'rgba(2,16,14,.45)');
  patch(0, 2, 52, 14, 0, '#77755f', 0);
  patch(-10, -2, 30, 7, 0, '#949179', 0);

  // tail, curling up beside her
  line([20, -6], [52, -2], [42 + sway * 0.4, -34], 11, GINGER);
  line([42 + sway * 0.4, -34], [36 + sway, -50], [46 + sway, -54], 9, DARK);

  // body and legs
  patch(3, -28 - hop * 0.5, 26, 30 + breath + hop * 0.5, 0, FUR, 1.2);
  patch(16, -26, 13, 20, 0.2, GINGER, 1.2);
  patch(-5, -28, 11, 19, 0, '#fffaf0', 1.57);
  // the left front leg is the one she swipes with
  for (const leg of progress === null ? [-14, 5] : [5]) {
    patch(leg, -7, 7, 11, 0, '#fffaf0', 1.57);
    for (const toe of [-3, 3]) blob(...at(leg + toe, 1), 1.6 * s, '#b9a993');
  }

  g.save();
  g.translate(lean * s, 0);
  // ears, then the head over them
  const head = -66 - breath * 0.5 - hop;
  // the head tips from side to side around the neck
  g.translate(...at(-4, head + 18));
  g.rotate(rock * 0.22);
  g.translate(...at(-4, head + 18).map((v) => -v));
  triangle([-27, head - 7], [-22 - twitch, head - 36], [-5, head - 18], GINGER);
  triangle([19, head - 7], [15, head - 36], [-1, head - 18], DARK);
  triangle([-22, head - 13], [-20 - twitch, head - 28], [-11, head - 18], '#f2a4ae');
  triangle([14, head - 13], [13, head - 28], [5, head - 18], '#f2a4ae');
  patch(-4, head, 24, 21, 0, FUR, 0);
  patch(-16, head - 9, 10, 9, -0.5, GINGER, 0);
  patch(9, head - 10, 9, 8, 0.5, DARK, 0);
  patch(-4, head + 9, 11, 8, 0, '#fffaf0', 0);

  // face
  for (const eye of [-13, 6]) {
    if (joy > 0.25) line([eye - 5, head + 2], [eye, head - 6], [eye + 5, head + 2], 3, '#1c140f'); // happy ^ ^
    else if (blink) line([eye - 4, head], [eye, head + 3], [eye + 4, head], 3, '#1c140f');
    else {
      blob(...at(eye, head), 4.6 * s, '#1c140f');
      blob(...at(eye - 1.5, head - 1.5), 1.6 * s, '#fffaf0');
    }
  }
  triangle([-7, head + 6], [-1, head + 6], [-4, head + 10], '#e8788a');
  for (const side of [-1, 1]) {
    for (const drop of [-2, 4]) line([-4 + side * 10, head + 9], [-4 + side * 22, head + 8 + drop], [-4 + side * 31, head + 7 + drop * 2], 1.6, '#fff3d2');
  }
  g.restore();

  if (progress !== null) {
    const hit = [(cat.target.x - x) / s, (cat.target.y - y) / s];
    const paw = pawAt(progress, hit);
    const elbow = [(SHOULDER[0] + paw[0]) / 2 - 7, (SHOULDER[1] + paw[1]) / 2 + 3];
    line(SHOULDER, elbow, paw, 14, '#b9a993');
    line(SHOULDER, elbow, paw, 11, '#fffaf0');
    blob(...at(...paw), 8 * s, '#fffaf0');
    orient(...at(...paw), 8 * s, 0);
    for (const toe of [-4, 0, 4]) blob(...at(paw[0] - 5, paw[1] + toe), 1.6 * s, '#e8788a');
  }

  // water thrown up where the paw landed
  for (const splash of cat.splashes) {
    const fade = 1 - splash.age / 0.8;
    g.lineWidth = 5;
    g.strokeStyle = `rgba(215,255,240,${fade})`;
    for (const radius of [14 + splash.age * 90, 4 + splash.age * 55]) {
      g.beginPath();
      g.arc(splash.x, splash.y, radius, 0, TAU);
      g.stroke();
    }
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.3;
      const far = (20 + (i % 3) * 16) * Math.min(1, splash.age * 3) * s;
      const height = Math.sin(Math.min(1, splash.age / 0.6) * Math.PI) * (18 + (i % 4) * 9);
      blob(splash.x + Math.cos(a) * far, splash.y + Math.sin(a) * far * 0.6 - height, (2 + (i % 3)) * fade + 1, `rgba(225,250,255,${fade})`);
    }
  }

  // hearts for being petted, one block per dot of the pond
  for (const heart of cat.hearts) {
    if (heart.age < 0) continue;
    const t = heart.age / HEART_SECONDS;
    const left = heart.x + Math.sin(heart.age * 5) * 5 - 2.5 * CELL;
    const top = heart.y - t * 55 * s;
    g.fillStyle = `rgba(255,105,135,${Math.min(1, (1 - t) * 2)})`;
    HEART.forEach((row, j) => [...row].forEach((on, i) => {
      if (on === '1') g.fillRect(left + i * CELL, top + j * CELL, CELL, CELL);
    }));
  }
}
