// What the water effects (pour, pond) share: a WebGL2 context, shaders built
// without holding up the page, the site's colours, and a watch on slow frames.
import { dropTier, getTier } from '../../lib/perfTier';
import { cssVar } from '../redesign/theme';

const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

export const openGL = (canvas) => canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });

/** sources: { name: [vertex, fragment] }. Gives { name: { program, u } }, or null when that is not possible here. */
export async function buildPrograms(gl, sources, gone) {
  // Asked for before the first link: only programs linked after that can say
  // "not yet". For the others the question itself waits for the compiler.
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  const made = Object.entries(sources).map(([name, parts]) => {
    const program = gl.createProgram();
    parts.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    });
    gl.linkProgram(program);
    return { name, program };
  });
  const busy = () => ext && made.some((m) => !gl.getProgramParameter(m.program, ext.COMPLETION_STATUS_KHR));
  for (let i = 0; i < 200 && !gone() && !gl.isContextLost() && busy(); i++) await pause(16);
  if (gone() || made.some((m) => !gl.getProgramParameter(m.program, gl.LINK_STATUS))) return null;
  return Object.fromEntries(made.map(({ name, program }) => {
    const u = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const id = gl.getActiveUniform(program, i).name.replace('[0]', '');
      u[id] = gl.getUniformLocation(program, id);
    }
    return [name, { program, u }];
  }));
}

export function closeGL(canvas, gl) {
  gl.getExtension('WEBGL_lose_context')?.loseContext(); // takes every buffer and texture along
  canvas.remove();
}

/** A colour token of the site as [r, g, b] from 0 to 1. */
export function token(name) {
  const v = cssVar(name);
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
  return v.split(/\s+/).slice(0, 3).map((c) => Number(c) / 255);
}
export const blend = (a, b, share) => a.map((v, i) => v + (b[i] - v) * share);

/** Pixels of the canvas per CSS pixel. */
export function sharpness(w, h, most = 2) {
  const limit = getTier() === 'mid' ? 1.25 : Math.min(w, h) < 600 ? 1.75 : 2;
  return Math.min(window.devicePixelRatio || 1, limit, most, Math.sqrt(6.2e6 / (w * h)));
}

// Told the length of every frame. When they stay slow for two seconds, `coarser`
// takes a step down; if it has none left, the whole page drops a tier.
export function watchPace(coarser) {
  let slow = 0;
  return (ms) => {
    slow = ms > 22 && ms < 250 ? slow + ms : Math.max(0, slow - ms);
    if (slow < 2000) return;
    slow = 0;
    if (!coarser()) dropTier();
  };
}
