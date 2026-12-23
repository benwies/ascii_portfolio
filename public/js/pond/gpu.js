/**
 * The same dot picture as dots.js, but put together by the graphics card. The
 * processor only hands over the small scene and one dash direction per cell.
 */
import { CELL } from '../config.js';
import { dashMasks, TURN } from './dots.js';

const VERTEX = `#version 300 es
void main() {
  // one triangle that covers the whole canvas
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

// keep the colour maths in step with makeTile() in dots.js
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D scene;
uniform sampler2D directions;
uniform sampler2D glyphs;
uniform int px;
uniform int height;
out vec4 color;
void main() {
  ivec2 pixel = ivec2(int(gl_FragCoord.x), height - 1 - int(gl_FragCoord.y));
  ivec2 cell = pixel / px;
  ivec2 local = pixel - cell * px;
  vec3 c = floor(texelFetch(scene, cell, 0).rgb * 255.0 / 8.0) * 8.0 / 255.0;
  float light = dot(c, vec3(0.3, 0.6, 0.1));
  int size = light < 0.27 ? 0 : light < 0.52 ? 1 : 2;
  int glyph = size * 12 + int(texelFetch(directions, cell, 0).r * 255.0 + 0.5);
  float alpha = texelFetch(glyphs, ivec2(glyph * px + local.x, local.y), 0).r;
  vec3 top = min(vec3(1.0), c * (1.02 + float(size) * 0.1) + 10.0 / 255.0);
  color = vec4(mix(c * 0.5, top, alpha), 1.0);
}`;

/** Returns a painter like createDotCanvas, or null without a fast graphics card. */
export function createGpuDots(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  let cols, rows, px, directions, textures, heightAt, pxAt;

  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    textures = ['scene', 'directions', 'glyphs'].map((name, unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
      return texture;
    });
    heightAt = gl.getUniformLocation(program, 'height');
    pxAt = gl.getUniformLocation(program, 'px');
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  function fill(unit, internal, width, height, format, data) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, gl.UNSIGNED_BYTE, data);
  }

  function resize(newCols, newRows, newPx) {
    [cols, rows, px] = [newCols, newRows, newPx];
    canvas.width = cols * px;
    canvas.height = rows * px;
    canvas.style.width = `${cols * CELL}px`;
    canvas.style.height = `${rows * CELL}px`;
    directions = new Uint8Array(cols * rows);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(heightAt, canvas.height);
    gl.uniform1i(pxAt, px);

    // all 36 dash shapes side by side in one strip
    const shapes = dashMasks(px);
    const strip = new Uint8Array(shapes.length * px * px);
    shapes.forEach((shape, n) => {
      for (let y = 0; y < px; y++) strip.set(shape.subarray(y * px, (y + 1) * px), y * shapes.length * px + n * px);
    });
    fill(2, gl.R8, shapes.length * px, px, gl.RED, strip);
  }

  setup();
  // the browser may take the graphics card away for a moment, e.g. after standby
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    resize(cols, rows, px);
  });

  return {
    resize,
    draw(source, angleAt) {
      for (let j = 0, k = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++, k++) directions[k] = ((angleAt(i, j, k) * TURN + 1200.5) | 0) % 12;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source.canvas);
      fill(1, gl.R8, cols, rows, gl.RED, directions);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
