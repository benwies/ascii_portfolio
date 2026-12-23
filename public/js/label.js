/** Names under the lily pads, spelled in dashes like the rest of the pond. */

// 5 x 7 letters, one number per row, the highest of the five bits is the left one
const LETTERS = {
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 14, 17, 16, 17, 14],
  e: [0, 0, 14, 17, 31, 16, 14],
  h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21],
  n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30],
  t: [8, 8, 30, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13],
};

/** Paints `text` once onto its own canvas. `dot` is the size of one letter pixel. */
export function paintLabel(canvas, text, dot) {
  const edge = 4;
  const width = (text.length * 6 - 1) * dot + edge * 2;
  const height = 7 * dot + edge * 2;
  const sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(width * sharp);
  canvas.height = Math.ceil(height * sharp);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const g = canvas.getContext('2d');
  g.scale(sharp, sharp);

  const dots = [];
  [...text].forEach((letter, n) => {
    LETTERS[letter]?.forEach((row, y) => {
      for (let x = 0; x < 5; x++) {
        if (row & (16 >> x)) dots.push([edge + (n * 6 + x) * dot, edge + y * dot]);
      }
    });
  });
  // a dark rim first, so the name reads on water, leaves and fish alike
  g.fillStyle = 'rgba(6,26,20,.85)';
  for (const [x, y] of dots) g.fillRect(x - 3, y - 3, dot + 6, dot + 6);
  g.fillStyle = '#fff3d2';
  for (const [x, y] of dots) {
    g.beginPath();
    g.roundRect?.(x, y + dot * 0.1, dot + 0.4, dot * 0.8, dot * 0.4);
    if (g.roundRect) g.fill();
    else g.fillRect(x, y, dot, dot * 0.8);
  }
}
