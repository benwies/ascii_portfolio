/** The headline, painted on its own small canvas above the pond. */
import { CELL, FONT, CONTENT_WIDTH } from '../config.js';
import { createDotCanvas } from './dots.js';

const HEIGHT = 150;

export function createTitle(canvas) {
  const output = createDotCanvas(canvas);
  const source = document.createElement('canvas');
  const g = source.getContext('2d', { willReadFrequently: true });

  /** `section` is the open section, or null for the start page. */
  return function paint(section, width, px) {
    const text = section || '0xbene';
    const y = section ? 100 : 66;
    const x = section ? Math.max(22, (width - CONTENT_WIDTH) / 2) : 22;
    const cols = Math.ceil(width / CELL);
    const rows = HEIGHT / CELL;
    source.width = cols;
    source.height = rows;
    g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
    g.font = `700 ${Math.min(84, (width - 44) / (text.length * 0.6))}px ${FONT}`;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = 'rgba(6,26,20,.8)';
    g.strokeText(text, x, y);
    g.fillStyle = '#fff3d2';
    g.fillText(text, x, y);
    output.resize(cols, rows, px);
    output.draw(g, () => 0);
  };
}
