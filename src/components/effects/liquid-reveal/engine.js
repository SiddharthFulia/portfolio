// The liquid itself: a small fluid grid in raw WebGL2, no library.
// Everything runs on a coarse grid (one cell per 4-8 CSS px); only the last
// pass is full resolution, and only inside the box the liquid touched.
import { VERT, FLOW, DIVERGENCE, PRESSURE, PROJECT, INK, FIELD, REVEAL, DROPS } from './shaders';

const RELAX = 12;          // pressure steps per frame
const CLOSE_AFTER = 1900;  // ms without input after which every drop has closed
const DRY = 3;             // how fast ink dries behind the pointer
const FLOOD_MS = 1100;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export async function createLiquid(canvas, { onLost, beforeWake } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

  // Start every compile before asking about any of them, and ask only once they
  // are done: the driver works on them side by side and the page never waits.
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const compile = (frag) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
    }
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    return p;
  };
  const check = (p) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(p, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const prog = {};
  const started = Object.entries({ flow: FLOW, div: DIVERGENCE, pre: PRESSURE, proj: PROJECT, ink: INK, field: FIELD, reveal: REVEAL }).map(([k, src]) => [k, compile(src)]);
  const busy = () => started.some(([, p]) => !gl.getProgramParameter(p, background.COMPLETION_STATUS_KHR));
  for (let n = 0; background && n < 200 && !gl.isContextLost() && busy(); n++) await new Promise(requestAnimationFrame);
  for (const [k, p] of started) {
    prog[k] = check(p);
    if (!prog[k]) return null;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const target = (w, h, inner, format) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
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

  let W = 0, H = 0, px = 1, vel, pre, ink, div, field, usable = true;
  const drawing = gl.createTexture();
  let hasDrawing = false;

  const freeGrids = () => [vel?.a, vel?.b, pre?.a, pre?.b, ink?.a, ink?.b, div, field].forEach(drop);

  let raf = 0, last = 0, lastInput = -1e9, running = false, paused = false, slow = 0;
  // size: how wide it opens. push: how open it stays however slowly it moves.
  // dry: how fast the trail closes. lazy: half the frames are enough.
  const PLAIN = { size: 1, push: 0, dry: DRY, lazy: false };
  const aim = { x: 0, y: 0, on: false, ...PLAIN }, head = { x: 0, y: 0 };
  let dry = DRY;
  const drops = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, age: 0, life: 0 }));
  const dropData = new Float32Array(DROPS * 4);
  let nextDrop = 0, sinceDrop = 0, swell = 0;
  let box = null; // area touched since waking, CSS px, y up
  const flood = { on: false, x: 0, y: 0, from: 0, r: 0, t0: 0, moving: false };
  const farCorner = () => Math.hypot(Math.max(flood.x, W - flood.x), Math.max(flood.y, H - flood.y)) + 60;

  const pass = (name, to, uniforms, textures = {}) => {
    const { p, u } = prog[name];
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    let unit = 0;
    for (const k in textures) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[k]);
      gl.uniform1i(u[k], unit++);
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

  function throwDrop(vx, vy, r, spread = 1.1) {
    const d = drops[nextDrop = (nextDrop + 1) % DROPS];
    const turn = (Math.random() - 0.5) * spread, c = Math.cos(turn), s = Math.sin(turn), k = 0.45 + Math.random() * 0.45;
    Object.assign(d, { x: head.x, y: head.y, vx: (vx * c - vy * s) * k, vy: (vx * s + vy * c) * k, r: r * (0.16 + Math.random() * 0.22), age: 0, life: 0.6 + Math.random() * 0.5 });
  }

  const unitNow = () => clamp(W / 1100, 0.6, 1.05);

  function step(dt, now) {
    const unit = unitNow();
    const px0 = head.x, py0 = head.y, follow = 1 - Math.exp(-dt * 30);
    head.x += (aim.x - head.x) * follow;
    head.y += (aim.y - head.y) * follow;
    const vx = (head.x - px0) / dt, vy = (head.y - py0) / dt, speed = Math.hypot(vx, vy);
    // Slow: a round pool. Quick: wider. Very quick: drawn out into a ribbon.
    // It swells up over the first tenth of a second instead of popping in.
    const push = aim.on ? Math.max(aim.push, ramp(25, 210, speed)) : 0;
    dry += (aim.dry - dry) * (1 - Math.exp(-dt * 2.2));
    swell += (push - swell) * (1 - Math.exp(-dt * (push > swell ? 14 : 5)));
    const rad = aim.size * unit * (0.45 + 0.55 * swell) * (54 + 28 * ramp(60, 900, speed) - 32 * ramp(1500, 4200, speed));
    const amp = 2.1 * push;
    const segment = [px0, py0, head.x, head.y];
    if (amp > 0) { grow(head.x, head.y, rad * 3); grow(px0, py0, rad * 3); }
    sinceDrop += dt;
    if (aim.on && speed > 1000 * unit && sinceDrop > 0.045) { sinceDrop = 0; throwDrop(vx, vy, rad); }

    const size = [W, H], vt = [1 / vel.a.w, 1 / vel.a.h], it = [1 / ink.a.w, 1 / ink.a.h];
    const cap = Math.min(1, 1800 / Math.max(speed, 1)) * 0.42;
    pass('flow', vel.b, { uSize: size, uDt: dt, uSeg: segment, uPush: amp > 0 ? [vx * cap, vy * cap] : [0, 0], uRad: rad * 0.8, uFade: 3.4 }, { uVel: vel.a.tex });
    vel.swap();
    pass('div', div, { uTexel: vt }, { uVel: vel.a.tex });
    for (let i = 0; i < RELAX; i++) { pass('pre', pre.b, { uTexel: vt }, { uPre: pre.a.tex, uDiv: div.tex }); pre.swap(); }
    pass('proj', vel.b, { uTexel: vt }, { uVel: vel.a.tex, uPre: pre.a.tex });
    vel.swap();
    pass('ink', ink.b, { uSize: size, uTexel: it, uDt: dt, uTime: now / 1000, uSeg: segment, uRad: rad, uAmp: amp, uDry: dry, uRound: 1 - Math.exp(-dt * 14) }, { uInk: ink.a.tex, uVel: vel.a.tex });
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
    if (flood.moving) {
      const t = clamp((now - flood.t0) / FLOOD_MS, 0, 1), e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      flood.r = flood.from + ((flood.on ? farCorner() : 0) - flood.from) * e;
      if (t === 1) flood.moving = false;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!hasDrawing || (!box && flood.r <= 0)) return;
    if (flood.r <= 0) {
      const x0 = clamp(box[0], 0, W), y0 = clamp(box[1], 0, H), x1 = clamp(box[2], 0, W), y1 = clamp(box[3], 0, H);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(x0 * px), Math.floor(y0 * px), Math.ceil((x1 - x0) * px), Math.ceil((y1 - y0) * px));
    }
    pass('reveal', null, { uSize: [W, H], uTexel: [1 / field.w, 1 / field.h], uPx: px, uFlood: flood.r, uFloodAt: [flood.x, flood.y], uTime: now / 1000 }, { uField: field.tex, uDrawing: drawing });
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
    if (real < (aim.lazy ? 26 : 6)) { raf = requestAnimationFrame(frame); return; } // very fast screens: 160 steps a second is plenty
    last = now;
    slow = !aim.lazy && real > 24 && real < 200 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && px > 1) { slow = 0; api.resize(W, H, 1); }
    step(clamp(real / 1000, 0.004, aim.lazy ? 1 / 22 : 1 / 30), now);
    paint(now);
    if (now - lastInput > CLOSE_AFTER && !flood.moving) settle();
    else raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!usable || paused || !W) return;
    if (!running) { beforeWake?.(); running = true; last = performance.now() - 16; }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  const lost = (e) => { e.preventDefault(); usable = false; running = false; onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);

  const api = {
    get awake() { return running; },
    resize(w, h, scale) {
      const same = w === W && h === H;
      W = w; H = h; px = scale;
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
      if (!same) {
        freeGrids();
        const cell = Math.max(4, Math.sqrt((w * h) / 110000)), gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), vw = Math.ceil(gw / 2), vh = Math.ceil(gh / 2);
        vel = pair(vw, vh, gl.RG16F, gl.RG); pre = pair(vw, vh, gl.R16F, gl.RED); ink = pair(gw, gh, gl.R16F, gl.RED);
        div = target(vw, vh, gl.R16F, gl.RED); field = target(gw, gh, gl.R16F, gl.RED);
        usable = [vel.a, pre.a, ink.a].every((t) => t.ok);
        box = null;
        if (flood.on) flood.r = farCorner();
      }
      if (usable && !running) paint(performance.now());
      return usable;
    },
    setDrawing(source) {
      gl.bindTexture(gl.TEXTURE_2D, drawing);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      hasDrawing = true;
      if (!running) paint(performance.now());
    },
    // x, y: CSS px from the top left of the canvas
    move(x, y, style) {
      Object.assign(aim, PLAIN, style, { x, y: H - y });
      if (!aim.on) { aim.on = true; swell = 0; head.x = aim.x; head.y = aim.y; }
      lastInput = performance.now();
      wake();
    },
    leave() { aim.on = false; aim.dry = DRY; },
    // Throws loose drops off the head, mostly the way (vx, vy) points.
    burst(count, vx, vy) {
      const r = unitNow() * 54 * aim.size;
      for (let i = 0; i < count; i++) {
        throwDrop(vx, -vy, r, 3.4);
        const d = drops[nextDrop];
        d.r *= 1.35; d.life += 0.35;
      }
    },
    setFlood(on, x, y) {
      Object.assign(flood, { on, x, y: H - y, from: flood.r, t0: performance.now(), moving: true });
      lastInput = Math.max(lastInput, performance.now() - CLOSE_AFTER + FLOOD_MS);
      wake();
    },
    pause(v) { paused = v; if (!v && (running || flood.moving)) { last = performance.now(); wake(); } },
    destroy() {
      cancelAnimationFrame(raf); running = false; usable = false;
      canvas.removeEventListener('webglcontextlost', lost);
      freeGrids(); gl.deleteTexture(drawing); gl.deleteBuffer(buf);
      Object.values(prog).forEach(({ p }) => gl.deleteProgram(p));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  return api;
}
