import { TAU, WIDE } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';

const SKINS = [
  ['#f08a3c', '#fff1dc'],
  ['#f4ead8', '#d94a2b'],
  ['#e9b840', '#fbeaa8'],
  ['#d9562f', '#2a2320'],
];
// wide screens have more water: a few more fish, slightly bigger
const MORE_SKINS = [SKINS[1], SKINS[0], SKINS[2]];
const SEGMENT = 9;
export const SCARED_SECONDS = 2;
// poke one fish again and again and it gets cross: faster, and gone for longer
const ANGRY_SECONDS = 5;
const POKES_UNTIL_ANGRY = 4;
const CHASED_SECONDS = 3; // after a swipe of the cat's paw
const POKE_MEMORY = 10; // seconds after which a fish forgets the last poke
const random = (a, b) => a + Math.random() * (b - a);

export function createFish(width, height) {
  const wide = width >= WIDE;
  return (wide ? [...SKINS, ...MORE_SKINS] : SKINS).map((skin, i) => {
    const x = random(0.2, 0.8) * width;
    const y = random(0.2, 0.8) * height;
    const heading = random(0, TAU);
    return {
      skin,
      heading,
      scared: 0, // seconds left of fleeing
      flight: SCARED_SECONDS, // how long the current flight lasts
      angry: false,
      pokes: 0,
      pokedAt: 0,
      speed: random(26, 38),
      phase: random(0, 9),
      size: (i === 3 ? 13 : i > 3 ? 12 : 16) * (wide ? 1.15 : 1),
      body: Array.from({ length: 11 }, (_, k) => ({
        x: x - Math.cos(heading) * k * SEGMENT,
        y: y - Math.sin(heading) * k * SEGMENT,
      })),
    };
  });
}

/** Is the point on this fish? Generous, so a finger can hit it. */
export function touches(fish, x, y) {
  return fish.body.some((part) => Math.hypot(part.x - x, part.y - y) < fish.size + 12);
}

/** Turns the fish away from the point and lets it dart off. */
export function startle(fish, x, y) {
  const head = fish.body[0];
  fish.heading = Math.atan2(head.y - y, head.x - x);
  fish.chased = false;
  if (!fish.angry) {
    fish.pokes = stage.time - fish.pokedAt < POKE_MEMORY ? fish.pokes + 1 : 1;
    fish.pokedAt = stage.time;
    fish.angry = fish.pokes >= POKES_UNTIL_ANGRY;
  }
  fish.flight = fish.angry ? ANGRY_SECONDS : SCARED_SECONDS;
  fish.scared = fish.flight;
}

/** A long, fast dash away from the point, without making the fish any crosser. */
export function flee(fish, x, y) {
  const head = fish.body[0];
  fish.heading = Math.atan2(head.y - y, head.x - x);
  fish.angry = false;
  fish.chased = true;
  fish.flight = CHASED_SECONDS;
  fish.scared = fish.flight;
}

/** Moves a fish. It heads for the nearest food, otherwise it wanders. */
export function swim(fish, dt, food, onEat) {
  const { width, height, time } = stage;
  const head = fish.body[0];
  let target = null;
  let best = Infinity;
  for (const piece of food) {
    const distance = Math.hypot(piece.x - head.x, piece.y - head.y);
    if (distance < best) [best, target] = [distance, piece];
  }

  let turn = Math.sin(time * 0.6 + fish.phase) * 0.6;
  // a fleeing fish is fast, so it has to turn away from the edge earlier and harder
  const margin = fish.scared ? 70 : 0;
  const nearEdge = head.x < 50 + margin || head.x > width - 50 - margin || head.y < 60 + margin || head.y > height - 60 - margin;
  // a visit under the ice leads past the usual margin along the edges
  const visit = fish.scared ? null : fish.visit;
  const goal = target || visit || (nearEdge ? { x: width / 2, y: height / 2 } : null);
  if (goal) {
    const wanted = Math.atan2(goal.y - head.y, goal.x - head.x) - fish.heading;
    turn = Math.atan2(Math.sin(wanted), Math.cos(wanted)) * (target ? 3 : fish.scared ? 5 : visit ? 1.6 : 1.2);
  }
  fish.heading += turn * dt;

  fish.scared = Math.max(0, fish.scared - dt);
  if (!fish.scared && fish.angry) Object.assign(fish, { angry: false, pokes: 0 });
  if (!fish.scared) fish.chased = false;
  // a startled fish starts very fast and calms down again, an angry one keeps it up
  const left = fish.scared / fish.flight;
  let boost = 1 + 7 * left ** 2;
  if (fish.angry) boost = 4.5 + 7 * left;
  else if (fish.chased) boost = 1 + 9 * left ** 1.3;
  const speed = fish.speed * (fish.scared ? boost : target ? 2.1 : visit ? 1.6 : 1);
  head.x += Math.cos(fish.heading) * speed * dt;
  head.y += Math.sin(fish.heading) * speed * dt;
  if (target && best < 12) onEat(target, head);

  for (let k = 1; k < fish.body.length; k++) {
    const front = fish.body[k - 1];
    const part = fish.body[k];
    const angle = Math.atan2(part.y - front.y, part.x - front.x);
    part.x = front.x + Math.cos(angle) * SEGMENT;
    part.y = front.y + Math.sin(angle) * SEGMENT;
  }
}

export function drawFish(fish) {
  const { time } = stage;
  const { body, skin, size, phase } = fish;
  const last = body.length - 1;

  // spine with the swimming wave applied
  const spine = body.map((point, k) => {
    const front = body[Math.max(0, k - 1)];
    const rear = body[Math.min(last, k + 1)];
    const angle = Math.atan2(front.y - rear.y, front.x - rear.x);
    const wave = Math.sin(time * 5 + phase - k * 0.55) * k * 0.7;
    return { x: point.x - Math.sin(angle) * wave, y: point.y + Math.cos(angle) * wave, angle };
  });

  // shadow
  for (let k = 0; k <= last; k += 2) blob(spine[k].x + 16, spine[k].y + 26, size * (0.75 - k * 0.04), 'rgba(2,16,14,.22)');

  // tail fin
  const tail = spine[last];
  const sway = Math.sin(time * 5 + phase - 7) * 0.3;
  for (const o of [-0.75, -0.4, 0, 0.4, 0.75]) {
    const a = tail.angle + Math.PI + o + sway;
    const length = size * (2.2 + Math.abs(o));
    curve([tail.x, tail.y,
      tail.x + Math.cos(a - o * 0.4) * length * 0.6, tail.y + Math.sin(a - o * 0.4) * length * 0.6,
      tail.x + Math.cos(a) * length, tail.y + Math.sin(a) * length], 5, `${skin[0]}b0`);
  }

  // side fins
  for (const [k, scale] of [[3, 1.15], [6, 0.65]]) {
    for (const side of [-1, 1]) {
      const p = spine[k];
      const a = p.angle + side * (2.1 + Math.sin(time * 3 + phase) * 0.18);
      ellipse(p.x + Math.cos(a) * size * 1.15, p.y + Math.sin(a) * size * 1.15, size * scale * 0.85, size * scale * 0.36, a, `${skin[1]}99`);
    }
  }

  // body, patches, back line
  const widths = [0.66, 0.9, 1.02, 1.05, 1, 0.9, 0.78, 0.65, 0.52, 0.4, 0.3];
  for (let k = last; k >= 0; k--) {
    const r = size * widths[k];
    const p = spine[k];
    blob(p.x, p.y, r, skin[0]);
    orient(p.x, p.y, r + 2, p.angle);
  }
  for (const [k, offset, scale] of [[1, 0.2, 0.6], [3, -0.35, 0.75], [4, 0.3, 0.55], [6, 0, 0.5], [8, 0.2, 0.3]]) {
    const p = spine[k];
    ellipse(p.x - Math.sin(p.angle) * offset * size, p.y + Math.cos(p.angle) * offset * size, size * scale, size * scale * 0.72, p.angle + offset, skin[1]);
  }
  for (let k = 2; k < 8; k++) {
    curve([spine[k].x, spine[k].y, spine[k].x, spine[k].y, spine[k + 1].x, spine[k + 1].y], 3, 'rgba(255,250,225,.45)');
  }

  // eyes and barbels
  const head = spine[0];
  for (const side of [-1, 1]) {
    blob(head.x + Math.cos(head.angle + side * 1.1) * size * 0.55, head.y + Math.sin(head.angle + side * 1.1) * size * 0.55, 3, '#14100c');
    const a = head.angle + side * 0.55;
    curve([head.x + Math.cos(a) * size * 0.6, head.y + Math.sin(a) * size * 0.6,
      head.x + Math.cos(a) * size * 1.3, head.y + Math.sin(a) * size * 1.3,
      head.x + Math.cos(a + side * 0.6) * size * 1.5, head.y + Math.sin(a + side * 0.6) * size * 1.5], 3, skin[0]);
  }
}
