/** A postcard from a friend's desk, floating bottom left on wide screens. */

const WIDTH = 66;
const HEIGHT = 55;

// 3 x 5 letters, one number per row
const LETTERS = {
  F: [7, 4, 6, 4, 4], 1: [2, 6, 2, 2, 7], 3: [7, 1, 3, 1, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7],
  V: [5, 5, 5, 5, 2], L: [4, 4, 4, 4, 7], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5], T: [7, 2, 2, 2, 2],
};

const SCALE = 2.5; // screen pixels per pixel of the card
const EDGE = 22; // water around the card, for the rings

/** The card itself, painted once. */
function paintCard() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  const box = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  // dark edge, cream card
  box('#2a1710', 0, 0, WIDTH, HEIGHT);
  box('#f3dfb4', 1, 1, WIDTH - 2, HEIGHT - 2);
  box('#d8bd8c', 1, HEIGHT - 3, WIDTH - 2, 2);

  // the picture: his desk from above, wood and a green mat
  box('#8a4a2a', 3, 3, 60, 36);
  for (let y = 6; y < 39; y += 6) box('#77391f', 3, y, 60, 1);
  box('#24423a', 14, 6, 37, 33);
  for (let i = -30; i < 37; i += 7) {
    for (let j = 0; j < 33; j++) {
      const x = i + (j >> 1);
      if (x >= 0 && x < 35) box('#2d5046', 14 + x, 6 + j, 2, 1);
    }
  }
  // yellow note with his name scribbled on it
  box('#e8b84a', 5, 5, 17, 10);
  box('#a8352c', 5, 5, 17, 1);
  box('#4a2418', 7, 8, 12, 2);
  box('#8a5a2a', 7, 11, 10, 1);
  box('#8a5a2a', 7, 13, 13, 1);
  // keyboard, coffee, lamp
  box('#c9a86e', 25, 3, 20, 6);
  for (let x = 26; x < 44; x += 3) box('#f6e2ac', x, 4, 2, 2);
  box('#f6e2ac', 30, 7, 10, 1);
  box('#f3dfb4', 49, 5, 6, 6);
  box('#4a2418', 50, 6, 4, 3);
  box('#d8742c', 56, 3, 7, 7);
  box('#f0a04a', 57, 4, 3, 2);
  // blueprints
  box('#2c5590', 4, 20, 15, 12);
  box('#1f3f70', 4, 23, 14, 1);
  box('#cfe0ff', 6, 25, 6, 5);
  box('#2c5590', 7, 26, 4, 3);
  box('#cfe0ff', 14, 26, 3, 4);
  // red notebook, his little car, the letter
  box('#b33a2e', 50, 23, 12, 16);
  box('#7a2019', 51, 23, 2, 16);
  box('#f6e2ac', 55, 27, 5, 4);
  box('#c8322a', 30, 19, 10, 5);
  box('#f08a6a', 33, 20, 4, 2);
  for (const x of [31, 37]) {
    box('#1b100c', x, 18, 2, 1);
    box('#1b100c', x, 24, 2, 1);
  }
  box('#efe0c8', 23, 30, 14, 8);
  box('#c94a3a', 23, 30, 14, 1);
  box('#3d5a90', 23, 37, 14, 1);
  box('#5f9a6a', 33, 32, 3, 3);

  const name = 'F13DEVELOPMENT';
  [...name].forEach((letter, n) => {
    LETTERS[letter].forEach((row, y) => {
      for (let x = 0; x < 3; x++) {
        if (row & (4 >> x)) box('#4a2a1c', 5 + n * 4 + x, 41 + y, 1, 1);
      }
    });
  });
  return canvas;
}

/** Where the water stands on the card: a little over the lower edge, more at the sunken left corner. */
const waterline = (x, t) => HEIGHT - 4 - Math.max(0, 22 - x) * 0.22 + Math.sin(x * 0.33 + t * 2.1) * 1.1;

function paintFloating(g, card, t) {
  const width = WIDTH * SCALE;
  const height = HEIGHT * SCALE;
  g.clearRect(0, 0, width + EDGE * 2, height + EDGE * 2);
  g.save();
  g.translate(EDGE, EDGE);

  // rings leaving the card, lying flat on the water
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.setLineDash([5, 6]);
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.28 + i / 3) % 1;
    g.strokeStyle = `rgba(200,250,225,${0.45 * (1 - age)})`;
    g.beginPath();
    g.ellipse(width / 2, height * 0.86, width * (0.5 + age * 0.14), height * (0.14 + age * 0.12), 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.setLineDash([]);
  // the dark of the card just under the surface
  g.fillStyle = 'rgba(2,16,14,.42)';
  g.fillRect(5, 9, width, height - 4);

  // row by row, so the part under water can wobble
  for (let y = 0; y < HEIGHT; y++) {
    const shift = y > HEIGHT - 9 ? Math.sin(y * 1.2 + t * 2.6) * 0.8 : 0;
    g.drawImage(card, 0, y, WIDTH, 1, shift, y * SCALE, width, SCALE + 0.3);
  }
  for (let x = 0; x < WIDTH; x++) {
    const line = waterline(x, t) * SCALE;
    g.fillStyle = 'rgba(96,66,30,.28)'; // soaked paper just above the water
    g.fillRect(x * SCALE, line - 9, SCALE + 0.3, 9);
    g.fillStyle = 'rgba(24,74,68,.66)';
    g.fillRect(x * SCALE, line, SCALE + 0.3, height - line + 3);
  }
  // bright dashes where the water meets the paper
  g.strokeStyle = 'rgba(222,255,240,.85)';
  g.lineWidth = 2;
  for (let x = 0; x < WIDTH; x += 4) {
    g.beginPath();
    g.moveTo(x * SCALE, waterline(x, t) * SCALE);
    g.lineTo((x + 2.4) * SCALE, waterline(x + 2.4, t) * SCALE);
    g.stroke();
  }
  // the same fine stripes as the pond, and a few drops
  g.fillStyle = 'rgba(8,34,28,.2)';
  for (let y = 3; y < height; y += 5) g.fillRect(0, y, width, 1.4);
  g.fillStyle = 'rgba(235,252,255,.8)';
  for (const [x, y, r] of [[58, 6, 2.6], [9, 30, 2], [46, 34, 1.6]]) {
    g.beginPath();
    g.arc(x * SCALE, y * SCALE, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function paintPostcard(canvas) {
  const card = paintCard();
  const sharp = Math.min(devicePixelRatio || 1, 2);
  const width = WIDTH * SCALE + EDGE * 2;
  const height = HEIGHT * SCALE + EDGE * 2;
  canvas.width = width * sharp;
  canvas.height = height * sharp;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.setTransform(sharp, 0, 0, sharp, 0, 0);
  paintFloating(g, card, 0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => {
    // not while it is out of sight: small screens, an open section, another tab
    if (!document.hidden && canvas.getClientRects().length) paintFloating(g, card, performance.now() / 1000);
  }, 70);
}
