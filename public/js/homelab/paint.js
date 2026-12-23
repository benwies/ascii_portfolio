/** Paints the network diagram: leaves as dots like the pond, the lines between them finer. */
import { CELL, TAU } from '../config.js';
import { NODES } from './data.js';

const STEM = '#5f8a50';

// each level has its own colour, so it is plain what hangs on what
const UPLINK = '#e8c872';
const SWITCHED = '#9fd286';
const WIFI = '#8ad3cc';
const PICKED = '#fff1b8';

/** Parent, child, the point the line bends towards, and its colour. */
const CABLES = [
  ['internet', 'firewall', 0.36, 88, UPLINK],
  ['firewall', 'switch', 0.63, 196, UPLINK],
  ['switch', 'admin', 0.3, 292, SWITCHED],
  ['switch', 'lab', 0.66, 232, SWITCHED],
  ['switch', 'main', 0.27, 300, SWITCHED],
  ['switch', 'raspberry pi 4', 0.47, 300, SWITCHED],
  ['switch', 'tor', 0.6, 380, SWITCHED],
  ['raspberry pi 4', 'wlan', 0.67, 412, WIFI],
  ['raspberry pi 4', 'guest', 0.33, 432, WIFI],
];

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
  for (const [share, y, r] of [[0.91, 296, 11], [0.1, 486, 8]]) {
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

/**
 * The connections, drawn at full resolution so the curves stay smooth: short
 * strokes like the ones the pond is made of, ending just before each leaf.
 */
export function paintWires(w, width, selected) {
  const byName = new Map(NODES.map((node) => [node.name, node]));
  w.lineCap = 'round';
  for (const [from, to, bendX, bendY, color] of CABLES) {
    const a = byName.get(from);
    const b = byName.get(to);
    const picked = to === selected || from === selected;
    w.beginPath();
    w.moveTo(a.x * width, a.y);
    w.quadraticCurveTo(bendX * width, bendY, b.x * width, b.y);
    w.strokeStyle = picked ? PICKED : color;
    w.setLineDash([]);
    w.globalAlpha = picked ? 0.3 : 0.14; // a soft glow underneath
    w.lineWidth = 11;
    w.stroke();
    w.globalAlpha = 1;
    w.setLineDash([4, 7]);
    w.lineWidth = 3;
    w.stroke();
  }
  // clear a little water around every leaf, so no line runs into one
  w.globalCompositeOperation = 'destination-out';
  for (const { x, y, r } of NODES) {
    w.beginPath();
    w.arc(x * width, y, r + 6, 0, TAU);
    w.fill();
  }
  w.globalCompositeOperation = 'source-over';
}
