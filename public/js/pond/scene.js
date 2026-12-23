/** Composes one picture of the pond: water, fish, plants and insects. */
import { CELL, TAU, WIDE } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';
import { drawFish } from './fish.js';
import { drawCat, drawCatSigns } from './cat.js';
import { drawFly } from './dragonfly.js';
import { paintIce, paintNight, paintSheet, hasIce, drawFireflies, drawShootingStar } from './season-art.js';
import { lilyPad, lotus, willow } from './plants.js';
import { paintBed, buildScenery, drawScenery, makeLayer, stamp } from './scenery.js';

const backdrop = document.createElement('canvas');
let leaves = null; // all lily pads, painted once while none is pressed
let ice = null; // the frozen corner in winter, painted once
const CALL_EVERY = 3.2; // seconds between two rings
const CALL_SECONDS = 2.2;
const DEEP_FISH = [
  { speed: 0.14, phase: 0, radius: 0.3, y: 0.4 },
  { speed: -0.11, phase: 2, radius: 0.34, y: 0.68 },
  { speed: 0.09, phase: 4, radius: 0.22, y: 0.85 },
];

/** The static water is painted once per size. */
export function paintBackdrop() {
  const { width: W, height: H, cols, rows } = stage;
  backdrop.width = cols;
  backdrop.height = rows;
  const b = backdrop.getContext('2d', { willReadFrequently: true });
  leaves = null;
  ice = null;
  b.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);

  const water = b.createLinearGradient(0, 0, W * 0.4, H);
  water.addColorStop(0, '#64622f');
  water.addColorStop(0.22, '#39603f');
  water.addColorStop(0.55, '#22524a');
  water.addColorStop(1, '#102c31');
  b.fillStyle = water;
  b.fillRect(0, 0, cols * CELL, rows * CELL);

  const spot = (x, y, r, color) => {
    const fill = b.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, color);
    fill.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    b.fillStyle = fill;
    b.fillRect(x - r, y - r, r * 2, r * 2);
  };
  spot(W * 0.85, H * 0.05, W, 'rgba(236,180,90,.55)');
  spot(W * 0.15, H * 0.2, W * 0.6, 'rgba(170,200,110,.35)');
  for (let i = 0; i < 46; i++) {
    spot(W * ((i * 0.754) % 1), H * ((i * 0.569) % 1), 14 + ((i * 13) % 46), i % 3 ? 'rgba(4,24,22,.38)' : 'rgba(96,170,128,.22)');
  }
  for (let i = 0; i < 60; i++) {
    b.fillStyle = 'rgba(150,130,70,.2)';
    b.beginPath();
    b.ellipse(W * ((i * 0.437) % 1), H * (0.55 + ((i * 0.271) % 1) * 0.45), 3 + (i % 4), 11 + (i % 9), ((i % 5) - 2) * 0.25, 0, TAU);
    b.fill();
  }

  if (stage.winter) paintIce(b);

  if (W >= WIDE) {
    paintBed(b);
    buildScenery();
  }
}

function paintLeaves(pads) {
  const { width: W, height: H } = stage;
  const R = pads[0].r;
  lilyPad(W, H * 0.27, R * 0.8, 2.6, true);
  lilyPad(W * -0.02, H * 0.47, R * 0.9, 0.2, true);
  lilyPad(W * 0.98, H * 0.9, R, 3.6, true);
  lilyPad(W * 0.8, H * 0.95, R * 0.55, 4.4, true);
  lilyPad(W * 0.05, H * 0.94, R * 0.6, 5.2, true);
  pads.forEach((pad, i) => lilyPad(pad.x, pad.y, pad.r, i % 2 ? 0.55 : 2, false, pad.pressed));
}

/** One lily pad after the other sends a quiet ring over the water, to catch the eye. */
function drawCall(pads) {
  const { g, time } = stage;
  const age = time % CALL_EVERY;
  if (!time || age >= CALL_SECONDS) return;
  const pad = pads[Math.floor(time / CALL_EVERY) % pads.length];
  const u = age / CALL_SECONDS;
  g.lineWidth = 5;
  g.strokeStyle = `rgba(215,255,225,${0.65 * (1 - u) * Math.min(1, u * 5)})`;
  g.beginPath();
  g.arc(pad.x, pad.y, pad.r * (1.05 + u * 0.55), 0, TAU);
  g.stroke();
}

export function drawScene({ fish, pads, rings, food, fly, cat }) {
  const { g, width: W, height: H, cols, rows, time } = stage;
  g.drawImage(backdrop, 0, 0, cols * CELL, rows * CELL);

  // light on the water
  for (let i = 0; i < 14; i++) {
    const x = W * ((i * 0.37) % 1) + Math.sin(time * 0.35 + i) * 26;
    const y = H * ((i * 0.61) % 1) + Math.cos(time * 0.28 + i * 2) * 20;
    curve([x - 34, y, x, y + Math.sin(time * 0.9 + i) * 16, x + 34, y + 4], 4, 'rgba(140,225,185,.17)');
  }

  // shadows of fish further down
  for (const deep of DEEP_FISH) {
    const a = time * deep.speed + deep.phase;
    const x = W * 0.5 + Math.cos(a) * W * deep.radius;
    const y = H * deep.y + Math.sin(a) * H * 0.12;
    const heading = a + (deep.speed > 0 ? 1.57 : -1.57);
    ellipse(x, y, 30, 10, heading, 'rgba(150,170,110,.3)');
    ellipse(x - Math.cos(heading) * 34, y - Math.sin(heading) * 34, 13, 5, heading + Math.sin(time * 4) * 0.4, 'rgba(150,170,110,.24)');
    orient(x, y, 30, heading);
  }

  fish.forEach(drawFish);

  // light travelling from pad to pad, by day
  for (let i = 1; i < pads.length && !stage.night; i++) {
    const p = pads[i - 1];
    const q = pads[i];
    for (let k = 0; k < 2; k++) {
      const u = (time * 0.16 + k / 2) % 1;
      blob(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, 3.5, 'rgba(255,224,150,.85)');
    }
  }

  g.lineWidth = 4;
  for (const ring of rings) {
    for (const inset of [0, 14]) {
      g.strokeStyle = `rgba(200,250,225,${Math.max(0, 0.75 - ring.age * 0.42)})`;
      g.beginPath();
      g.arc(ring.x, ring.y, Math.max(2, 8 + ring.age * 60 - inset), 0, TAU);
      g.stroke();
    }
  }
  for (const piece of food) blob(piece.x, piece.y, 5, '#ffcf6b');

  drawCall(pads); // under the leaves, so the ring spreads out from beneath one

  const R = pads[0].r;
  if (pads.some((pad) => pad.pressed)) paintLeaves(pads);
  else {
    if (leaves?.pads !== pads) leaves = { pads, ...makeLayer(() => paintLeaves(pads)) };
    stamp(leaves, 0);
  }
  lotus(W * 0.9, H * 0.34, R * 0.55, '#d8687f', '#f2a4ae');
  lotus(W * 0.08, H * 0.7, R * 0.5, '#d8687f', '#f2a4ae');
  lotus(W * 0.93, H * 0.58, R * 0.36, '#e9d9c4', '#fff4e2');

  // duckweed and glints
  for (let i = 0; i < 34; i++) blob(W * ((i * 0.618) % 1) + Math.sin(time * 0.6 + i) * 4, H * ((i * 0.377 + 0.05) % 1), 2.6 + (i % 3), 'rgba(150,196,90,.75)');
  for (let i = 0; i < 22; i++) {
    const glow = Math.sin(time * 2.2 + i * 4.7);
    if (glow > 0.6) blob(W * ((i * 0.713) % 1), H * ((i * 0.291) % 1), 3.5, `rgba(255,240,180,${(glow - 0.6) * 2})`);
  }

  if (W >= WIDE) drawScenery();
  else willow();
  if (stage.winter && hasIce()) stamp((ice ||= makeLayer(paintSheet)), 0); // over fish and weeds
  drawCat(cat);

  drawFly(fly);
  if (stage.night) {
    paintNight();
    drawFireflies(pads); // after the darkening, so they shine
    drawShootingStar();
  }
  drawCatSigns(cat);
}
