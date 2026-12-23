/** Interactive network diagram: painted canvas plus real buttons on top. */
import { CELL } from '../config.js';
import { createDotCanvas } from '../pond/dots.js';
import { NODES } from './data.js';
import { paintDiagram, paintWires } from './paint.js';

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

export function createNetwork(container) {
  const canvas = container.querySelector('canvas');
  const info = container.querySelector('.say');
  const output = createDotCanvas(canvas);
  const source = document.createElement('canvas');
  const q = source.getContext('2d', { willReadFrequently: true });
  const labels = new Map();
  const wires = element('canvas', 'wires');
  wires.setAttribute('aria-hidden', 'true');
  canvas.after(wires);
  let selected = '';

  function paint() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width) return; // section is hidden
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    const px = Math.round(CELL * Math.min(devicePixelRatio || 1, width > 700 ? 1.2 : 1.6));
    source.width = cols;
    source.height = rows;
    q.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
    paintDiagram(q, width, height, selected);
    output.resize(cols, rows, px);
    output.draw(q, (i, j) => Math.sin(i * 0.2) * Math.cos(j * 0.15) * 0.35);
    const sharp = Math.min(devicePixelRatio || 1, 2);
    wires.width = width * sharp;
    wires.height = height * sharp;
    Object.assign(wires.style, { width: `${width}px`, height: `${height}px` });
    const w = wires.getContext('2d');
    w.scale(sharp, sharp);
    paintWires(w, width, selected);
  }

  function select(node) {
    selected = node ? node.name : '';
    for (const [name, label] of labels) label.setAttribute('aria-pressed', String(name === selected));
    info.hidden = !node;
    paint();
    if (!node) return;
    info.replaceChildren(element('b', '', node.name), node.text);
    // below the leaf in the upper half, above it further down
    const under = node.y < 360;
    info.style.top = under ? `${node.y + node.r + 28}px` : 'auto';
    info.style.bottom = under ? 'auto' : `${container.clientHeight - node.y + node.r + 10}px`;
    info.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  for (const node of NODES) {
    const toggle = (event) => {
      event.stopPropagation();
      select(selected === node.name ? null : node);
    };

    // large touch target over the leaf, hidden from keyboard and screen readers
    const hit = element('button', 'hit');
    const size = Math.max(node.r * 2 + 8, 52);
    hit.type = 'button';
    hit.tabIndex = -1;
    hit.dataset.node = node.name;
    hit.setAttribute('aria-hidden', 'true');
    Object.assign(hit.style, { left: `${node.x * 100}%`, top: `${node.y}px`, width: `${size}px`, height: `${size}px` });

    const label = element('button', 'nl', node.name);
    label.type = 'button';
    label.setAttribute('aria-pressed', 'false');
    Object.assign(label.style, { left: `${node.x * 100}%`, top: `${node.y - node.r}px`, height: `${node.r * 2 + 20}px` });
    if (node.label) {
      label.classList.add(node.label > 0 ? 'right' : 'left');
      label.style.left = `calc(${node.x * 100}% + ${node.label * node.offset}px)`;
      label.style.height = `${node.r * 2}px`;
    }

    hit.addEventListener('click', toggle);
    label.addEventListener('click', toggle);
    labels.set(node.name, label);
    container.append(hit, label);
  }

  container.addEventListener('click', () => select(null));
  return { paint };
}
