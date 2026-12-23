/** A cat on a stone in the bottom right corner that swipes at fish. */
import { TAU, WIDE } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';

const STRIKE_SECONDS = 0.55;
const REST_SECONDS = 2.5; // pause between two swipes
const FUR = '#f4e8d0';
const GINGER = '#e58d3e';
const DARK = '#4b3a30';

export const createCat = () => ({ strike: 0, rest: 1, target: null, splashes: [] });

/** Where she sits. Everything of the cat is measured from this point. */
function seat() {
  const scale = stage.width >= WIDE ? 1.6 : 1.05;
  return { x: stage.width - 62 * scale, y: stage.height - 24 * scale, scale };
}

/**
 * Lets time pass. When a fish comes within reach she strikes, and `onHit`
 * is told which fish got splashed and where.
 */
export function moveCat(cat, dt, fish, onHit) {
  cat.splashes.forEach((splash) => { splash.age += dt; });
  cat.splashes = cat.splashes.filter((splash) => splash.age < 0.8);

  if (cat.strike > 0) {
    const before = cat.strike;
    cat.strike = Math.max(0, cat.strike - dt);
    // the paw lands halfway through the swipe
    const lands = STRIKE_SECONDS / 2;
    if (before > lands && cat.strike <= lands) {
      cat.splashes.push({ ...cat.target, age: 0 });
      onHit(cat.prey, cat.target);
    }
    return;
  }
  cat.rest = Math.max(0, cat.rest - dt);
  if (cat.rest) return;

  const { x, y, scale } = seat();
  const reach = 135 * scale;
  const prey = fish.find((one) => !one.scared && Math.hypot(one.body[1].x - x, one.body[1].y - (y - 30 * scale)) < reach);
  if (!prey) return;
  cat.prey = prey;
  cat.target = { x: prey.body[1].x, y: prey.body[1].y };
  cat.strike = STRIKE_SECONDS;
  cat.rest = REST_SECONDS;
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

  const breath = Math.sin(time * 1.9) * 0.9;
  const sway = Math.sin(time * 1.3) * 11;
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
  patch(3, -28, 26, 30 + breath, 0, FUR, 1.2);
  patch(16, -26, 13, 20, 0.2, GINGER, 1.2);
  patch(-5, -28, 11, 19, 0, '#fffaf0', 1.57);
  for (const leg of [-14, 5]) patch(leg, -7, 7, 11, 0, '#fffaf0', 1.57);
  for (const toe of [-17, -11, 2, 8]) blob(...at(toe, 1), 1.6 * s, '#b9a993');

  // ears, then the head over them
  const head = -66 - breath * 0.5;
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
    if (blink) line([eye - 4, head], [eye, head + 3], [eye + 4, head], 3, '#1c140f');
    else {
      blob(...at(eye, head), 4.6 * s, '#1c140f');
      blob(...at(eye - 1.5, head - 1.5), 1.6 * s, '#fffaf0');
    }
  }
  triangle([-7, head + 6], [-1, head + 6], [-4, head + 10], '#e8788a');
  for (const side of [-1, 1]) {
    for (const drop of [-2, 4]) line([-4 + side * 10, head + 9], [-4 + side * 22, head + 8 + drop], [-4 + side * 31, head + 7 + drop * 2], 1.6, '#fff3d2');
  }

  if (cat.strike > 0) {
    const reach = Math.sin((1 - cat.strike / STRIKE_SECONDS) * Math.PI);
    const [sx, sy] = at(-16, -36);
    const px = sx + (cat.target.x - sx) * reach;
    const py = sy + (cat.target.y - sy) * reach;
    curve([sx, sy, (sx + px) / 2, Math.min(sy, py) - 40 * s * reach, px, py], 13 * s, FUR);
    blob(px, py, 10 * s, '#fffaf0');
    orient(px, py, 10 * s, 0);
    for (const toe of [-6, 0, 6]) blob(px - 8 * s, py + toe * s, 2.4 * s, '#e8788a');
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
}
