/** Paints the network diagram with the same dots as the pond. */
import { CELL, TAU } from '../config.js';
import { NODES } from './data.js';

const STEM = '#5f8a50';
const UPLINK = '#c9a85a';

export function paintDiagram(q, width, height, selected) {
  const X = (share) => share * width;
  const stem = (x1, y1, cx, cy, x2, y2, lineWidth, color) => {
    q.strokeStyle = color;
    q.lineWidth = lineWidth;
    q.lineCap = 'round';
    q.beginPath();
    q.moveTo(x1, y1);
    q.quadraticCurveTo(cx, cy, x2, y2);
    q.stroke();
  };
  const pad = (x, y, r, notch, gap) => {
    q.beginPath();
    q.moveTo(x, y);
    q.arc(x, y, r, notch + gap, notch + TAU - gap);
    q.fill();
  };

  q.fillStyle = '#123229';
  q.fillRect(0, 0, width, height);

  // connections
  stem(X(0.43), 38, X(0.36), 88, X(0.56), 132, 7, UPLINK);
  stem(X(0.56), 132, X(0.63), 196, X(0.4), 238, 7, UPLINK);
  for (const [cx, cy, x, y, lineWidth] of [[0.27, 250, 0.14, 312, 5], [0.6, 246, 0.77, 308, 8], [0.17, 290, 0.25, 416, 6], [0.52, 372, 0.85, 432, 4], [0.37, 300, 0.47, 392, 6]]) {
    stem(X(0.4), 238, X(cx), cy, X(x), y, lineWidth, STEM);
  }
  stem(X(0.47), 392, X(0.66), 420, X(0.68), 492, 5, STEM);
  stem(X(0.47), 392, X(0.33), 440, X(0.33), 512, 4, STEM);

  // nodes: the internet is water rings, everything else a lily pad
  for (const node of NODES) {
    const x = X(node.x);
    const { y, r, notch } = node;
    const on = node.name === selected;
    if (node.name === 'internet') {
      for (const scale of [1, 0.55]) {
        q.strokeStyle = '#9fd8c0';
        q.lineWidth = 5;
        q.beginPath();
        q.arc(x, y, r * scale, 0, TAU);
        q.stroke();
      }
      continue;
    }
    const fill = q.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    fill.addColorStop(0, on ? '#f0d884' : '#86a854');
    fill.addColorStop(1, on ? '#b9a146' : '#356434');
    q.fillStyle = fill;
    pad(x, y, r, notch, 0.22);
    for (let k = 1; k < 9; k++) {
      const a = notch + (k * TAU) / 9;
      stem(x, y, x, y, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, 3, on ? '#fff0b0' : '#a8c66c');
    }
  }

  // decoration: small pads and two blossoms
  [[0.88, 215, 13], [0.8, 192, 8], [0.07, 205, 9], [0.9, 525, 15], [0.4, 552, 9], [0.05, 430, 11]].forEach(([x, y, r], k) => {
    q.fillStyle = '#24503a';
    pad(X(x), y, r, k * 1.7, 0.3);
  });
  for (const [share, y, r] of [[0.91, 296, 11], [0.34, 398, 8]]) {
    const x = X(share);
    for (let k = 0; k < 7; k++) {
      const a = (k * TAU) / 7;
      stem(x, y, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, CELL, k % 2 ? '#f4b6bd' : '#ffdfe0');
    }
    q.fillStyle = '#ffd36a';
    q.beginPath();
    q.arc(x, y, 3, 0, TAU);
    q.fill();
  }
}
