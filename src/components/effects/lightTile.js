// The web of light that waves throw on the ground, painted once into a texture
// that repeats: r the web, g soft bands for rays.
import { HASH } from './hash';

export const TILE = [`#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos; gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 colour;
const float TAU = 6.2831853, CELLS = 7.0;
${HASH}
vec2 spot(vec2 p) { p = mod(p, CELLS); return vec2(hash(p), hash(p + 50.0)); } // where in its cell a point lies
void main() {
  vec2 p = vUv + 0.045 * sin(TAU * (vUv.yx * vec2(2.0, 3.0) + vec2(0.1, 0.6))) + 0.022 * sin(TAU * (vUv.yx * vec2(5.0, 4.0) + 0.3));
  p *= CELLS;
  vec2 cell = floor(p), f = p - cell;
  float one = 9.0, two = 9.0; // the nearest point and the one after it
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); float d = length(o + spot(cell + o) - f);
    if (d < one) { two = one; one = d; } else two = min(two, d);
  }
  float web = 0.16 + 0.84 * exp(-(two - one) * 9.0) + 0.3 * one * one;
  float bands = 0.5 + 0.25 * sin(TAU * (vUv.x * 7.0 + 0.2 * sin(TAU * vUv.y * 2.0))) + 0.25 * sin(TAU * (vUv.x * 11.0 + vUv.y * 3.0 + 0.4));
  colour = vec4(web, bands * bands, 0.0, 1.0);
}`];

const SIZE = 512;

/** Runs the TILE program once. Leaves the texture bound, with the page's own frame buffer back in place. */
export function paintTile(gl, program) {
  const tile = gl.createTexture(), target = gl.createFramebuffer(), corners = gl.createBuffer(), shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, tile);
  gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, SIZE, SIZE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tile, 0);
  gl.viewport(0, 0, SIZE, SIZE);
  gl.useProgram(program);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target); gl.deleteBuffer(corners); gl.deleteVertexArray(shape);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tile;
}
