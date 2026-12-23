/**
 * The willow strands on wide screens. Each one is a short chain that hangs from
 * its branch and can be brushed aside with the mouse. At rest it looks exactly
 * like the painted layer, so it is only drawn piece by piece while it moves.
 */
import { TAU } from '../config.js';
import { stage, orient } from './stage.js';

const SEGMENT = 18; // rough distance between two points of a chain
const REACH = 34; // how far around the cursor a strand is caught
export const STRAND_STEP = 1 / 60;

/** Repeatable "random" number, so the pond looks the same after a resize. */
export const random = (n) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

export function makeStrand(x, y, length, drift, seed) {
  const count = Math.max(3, Math.ceil(length / SEGMENT));
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count;
    const rx = x + drift * u * u;
    const ry = y + length * u;
    return { rx, ry, x: rx, y: ry, ox: rx, oy: ry };
  });
  return { x, y, length, drift, seed, points, moving: false };
}

/** Where the chain has carried the spot `u` (0 top, 1 tip) and how far it turned. */
function offset(strand, u) {
  const { points } = strand;
  const at = u * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(at));
  const t = at - i;
  const a = points[i];
  const b = points[i + 1];
  return [
    (a.x - a.rx) * (1 - t) + (b.x - b.rx) * t,
    (a.y - a.ry) * (1 - t) + (b.y - b.ry) * t,
    Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(b.ry - a.ry, b.rx - a.rx),
  ];
}

/**
 * Stems with their pairs of narrow leaves. `lean` is the same shear the wind gives
 * the layer. Everything of one colour goes into one path, which is much cheaper.
 */
export function drawStrands(strands, lean) {
  const { g } = stage;
  const paths = new Map();
  const path = (color) => paths.get(color) ?? paths.set(color, new Path2D()).get(color);
  const stems = new Map([['#66782f', new Path2D()], ['#8f9c3c', new Path2D()]]);
  for (const strand of strands) {
    const { x, y, length, drift, seed } = strand;
    const shade = random(seed + 0.1) > 0.55;
    const stem = stems.get(shade ? '#66782f' : '#8f9c3c');
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const [dx, dy] = offset(strand, u);
      const sx = (1 - u) ** 2 * x + 2 * (1 - u) * u * (x - 6) + u * u * (x + drift) + dx;
      const sy = (1 - u) ** 2 * y + 2 * (1 - u) * u * (y + length * 0.55) + u * u * (y + length) + dy;
      if (i) stem.lineTo(sx, sy);
      else stem.moveTo(sx, sy);
    }
    for (let d = 8 + random(seed) * 9; d < length; d += 12) {
      const u = d / length;
      const [dx, dy, turn] = offset(strand, u);
      const px = x + drift * u * u + dx;
      const py = y + d + dy;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      for (const side of [-1, 1]) {
        const tilt = 1.57 - side * 0.6 + turn;
        let color = shade ? '#8b9a3a' : random(seed + d + side) > 0.72 ? '#eedb72' : '#bfba4e';
        if (stage.winter) color = shade ? '#86a39a' : random(seed + d + side) > 0.72 ? '#eef7fa' : '#b4cac4';
        const size = 7.5 - u * 2.5;
        const lx = px + side * (4.5 * cos - 3 * sin);
        const ly = py + side * (4.5 * sin + 3 * cos);
        const leaf = path(color);
        leaf.moveTo(lx + size * Math.cos(tilt), ly + size * Math.sin(tilt));
        leaf.ellipse(lx, ly, size, size * 0.34, tilt, 0, TAU);
        orient(lx + lean * ly, ly - side * 3, 5, tilt);
      }
    }
  }
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  for (const [color, stem] of stems) {
    g.strokeStyle = color;
    g.stroke(stem);
  }
  for (const [color, leaves] of paths) {
    g.fillStyle = color;
    g.fill(leaves);
  }
}

/** It slips past the hand long before it gets anywhere near level. */
function hold(strand, i) {
  const p = strand.points[i];
  const most = ((strand.length * i) / (strand.points.length - 1)) * 0.45;
  const out = Math.hypot(p.x - p.rx, p.y - p.ry);
  if (out <= most) return;
  p.x = p.rx + ((p.x - p.rx) * most) / out;
  p.y = p.ry + ((p.y - p.ry) * most) / out;
}

/** The cursor moved from a to b while held: drag along whatever it passes. */
export function brushStrand(strand, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const moved = Math.hypot(dx, dy);
  if (!moved) return;
  const give = 0.45 * Math.min(1, 26 / moved); // a very fast swipe must not fling it away
  // where along the strand the hand is closest
  let [at, near] = [0, REACH];
  for (let i = 1; i < strand.points.length; i++) {
    const p = strand.points[i];
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (moved * moved)));
    const far = Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t);
    if (far < near) [at, near] = [i, far];
  }
  if (!at) return;
  const grip = 1 - near / REACH;
  // the whole strand gives way: more and more from the branch down to the hand, fully below it
  for (let i = 1; i < strand.points.length; i++) {
    const p = strand.points[i];
    const share = Math.min(1, i / at);
    p.x += dx * give * grip * share;
    p.y += dy * give * grip * share;
    hold(strand, i);
  }
  strand.moving = true;
}

/** Advances one moving strand: it swings back like a pendulum and calms down. */
export function swingStrand(strand, steps) {
  if (!strand.moving) return;
  const { points, length } = strand;
  const pull = Math.max(0.004, Math.min(0.012, 0.8 / length)); // long strands swing slower
  const segment = length / (points.length - 1);
  for (let n = 0; n < steps; n++) {
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      const vx = (p.x - p.ox) * 0.965;
      const vy = (p.y - p.oy) * 0.965;
      p.ox = p.x;
      p.oy = p.y;
      p.x += vx + (p.rx - p.x) * pull;
      p.y += vy + (p.ry - p.y) * pull;
      hold(strand, i);
    }
    // top down, so every piece stays as long as it was
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const p = points[i];
      const far = Math.hypot(p.x - a.x, p.y - a.y) || 1;
      const want = Math.hypot(p.rx - a.rx, p.ry - a.ry) || segment;
      p.x = a.x + ((p.x - a.x) * want) / far;
      p.y = a.y + ((p.y - a.y) * want) / far;
    }
  }
  if (points.some((p) => Math.abs(p.x - p.rx) + Math.abs(p.y - p.ry) > 0.8 || Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy) > 0.08)) return;
  strand.moving = false;
  for (const p of points) Object.assign(p, { x: p.rx, y: p.ry, ox: p.rx, oy: p.ry });
}
