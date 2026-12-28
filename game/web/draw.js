// Draws the list of quads the game makes at each frame, with as few WebGL calls as possible.
import { SCREEN_W, SCREEN_H, canvas, gl } from './page.js';
import { floatsAt } from './memory.js';
import { textureOf } from './textures.js';
import { findGlyph } from './glyphs.js';
import { viewport } from './viewport.js';

const VERTEX_SHADER = `#version 300 es
layout(location=0) in vec2 inPosition; layout(location=1) in vec2 inUv; layout(location=2) in vec4 inTint; layout(location=3) in vec2 inMode;
uniform vec4 view; out vec2 uv; out vec4 tint; out vec2 position; out vec2 mode;
void main() { uv = inUv; tint = inTint; position = inPosition; mode = inMode; gl_Position = vec4(inPosition * view.xy + view.zw, 0.0, 1.0); }`;
// mode.x: filled with its tint. mode.y: clipped to a rectangle, fading at its top and bottom.
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 uv; in vec4 tint; in vec2 position; in vec2 mode; out vec4 result;
uniform sampler2D picture; uniform vec4 clip;
void main() {
  vec4 texel = texture(picture, uv);
  vec4 color = mode.x > 0.5 ? tint * texel.a : tint * texel;
  if (mode.y > 0.5) {
    if (position.x < clip.x || position.x > clip.x + clip.z) discard;
    color *= clamp(min((position.y - clip.y) / 12.0, (clip.y + clip.w - position.y) / 46.0), 0.0, 1.0);
  }
  result = color;
}`;

const QUAD_FIELDS = 20;        // see writeQuad
const SOLID = 1, CLIPPED = 2, ADDITIVE = 4;
const VERTEX_FIELDS = 10;      // position 2, uv 2, tint 4, mode 2
const MAX_QUADS = 16384;       // 65,536 vertices: all that a 16-bit index can reach
const vertices = new Float32Array(MAX_QUADS * 4 * VERTEX_FIELDS);
let viewLocation, clipLocation;

export function openDrawing() {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  viewLocation = gl.getUniformLocation(program, 'view');
  clipLocation = gl.getUniformLocation(program, 'clip');

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.STREAM_DRAW);
  let offset = 0;
  [2, 2, 4, 2].forEach((size, location) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, VERTEX_FIELDS * 4, offset * 4);
    offset += size;
  });
  const indices = new Uint16Array(MAX_QUADS * 6);
  for (let i = 0; i < MAX_QUADS; i++) indices.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

// Reads one quad at q[i]: texture (-1: a letter), mode, transform (6), corners (4; for a letter: code, style, size),
// part of the texture (4), red, green, blue, alpha. Writes its four vertices as quad number `n`.
// Returns its texture, or null when there is nothing to draw.
function writeQuad(q, i, n) {
  let x0 = q[i + 8], y0 = q[i + 9], x1 = q[i + 10], y1 = q[i + 11], u0 = q[i + 12], v0 = q[i + 13], u1 = q[i + 14], v1 = q[i + 15], texture;
  if (q[i] < 0) {
    const glyph = findGlyph(x0, y0, x1);
    if (!glyph) return null;
    ({ texture, x0, y0, x1, y1, u0, v0, u1, v1 } = glyph);
  } else {
    texture = textureOf(q[i]);
    if (!texture) return null;
  }
  const mode = q[i + 1], alpha = Math.min(1, Math.max(0, q[i + 19]));
  const a = q[i + 2], b = q[i + 3], c = q[i + 4], d = q[i + 5], e = q[i + 6], f = q[i + 7];
  // colours are multiplied by alpha; with an alpha of zero they add to what is behind
  const red = q[i + 16] * alpha, green = q[i + 17] * alpha, blue = q[i + 18] * alpha, opacity = mode & ADDITIVE ? 0 : alpha;
  const solid = mode & SOLID ? 1 : 0, clipped = mode & CLIPPED ? 1 : 0;
  let o = n * 4 * VERTEX_FIELDS;
  for (let k = 0; k < 4; k++) {
    const left = k < 2, top = k === 0 || k === 3;
    const x = left ? x0 : x1, y = top ? y0 : y1;
    vertices[o++] = a * x + c * y + e;
    vertices[o++] = b * x + d * y + f;
    vertices[o++] = left ? u0 : u1;
    vertices[o++] = top ? v0 : v1;
    vertices[o++] = red;
    vertices[o++] = green;
    vertices[o++] = blue;
    vertices[o++] = opacity;
    vertices[o++] = solid;
    vertices[o++] = clipped;
  }
  return texture;
}

function clearScreen(background) {
  const { scale, marginX, marginY, overscan } = viewport;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(Math.floor(marginX), Math.floor(marginY - overscan * scale), Math.ceil(SCREEN_W * scale), Math.ceil((SCREEN_H + 2 * overscan) * scale) + 1);
  gl.clearColor((background >> 16 & 255) / 255, (background >> 8 & 255) / 255, (background & 255) / 255, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

export const drawHost = {
  host_draw(address, size, clip, background) {
    const quads = floatsAt(address, size);
    const batches = [];        // runs of quads that share a texture
    let count = 0;
    for (let i = 0; i + QUAD_FIELDS <= size && count < MAX_QUADS; i += QUAD_FIELDS) {
      const texture = writeQuad(quads, i, count);
      if (!texture) continue;
      if (batches.at(-1)?.texture !== texture) batches.push({ texture, first: count });
      count++;
    }
    clearScreen(background);
    const { scale, marginX, marginY } = viewport, w = canvas.width, h = canvas.height;
    gl.uniform4f(viewLocation, 2 * scale / w, -2 * scale / h, 2 * marginX / w - 1, 1 - 2 * marginY / h);
    gl.uniform4fv(clipLocation, floatsAt(clip, 4));
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, count * 4 * VERTEX_FIELDS);
    batches.forEach(({ texture, first }, k) => {
      const end = batches[k + 1]?.first ?? count;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawElements(gl.TRIANGLES, (end - first) * 6, gl.UNSIGNED_SHORT, first * 12);
    });
  },
};
