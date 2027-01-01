// Draws the pour: how far somebody has scrolled into the footer sets the level,
// the rest is physics. The canvas sticks to the window behind the footer, so
// scrolling stays the browser's own business and is only read here.
import { onThemeChange, currentTheme } from '../../redesign/theme';
import { blend, buildPrograms, closeGL, openGL, sharpness, token, watchPace } from '../gl';
import { TILE, paintTile } from '../lightTile';
import { quiet } from '../quiet';
import { wordBoxes } from '../wordBoxes';
import { DOTS, STREAM, WATER } from './shaders';
import { createSurface } from './surface';

const CONTENT = 1200;     // px the footer's words are wide at most
const FALL = 260, GRAVITY = 1500; // px/s at the edge, px/s² below it
const ROWS = 60;          // of the stream
const REMEMBER = 220;     // steps of 1/60 s the stream knows what was poured
const DROPS = 60, BUBBLES = 46;
const FLOATS = 6;         // per corner of a shape
const SWIFT = 200;        // ms the shaders may take
const LIMIT = { dark: 0.125, light: 0.33 }; // see readable() in shaders.js

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const near = (from, to, dt, time) => from + (to - from) * (1 - Math.exp(-dt / time));
const between = (a, b) => a + Math.random() * (b - a);

function palette() {
  const amber = token('--cat-ai'), rose = token('--rose'), fuchsia = token('--fuchsia'), page = token('--bg-c'), white = [1, 1, 1];
  return currentTheme() === 'light'
    ? { ramp: [blend(amber, white, 0.12), blend(rose, white, 0.36), blend(fuchsia, white, 0.4), blend(fuchsia, white, 0.52)], glow: blend(amber, white, 0.72), stream: blend(rose, white, 0.25), edge: blend(amber, white, 0.86) }
    : { ramp: [blend(blend(amber, rose, 0.62), page, 0.4), blend(rose, page, 0.56), blend(blend(rose, fuchsia, 0.6), page, 0.68), blend(fuchsia, page, 0.86)], glow: amber, stream: blend(rose, amber, 0.25), edge: blend(amber, white, 0.42) };
}

export async function startPour({ foot, box, gone, onFail }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'block h-full w-full';
  const gl = openGL(canvas), began = performance.now();
  const kit = gl && await buildPrograms(gl, { water: WATER, stream: STREAM, dots: DOTS, tile: TILE }, gone);
  if (!kit) { if (gl) closeGL(canvas, gl); if (!gone()) onFail(); return null; }
  // Mostly the shaders are there in no time. If not, somebody may have begun to scroll by now.
  if (performance.now() - began > SWIFT) await quiet(gone);
  if (gone()) { closeGL(canvas, gl); return null; }
  box.append(canvas);

  const live = gl.createBuffer(), shapes = gl.createVertexArray();
  paintTile(gl, kit.tile.program);
  gl.bindVertexArray(shapes);
  gl.bindBuffer(gl.ARRAY_BUFFER, live);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, FLOATS * 4, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FLOATS * 4, 8);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ── Where things are; read when something changes, never per frame ── */
  const surface = createSurface();
  let W = 1, H = 1, windowH = 1, footTop = 0, footH = 1, ratio = 1, most = 2, scroll = window.scrollY;
  let streamX = 0, thick = 1, glowing = [], words = [], hush = new Float32Array(0), buffer = new Float32Array(1);
  const measure = () => {
    const r = box.parentElement.getBoundingClientRect();
    scroll = window.scrollY; windowH = window.innerHeight; footTop = r.top + scroll; footH = r.height;
    W = box.clientWidth || 1; H = box.clientHeight || 1;
    // Beside the words, never behind them: in the margin of the page.
    const margin = Math.max(0, (W - CONTENT) / 2) + 24;
    streamX = W - margin + Math.min(margin / 2, 110);
    thick = clamp(margin / 5, 7, 15);
    glowing = [...foot.querySelectorAll('.text-grad')].map((el) => ({ el, bottom: el.getBoundingClientRect().bottom - r.top, wet: null }));
    words = wordBoxes(foot).map((w) => ({ top: w.top - r.top, bottom: w.bottom - r.top, left: w.left, right: w.right }));
    surface.resize(W);
    if (hush.length !== surface.count) hush = new Float32Array(surface.count);
    buffer = new Float32Array((surface.count * 6 + ROWS * 2 + DROPS + BUBBLES) * FLOATS);
    ratio = sharpness(W, H, most);
    const w = Math.round(W * ratio), h = Math.round(H * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  measure();
  const sizes = new ResizeObserver(measure);
  [box, foot, document.body].forEach((el) => sizes.observe(el));
  window.addEventListener('resize', measure);
  const onScroll = () => { scroll = window.scrollY; };
  window.addEventListener('scroll', onScroll, { passive: true });

  let theme = currentTheme(), colours = palette();
  const offTheme = onThemeChange(() => { theme = currentTheme(); colours = palette(); });

  /* ── The liquid ── */
  let level = 0, filled = 0, rise = 0, time = 0, pace = 0, lastScroll = scroll, busy = 0, rocking = Math.random() * 2, breath = 0;
  let flow = 0, tick = 0, head = 0, canvasTop = 0;
  const poured = new Float32Array(REMEMBER);
  const drops = [], bubbles = [];
  const surfaceAt = (x) => H - level - surface.heightAt(x); // y on the canvas
  const drop = (x, y, vx, vy, r) => { if (drops.length < DROPS) drops.push({ x, y, vx, vy, r }); };
  const bubble = (x, y, vy, r) => { if (bubbles.length < BUBBLES) bubbles.push({ x, y, vy, r, age: 0, sway: Math.random() * 7 }); };
  const splash = (x, y, vx, vy, many) => {
    for (let i = 0; i < many; i++) drop(x + between(-10, 10), y - 3, vx * between(0.1, 0.5) + between(-90, 90), -Math.min(420, 90 + Math.abs(vy) * between(0.15, 0.55) + between(0, 120)), between(1.6, 5));
  };

  // How long a piece of the stream has been falling when it is y below the edge.
  const fallen = (y) => (Math.sqrt(FALL * FALL + 2 * GRAVITY * y) - FALL) / GRAVITY;
  const widthAt = (y) => {
    const t = fallen(y), was = poured[(head - Math.min(REMEMBER - 1, Math.round(t * 60)) + REMEMBER) % REMEMBER];
    return thick * was * Math.sqrt(FALL / (FALL + GRAVITY * t)) * (1 + 1.5 * Math.exp(-y / 7)) * (1 + 0.1 * Math.sin(y * 0.05 - time * 11));
  };
  const streamAt = (y) => streamX + (Math.sin(y * 0.011 - time * 2.6) * 2.4 + Math.sin(time * 0.9) * 2) * Math.min(1, y / 120);

  function move(dt) {
    time += dt;
    const top = footTop - scroll; // the footer's edge in the window
    canvasTop = top >= 0 ? top : Math.min(0, top + footH - H);
    const moved = scroll - lastScroll; lastScroll = scroll;
    const was = pace;
    pace = near(pace, moved / dt, dt, 0.09);
    const into = clamp((windowH - top) / footH);
    // Level: from the bottom of the window up, and over its top at the very end.
    rise += ((into ** 1.08 * (windowH + 46) - filled) * 46 - rise * 9.5) * dt;
    filled = Math.max(0, filled + rise * dt);
    level = filled && filled + H + canvasTop - windowH; // the canvas may reach below the window
    busy = near(busy, clamp(Math.abs(pace) / 1300), dt, Math.abs(pace) > 200 ? 0.15 : 1.1);

    const jolt = clamp((pace - was) * 0.09, -42, 42);
    rocking += dt * 0.7;
    if (Math.abs(jolt) > 0.4) surface.rock(jolt, rocking);

    const want = into < 0.004 || into > 0.975 ? 0 : clamp(0.5 + pace / 1500, 0.08, 1);
    flow = near(flow, want, dt, 0.14);
    for (tick += dt * 60; tick >= 1; tick--) { head = (head + 1) % REMEMBER; poured[head] = flow; }

    const x = streamAt(Math.max(0, surfaceAt(streamX))), y = surfaceAt(x);
    const arriving = y > 4 ? widthAt(y) / thick : 0;
    if (arriving > 0.05) {
      surface.push(x, -arriving * dt * (1500 + 900 * Math.sin(time * 13) + 700 * Math.sin(time * 7.3)), 13 + thick * 0.4);
      if (Math.random() < arriving * dt * 60) drop(x + between(-9, 9), y - 2, between(-120, 120), -between(110, 330), between(1.1, 3.2));
      if (Math.random() < arriving * dt * 26) bubble(x + between(-22, 22), y + between(6, 26), between(60, 210), between(1.6, 5.4));
    }
    if (level > 60 && Math.random() < dt * 1.7) bubble(between(0, W), H + 6, between(-40, -20), between(1.8, 6.5));
    surface.run(dt);

    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i];
      p.vy += 1150 * dt; p.x += p.vx * dt; p.y += p.vy * dt - moved * (canvasTop < 0 || top <= 0 ? 0.6 : 0);
      if (p.y > surfaceAt(p.x) + p.r) { if (p.vy > 0) surface.push(p.x, -p.r * 5, 9); drops.splice(i, 1); }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const p = bubbles[i];
      p.age += dt;
      p.vy = near(p.vy, -(24 + p.r * 11), dt, 0.45);
      p.y += p.vy * dt - moved * 0.18;
      p.x += Math.sin(p.age * 3.1 + p.sway) * 9 * dt;
      if (p.y < surfaceAt(p.x) + p.r) { surface.push(p.x, p.r * 4, 8); bubbles.splice(i, 1); } else if (p.y > H + 60) bubbles.splice(i, 1);
    }
    // The gradient words turn plain a moment before the liquid reaches them.
    const line = canvasTop + H - level;
    for (const w of glowing) {
      const wet = line < top + w.bottom + 34;
      if (w.wet !== wet) { w.wet = wet; w.el.toggleAttribute('data-wet', wet); }
    }
    // The bright rim fades where it passes behind words.
    const fade = 1 - Math.exp(-dt / 0.09), dx = surface.gap;
    const met = words.filter((w) => top + w.bottom > line - 60 && top + w.top < line + 60);
    for (let i = 0; i < hush.length; i++) {
      const y = canvasTop + surfaceAt(i * dx);
      const over = met.some((w) => i * dx > w.left - 16 && i * dx < w.right + 16 && y > top + w.top - 22 && y < top + w.bottom + 22);
      hush[i] += ((over ? 1 : 0) - hush[i]) * fade;
    }
  }

  /* ── The hand ── */
  let hand = null;
  const touch = (x, clientY) => {
    const y = clientY - canvasTop, now = performance.now(), last = hand;
    hand = { x, y, now, under: y > surfaceAt(x) };
    if (!last || now - last.now > 120) return;
    const dt = Math.max(8, now - last.now) / 1000, vx = (x - last.x) / dt, vy = (y - last.y) / dt;
    const deep = Math.abs(y - surfaceAt(x)), reach = Math.exp(-((deep / 64) ** 2));
    const force = clamp(-vy * 0.42, -420, 420) + clamp(Math.abs(vx) * 0.12, 0, 170) * (hand.under ? 1 : -1);
    if (reach > 0.02) {
      surface.push(x, force * reach, 26);
      surface.push(x + Math.sign(vx) * 26, Math.min(140, Math.abs(vx) * 0.11) * reach, 20); // the bow wave
    }
    if (hand.under !== last.under && Math.hypot(vx, vy) > 160) splash(x, surfaceAt(x), vx * 0.5, vy, 8 + Math.round(Math.min(14, Math.abs(vy) / 110)));
    if (hand.under && Math.random() < Math.hypot(vx, vy) / 2600) bubble(x, y, between(-10, 40), between(1.4, 4.4));
  };
  const onMove = (e) => { if (e.pointerType !== 'touch') touch(e.clientX, e.clientY); };
  const onFinger = (e) => { const t = e.touches[0]; if (t) touch(t.clientX, t.clientY); };
  const onPress = (e) => {
    const y = e.clientY - canvasTop, top = surfaceAt(e.clientX);
    surface.push(e.clientX, -210 * Math.exp(-(((y - top) / 120) ** 2)), 24);
    if (y > top) for (let i = 0; i < 7; i++) bubble(e.clientX + between(-14, 14), y + between(-10, 10), between(-60, 30), between(1.6, 5.6));
    else if (top - y < 60) splash(e.clientX, top, 0, 380, 9);
  };
  foot.addEventListener('pointermove', onMove, { passive: true });
  foot.addEventListener('touchmove', onFinger, { passive: true });
  foot.addEventListener('pointerdown', onPress, { passive: true });

  /* ── The picture ── */
  let end = 0;
  const vertex = (x, y, a, b, c, d = 0) => { buffer[end++] = x; buffer[end++] = y; buffer[end++] = a; buffer[end++] = b; buffer[end++] = c; buffer[end++] = d; };
  const swell = (x, layer) => (layer === 0
    ? (3.6 + 8 * busy) * Math.sin(x * 0.0105 - breath * 1.5) + (2 + 4 * busy) * Math.sin(x * 0.023 + breath * 2.1)
    : (6 + 9 * busy) * Math.sin(x * (0.0075 + layer * 0.002) + breath * (layer === 1 ? 1.15 : -0.95) + layer * 2));

  function layer(which) {
    const n = surface.count, dx = surface.gap, lift = which * (9 + 6 * busy), from = end / FLOATS;
    let left = 0;
    for (let i = 0; i < n; i++) {
      const x = i * dx, up = surface.at(i) * (1 - which * 0.32) + swell(x, which) + lift;
      const y = H - level - up, slope = i ? (up - left) / dx : 0;
      left = up;
      const bottom = which ? Math.min(H, y + 130 + lift) : H;
      const froth = clamp(Math.abs(surface.speed(i)) / 260 + busy * 0.35 + Math.exp(-(((x - streamX) / 60) ** 2)) * poured[head]);
      vertex(x, y - 3, -3, slope, froth, hush[i]);
      vertex(x, Math.max(bottom, y), Math.max(bottom, y) - y, slope, froth, hush[i]);
    }
    return [from, n * 2];
  }

  function draw() {
    end = 0;
    const hidden = level > H + 60; // the surface has passed the top
    const back = hidden ? [] : [layer(2), layer(1)], front = layer(0);
    const x0 = streamAt(H), stop = hidden ? 0 : Math.max(0, surfaceAt(x0));
    const strip = [end / FLOATS, ROWS * 2];
    for (let i = 0; i < ROWS; i++) {
      const y = (stop + 50) * (i / (ROWS - 1)) ** 1.7, w = widthAt(y), x = streamAt(y), out = w + 1.5, t = fallen(y) * 1.6 - time * 1.6;
      vertex(x - out, y, -out, w, t); vertex(x + out, y, out, w, t);
    }
    const falling = [end / FLOATS, drops.length];
    for (const p of drops) vertex(p.x, p.y, p.r, 1, 0);
    const rising = [end / FLOATS, bubbles.length];
    for (const p of bubbles) vertex(p.x, p.y, p.r, clamp(p.age * 4) * 0.9, 1);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (level < 0.5 && !flow) return;
    gl.bufferData(gl.ARRAY_BUFFER, buffer.subarray(0, end), gl.DYNAMIC_DRAW);
    const use = ({ program, u }) => {
      gl.useProgram(program);
      gl.uniform2f(u.uSize, W, H);
      gl.uniform1f(u.uTime, time); gl.uniform1f(u.uRatio, ratio);
      gl.uniform1f(u.uLight, theme === 'light' ? 1 : 0); gl.uniform1f(u.uLimit, LIMIT[theme]);
      gl.uniform3fv(u.uRamp, colours.ramp.flat()); gl.uniform3fv(u.uGlow, colours.glow); gl.uniform3fv(u.uEdge, colours.edge); gl.uniform3fv(u.uStream, colours.stream);
      return u;
    };
    let u = use(kit.water);
    gl.uniform1f(u.uDrift, scroll * 0.25);
    back.forEach((part, i) => { gl.uniform1f(u.uBack, 2 - i); gl.drawArrays(gl.TRIANGLE_STRIP, ...part); });
    if (stop > 0) {
      u = use(kit.stream);
      gl.uniform1f(u.uEnd, stop);
      gl.drawArrays(gl.TRIANGLE_STRIP, ...strip);
    }
    use(kit.dots);
    gl.drawArrays(gl.POINTS, ...falling);
    u = use(kit.water);
    gl.uniform1f(u.uBack, 0); gl.uniform1f(u.uDrift, scroll * 0.25);
    gl.drawArrays(gl.TRIANGLE_STRIP, ...front);
    use(kit.dots);
    gl.drawArrays(gl.POINTS, ...rising);
  }

  /* ── The loop: only while the footer is on screen ── */
  let raf = 0, last = 0, seen = false;
  const paced = watchPace(() => { if (most <= 0.75) return false; most = Math.min(ratio, 1.5) * 0.7; measure(); return true; });
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (last) paced(now - last);
    const dt = clamp((now - (last || now - 16)) / 1000, 0.001, 0.05);
    last = now;
    breath += dt * (1 + busy * 1.6);
    move(dt);
    draw();
  };
  const wake = () => {
    const on = seen && !document.hidden;
    if (on && !raf) { last = 0; lastScroll = scroll; raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const watch = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; wake(); });
  watch.observe(foot);
  document.addEventListener('visibilitychange', wake);
  const lost = (e) => { e.preventDefault(); onFail(); };
  canvas.addEventListener('webglcontextlost', lost);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect(); sizes.disconnect(); offTheme();
    window.removeEventListener('resize', measure);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', wake);
    foot.removeEventListener('pointermove', onMove);
    foot.removeEventListener('touchmove', onFinger);
    foot.removeEventListener('pointerdown', onPress);
    glowing.forEach((w) => w.el.removeAttribute('data-wet'));
    canvas.removeEventListener('webglcontextlost', lost);
    closeGL(canvas, gl);
  };
}
