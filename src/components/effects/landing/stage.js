// Decides what the landing liquid does: one burst out of the chip as the page
// opens, then it follows the pointer or a finger, splashes on a press, and
// takes a slow turn round the headline by itself when nobody moves.
import { createLiquid } from './liquid';
import { getTier } from '../../../lib/perfTier';

const CHIP = [0.4926, 0.5956]; // where the chip sits in every frame, 0..1
const BURST_MS = 1500;
const IDLE_FIRST = 4200, IDLE_EVERY = 7000, IDLE_MS = 3000, IDLE_TURNS = 6;
const PRESSABLE = 'a, button, input, [role="button"]';

// A dialog or the big menu is open: the hero is only a backdrop then.
const covered = () => document.body.classList.contains('workshop-open')
  || [...document.querySelectorAll('[role="dialog"]')].some((d) => d.getClientRects().length);
const between = (v, a, b) => Math.min(b, Math.max(a, v));

// root: the hero. host: where the canvas goes. content: the text block.
// playing(): true once the visitor has started the film with the wheel.
export async function startStage({ root, host, content, film, playing, gone, onFail }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'block h-full w-full';
  host.append(canvas);
  const liquid = await createLiquid(canvas, film, { onLost: onFail, gone });
  if (!liquid || gone()) { liquid?.destroy(); canvas.remove(); if (!gone()) onFail(); return null; }

  let seen = false, opened = false, dead = false, timer = 0, turn = 0, turns = 0, lastTouch = -1e9;
  let chip = [0, 0], quiet = [0, 0, 1, 1]; // CSS px, y down
  const FW = film.width, FH = film.height; // read now: the bitmap is closed once the GPU has it
  const maxScale = getTier() === 'high' ? 1.5 : 1;

  const fit = () => {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    // Same maths as object-fit: cover, so the two frames stay in register.
    const s = Math.max(w / FW, h / FH), dw = FW * s, dh = FH * s;
    const at = [(w - dw) / 2, (h - dh) / 2, dw, dh];
    chip = [at[0] + CHIP[0] * dw, at[1] + CHIP[1] * dh];
    const o = root.getBoundingClientRect(), c = content.getBoundingClientRect();
    quiet = [c.left - o.left + c.width / 2, c.top - o.top + c.height / 2, c.width / 2 + 30, c.height / 2 + 34];
    const ok = liquid.resize(w, h, Math.min(window.devicePixelRatio || 1, maxScale), {
      fit: at, chip: [chip[0], h - chip[1]], calm: [quiet[0], h - quiet[1], quiet[2], quiet[3]],
    });
    if (!ok) onFail();
  };
  fit();
  const sizes = new ResizeObserver(fit);
  sizes.observe(root);
  sizes.observe(content);

  const stopTurn = () => { cancelAnimationFrame(turn); turn = 0; };

  // A slow turn round the headline, never across it. On a phone, where the
  // headline fills the width, it crosses above it and then below.
  const takeTurn = () => {
    const w = root.clientWidth, h = root.clientHeight, t0 = performance.now(), n = turns++;
    const [cx, cy, rx, ry] = quiet, wide = w - 2 * rx > 260;
    const ax = Math.min(rx + 130, w / 2 - 50), ay = between(ry + 70, 120, h / 2 - 70);
    const from = n % 2 ? 0.15 : 1.15, dir = n % 4 < 2 ? 1 : -1;
    const go = (now) => {
      const t = Math.min(1, (now - t0) / IDLE_MS), e = 0.5 - 0.5 * Math.cos(Math.PI * t);
      if (wide) {
        const a = Math.PI * (from + dir * e * 1.1);
        liquid.move(cx + Math.cos(a) * ax, cy + Math.sin(a) * ay + 18 * Math.sin(t * 11));
      } else {
        const x = w * (0.5 - 0.62 * Math.cos(Math.PI * 2 * t)), up = t < 0.5;
        const y = up ? Math.max(130, cy - ry - 40) : Math.min(h - 150, cy + ry + 40);
        liquid.move(x, y + 34 * Math.sin(t * 13));
      }
      if (t < 1) turn = requestAnimationFrame(go); else { turn = 0; liquid.leave(); }
    };
    turn = requestAnimationFrame(go);
  };

  const plan = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const free = !playing() && !covered() && performance.now() - lastTouch > IDLE_FIRST;
      if (free && turns < IDLE_TURNS) takeTurn();
      if (turns < IDLE_TURNS) plan(IDLE_EVERY);
    }, ms);
  };

  const open = () => {
    if (opened || dead || !seen || document.hidden) return;
    opened = true;
    const w = root.clientWidth, h = root.clientHeight;
    const far = Math.hypot(Math.max(chip[0], w - chip[0]), Math.max(chip[1], h - chip[1]));
    liquid.burst(chip[0], chip[1], far * 1.2, BURST_MS, 62);
  };

  // ── the visitor ───────────────────────────────────────────────────
  const reach = (x, y) => {
    if (!seen) return null;
    const r = root.getBoundingClientRect(), lx = x - r.left, ly = y - r.top;
    const off = lx < 0 || ly < 0 || lx > r.width || ly > r.height;
    if (off || covered()) { if (!turn) liquid.leave(); return null; }
    stopTurn();
    turns = 0; lastTouch = performance.now();
    plan(IDLE_FIRST + 400);
    return [lx, ly];
  };
  const follow = (x, y) => { const at = reach(x, y); if (at) liquid.move(...at); };
  const onMove = (e) => { if (e.pointerType !== 'touch') follow(e.clientX, e.clientY); };
  const onTouch = (e) => follow(e.touches[0].clientX, e.touches[0].clientY);
  const onDown = (e) => {
    if (e.target.closest?.(PRESSABLE)) return;
    const at = reach(e.clientX, e.clientY);
    if (at) liquid.burst(at[0], at[1], between(root.clientWidth * 0.2, 130, 250), 720, 34);
  };
  const onLeave = () => { if (!turn) liquid.leave(); };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('touchend', onLeave, { passive: true });
  window.addEventListener('touchcancel', onLeave, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  // ── only while it can be seen ─────────────────────────────────────
  const check = () => {
    const on = seen && !document.hidden;
    liquid.pause(!on);
    if (!on) { clearTimeout(timer); stopTurn(); liquid.leave(); return; }
    open();
    plan(IDLE_FIRST);
  };
  const io = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; check(); });
  io.observe(root);
  document.addEventListener('visibilitychange', check);

  return () => {
    dead = true;
    clearTimeout(timer); stopTurn();
    io.disconnect(); sizes.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('touchmove', onTouch);
    window.removeEventListener('touchend', onLeave);
    window.removeEventListener('touchcancel', onLeave);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', check);
    liquid.destroy(); canvas.remove();
  };
}
