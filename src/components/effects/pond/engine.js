// The pond behind /osint: a field of heights that rings run through, and the
// picture of the ground, the light and the headline seen through it.
//
// It lies still on the page, not on the window: scrolling moves the field along.
// The loop sleeps once the water has come to rest.
import { onThemeChange, currentTheme } from '../../redesign/theme';
import { buildPrograms, closeGL, openGL, sharpness, token, watchPace } from '../gl';
import { TILE, paintTile } from '../lightTile';
import { wordBoxes } from '../wordBoxes';
import { paintHeadline } from './headline';
import { LOOK, QUAD, STEP } from './shaders';

const CELL = 4;            // CSS pixels
const RATE = 1 / 120;      // s per step
const SPEED = 290;         // px/s a ring travels, from CELL, RATE and the 0.36 in STEP
const CALM = 6.5;          // s until the water rests
const WET = 1.9;           // s a passing ring keeps the headline moving
const ALONE = [5200, 8600]; // ms between two drops that fall by themselves
const ROUNDS = 12;         // then they stop until somebody is there again
const HUSH = 16;           // CSS pixels per dot of the map of words
const LIMIT = { dark: [0.42, 0.05], light: [0.34, 0.52] }; // brightness in the open and behind words, there for 4.5:1

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const between = (a, b) => a + Math.random() * (b - a);

export async function startPond({ root, box, gone, onFail }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pond-water';
  const gl = openGL(canvas);
  const floats = gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const kit = floats && await buildPrograms(gl, { step: [QUAD, STEP], look: [QUAD, LOOK], tile: TILE }, gone);
  if (!kit) { if (gl) closeGL(canvas, gl); if (!gone()) onFail(); return null; }

  const tile = paintTile(gl, kit.tile.program), words = gl.createTexture(), hush = gl.createTexture(), corners = gl.createBuffer();
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const plain = (texture) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  const field = () => ({ texture: gl.createTexture(), target: gl.createFramebuffer() });
  let now = field(), next = field();

  /* ── Where things are; read when something changes, never per frame ── */
  let W = 1, H = 1, cols = 1, rows = 1, ratio = 1, most = 2, rootH = 1, scroll = window.scrollY, slipRow = null, fresh = 0, stale = true; // the map of words is drawn anew until `fresh`, and once whenever `stale`
  const top = () => clamp(scroll, 0, Math.max(0, rootH - H)); // of the canvas, on the page
  const measure = () => {
    W = box.clientWidth || 1; H = box.clientHeight || 1; rootH = root.offsetHeight; scroll = window.scrollY;
    ratio = sharpness(W, H, most);
    const w = Math.round(W * ratio), h = Math.round(H * ratio), c = Math.ceil(W / CELL), r = Math.ceil(H / CELL) + 1;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; head.key = ''; }
    if (c !== cols || r !== rows) {
      cols = c; rows = r;
      for (const f of [now, next]) {
        plain(f.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f.target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.texture, 0);
      }
    }
    stale = true; fresh = performance.now() + 1000;
    wake();
  };

  /* ── What falls in ── */
  // Every y from here on is one on the page.
  let clock = 0, stirred = -1e9, push = 0, stroke = [0, 0, 0, 0], hand = null, walked = 0;
  const falling = []; // { at, x, y, radius, deep }
  const drop = (x, y, deep, radius, wait = 0) => { falling.push({ at: clock + wait, x, y, radius, deep }); stirred = clock + wait; wake(); };
  // A stone: it goes in, the water closes over it, and jumps.
  const plop = (x, y, size = 1) => { drop(x, y, 26 * size, 17 * size); drop(x, y, -13 * size, 13 * size, 0.13); drop(x, y, 10 * size, 14 * size, 0.3); };

  /* ── The headline ── */
  const head = { key: '', x: 0, y: 0, w: 0, h: 0, until: 0, from: 1e9, h1: null, tried: 0 };
  // A ring that starts here reaches the headline a little later and leaves it again.
  const reach = (x, y) => {
    if (!head.w) return;
    const far = Math.hypot(Math.max(head.x - x, 0, x - head.x - head.w), Math.max(head.y - y, 0, y - head.y - head.h));
    const at = clock + Math.max(0, far - 50) / SPEED, away = at + head.w / SPEED + WET;
    head.from = clock < head.until ? Math.min(head.from, at) : at;
    head.until = Math.max(head.until, away);
  };
  const lift = () => { if (head.h1) head.h1.removeAttribute('data-under'); };
  function refreshHead() {
    const h1 = root.querySelector('.pond-over'), key = h1 ? `${h1.getAttribute('aria-label')}|${W}|${ratio}|${currentTheme()}|${document.fonts.status}` : '';
    if (key === head.key && h1 === head.h1) return;
    lift();
    head.w = 0; head.h1 = h1; head.key = '';
    // Not as sharp as the page: leave the real one alone.
    if (!h1 || ratio < Math.min(window.devicePixelRatio, 1.75) - 0.01) return;
    const y = window.scrollY, picture = paintHeadline(h1, ratio);
    if (!picture) return;
    plain(words);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.canvas);
    Object.assign(head, { key, x: picture.x, y: picture.y + y, w: picture.w, h: picture.h });
  }

  // Where words stand the light stays low. A map of the page, small and soft.
  const map = document.createElement('canvas').getContext('2d');
  function refreshHush() {
    stale = false;
    const w = map.canvas.width = Math.ceil(W / HUSH), h = map.canvas.height = Math.min(4096, Math.ceil(rootH / HUSH));
    map.fillStyle = '#fff';
    for (const b of wordBoxes(root)) map.fillRect(b.left * w / W - 0.7, (b.top + scroll) * h / rootH - 0.7, b.width * w / W + 1.4, b.height * h / rootH + 1.4);
    plain(hush);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map.canvas);
  }

  /* ── One frame ── */
  const colours = {};
  const recolour = () => {
    Object.assign(colours, { light: currentTheme() === 'light' ? 1 : 0, uPage: token('--bg-c'), uAmber: token('--cat-ai'), uRose: token('--rose'), uFuchsia: token('--fuchsia') });
    colours.limit = colours.light ? LIMIT.light : LIMIT.dark;
    head.key = '';
    wake();
  };
  const water = (u) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, now.texture); gl.uniform1i(u.uWater, 0); };

  function step(shift) {
    const { program, u } = kit.step, due = [];
    for (let i = falling.length - 1; i >= 0 && due.length < 8; i--) if (falling[i].at <= clock) due.push(...falling.splice(i, 1));
    due.forEach((d) => reach(d.x, d.y));
    gl.useProgram(program);
    gl.viewport(0, 0, cols, rows);
    gl.bindFramebuffer(gl.FRAMEBUFFER, next.target);
    water(u);
    gl.uniform2i(u.uCells, cols, rows);
    gl.uniform1i(u.uShift, shift);
    gl.uniform1i(u.uCount, due.length);
    if (due.length) gl.uniform4fv(u.uDrops, due.flatMap((d) => [d.x / CELL, d.y / CELL - slipRow, d.radius / CELL, d.deep]));
    if (push) gl.uniform4f(u.uStroke, stroke[0] / CELL, stroke[1] / CELL - slipRow, stroke[2] / CELL, stroke[3] / CELL - slipRow);
    gl.uniform1f(u.uPush, push);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    [now, next] = [next, now];
  }

  function draw() {
    const { program, u } = kit.look, y = top();
    const under = head.w > 0 && clock >= head.from && clock < head.until && performance.now() - scrolled > 140;
    if (head.h1) head.h1.toggleAttribute('data-under', under);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    water(u);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tile); gl.uniform1i(u.uTile, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, words); gl.uniform1i(u.uWords, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, hush); gl.uniform1i(u.uHush, 3); gl.uniform1f(u.uPageH, rootH);
    gl.uniform2f(u.uSize, W, H);
    gl.uniform1f(u.uCell, CELL); gl.uniform1f(u.uSlip, y - slipRow * CELL); gl.uniform1f(u.uTop, y); gl.uniform1f(u.uEnd, rootH - y); gl.uniform1f(u.uRatio, ratio);
    gl.uniform4f(u.uBox, head.x, Math.round((head.y - y) * ratio) / ratio, head.w, head.h);
    gl.uniform1f(u.uHead, under ? 1 : 0);
    gl.uniform1f(u.uLight, colours.light); gl.uniform2f(u.uLimit, ...colours.limit);
    for (const name of ['uPage', 'uAmber', 'uRose', 'uFuchsia']) gl.uniform3fv(u[name], colours[name]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let raf = 0, last = 0, owed = 0, seen = false, scrolled = -1e9;
  const paced = watchPace(() => { if (most <= 0.8) return false; most = Math.min(ratio, 1.6) * 0.65; measure(); return true; });
  const frame = (t) => {
    raf = 0;
    if (last) paced(t - last);
    owed += Math.min(0.05, last ? (t - last) / 1000 : 0.017);
    last = t;
    if (t - head.tried > 260) { head.tried = t; refreshHead(); if ((stale || t < fresh) && t - scrolled > 120) refreshHush(); }
    const row = Math.floor(top() / CELL);
    let shift = slipRow === null ? 0 : row - slipRow;
    slipRow = row;
    if (shift && owed < RATE) owed = RATE;
    for (; owed >= RATE; owed -= RATE) { clock += RATE; step(shift); shift = 0; push = 0; }
    draw();
    if (clock - stirred < CALM) raf = requestAnimationFrame(frame); else { last = 0; owed = 0; }
  };
  function wake() { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); }
  // Out of sight the water stands still at once, and goes on from there.
  const rest = () => { cancelAnimationFrame(raf); raf = 0; last = 0; owed = 0; };

  /* ── The hand, the keys and the scroll ── */
  let alone = 0, left = ROUNDS;
  const byItself = (ms) => {
    clearTimeout(alone);
    alone = setTimeout(() => {
      if (!seen || document.hidden || !left) return;
      left--;
      const narrow = W < 640;
      plop(between(narrow ? 0.55 : 0.5, 0.95) * W, scroll + between(0.1, narrow ? 0.9 : 0.75) * H, between(0.55, 0.9));
      byItself(between(...ALONE));
    }, ms);
  };
  const somebody = () => { left = ROUNDS; byItself(between(...ALONE)); };
  const over = (x, clientY) => {
    const y = clientY + scroll, t = performance.now();
    if (hand && t - hand.t < 160) {
      const way = Math.hypot(x - hand.x, y - hand.y);
      stroke = push ? [stroke[0], stroke[1], x, y] : [hand.x, hand.y, x, y];
      push = clamp((way / Math.max(8, t - hand.t)) * 3, 0.9, 3.8);
      stirred = clock; walked += way;
      reach(x, y);
      if (walked > 130) { walked = 0; drop(x, y, 7, 12); }
      wake();
    }
    hand = { x, y, t };
    somebody();
  };
  const onMove = (e) => { if (e.pointerType !== 'touch') over(e.clientX, e.clientY); };
  const onFinger = (e) => { const t = e.touches[0]; if (t) over(t.clientX, t.clientY); };
  const onPress = (e) => { plop(e.clientX, e.clientY + scroll, 1.15); somebody(); };
  // A key pressed in a field: a small ring where its letter lands.
  const pen = document.createElement('canvas').getContext('2d');
  const onType = (e) => {
    const field = e.target;
    if (field.tagName !== 'INPUT') return;
    const s = getComputedStyle(field), r = field.getBoundingClientRect();
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const width = pen.measureText(field.value.slice(0, field.selectionStart ?? undefined)).width - field.scrollLeft;
    drop(clamp(r.left + parseFloat(s.paddingLeft) + width, r.left, r.right), r.top + r.height / 2 + scroll, 15, 15);
    somebody();
  };
  // The field types a few examples by itself at first: the same rings (ClueField).
  const onGhost = (e) => { const r = e.target.getBoundingClientRect(); drop(r.right, r.top + r.height / 2 + scroll, 11, 15); };
  const onScroll = () => { scroll = window.scrollY; scrolled = performance.now(); stale = true; wake(); };

  const sizes = new ResizeObserver(measure);
  sizes.observe(box); sizes.observe(root);
  // New words may still be sliding into place, hence the second above. The field's own typing moves none.
  const news = new MutationObserver((list) => { if (list.some((m) => !m.target.closest('form'))) { stale = true; fresh = performance.now() + 1000; } });
  news.observe(root, { childList: true, subtree: true });
  const offTheme = onThemeChange(recolour);
  const onHide = () => { last = 0; if (!document.hidden) { wake(); byItself(900); } };
  const watch = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; if (!seen) return rest(); last = 0; wake(); byItself(1500); });
  watch.observe(root);
  const lost = (e) => { e.preventDefault(); onFail(); };
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('scroll', onScroll, { passive: true, capture: true }); // lists that scroll by themselves too
  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('touchmove', onFinger, { passive: true });
  root.addEventListener('pointerdown', onPress, { passive: true });
  root.addEventListener('input', onType);
  root.addEventListener('pond:key', onGhost);

  measure(); recolour();
  box.append(canvas);
  // On landing two stones fall beside the headline, and their rings meet.
  const wide = W >= 640, first = Math.min(H * 0.26, 210);
  if (scroll < 200) { plop(W * (wide ? 0.62 : 0.72), first, 1.25); setTimeout(() => !gone() && plop(W * (wide ? 0.84 : 0.2), first * (wide ? 1.35 : 2.1), 1), 620); }

  return () => {
    cancelAnimationFrame(raf); clearTimeout(alone); seen = false;
    lift();
    watch.disconnect(); sizes.disconnect(); news.disconnect(); offTheme();
    canvas.removeEventListener('webglcontextlost', lost);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('scroll', onScroll, { capture: true });
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('touchmove', onFinger);
    root.removeEventListener('pointerdown', onPress);
    root.removeEventListener('input', onType);
    root.removeEventListener('pond:key', onGhost);
    closeGL(canvas, gl);
  };
}
