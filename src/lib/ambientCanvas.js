// ONE fixed WebGL canvas renders every page's ambient blobs as a sum of
// Gaussians — replacing N divs with filter: blur(70px) that repainted on
// every scroll frame. Visual parity:
//   - the old blob was a radial-gradient (soft) + blur(70px): a Gaussian
//     blurred by a Gaussian is a Gaussian, so sigma_eff = sqrt(s² + 70²).
//   - drift replicates the ambient-drift keyframes (alternate, ease-in-out,
//     per-blob 26/32/29s durations and negative delays).
// Theme colours resolve via getComputedStyle and refresh on "themechange".
// Rendered at 0.75× (high tier) / 0.5× (mid), DPR capped at 2. The blobs drift
// a pixel or two in REST ms, so a page at rest gets ten pictures a second; while
// it scrolls they follow it at up to 60/30. Paused when document.hidden or no
// field is on screen.
// The canvas comes in a quiet moment and fades in: asked for while a page
// starts, the graphics card held it up for half a second. The DOM gradient spans
// in AmbientBackdrop (same gradients, no blur filter) stand there instead without
// WebGL, after a lost context, on the low tier and with reduced motion.
// It lies behind the whole page, so a page with a solid background of its own
// hides it. There it is neither made nor drawn.
import { isCalm } from '../components/effects/calm';
import { buildPrograms } from '../components/effects/gl';
import { quiet } from '../components/effects/quiet';
import { getTier, dropTier } from './perfTier';
import { hasGL, rememberGL } from './webgl';

// Mirrors AmbientBackdrop's BLOB_POSITIONS (fractions instead of % strings).
const BLOBS = [
  { top: -0.10, left: -0.08,               size: 0.46, delay: 0,   dur: 26 },
  { top:  0.35,              right: -0.12, size: 0.40, delay: -9,  dur: 32 },
  {              left: 0.22, bottom: -0.14, size: 0.38, delay: -18, dur: 29 },
];

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform int uCount;
uniform vec2 uCenter[3];
uniform float uSigma[3];
uniform vec3 uColor[3];
uniform float uAlpha[3];
void main() {
  vec3 acc = vec3(0.0);
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    if (i >= uCount) break;
    vec2 d = gl_FragCoord.xy - uCenter[i];
    float g = exp(-dot(d, d) / (uSigma[i] * uSigma[i])) * uAlpha[i];
    acc += uColor[i] * g;
    a += g;
  }
  gl_FragColor = vec4(acc, min(a, 1.0)); // premultiplied
}`;

// ── who draws: true if the spans do (useSyncExternalStore-compatible) ──────
let fallback = null;
const listeners = new Set();
const setFallback = (v) => {
  if (fallback === v) return;
  fallback = v;
  listeners.forEach((l) => l());
};
export const ambientFallbackStore = {
  subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
  get: () => (fallback ??= isCalm() || !hasGL()),
};

// ── canvas singleton ───────────────────────────────────────────────────
const fields = new Set(); // { el, hues, colors, strength, rect }
let stage = 'none'; // 'coming' while it is built, 'ready', or 'never' once it failed
let canvas = null;
let gl = null;
let uni = null;
const REST = 100;
let raf = 0;
let nap = 0;        // the timer between two pictures of a page at rest
let follow = 0;     // until then every frame counts: the page scrolls
let lastFrame = 0;
let lastTime = 0;
let slowMs = 0; // accumulated time spent in >22ms frames
let ro = null;
let sizedFor = '';

// Red, green and blue from 0 to 1. The accent is written as oklch(), and read as
// it stands its three numbers are lightness, chroma and hue: that made the amber
// blob a dark blue one. Mixed in sRGB it comes back as color(srgb r g b).
function channels(color) {
  const [r, g, b] = (color.match(/-?[\d.]+(?:e-?\d+)?/g) || [128, 128, 128]).map(Number);
  const top = color.startsWith('color(') ? 1 : 255;
  return [r, g, b].map((v) => Math.min(1, Math.max(0, v / top)));
}

function resolveColors(field) {
  const el = field.el;
  const prev = el.style.color;
  const colors = field.hues.map((hue) => {
    el.style.color = hue;
    el.style.color = `color-mix(in srgb, ${hue}, ${hue})`; // an older browser leaves the line above
    return channels(getComputedStyle(el).color);
  });
  el.style.color = prev;
  const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ambient-strength')) || 10;
  field.colors = colors;
  field.strength = s / 100;
}

function measure(field) {
  const r = field.el.getBoundingClientRect();
  field.rect = {
    left: r.left + window.scrollX,
    top: r.top + window.scrollY,
    w: r.width,
    h: r.height,
  };
}

function remeasureAll() { fields.forEach(measure); }
function recolorAll() { fields.forEach(resolveColors); wake(); }

async function begin() {
  if (stage !== 'none') return;
  stage = 'coming';
  const left = () => !fields.size;
  await quiet(left);
  if (left()) { stage = 'none'; return; } // the page went before it came to this
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;width:100%;height:100%;opacity:0;transition:opacity 600ms ease-out;';
  gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  rememberGL(!!gl);
  if (!gl) { teardown(); return; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); teardown(); }, { once: true });
  const kit = await buildPrograms(gl, { blobs: [VERT, FRAG] }, () => stage === 'never');
  if (kit) await quiet();
  if (stage === 'never') return;
  if (!kit) { teardown(); return; }
  const { program } = kit.blobs;
  uni = kit.blobs.u;
  document.body.appendChild(canvas);
  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('themechange', recolorAll);
  ro = new ResizeObserver(remeasureAll);

  stage = 'ready';
  fields.forEach(adopt);
  frame(performance.now());
  if (stage !== 'ready') return; // lost again with the first picture
  setFallback(false);
  requestAnimationFrame(() => { if (canvas) canvas.style.opacity = '1'; });
}

function adopt(field) {
  resolveColors(field);
  measure(field);
  ro.observe(field.el);
}

function qualityScale() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  return dpr * (getTier() === 'high' ? 0.75 : 0.5);
}

function sizeCanvas() {
  const q = qualityScale();
  const w = Math.max(1, Math.round(window.innerWidth * q));
  const h = Math.max(1, Math.round(window.innerHeight * q));
  const key = `${w}x${h}`;
  if (sizedFor === key) return;
  sizedFor = key;
  canvas.width = w;
  canvas.height = h;
  gl.viewport(0, 0, w, h);
}

function onResize() { sizedFor = ''; remeasureAll(); wake(); }
function onScroll() { follow = performance.now() + 200; wake(); }
function onVis() {
  if (document.hidden) stopLoop();
  else startLoop();
}

// ease-in-out (≈ cubic-bezier(0.65,0,0.35,1) at ambient speeds)
const easeInOut = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const lerp = (a, b, f) => a + (b - a) * f;

// Keyframes of @keyframes ambient-drift: 0 → (4%,-5%,1.08) → (-5%,4%,0.95)
function driftAt(timeSec, delay, dur) {
  let p = (timeSec - delay) / dur;
  p %= 2;
  if (p < 0) p += 2;
  const e = easeInOut(p < 1 ? p : 2 - p);
  if (e < 0.5) {
    const f = e * 2;
    return { x: lerp(0, 0.04, f), y: lerp(0, -0.05, f), s: lerp(1, 1.08, f) };
  }
  const f = (e - 0.5) * 2;
  return { x: lerp(0.04, -0.05, f), y: lerp(-0.05, 0.04, f), s: lerp(1.08, 0.95, f) };
}

function frame(now) {
  const following = now < follow;
  raf = following ? requestAnimationFrame(frame) : 0;
  if (!following) nap = setTimeout(wake, REST);
  const tier = getTier();
  if (tier === 'low') { setFallback(true); teardown(); return; }

  // Frame monitor: >22 ms from one screen frame to the next, for 2 s of
  // scrolling, drops a tier. The frames between drawings count too: with the cap
  // of the mid tier every drawing is 32 ms after the last one.
  if (lastTime) {
    const dt = now - lastTime;
    if (dt > 22 && dt < 250) slowMs += dt;
    else slowMs = Math.max(0, slowMs - dt);
    if (slowMs > 2000) { slowMs = 0; dropTier(); sizedFor = ''; }
  }
  lastTime = following ? now : 0;

  // fps cap: 60 high / 30 mid
  if (following && now - lastFrame < (tier === 'high' ? 15 : 32)) return;
  lastFrame = now;

  sizeCanvas();
  const q = canvas.width / window.innerWidth;
  const fbH = canvas.height;
  const sx = window.scrollX;
  const sy = window.scrollY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const t = now / 1000;

  gl.scissor(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  for (const field of fields) {
    if (!field.rect) measure(field);
    const { left, top, w, h } = field.rect;
    // viewport-space rect of the (overflow:hidden) container
    const vx = left - sx;
    const vy = top - sy;
    if (vx > vw || vy > vh || vx + w < 0 || vy + h < 0) continue;

    const cx = Math.max(0, vx);
    const cy = Math.max(0, vy);
    const cw = Math.min(vw, vx + w) - cx;
    const ch = Math.min(vh, vy + h) - cy;
    if (cw <= 0 || ch <= 0) continue;
    gl.scissor(Math.floor(cx * q), Math.floor(fbH - (cy + ch) * q), Math.ceil(cw * q), Math.ceil(ch * q));

    const n = Math.min(field.colors.length, 3);
    const centers = new Float32Array(6);
    const sigmas = new Float32Array(3);
    const colors = new Float32Array(9);
    const alphas = new Float32Array(3);

    for (let i = 0; i < n; i++) {
      const b = BLOBS[i];
      const size = b.size * vw; // 46/40/38vw
      const d = driftAt(t, b.delay, b.dur);
      const bx = b.left != null ? b.left * w : w * (1 + (-b.right)) - size;
      const by = b.top != null ? b.top * h : h * (1 + (-b.bottom)) - size;
      const ccx = vx + bx + size / 2 + d.x * size;
      const ccy = vy + by + size / 2 + d.y * size;
      // gradient fell to transparent at 70% of R; blur(70px) folds in as
      // sigma_eff = sqrt(sigma² + 70²)
      const sig = Math.sqrt(Math.pow(0.4 * (size / 2) * d.s, 2) + 70 * 70);
      centers[i * 2] = ccx * q;
      centers[i * 2 + 1] = fbH - ccy * q;
      sigmas[i] = sig * q;
      const col = field.colors[i];
      colors[i * 3] = col[0];
      colors[i * 3 + 1] = col[1];
      colors[i * 3 + 2] = col[2];
      alphas[i] = field.strength;
    }
    gl.uniform1i(uni.uCount, n);
    gl.uniform2fv(uni.uCenter, centers);
    gl.uniform1fv(uni.uSigma, sigmas);
    gl.uniform3fv(uni.uColor, colors);
    gl.uniform1fv(uni.uAlpha, alphas);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

function wake() {
  clearTimeout(nap); nap = 0;
  if (!raf && canvas && fields.size && !document.hidden) raf = requestAnimationFrame(frame);
}
function startLoop() { lastTime = 0; wake(); }
function stopLoop() {
  clearTimeout(nap); nap = 0;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
}

function teardown() {
  stopLoop();
  if (ro) { ro.disconnect(); ro = null; }
  window.removeEventListener('resize', onResize);
  window.removeEventListener('scroll', onScroll);
  document.removeEventListener('visibilitychange', onVis);
  window.removeEventListener('themechange', recolorAll);
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  canvas = null;
  gl = null;
  sizedFor = '';
  stage = 'never';
  setFallback(true);
}

// Something solid around the field? A fixed one has no offsetParent: it reaches past the page.
function covered(el) {
  for (let e = el.offsetParent; e && e !== document.body; e = e.parentElement) {
    if (!/^rgba|\//.test(getComputedStyle(e).backgroundColor)) return true; // no alpha written: opaque
  }
  return false;
}

export function registerAmbientField(el, hues) {
  if (stage === 'none' && isCalm()) { setFallback(true); return () => {}; }
  if (covered(el)) return () => {};
  const field = { el, hues, colors: [], strength: 0.1, rect: null };
  fields.add(field);
  if (stage === 'ready') { adopt(field); startLoop(); } else begin();
  return () => {
    fields.delete(field);
    if (ro) ro.unobserve(el);
    if (!fields.size) stopLoop();
  };
}
