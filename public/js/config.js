export const CELL = 5; // size of one dot in CSS pixels
export const TAU = Math.PI * 2;
export const FONT = "'IBM Plex Mono', ui-monospace, monospace";
export const CONTENT_WIDTH = 1120; // keep in sync with css/sections.css
export const FRAME_MS = 60; // without it: the slowest rate, faster if the machine can
// with the graphics card: every refresh of a 60 Hz screen, half that on a slow machine
export const GPU_FRAME_MS = 13;
export const GPU_SLOW_FRAME_MS = 30;
export const WIDE_FRAME_MS = 75; // big screens have far more dots per frame
export const WIDE = 900; // from this width on the pond is planted more densely

/** Lily pads on the start page: section id, x and y as a share of the viewport. */
export const PADS = [
  ['about', 0.28, 0.36],
  ['homelab', 0.72, 0.45],
  ['skills', 0.3, 0.58],
  ['certs', 0.7, 0.7],
  ['contact', 0.32, 0.83],
];

/** Same order for wide screens, scattered so the pads do not line up in columns. */
export const PADS_WIDE = [
  ['about', 0.33, 0.34],
  ['homelab', 0.74, 0.43],
  ['skills', 0.21, 0.57],
  ['certs', 0.66, 0.69],
  ['contact', 0.4, 0.83],
];
