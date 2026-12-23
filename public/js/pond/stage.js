/** Shared low resolution canvas of the pond and the drawing helpers for it. */
import { CELL, TAU } from '../config.js';

const canvas = document.createElement('canvas');

export const stage = {
  canvas,
  g: canvas.getContext('2d', { willReadFrequently: true }),
  width: 0,
  height: 0,
  cols: 0,
  rows: 0,
  angles: new Float32Array(0),
  time: 0,
  night: false,
  winter: false,
};

export function resizeStage(width, height) {
  stage.width = width;
  stage.height = height;
  stage.cols = Math.ceil(width / CELL);
  stage.rows = Math.ceil(height / CELL);
  canvas.width = stage.cols;
  canvas.height = stage.rows;
  stage.angles = new Float32Array(stage.cols * stage.rows);
}

export function blob(x, y, r, color) {
  const { g } = stage;
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

export function ellipse(x, y, rx, ry, angle, color) {
  const { g } = stage;
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, TAU);
  g.fill();
}

export function curve([x1, y1, cx, cy, x2, y2], width, color) {
  const { g } = stage;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.quadraticCurveTo(cx, cy, x2, y2);
  g.stroke();
}

/** Sets the dash direction inside a circle. `null` makes the dashes radial. */
export function orient(x, y, r, angle) {
  const { cols, rows, angles } = stage;
  for (let j = Math.max(0, ((y - r) / CELL) | 0); j < Math.min(rows, (y + r) / CELL + 1); j++) {
    for (let i = Math.max(0, ((x - r) / CELL) | 0); i < Math.min(cols, (x + r) / CELL + 1); i++) {
      const dx = i * CELL + 3 - x;
      const dy = j * CELL + 3 - y;
      if (dx * dx + dy * dy < r * r) angles[j * cols + i] = angle === null ? Math.atan2(dy, dx) : angle;
    }
  }
}
