/** The page for wrong addresses: the cat sleeps on, the water keeps moving. */
import { CELL, TAU } from './config.js';
import { createDotCanvas } from './pond/dots.js';
import { stage, resizeStage, blob, ellipse } from './pond/stage.js';
import { createCat, drawCat, snoreSpot } from './pond/cat.js';

const FRAME_MS = 60;
const RING_SECONDS = 6;

const canvas = document.getElementById('c');
const zzz = document.querySelector('.zzz');
const output = createDotCanvas(canvas);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cat = createCat();

stage.night = true; // she only curls up at night
stage.winter = [11, 0, 1].includes(new Date().getMonth()); // hat from December to February

function layout() {
  const width = innerWidth || 390;
  const height = innerHeight || 700;
  resizeStage(width, height);
  output.resize(stage.cols, stage.rows, Math.round(CELL * Math.min(devicePixelRatio || 1, width > 700 ? 1.2 : 1.6)));
  cat.at = { x: width / 2, y: height * 0.66, scale: Math.min(width / 135, height / 230, 3.2) };
  const spot = snoreSpot(cat);
  zzz.hidden = false;
  Object.assign(zzz.style, { left: `${spot.x}px`, top: `${spot.y}px` });
}

function pad(x, y, r, turn) {
  const { g } = stage;
  g.fillStyle = '#2f5a37';
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, r, turn, turn + TAU * 0.9);
  g.fill();
  blob(x - r * 0.25, y - r * 0.25, r * 0.45, 'rgba(150,190,100,.22)');
}

function draw() {
  const { g, angles, cols, rows, width, height, time } = stage;
  // the same slow wave as on the pond
  for (let j = 0, k = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++, k++) angles[k] = Math.sin(i * 0.18 + time) * 0.35 * Math.cos(j * 0.13 + time * 0.7);
  }
  g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
  const water = g.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, '#0e2733');
  water.addColorStop(1, '#071a1c');
  g.fillStyle = water;
  g.fillRect(0, 0, cols * CELL, rows * CELL);

  const { x, y, scale } = cat.at;
  pad(width * 0.1, height * 0.46, 46, 0.6);
  pad(width * 0.92, height * 0.84, 58, 3.6);
  pad(width * 0.16, height * 0.93, 34, 5);
  // rings leave the stone at the pace of her breathing
  g.lineWidth = 4;
  for (const offset of [0, 0.5]) {
    const t = (time / RING_SECONDS + offset) % 1;
    g.strokeStyle = `rgba(190,230,235,${0.28 * (1 - t)})`;
    g.beginPath();
    g.ellipse(x, y + 4 * scale, (54 + t * 60) * scale, (17 + t * 24) * scale, 0, 0, TAU);
    g.stroke();
  }
  ellipse(x, y + 12 * scale, 50 * scale, 12 * scale, 0, 'rgba(2,14,16,.35)');
  drawCat(cat);
  output.draw(g, (i, j, k) => angles[k]);
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < FRAME_MS) return;
  stage.time += Math.min(0.1, (now - last) / 1000);
  last = now;
  draw();
}

addEventListener('resize', () => { layout(); draw(); });
layout();
draw();
if (!still) requestAnimationFrame(frame);
