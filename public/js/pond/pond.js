/** The animated background: state, input and the frame loop. */
import { CELL, FONT, FRAME_MS, GPU_FRAME_MS, GPU_SLOW_FRAME_MS, WIDE_FRAME_MS, PADS, PADS_WIDE, WIDE } from '../config.js';
import { createDotCanvas } from './dots.js';
import { createGpuDots } from './gpu.js';
import { stage, resizeStage } from './stage.js';
import { createFish, swim, touches, startle, flee } from './fish.js';
import { createCat, moveCat, touchesCat, petCat, snoreSpot } from './cat.js';
import { paintBackdrop, drawScene } from './scene.js';
import { createFly, pokeFly, moveFly } from './dragonfly.js';
import { underIce, iceSpot, hasIce } from './season-art.js';
import { brushWillow, swingWillow, willowMoving } from './scenery.js';
import { paintSplash, SPLASH_SECONDS } from './splash.js';
import { createTitle } from './title.js';

const MAX_FOOD = 12;
const FISH_PER_FOOD = 3; // the others keep swimming, so they do not all pile up

export function createPond(canvas, titleCanvas, { onLayout }) {
  const gpu = createGpuDots(canvas);
  const output = gpu || createDotCanvas(canvas);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { fish: [], pads: [], rings: [], food: [], fly: createFly(), cat: createCat() };
  let section = null; // id of the open section
  let dirty = true;
  let last = 0;
  let cost = 8; // milliseconds one picture takes, averaged
  let busy = false; // the graphics path has dropped to the slower rate
  let nextVisit = 2; // seconds until another fish heads under the ice
  let splash = reducedMotion ? null : 0; // seconds since the page opened
  let drag = null; // the held mouse, on wide screens
  let swiped = false; // the press was a swipe, so it is no click
  const title = createTitle(titleCanvas);
  const zzz = document.querySelector('.zzz'); // real letters, finer than the pond's dots

  function snore() {
    const spot = snoreSpot(state.cat);
    if (zzz.hidden !== !spot) zzz.hidden = !spot;
    if (spot) Object.assign(zzz.style, { left: `${spot.x}px`, top: `${spot.y}px` });
  }
  const paintTitle = () => title(section, stage.width, cellPixels());

  /** Pixels per cell. Large screens are rendered a little coarser. */
  const cellPixels = () => Math.round(CELL * Math.min(devicePixelRatio || 1, innerWidth > 700 ? 1.2 : 1.6));

  function layout() {
    const width = innerWidth || 390;
    const height = innerHeight || 700;
    resizeStage(width, height);
    output.resize(stage.cols, stage.rows, cellPixels());
    paintBackdrop();
    const r = Math.min(width * 0.165, height * 0.07, 70);
    state.pads = (width >= WIDE ? PADS_WIDE : PADS).map(([id, x, y]) => ({ id, x: x * width, y: y * height, r }));
    state.fish = createFish(width, height);
    state.rings = [];
    state.food = [];
    state.cat = createCat();
    state.fly = createFly();
    dirty = true;
    paintTitle();
    onLayout(state.pads);
  }

  function eat(piece, head) {
    state.food.splice(state.food.indexOf(piece), 1);
    state.rings.push({ x: head.x, y: head.y, age: 0 });
  }

  /** In winter there is usually one fish on its way under the ice. */
  function visitIce(dt) {
    let busy = false;
    for (const fish of state.fish) {
      if (!fish.visit) continue;
      fish.visit.left -= dt;
      const there = Math.hypot(fish.visit.x - fish.body[0].x, fish.visit.y - fish.body[0].y) < 40;
      if (there || fish.visit.left <= 0 || fish.scared || !stage.winter) fish.visit = null;
      else busy = true;
    }
    nextVisit -= dt;
    if (!stage.winter || !hasIce() || busy || nextVisit > 0) return;
    nextVisit = 6;
    const spot = iceSpot();
    const far = (fish) => Math.hypot(spot.x - fish.body[0].x, spot.y - fish.body[0].y);
    const [nearest] = state.fish.filter((fish) => !fish.scared).sort((a, b) => far(a) - far(b));
    if (nearest) nearest.visit = { ...spot, left: 25 };
  }

  /** Moves all fish. Only the closest few go for each piece of food. */
  function feed(step) {
    const distance = (fish, piece) => Math.hypot(piece.x - fish.body[0].x, piece.y - fish.body[0].y);
    const claims = state.food.map((piece) => ({
      piece,
      hunters: state.fish.filter((fish) => !fish.scared).sort((a, b) => distance(a, piece) - distance(b, piece)).slice(0, FISH_PER_FOOD),
    }));
    for (const fish of state.fish) {
      // a piece eaten earlier in this frame is gone for everyone else
      const wanted = claims.filter((claim) => claim.hunters.includes(fish) && state.food.includes(claim.piece));
      swim(fish, step, wanted.map((claim) => claim.piece), eat);
    }
  }

  /** As smooth as the machine can do without keeping its processor busy. */
  function frameGap() {
    if (gpu) {
      // two limits, so a picture that costs about as much as one cannot flip the rate back and forth
      busy = cost > (busy ? 10 : 13);
      return busy ? GPU_SLOW_FRAME_MS : GPU_FRAME_MS;
    }
    const slowest = willowMoving() || state.fly.panic || state.fish.some((fish) => fish.scared) ? 40 : stage.width >= WIDE ? WIDE_FRAME_MS : FRAME_MS;
    return Math.min(slowest, Math.max(32, cost * 8));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // an open section keeps a still background to save power
    if (document.hidden || (!dirty && (section || (splash === null && now - last < frameGap())))) return;
    const dt = Math.max(0, Math.min(0.07, (now - last) / 1000));
    last = now;
    const start = performance.now();
    render(dt);
    cost += (performance.now() - start - cost) * 0.05;
  }

  function endSplash() {
    splash = null;
    document.body.classList.remove('intro');
  }

  function advanceSplash(dt) {
    splash += Math.min(dt, 0.05); // a slow first frame must not skip the wave
    if (splash >= SPLASH_SECONDS) return endSplash();
    if (splash > SPLASH_SECONDS * 0.65) document.body.classList.remove('intro');
    paintSplash(splash);
  }

  function render(dt) {
    if (!reducedMotion) stage.time += dt;

    const { g, angles, cols, rows, time } = stage;
    // the water's wave: one sine per column times one cosine per row
    const across = Float32Array.from({ length: cols }, (_, i) => Math.sin(i * 0.18 + time) * 0.35);
    for (let j = 0, k = 0; j < rows; j++) {
      const down = Math.cos(j * 0.13 + time * 0.7);
      for (let i = 0; i < cols; i++, k++) angles[k] = across[i] * down;
    }
    const step = reducedMotion && !state.food.length ? 0 : dt;
    visitIce(step);
    if (stage.width >= WIDE) swingWillow(dt);
    feed(step);
    moveFly(state.fly, dt);
    if (!reducedMotion && splash === null) moveCat(state.cat, dt, state.fish, (fish, at) => flee(fish, at.x, at.y));
    state.rings.forEach((ring) => { ring.age += dt; });
    state.rings = state.rings.filter((ring) => ring.age < 1.8);

    g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
    drawScene(state);
    if (splash !== null) advanceSplash(dt);
    dirty = false;
    snore();
    output.draw(g, (i, j, k) => angles[k]);
  }

  canvas.addEventListener('click', (event) => {
    if (section || swiped) return;
    // easter eggs: poking an animal scares it instead of dropping food
    if (!reducedMotion) {
      const { fly } = state;
      if (touchesCat(state.cat, event.clientX, event.clientY)) return petCat(state.cat);
      if (Math.hypot(event.clientX - fly.x, event.clientY - fly.y) < 36) {
        pokeFly(fly, event.clientX, event.clientY);
        return;
      }
      if (underIce(event.clientX, event.clientY)) return;
      const fish = state.fish.find((one) => touches(one, event.clientX, event.clientY));
      if (fish) {
        startle(fish, event.clientX, event.clientY);
        state.rings.push({ x: event.clientX, y: event.clientY, age: 0 });
        return;
      }
    }
    if (underIce(event.clientX, event.clientY)) return;
    if (state.food.length > MAX_FOOD) state.food.shift();
    state.food.push({ x: event.clientX, y: event.clientY });
    state.rings.push({ x: event.clientX, y: event.clientY, age: 0 });
  });

  // hold the mouse button and swipe through the willow to move it
  canvas.addEventListener('pointerdown', (event) => {
    swiped = false;
    if (section || reducedMotion || event.pointerType !== 'mouse' || event.button !== 0 || stage.width < WIDE) return;
    event.preventDefault(); // no text selection while swiping
    drag = { x: event.clientX, y: event.clientY, moved: 0 };
  });
  addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (section || !(event.buttons & 1)) return void (drag = null);
    brushWillow(drag.x, drag.y, event.clientX, event.clientY);
    drag.moved += Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    Object.assign(drag, { x: event.clientX, y: event.clientY });
  });
  addEventListener('pointerup', () => {
    swiped = Boolean(drag) && drag.moved > 12;
    drag = null;
  });

  // repainting every layer is the most expensive thing here, so wait until the window holds still
  let resizing = 0;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      // mobile browsers change the height while scrolling, ignore small changes
      if (innerWidth !== stage.width || Math.abs(canvas.clientHeight - stage.height) > 80) layout();
    }, 150);
  });

  return {
    start() {
      if (splash === null) endSplash();
      layout();
      requestAnimationFrame(frame);
      document.fonts?.load(`700 40px ${FONT}`).then(paintTitle, () => {});
    },
    /** Turns night and winter on or off. */
    setSeason({ night, winter }) {
      if (night === stage.night && winter === stage.winter) return;
      const snowChanged = winter !== stage.winter;
      Object.assign(stage, { night, winter });
      document.body.classList.toggle('winter', winter);
      document.body.classList.toggle('night', night);
      if (snowChanged && stage.width) paintBackdrop(); // snow is part of the still layers
      dirty = true;
    },
    /** Pushes a lily pad into the water, or lets it come up again. */
    press(index, down) {
      const pad = state.pads[index];
      if (section || !pad || Boolean(pad.pressed) === down) return;
      pad.pressed = down;
      render(0); // right away, so the touch is answered at once
    },
    showSection(id) {
      section = id;
      for (const pad of state.pads) pad.pressed = false;
      if (id) {
        state.rings = [];
        state.food = [];
        if (splash !== null) {
          endSplash();
          dirty = true;
        }
      } else {
        // show the frozen pond first, the animation picks up one beat later
        last = performance.now();
      }
      paintTitle();
    },
  };
}
