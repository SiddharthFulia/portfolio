// The landing liquid: a small fluid grid in raw WebGL2, no library. Everything
// runs on a coarse grid (one cell per 4-8 CSS px); only the last pass is full
// resolution, and only inside the box the liquid touched.
import { VERT, FLOW, DIVERGENCE, PRESSURE, PROJECT, INK, FIELD, REVEAL, DROPS } from './shaders';

const RELAX = 10;          // pressure steps per frame
const CLOSE_AFTER = 1700;  // ms without input after which every drop has closed
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pauseFor = (ms) => new Promise((r) => setTimeout(r, ms));

// Compiles in the background where the browser can, so the page stays smooth.
async function buildPrograms(gl, sources, gone) {
  const later = gl.getExtension('KHR_parallel_shader_compile');
  const made = Object.entries(sources).map(([name, frag]) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
    }
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    return [name, p];
  });
  while (later && !gone() && !made.every(([, p]) => gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))) await pauseFor(12);
  const prog = {};
  for (const [name, p] of made) {
    if (gone() || !gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const key = gl.getActiveUniform(p, i).name;
      u[key.replace('[0]', '')] = gl.getUniformLocation(p, key);
    }
    prog[name] = { p, u };
  }
  return prog;
}

// film: ImageBitmap of the later frame. Resolves to null when this device can't.
export async function createLiquid(canvas, film, { onLost, gone = () => false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const prog = await buildPrograms(gl, { flow: FLOW, div: DIVERGENCE, pre: PRESSURE, proj: PROJECT, ink: INK, field: FIELD, reveal: REVEAL }, gone);
  if (!prog) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  };
  const target = (w, h, inner, format) => {
    const tex = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h, ok };
  };
  const pair = (...a) => ({ a: target(...a), b: target(...a), swap() { [this.a, this.b] = [this.b, this.a]; } });
  const drop = (t) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };

  const picture = texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film);

  let W = 0, H = 0, px = 1, limit = 9, unit = 1, vel, pre, ink, div, field, usable = true;
  const freeGrids = () => [vel?.a, vel?.b, pre?.a, pre?.b, ink?.a, ink?.b, div, field].forEach(drop);

  let raf = 0, last = 0, lastInput = -1e9, running = false, paused = false, slow = 0;
  let view = { fit: [0, 0, 1, 1], calm: [0, 0, 1, 1], chip: [0, 0] };
  const aim = { x: 0, y: 0, on: false }, head = { x: 0, y: 0 };
  const ring = { on: false, x: 0, y: 0, to: 0, ms: 1, t0: 0, r: 0, width: 1, seed: 0 };
  const drops = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, age: 0, life: 0 }));
  const dropData = new Float32Array(DROPS * 4);
  let nextDrop = 0, sinceDrop = 0, swell = 0;
  let box = null; // area touched since waking, CSS px, y up

  const pass = (name, to, uniforms, textures = {}) => {
    const { p, u } = prog[name];
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    let slot = 0;
    for (const k in textures) {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, textures[k]);
      gl.uniform1i(u[k], slot++);
    }
    for (const k in uniforms) {
      const v = uniforms[k];
      if (v.length === undefined) gl.uniform1f(u[k], v);
      else if (v.length === 2) gl.uniform2f(u[k], v[0], v[1]);
      else gl.uniform4fv(u[k], v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const grow = (x, y, r) => {
    if (!box) box = [x - r, y - r, x + r, y + r];
    else box = [Math.min(box[0], x - r), Math.min(box[1], y - r), Math.max(box[2], x + r), Math.max(box[3], y + r)];
  };

  function throwDrop(vx, vy, r) {
    const d = drops[nextDrop = (nextDrop + 1) % DROPS];
    const turn = (Math.random() - 0.5) * 1.1, c = Math.cos(turn), s = Math.sin(turn), k = 0.45 + Math.random() * 0.45;
    Object.assign(d, { x: head.x, y: head.y, vx: (vx * c - vy * s) * k, vy: (vx * s + vy * c) * k, r: r * (0.16 + Math.random() * 0.22), age: 0, life: 0.6 + Math.random() * 0.5 });
  }

  function step(dt, now) {
    const px0 = head.x, py0 = head.y, follow = 1 - Math.exp(-dt * 30);
    head.x += (aim.x - head.x) * follow;
    head.y += (aim.y - head.y) * follow;
    const vx = (head.x - px0) / dt, vy = (head.y - py0) / dt, speed = Math.hypot(vx, vy);
    // Slow: a round pool. Quick: wider. Very quick: drawn out into a ribbon.
    const push = aim.on ? ramp(25, 210, speed) : 0;
    swell += (push - swell) * (1 - Math.exp(-dt * (push > swell ? 14 : 5)));
    const rad = unit * (0.45 + 0.55 * swell) * (62 + 34 * ramp(60, 900, speed) - 38 * ramp(1700, 4600, speed));
    const amp = 2.1 * push;
    const segment = [px0, py0, head.x, head.y];
    if (amp > 0) { grow(head.x, head.y, rad * 3); grow(px0, py0, rad * 3); }
    sinceDrop += dt;
    if (aim.on && speed > 1000 * unit && sinceDrop > 0.045) { sinceDrop = 0; throwDrop(vx, vy, rad); }

    let ringAmp = 0, blow = 0;
    if (ring.on) {
      const t = clamp((now - ring.t0) / ring.ms, 0, 1), was = ring.r;
      ring.r = ring.to * (1 - (1 - t) ** 1.6);
      ringAmp = 2 * ramp(0, 0.08, t) * (1 - ramp(0.72, 1, t));
      blow = Math.min(1500, (ring.r - was) / dt) * 0.5;
      grow(ring.x, ring.y, ring.r * 1.55 + ring.width * 3);
      lastInput = Math.max(lastInput, now - 600);
      if (t === 1) ring.on = false;
    }
    const ringAt = [ring.x, ring.y, ring.r, ring.width * (0.75 + 0.5 * ring.r / Math.max(ring.to, 1))];

    const size = [W, H], vt = [1 / vel.a.w, 1 / vel.a.h], it = [1 / ink.a.w, 1 / ink.a.h];
    const cap = Math.min(1, 1800 / Math.max(speed, 1)) * 0.42;
    pass('flow', vel.b, { uSize: size, uDt: dt, uSeg: segment, uPush: amp > 0 ? [vx * cap, vy * cap] : [0, 0], uRad: rad * 0.8, uFade: 3.2, uRing: ringAt, uBlow: blow, uSeed: ring.seed }, { uVel: vel.a.tex });
    vel.swap();
    pass('div', div, { uTexel: vt }, { uVel: vel.a.tex });
    for (let i = 0; i < RELAX; i++) { pass('pre', pre.b, { uTexel: vt }, { uPre: pre.a.tex, uDiv: div.tex }); pre.swap(); }
    pass('proj', vel.b, { uTexel: vt }, { uVel: vel.a.tex, uPre: pre.a.tex });
    vel.swap();
    pass('ink', ink.b, { uSize: size, uTexel: it, uDt: dt, uTime: (now / 1000) % 600, uSeg: segment, uRad: rad, uAmp: amp, uRing: ringAt, uRingAmp: ringAmp, uSeed: ring.seed, uDry: 3, uRound: 1 - Math.exp(-dt * 14) }, { uInk: ink.a.tex, uVel: vel.a.tex });
    ink.swap();

    drops.forEach((d, i) => {
      if (d.life > 0) {
        d.age += dt;
        const drag = Math.exp(-dt * 3.6);
        d.vx *= drag; d.vy *= drag; d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.age >= d.life) d.life = 0; else grow(d.x, d.y, d.r * 3);
      }
      const t = d.life > 0 ? d.age / d.life : 1;
      dropData.set([d.x, d.y, d.life > 0 ? d.r * Math.sqrt(1 - t * t) : 0, 0], i * 4);
    });
    pass('field', field, { uSize: size, uDrop: dropData }, { uInk: ink.a.tex });
  }

  function paint(now) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!box) return;
    const x0 = clamp(box[0], 0, W), y0 = clamp(box[1], 0, H), x1 = clamp(box[2], 0, W), y1 = clamp(box[3], 0, H);
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(x0 * px), Math.floor(y0 * px), Math.ceil((x1 - x0) * px), Math.ceil((y1 - y0) * px));
    // The room underneath sits deeper than the surface, so it slides a little less.
    const lean = [(head.x / W - 0.5) * -14 * swell, (head.y / H - 0.5) * -10 * swell];
    pass('reveal', null, { uSize: [W, H], uTexel: [1 / field.w, 1 / field.h], uPx: px, uTime: (now / 1000) % 600, uFit: view.fit, uCalm: view.calm, uChip: view.chip, uHead: aim.on ? [head.x, head.y] : [-9999, -9999], uLean: lean }, { uField: field.tex, uFilm: picture });
    gl.disable(gl.SCISSOR_TEST);
  }

  function settle() { // everything has closed: empty the grids and stop
    running = false; box = null; drops.forEach((d) => { d.life = 0; });
    gl.clearColor(0, 0, 0, 0);
    for (const t of [vel.a, vel.b, pre.a, pre.b, ink.a, ink.b, field]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.clear(gl.COLOR_BUFFER_BIT); }
    paint(performance.now());
  }

  function frame(now) {
    raf = 0;
    if (!running || paused) return;
    const real = now - last;
    if (real < 6) { raf = requestAnimationFrame(frame); return; } // very fast screens: 160 steps a second is plenty
    last = now;
    slow = real > 22 && real < 200 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 24 && px > 0.75) { slow = 0; limit = px > 1 ? 1 : 0.75; api.resize(W, H, limit, view); }
    step(clamp(real / 1000, 0.004, 1 / 30), now);
    paint(now);
    if (now - lastInput > CLOSE_AFTER) settle();
    else raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!usable || paused || !W) return;
    if (!running) { running = true; last = performance.now() - 16; }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  const lost = (e) => { e.preventDefault(); usable = false; running = false; onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  const api = {
    get awake() { return running; },
    get scale() { return px; }, // drops by itself on a machine that can't keep up
    // next: { fit: [x, y, w, h] of the film, y down; calm: [cx, cy, rx, ry] and chip: [x, y], y up }
    resize(w, h, scale, next) {
      const same = w === W && h === H;
      W = w; H = h; px = Math.min(scale, limit); view = next;
      unit = clamp(Math.sqrt(w * h) / 1000, 0.62, 1.5);
      canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
      if (!same) {
        freeGrids();
        const cell = Math.max(4, Math.sqrt((w * h) / 100000)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), vw = Math.ceil(gw / 2), vh = Math.ceil(gh / 2);
        vel = pair(vw, vh, gl.RG16F, gl.RG); pre = pair(vw, vh, gl.R16F, gl.RED); ink = pair(gw, gh, gl.R16F, gl.RED);
        div = target(vw, vh, gl.R16F, gl.RED); field = target(gw, gh, gl.R16F, gl.RED);
        usable = [vel.a, pre.a, ink.a].every((t) => t.ok);
        box = null;
      }
      if (usable && !running) paint(performance.now());
      return usable;
    },
    // x, y: CSS px from the top left of the canvas
    move(x, y) {
      aim.x = x; aim.y = H - y;
      if (!aim.on) { aim.on = true; head.x = aim.x; head.y = aim.y; }
      lastInput = performance.now();
      wake();
    },
    leave() { aim.on = false; },
    // A ring of liquid running out from a point.
    burst(x, y, to, ms, width) {
      Object.assign(ring, { on: true, x, y: H - y, to, ms, width: width * unit, t0: performance.now(), r: 0, seed: Math.random() * 40 });
      wake();
    },
    pause(v) { paused = v; if (!v && running) { last = performance.now(); wake(); } },
    destroy() {
      cancelAnimationFrame(raf); running = false; usable = false;
      canvas.removeEventListener('webglcontextlost', lost);
      freeGrids(); gl.deleteTexture(picture); gl.deleteBuffer(buf);
      Object.values(prog).forEach(({ p }) => gl.deleteProgram(p));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  return api;
}
