/** A frog that now and then swims through the pond, from off screen to off screen. */
import { stage, blob, ellipse, curve, orient } from './stage.js';
import { WIDE } from '../config.js';

const SPEED = 85; // pixels per second on average
const KICK = 7; // how fast the legs pump
const MARGIN = 70; // far enough outside to be out of sight
const random = (a, b) => a + Math.random() * (b - a);

/** A random point just outside one of the four edges. */
function outside(side) {
  const { width: W, height: H } = stage;
  const x = random(0.1, 0.9) * W;
  const y = random(0.15, 0.9) * H;
  return [{ x, y: -MARGIN }, { x: W + MARGIN, y }, { x, y: H + MARGIN }, { x: -MARGIN, y }][side];
}

function newTrip() {
  const side = Math.floor(random(0, 4));
  const from = outside(side);
  const to = outside((side + 1 + Math.floor(random(0, 3))) % 4); // never the same edge
  const via = { x: random(0.25, 0.75) * stage.width, y: random(0.3, 0.75) * stage.height };
  const length = Math.hypot(via.x - from.x, via.y - from.y) + Math.hypot(to.x - via.x, to.y - via.y);
  return { from, via, to, age: 0, duration: length / SPEED };
}

export const createFrog = () => ({ trip: null, wait: random(4, 8) });

export function moveFrog(frog, dt) {
  if (frog.trip) {
    frog.trip.age += dt;
    if (frog.trip.age < frog.trip.duration) return;
    frog.trip = null;
    frog.wait = random(14, 32); // seconds until the next visit
    return;
  }
  frog.wait -= dt;
  if (frog.wait <= 0) frog.trip = newTrip();
}

export function drawFrog({ trip }) {
  if (!trip) return;
  const { from, via, to, age, duration } = trip;
  // it surges with every kick and glides in between
  const u = Math.max(0, Math.min(1, (age + (Math.sin(age * KICK) * 0.6) / KICK) / duration));
  const at = (k) => (1 - u) ** 2 * from[k] + 2 * (1 - u) * u * via[k] + u ** 2 * to[k];
  const along = (k) => 2 * (1 - u) * (via[k] - from[k]) + 2 * u * (to[k] - via[k]);
  const x = at('x');
  const y = at('y');
  const heading = Math.atan2(along('y'), along('x'));
  const size = stage.width >= WIDE ? 1.8 : 1.35;
  const stretch = (1 - Math.cos(age * KICK)) / 2; // 0 legs drawn up, 1 pushed back

  /** Turns "forward, sideways" of the frog into a point in the pond. */
  const point = (f, s) => [
    x + (Math.cos(heading) * f - Math.sin(heading) * s) * size,
    y + (Math.sin(heading) * f + Math.cos(heading) * s) * size,
  ];
  const limb = (a, b, c, width) => curve([...point(...a), ...point(...b), ...point(...c)], width * size, '#86b83e');

  blob(x + 10, y + 16, 15 * size, 'rgba(2,16,14,.3)');
  for (const side of [-1, 1]) {
    const knee = [-16 - stretch * 10, side * (33 - stretch * 17)];
    const foot = [-28 - stretch * 30, side * (17 - stretch * 5)];
    limb([-10, side * 9], knee, foot, 9);
    for (const toe of [-7, 0, 7]) limb(foot, foot, [foot[0] - 11, foot[1] + toe * 1.3], 4);
    limb([8, side * 10], [8 - stretch * 8, side * 28], [23 - stretch * 18, side * 25], 7);
  }
  const [bx, by] = point(-3, 0);
  ellipse(bx, by, 18 * size, 13 * size, heading, '#9ccf45');
  orient(bx, by, 17 * size, heading);
  const [hx, hy] = point(13, 0);
  ellipse(hx, hy, 11 * size, 11 * size, heading, '#aede52');
  orient(hx, hy, 11 * size, heading);
  for (const [f, s, r] of [[-9, -5, 4], [-2, 6, 3.5], [-13, 3, 3]]) blob(...point(f, s), r * size, '#4f7f2c');
  for (const side of [-1, 1]) {
    blob(...point(16, side * 9), 6 * size, '#f2e38a');
    blob(...point(18, side * 9), 3 * size, '#14100c');
  }
}
