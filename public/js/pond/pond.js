/** The animated background: state, input and the frame loop. */
import { CELL, FONT, CONTENT_WIDTH, FRAME_MS, PADS } from '../config.js';
import { createDotCanvas } from './dots.js';
import { stage, resizeStage } from './stage.js';
import { createFish, swim } from './fish.js';
import { paintBackdrop, drawScene } from './scene.js';

const MAX_FOOD = 12;

export function createPond(canvas, { onLayout }) {
  const output = createDotCanvas(canvas);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { fish: [], pads: [], rings: [], food: [] };
  let section = null; // id of the open section
  let dirty = true;
  let last = 0;

  /** Pixels per cell. Large screens are rendered a little coarser. */
  const cellPixels = () => Math.round(CELL * Math.min(devicePixelRatio || 1, innerWidth > 700 ? 1.2 : 1.6));

  function layout() {
    const width = innerWidth || 390;
    const height = innerHeight || 700;
    resizeStage(width, height);
    output.resize(stage.cols, stage.rows, cellPixels());
    paintBackdrop();
    const r = Math.min(width * 0.165, height * 0.07, 70);
    state.pads = PADS.map(([id, x, y]) => ({ id, x: x * width, y: y * height, r }));
    state.fish = createFish(width, height);
    state.rings = [];
    state.food = [];
    dirty = true;
    onLayout(state.pads);
  }

  /** Writes a headline into the water. */
  function title(text, y) {
    const { g, angles, cols, width } = stage;
    const size = Math.min(84, (width - 44) / (text.length * 0.6));
    const x = section ? Math.max(22, (width - CONTENT_WIDTH) / 2) : 22;
    g.font = `700 ${size}px ${FONT}`;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = 'rgba(6,26,20,.8)';
    g.strokeText(text, x, y);
    g.fillStyle = '#fff3d2';
    g.fillText(text, x, y);
    const textWidth = g.measureText(text).width;
    for (let j = ((y - size / 2) / CELL) | 0; j < (y + size / 2) / CELL; j++) {
      for (let i = (x / CELL) | 0; i < (x + textWidth) / CELL; i++) angles[j * cols + i] = 0;
    }
  }

  function eat(piece, head) {
    state.food.splice(state.food.indexOf(piece), 1);
    state.rings.push({ x: head.x, y: head.y, age: 0 });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // an open section keeps a still background to save power
    if (document.hidden || (!dirty && (section || now - last < FRAME_MS))) return;
    const dt = Math.max(0, Math.min(0.07, (now - last) / 1000));
    last = now;
    render(dt);
  }

  function render(dt) {
    if (!reducedMotion) stage.time += dt;

    const { g, angles, cols, rows, time } = stage;
    for (let j = 0, k = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++, k++) angles[k] = Math.sin(i * 0.18 + time) * Math.cos(j * 0.13 + time * 0.7) * 0.35;
    }
    const step = reducedMotion && !state.food.length ? 0 : dt;
    state.fish.forEach((fish) => swim(fish, step, state.food, eat));
    state.rings.forEach((ring) => { ring.age += dt; });
    state.rings = state.rings.filter((ring) => ring.age < 1.8);

    g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
    drawScene(state);
    if (section) {
      g.fillStyle = 'rgba(5,20,17,.93)';
      g.fillRect(0, 0, cols * CELL, rows * CELL);
      title(section, 100);
    } else {
      title('0xbene', 66);
    }
    dirty = false;
    output.draw(g, (i, j, k) => angles[k]);
  }

  canvas.addEventListener('click', (event) => {
    if (section) return;
    if (state.food.length > MAX_FOOD) state.food.shift();
    state.food.push({ x: event.clientX, y: event.clientY });
    state.rings.push({ x: event.clientX, y: event.clientY, age: 0 });
  });

  addEventListener('resize', () => {
    // mobile browsers change the height while scrolling, ignore small changes
    if (innerWidth !== stage.width || Math.abs(canvas.clientHeight - stage.height) > 80) layout();
  });

  return {
    start() {
      layout();
      requestAnimationFrame(frame);
      document.fonts?.load(`700 40px ${FONT}`).then(() => { dirty = true; }, () => {});
    },
    showSection(id) {
      section = id;
      if (id) {
        state.rings = [];
        state.food = [];
      }
      // paint right away, so the water changes in the same frame as the text
      last = performance.now();
      render(0);
    },
  };
}
