import { TAU } from '../config.js';
import { stage, blob, ellipse, curve, orient } from './stage.js';
import { snowCap } from './season-art.js';

export function lilyPad(x, y, size, notch, dark, pressed) {
  const { g } = stage;
  // a pressed pad sinks: a bit smaller and closer to its shadow
  const R = pressed ? size * 0.9 : size;
  blob(x + (pressed ? 4 : 9), y + (pressed ? 6 : 15), R, 'rgba(2,16,14,.34)');
  const fill = g.createRadialGradient(x - R * 0.3, y - R * 0.3, 0, x, y, R);
  fill.addColorStop(0, dark ? '#43693a' : '#86a854');
  fill.addColorStop(0.6, dark ? '#33592f' : '#57863f');
  fill.addColorStop(1, dark ? '#264729' : '#356434');
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, R, notch + 0.22, notch + TAU - 0.22);
  g.fill();
  orient(x, y, R, 0);
  for (let k = 1; k < 10; k++) {
    const a = notch + (k * TAU) / 10;
    curve([x, y, x + Math.cos(a + 0.12) * R * 0.5, y + Math.sin(a + 0.12) * R * 0.5,
      x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.88], 3.5, dark ? '#6c9a52' : '#a8c66c');
  }
  g.strokeStyle = dark ? '#6f9a50' : '#90b45e';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y, R - 2, notch + 0.25, notch + TAU - 0.25);
  g.stroke();
  snowCap(x, y, R);
}

export function lotus(x, y, R, outer, inner) {
  blob(x + 7, y + 10, R * 0.8, 'rgba(2,16,14,.3)');
  const rings = [[9, 1, outer, 0], [7, 0.68, inner, 0.35], [5, 0.4, '#ffe9e0', 0.1]];
  for (const [petals, length, color, offset] of rings) {
    for (let k = 0; k < petals; k++) {
      const a = (k / petals) * TAU + offset + Math.sin(stage.time * 0.5) * 0.05;
      const d = R * length * 0.55;
      ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, R * length * 0.55, R * length * 0.23, a, color);
      orient(x + Math.cos(a) * d, y + Math.sin(a) * d, R * length * 0.3, a);
    }
  }
  blob(x, y, R * 0.2, '#ffd04a');
}

/** Willow strands hanging in from the top right. */
export function willow() {
  const { width, height, time } = stage;
  for (let i = 0; i < 13; i++) {
    const x = width * (0.5 + i * 0.043);
    const length = height * (0.07 + ((i * 37) % 11) / 75);
    const sway = Math.sin(time * 0.8 + i * 0.7) * 11;
    curve([x, 0, x - 4, length * 0.6, x + sway, length], 2.5, '#8f9c3c');
    for (let y = 12; y < length; y += 13) {
      const u = y / length;
      const px = x + sway * u * u;
      for (const side of [-1, 1]) {
        const [leaf, pale] = stage.winter ? ['#a9bfb4', '#e6f1f4'] : ['#c3bd52', '#e8d46c'];
        ellipse(px + side * 5, y + 4, 7, 2.6, 1.57 - side * 0.6, (i + y) % 3 ? leaf : pale);
        orient(px + side * 5, y + 4, 6, 1.57 - side * 0.6);
      }
    }
  }
}
