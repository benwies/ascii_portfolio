/**
 * The dragonfly. Left alone it hovers in its corner. Poked, it darts about in
 * short random bursts and then drifts back. Its flight is stored as an offset
 * from the hovering spot, with a speed, so it never jumps or stops dead.
 */
import { TAU } from '../config.js';
import { stage, ellipse, curve } from './stage.js';

const STEP = 1 / 120; // small steps, so the flight is the same at any frame rate
const MAX_SPEED = 720;
const random = (a, b) => a + Math.random() * (b - a);
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

export const createFly = () => ({ x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0, angle: 0, panic: 0, dart: 0 });

/** The hovering spot, which itself sways a little. */
function home() {
  const { width, height, time } = stage;
  return { x: width * 0.78 + Math.sin(time * 0.7) * 46, y: height * 0.22 + Math.sin(time * 1.3) * 24 };
}

/** Picks where to dash next. */
function nextDart(fly, away) {
  const { width, height } = stage;
  const at = home();
  const x = at.x + fly.ox;
  const y = at.y + fly.oy;
  // any direction, leaning back into the pond when it is close to an edge
  let angle = away ?? random(0, TAU);
  const far = random(90, Math.min(300, width * 0.6));
  if (x + Math.cos(angle) * far < 30 || x + Math.cos(angle) * far > width - 30) angle = Math.PI - angle;
  if (y + Math.sin(angle) * far < 40 || y + Math.sin(angle) * far > height - 90) angle = -angle;
  fly.tx = clamp(x + Math.cos(angle) * far, 30, width - 30) - at.x;
  fly.ty = clamp(y + Math.sin(angle) * far, 40, height - 90) - at.y;
  fly.dart = random(0.2, 0.42);
}

export function pokeFly(fly, fromX, fromY) {
  if (fly.panic) return;
  fly.panic = random(2.2, 3.8);
  nextDart(fly, Math.atan2(fly.y - fromY, fly.x - fromX) + random(-0.6, 0.6)); // first away from the finger
}

export function moveFly(fly, dt) {
  for (let left = dt; left > 0; left -= STEP) {
    const step = Math.min(STEP, left);
    let pull = 4.5; // gently back home
    let drag = 4.3;
    if (fly.panic) {
      fly.panic = Math.max(0, fly.panic - step);
      fly.dart -= step;
      // turn off again before it gets there, so it never slows to a halt
      const near = Math.hypot(fly.tx - fly.ox, fly.ty - fly.oy) < 70;
      if ((fly.dart <= 0 || near) && fly.panic > 0.3) nextDart(fly);
      pull = 46;
      drag = 10.5;
    }
    fly.vx += (((fly.panic ? fly.tx : 0) - fly.ox) * pull - fly.vx * drag) * step;
    fly.vy += (((fly.panic ? fly.ty : 0) - fly.oy) * pull - fly.vy * drag) * step;
    const speed = Math.hypot(fly.vx, fly.vy);
    if (speed > MAX_SPEED) {
      fly.vx *= MAX_SPEED / speed;
      fly.vy *= MAX_SPEED / speed;
    }
    fly.ox += fly.vx * step;
    fly.oy += fly.vy * step;
    // it looks where it flies, and levels out again when it slows down
    const wanted = speed > 45 ? Math.atan2(fly.vy, fly.vx) : 0;
    fly.angle += Math.atan2(Math.sin(wanted - fly.angle), Math.cos(wanted - fly.angle)) * Math.min(1, 12 * step);
  }
  const at = home();
  fly.x = at.x + fly.ox;
  fly.y = at.y + fly.oy;
}

export function drawFly(fly) {
  const { g, time } = stage;
  const beat = Math.sin(time * (fly.panic ? 44 : 30)) * 2;
  g.save();
  g.translate(fly.x, fly.y);
  g.rotate(fly.angle);
  curve([-14, 0, 0, 0, 14, 0], 5, '#8fd6ff');
  for (const side of [-1, 1]) {
    for (const o of [0, 8]) ellipse(o, side * (8 + beat), 4, 10, side * 0.4, 'rgba(220,245,255,.65)');
  }
  g.restore();
}
