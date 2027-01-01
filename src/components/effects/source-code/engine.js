// Runs the source-code effect for every picture on the page with one WebGL
// canvas that is never shown: each picture has a small 2D canvas on top of it
// and gets its frame copied over.
//
// A picture below the screen waits as code. Once it scrolls in, the edge runs
// down it and leaves the real picture behind. A picture that is already on
// screen keeps showing; there only a band of code passes over it.
//
// Nothing runs while nothing moves: no frames, no textures, no canvases.
import { getTier } from "../../../lib/perfTier";
import { onFlight, inFlight } from "../flythrough/inFlight";
import { breathe } from "../afterPaint";
import { quiet } from "../quiet";
import { COLS, LETTER, ROWS, drawLetters } from "./letters";
import { FRAG, VERT } from "./shader";

const SWEEP = 780; // ms for one picture, plus a little for tall ones
const LINGER = 700; // ms a picture may stand half in view before it turns anyway
const AHEAD = 600; // px below the screen where a picture gets ready
const items = new Map(); // canvas -> item

let gl = null;
let glass = null; // the hidden canvas
let at = null; // uniform locations
let ready = null; // promise: the shader is built
let dead = false;
let raf = 0;
let last = 0;
let slow = 0;
let near = null;
let view = null;
let offFlight = null;

function shaderPart(type, text) {
  const s = gl.createShader(type);
  gl.shaderSource(s, text);
  gl.compileShader(s);
  return s;
}

const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

// Built once, in a quiet moment: without making the page wait for the graphics
// driver, and never while the first cards are still flying in.
async function build() {
  while (document.querySelector(".fly-land")) await pause(120);
  await quiet(() => dead);
  glass = document.createElement("canvas");
  gl = glass.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) throw new Error("no WebGL2");
  glass.addEventListener("webglcontextlost", (e) => { e.preventDefault(); quit(); });
  const ext = gl.getExtension("KHR_parallel_shader_compile"); // before the link, or asking how far it is would wait for it
  const program = gl.createProgram();
  gl.attachShader(program, shaderPart(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shaderPart(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(program, 0, "at");
  gl.linkProgram(program);
  for (let i = 0; ext && i < 200 && !gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR); i++) await pause(16);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "shader");
  gl.useProgram(program);
  at = Object.fromEntries(["picture", "letters", "crop", "size", "cell", "sheet", "front", "band", "time", "seed", "wait", "blur", "hue"].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  await document.fonts?.ready;
  gl.activeTexture(gl.TEXTURE1);
  texture(drawLetters());
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(at.letters, 1);
  gl.uniform2f(at.sheet, COLS, ROWS);
}

function texture(from) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

const rgb = (el, hue) => {
  el.style.color = hue;
  return (getComputedStyle(el).color.match(/[\d.]+/g) || [255, 200, 90]).slice(0, 3).map((v) => v / 255);
};

// A card without a picture yet still has its tinted tile.
function tile([r, g, b]) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 90;
  const x = c.getContext("2d");
  x.fillStyle = "#16161e";
  x.fillRect(0, 0, 160, 90);
  const wash = x.createRadialGradient(136, -12, 0, 136, -12, 150);
  const hue = `${r * 255}, ${g * 255}, ${b * 255}`;
  wash.addColorStop(0, `rgba(${hue}, 0.55)`);
  wash.addColorStop(1, `rgba(${hue}, 0.05)`);
  x.fillStyle = wash;
  x.fillRect(0, 0, 160, 90);
  return c;
}

const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((yes, no) => {
  img.addEventListener("load", yes, { once: true });
  img.addEventListener("error", no, { once: true });
}));

const live = (it) => items.get(it.canvas) === it && !dead;

// All who came near while the shader was being built wait for the same promise.
// One after the other, or together they hold up the page for half a second.
let line = Promise.resolve();
const turn = () => (line = line.then(breathe));

async function prepare(it) {
  if (it.state !== "far" || dead || inFlight() || getTier() === "low") return;
  it.state = "loading";
  try {
    ready ||= build();
    await ready;
    const img = it.root.querySelector("img");
    if (img) await loaded(img);
    await turn();
    if (!live(it) || it.state !== "loading") return;
    const r = it.root.getBoundingClientRect();
    if (r.bottom < 0) { rest(it, "done"); it.played = true; return; } // passed meanwhile
    if (r.top > window.innerHeight + AHEAD) { it.state = "far"; return; } // `near` tells when it comes back
    const from = img ? await createImageBitmap(img) : tile(it.hue);
    if (!live(it) || it.state !== "loading") { from.close?.(); return; }
    it.tex = texture(from);
    it.w = it.root.clientWidth;
    it.h = it.root.clientHeight;
    const wide = from.width / from.height;
    const box = it.w / it.h;
    it.crop = wide > box ? [(1 - box / wide) / 2, 0, box / wide, 1] : [0, (1 - wide / box) / 2, 1, wide / box];
    from.close?.();
  } catch {
    if (!gl || !at) quit();
    else rest(it, "done");
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, getTier() === "high" ? 2 : 1.25);
  it.canvas.width = Math.round(it.w * dpr);
  it.canvas.height = Math.round(it.h * dpr);
  it.band = Math.min(Math.max(it.h * 0.42, 54), 150);
  it.cell = it.w < 200 ? [5.5, 10] : it.w < 520 ? [7.5, 13] : [9.5, 16.5];
  const top = it.root.getBoundingClientRect().top;
  it.wait = top >= window.innerHeight - 4 ? 1 : 0;
  if (!it.wait && it.played) { rest(it, "done"); return; } // seen already
  it.f = 0;
  it.v = 0;
  it.hold = it.since = null;
  it.state = "armed";
  if (it.wait) draw(it, 0);
  wake();
}

// Lets go of everything the picture held.
function rest(it, state) {
  it.state = state;
  if (it.tex) gl?.deleteTexture(it.tex);
  it.tex = null;
  it.canvas.width = it.canvas.height = 0;
}

function draw(it, now) {
  const { width: w, height: h } = it.canvas;
  if (glass.width < w || glass.height < h) {
    glass.width = Math.max(glass.width, w);
    glass.height = Math.max(glass.height, h);
  }
  gl.viewport(0, 0, w, h);
  gl.bindTexture(gl.TEXTURE_2D, it.tex);
  gl.uniform4fv(at.crop, it.crop);
  gl.uniform2f(at.size, it.w, it.h);
  gl.uniform2fv(at.cell, it.cell);
  const from = it.wait ? -it.band * 0.9 : -it.band * 2;
  gl.uniform1f(at.front, from + it.f * (it.h + it.band * 1.05 - from));
  gl.uniform1f(at.band, it.band);
  gl.uniform1f(at.time, (now / 1000) % 60);
  gl.uniform1f(at.seed, it.seed);
  gl.uniform1f(at.wait, it.wait);
  gl.uniform1f(at.blur, Math.max(0, Math.log2((LETTER * it.w) / (it.cell[0] * w)))); // sharp letters at any size
  gl.uniform3fv(at.hue, it.hue);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const g = (it.g ||= it.canvas.getContext("2d"));
  g.clearRect(0, 0, w, h);
  g.drawImage(glass, 0, glass.height - h, w, h, 0, 0, w, h);
}

function step(now) {
  raf = 0;
  const gone = now - (last || now);
  const dt = Math.min(gone, 40);
  last = now;
  const H = window.innerHeight;
  let busy = false;
  let drawn = 0;
  for (const it of items.values()) {
    if (it.state !== "armed" || !it.inView) continue;
    if (it.root.closest(".fly-arrive")) { busy = true; continue; } // still landing
    const r = it.root.getBoundingClientRect();
    if (r.bottom < 0) { rest(it, "done"); it.played = true; continue; }
    // Half in view, or a moment after it peeked in: the edge sets off.
    if (it.hold === null) {
      const shown = (Math.min(r.bottom, H) - r.top) / r.height;
      if (it.wait && shown < 0.1) continue; // the next scroll looks again
      busy = true;
      it.since ??= now;
      if (it.wait && shown < 0.5 && now - it.since < LINGER) continue;
      it.hold = now + Math.round(r.left / r.width) * 95;
    }
    busy = true;
    if (now < it.hold) continue;
    const want = Math.min(1 / (SWEEP + it.h * 0.8), (1.02 - it.f) / 110);
    it.v += (want - it.v) * (1 - Math.exp(-dt / 80));
    it.f = Math.min(1, it.f + it.v * dt);
    if (it.f > 0.996) { rest(it, "done"); it.played = true; continue; }
    draw(it, now);
    drawn++;
  }
  // Too much for this machine: the pictures are simply there from now on.
  if (drawn) slow = gone > 60 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 14) { quit(); return; }
  if (busy) raf = requestAnimationFrame(step);
  else last = 0;
}

const wake = () => { if (!raf && !dead && !inFlight()) raf = requestAnimationFrame(step); };

function quit() {
  dead = true;
  cancelAnimationFrame(raf);
  raf = 0;
  items.forEach((it) => rest(it, "done"));
}

function watch() {
  near = new IntersectionObserver((list) => {
    for (const { target, isIntersecting } of list) {
      const it = items.get(target.lastSource);
      if (it && isIntersecting) prepare(it);
    }
  }, { rootMargin: `0px 0px ${AHEAD}px 0px` });
  view = new IntersectionObserver((list) => {
    for (const { target, isIntersecting, boundingClientRect: r } of list) {
      const it = items.get(target.lastSource);
      if (!it) continue;
      it.inView = isIntersecting;
      if (isIntersecting) wake();
      else if (r.top >= window.innerHeight - 1 && r.width && (it.state === "done" || it.f > 0)) {
        // Scrolled back up past it: it is code again for the next time.
        rest(it, "far");
        it.f = 0;
        prepare(it);
      }
    }
  });
  window.addEventListener("scroll", wake, { passive: true });
  // The 3D view shows the pictures as they are; afterwards we start over.
  offFlight = onFlight((up) => {
    cancelAnimationFrame(raf);
    raf = last = 0;
    items.forEach((it) => {
      it.played = true;
      rest(it, up ? "done" : "far");
      if (up) return;
      near.unobserve(it.root);
      near.observe(it.root);
    });
  });
}

// Puts the effect on a picture. `canvas` lies on top of it and fills it.
export function addSource(canvas, hue) {
  if (dead) return () => {};
  if (!items.size) watch();
  const root = canvas.parentElement;
  root.lastSource = canvas;
  const it = { canvas, root, hue: rgb(canvas, hue), state: "far", f: 0, v: 0, seed: (items.size * 0.618 + 0.13) % 1, inView: false, played: false, hold: null, since: null };
  items.set(canvas, it);
  canvas.width = canvas.height = 0;
  near.observe(root);
  view.observe(root);
  return () => {
    near.unobserve(root);
    view.unobserve(root);
    rest(it, "done");
    items.delete(canvas);
    if (items.size) return;
    near.disconnect();
    view.disconnect();
    offFlight();
    window.removeEventListener("scroll", wake);
    cancelAnimationFrame(raf);
    raf = last = 0;
  };
}

// Builds the shader ahead of time, so the first picture does not wait for it.
export function warmUp() {
  if (!dead) (ready ||= build()).catch(quit);
}
