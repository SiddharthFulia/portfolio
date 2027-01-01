// The tunnel renderer: raw WebGL2, one draw call, no scene graph.
// createTunnel(host) adds its own canvas and returns { resize, colours, draw, destroy },
// or null when WebGL2 is missing.
import { VERT, FRAG } from './shaders';
import { cssVar, currentTheme } from '../../redesign/theme';

export const SPAN = 13;     // length of the tube before it repeats
const LANES = 60;           // tiles sit in lanes round the wall
const SEGMENTS = 7;         // bends per streak
const TAU = Math.PI * 2;

const UNIFORMS = ['uTravel', 'uStretch', 'uSpan', 'uScale', 'uTip', 'uRoll', 'uTwist', 'uMinHalf', 'uHalf', 'uCentre',
  'uSteer', 'uPal', 'uCalm', 'uQuiet', 'uEdge', 'uHeight', 'uTail', 'uCover', 'uGain'];

// Small seeded generator, so the tunnel looks the same on every visit.
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function buildStreaks(count) {
  const rnd = seeded(7);
  const data = new Float32Array(count * 8);
  for (let i = 0; i < count; i++) {
    const angle = (Math.floor(rnd() * LANES) + 0.5) / LANES * TAU;
    const panel = rnd() < 0.16; // a few wide, faint tiles between the fine lines
    // colour runs round the wall: amber, rose, fuchsia, with plain light between
    const round = (angle / TAU + rnd() * 0.22) % 1;
    const tint = rnd() < 0.5 ? 0 : round < 0.42 ? 1 : round < 0.74 ? 2 : 3;
    data.set([
      angle,
      rnd() * SPAN,
      panel ? 0.03 + rnd() * 0.012 : 0.0022 + rnd() * rnd() * 0.0075,
      panel ? 1.06 : 0.94 + rnd() * 0.12,
      tint,
      panel ? 0.1 + rnd() * 0.1 : 0.4 + rnd() * 0.5,
      panel ? 0.12 + rnd() * 0.16 : 0.08 + rnd() * 0.22,
      rnd(),
    ], i * 8);
  }
  return data;
}

// Compiles in the background where the browser can. Asked for before the link,
// or the question how far it is would wait for the compiler.
async function compile(gl, gone) {
  const later = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  for (let i = 0; later && i < 200 && !gone() && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR); i++) await new Promise((done) => { setTimeout(done, 16); });
  return !gone() && gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

// Tokens come as "R G B" channels or "#rrggbb".
function toRgb(value) {
  if (value.startsWith('#')) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  return value.split(/\s+/).slice(0, 3).map((v) => Number(v) / 255);
}

export async function createTunnel(host, { count = 900, onLost, gone = () => false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hyperspace-canvas';
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
  const program = gl && await compile(gl, gone);
  if (!program) { gl?.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  host.append(canvas);

  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const strip = [];
  for (let i = 0; i <= SEGMENTS; i++) strip.push(-1, i / SEGMENTS, 1, i / SEGMENTS);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const streaks = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, streaks);
  gl.bufferData(gl.ARRAY_BUFFER, buildStreaks(count), gl.STATIC_DRAW);
  for (const loc of [1, 2]) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 32, (loc - 1) * 16);
    gl.vertexAttribDivisor(loc, 1);
  }

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(u.uSpan, SPAN);

  let w = 1, h = 1, dpr = 1;

  const lost = (e) => { e.preventDefault(); canvas.remove(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    resize(cssW, cssH, ratio) {
      dpr = ratio;
      w = Math.max(1, Math.round(cssW * dpr));
      h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uHalf, w / 2, h / 2);
      gl.uniform1f(u.uHeight, h);
      gl.uniform1f(u.uMinHalf, 0.65 * Math.max(1, dpr * 0.8));
    },

    colours() {
      const light = currentTheme() === 'light';
      const names = [light ? '--ink-3-c' : '--ink-1-c', '--accent-c', '--rose', '--fuchsia'];
      gl.uniform3fv(u.uPal, names.flatMap((n) => toRgb(cssVar(n, host))));
      gl.uniform1f(u.uCover, light ? 1 : 0.35); // glow on dark, ink on paper
      gl.uniform1f(u.uGain, light ? 0.8 : 0.85);
    },

    // s: travel, stretch, tail, tip, roll, twist, zoom, steer[x,y], and in CSS px
    // centre{x,y} (where the tube leads), edge[top,bottom], calm{x,y,rx,ry}, and quiet[light,from,to]
    draw(s, visible = 1) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uTravel, s.travel);
      gl.uniform1f(u.uStretch, s.stretch);
      gl.uniform1f(u.uTail, s.tail);
      gl.uniform1f(u.uTip, s.tip);
      gl.uniform1f(u.uRoll, s.roll);
      gl.uniform1f(u.uTwist, s.twist);
      gl.uniform1f(u.uScale, 0.62 * Math.sqrt(w * h) * s.zoom);
      gl.uniform2f(u.uSteer, s.steer[0], s.steer[1]);
      gl.uniform2f(u.uCentre, s.centre.x * dpr - w / 2, h / 2 - s.centre.y * dpr);
      gl.uniform2f(u.uEdge, s.edge[0] * dpr, s.edge[1] * dpr);
      gl.uniform4f(u.uCalm, s.calm.x * dpr, h - s.calm.y * dpr, s.calm.rx * dpr, s.calm.ry * dpr);
      gl.uniform3f(u.uQuiet, ...s.quiet);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, Math.round(count * visible));
    },

    destroy() {
      canvas.removeEventListener('webglcontextlost', lost);
      gl.deleteBuffer(quad);
      gl.deleteBuffer(streaks);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
