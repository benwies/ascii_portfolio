/** A postcard from a friend's desk, floating bottom left on wide screens. */
import { createDotCanvas } from './pond/dots.js';

const WIDTH = 26; // the card, in dots
const HEIGHT = 22;
const EDGE = 5; // water around it, for the rings
const COLS = WIDTH + EDGE * 2;
const ROWS = HEIGHT + EDGE * 2;
const DOT = 4; // a little finer than the pond, so the small picture still reads

// his desk from above: colour, x, y, width, height in dots on the card
const PICTURE = [
  ['#e9d3a2', 0, 0, 26, 22], // cream card
  ['#8a4a2a', 2, 2, 22, 11], // wood
  ['#2c5a4c', 7, 3, 12, 10], // green mat
  ['#e8b84a', 3, 3, 6, 3], // yellow note
  ['#c9a86e', 11, 2, 7, 2], // keyboard
  ['#f6e2ac', 20, 3, 2, 2], // cup
  ['#3a6cb4', 2, 8, 6, 4], // blueprints
  ['#cfe0ff', 3, 9, 2, 2],
  ['#c23c30', 19, 7, 4, 6], // notebook
  ['#f6e2ac', 20, 9, 2, 2],
  ['#e0473a', 11, 6, 4, 2], // his little car
  ['#efe0c8', 10, 10, 6, 3], // letter
];
const NAME = [[7, 4, 6, 4, 4], [2, 6, 2, 2, 7], [7, 1, 3, 1, 7]]; // F13, 3 x 5 each

/** Where the water covers the card: the lower edge and a bit more at the sunken left corner. */
const under = (x, y, t) => y > HEIGHT - 1.6 - Math.max(0, 8 - x) * 0.35 + Math.sin(x * 0.5 + t * 2) * 0.6;

function paint(g, t) {
  g.clearRect(0, 0, COLS, ROWS);
  const dot = (color, x, y, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  // rings leaving the card
  for (let i = 0; i < 2; i++) {
    const age = (t * 0.25 + i / 2) % 1;
    const color = age < 0.5 ? '#8cc4a8' : '#5f9a86';
    for (let a = i; a < 30; a += 2) {
      const angle = (a / 30) * Math.PI * 2;
      dot(color, Math.round(COLS / 2 + Math.cos(angle) * (14 + age * 3.5)), Math.round(ROWS - 7 + Math.sin(angle) * (2.5 + age * 3)));
    }
  }
  dot('#0b2420', EDGE + 1, EDGE + 1, WIDTH, HEIGHT); // its shadow just under the surface
  for (const [color, x, y, w, h] of PICTURE) dot(color, EDGE + x, EDGE + y, w, h);
  NAME.forEach((rows, n) => {
    rows.forEach((row, y) => {
      for (let x = 0; x < 3; x++) {
        if (row & (4 >> x)) dot('#3a1f14', EDGE + 7 + n * 4 + x, EDGE + 15 + y);
      }
    });
  });
  for (let x = 0; x < WIDTH; x++) {
    let first = true;
    for (let y = 0; y < HEIGHT; y++) {
      if (!under(x, y, t)) continue;
      dot(first && x % 3 ? '#cdeee0' : '#2f6a60', EDGE + x, EDGE + y);
      first = false;
    }
  }
}

export function paintPostcard(canvas) {
  const source = document.createElement('canvas');
  source.width = COLS;
  source.height = ROWS;
  const g = source.getContext('2d', { willReadFrequently: true });
  const output = createDotCanvas(canvas);
  output.resize(COLS, ROWS, Math.round(DOT * Math.min(devicePixelRatio || 1, 2)));
  canvas.style.width = `${COLS * DOT}px`;
  canvas.style.height = `${ROWS * DOT}px`;
  const draw = (t) => {
    paint(g, t);
    // the card lies still, the water around and over it moves like the pond's
    output.draw(g, (i, j) => (j > ROWS - EDGE - 4 ? Math.sin(i * 0.5 + t * 2) * 0.5 : 0));
  };
  draw(0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => {
    // not while it is out of sight: small screens, an open section, another tab
    if (!document.hidden && canvas.getClientRects().length) draw(performance.now() / 1000);
  }, 90);
}
