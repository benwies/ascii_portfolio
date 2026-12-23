/** A postcard from a friend's desk, drifting bottom left on wide screens. */

const WIDTH = 66;
const HEIGHT = 50;

// 3 x 5 letters, one number per row
const LETTERS = {
  F: [7, 4, 6, 4, 4], 1: [2, 6, 2, 2, 7], 3: [7, 1, 3, 1, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7],
  V: [5, 5, 5, 5, 2], L: [4, 4, 4, 4, 7], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5], T: [7, 2, 2, 2, 2],
};

export function paintPostcard(canvas) {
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
        if (row & (4 >> x)) box('#4a2a1c', 5 + n * 4 + x, 42 + y, 1, 1);
      }
    });
  });
}
