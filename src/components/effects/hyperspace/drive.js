// Flies the tunnel: turns arrival, pointer, scroll and time into speed and
// steering. Scroll is only read, never changed.
import { createTunnel, SPAN } from './tunnelGL';
import { onThemeChange } from '../../redesign/theme';
import { getTier } from '../../../lib/perfTier';

// Speeds in tube radii per second
const START = 0.8;       // already moving in the very first frame
const TOP = 3.1;         // comfortable full speed, reached as you arrive
const CRUISE = 1.15;     // what it settles to
const ALIVE = 1.8;       // while the pointer moves about
const SLOW = 0.45;       // while somebody is writing
const LIMIT = 4.5;       // even a hard scroll never goes past this
const ARRIVE = 4200;     // ms of arriving
const LIVELY = 2500;     // ms the pointer keeps it lively after a move

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Frame-rate independent easing: `tau` is the time to cover about 63% of the way.
const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));

const STILL = { travel: 2.2, stretch: 0.7, tail: 0.75, tip: 0, roll: 0, twist: 0.02, zoom: 1, steer: [0, 0] };

// els: { stage, host, glow, words }. Gives { slow(on), stop() }, or null when
// the tunnel cannot be drawn, or `gone()` says that nobody waits for it.
export async function mountTunnel({ stage, host, glow, words }, { still = false, onLost, gone } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const count = small ? 620 : getTier() === 'mid' ? 760 : 1150;
  let dead = false;
  const tunnel = await createTunnel(host, { count, gone, onLost: () => { dead = true; halt(); onLost?.(); } });
  if (!tunnel) return null;

  const maxDpr = still || getTier() !== 'high' ? 1.5 : 2;
  let quality = 1, place = null, stageH = 1;

  const drawStill = () => { if (still && !dead) tunnel.draw({ ...STILL, ...place }); };

  // The tunnel is centred on the words, wherever they are on this screen.
  const measure = () => {
    if (dead || !stage.clientWidth) return;
    const w = stage.clientWidth;
    stageH = stage.clientHeight;
    tunnel.resize(w, stageH, Math.min(window.devicePixelRatio || 1, maxDpr) * quality);
    const x = words.offsetLeft + words.offsetWidth / 2, y = words.offsetTop + words.offsetHeight / 2;
    place = {
      centre: { x, y },
      calm: { x, y, rx: words.offsetWidth / 2 + 20, ry: words.offsetHeight / 2 + 18 },
      // Where the words fill the screen from side to side (a phone), a faint
      // tunnel shows through behind them instead of stopping at their edge.
      quiet: w < 700 ? [0.25, 0.72, 1.2] : [0, 1, 1.75],
      edge: [0, stageH * 0.5],
    };
    stage.style.setProperty('--x', `${x}px`);
    stage.style.setProperty('--y', `${y}px`);
    drawStill();
  };

  tunnel.colours();
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  ro.observe(words);
  measure();
  const offTheme = onThemeChange(() => { if (!dead) { tunnel.colours(); drawStill(); } });

  // ── flight state ──────────────────────────────────────────────────
  let raf = 0, last = 0, flown = 0, onScreen = false, writing = false;
  let travel = 0, speed = START, shown = START, tip = 0.35, prevTop = null, lastMove = -1e9;
  const aim = [0, 0], steer = [0, 0];
  let slow = 0, frames = 0;

  // Drop resolution, then streaks, if this machine cannot keep up.
  const watchCost = (ms) => {
    if (ms > 100) return;
    slow += ms; frames++;
    if (frames < 90) return;
    if (slow / frames > 21 && quality > 0.5) { quality = quality === 1 ? 0.7 : 0.5; measure(); }
    slow = frames = 0;
  };

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const ms = now - last;
    if (ms < 5.5) return; // 240 Hz screens and up: every other frame is plenty
    last = now;
    const dt = clamp(ms / 1000, 0.001, 0.05);
    flown += dt * 1000;
    watchCost(ms);

    // scrolling carries you along the tube, a little further than the page moves
    const { top } = stage.getBoundingClientRect();
    const moved = prevTop === null ? 0 : (prevTop - top) / stageH;
    prevTop = top;

    const target = writing ? SLOW : flown < ARRIVE ? TOP : now - lastMove < LIVELY ? ALIVE : CRUISE;
    speed = ease(speed, target, dt, target > speed ? 0.85 : 1.5);
    const velocity = clamp(speed + clamp(moved / dt, -4, 4) * 1.1, -LIMIT, LIMIT);
    travel = (travel + velocity * dt + SPAN) % SPAN;
    shown = ease(shown, Math.abs(velocity), dt, 0.28);
    const rush = clamp(shown / TOP, 0, 1.3);

    // the tube bends toward the pointer, with a slow sway of its own
    const t = now / 1000, sway = small ? 0.3 : 0.16;
    steer[0] = ease(steer[0], aim[0] * 0.75 + Math.sin(t * 0.31) * sway, dt, 0.5);
    steer[1] = ease(steer[1], aim[1] * 0.6 + Math.cos(t * 0.23) * sway * 0.7, dt, 0.5);
    tip = ease(tip, 0, dt, 0.9); // you level out as you come in

    tunnel.draw({
      travel,
      stretch: rush * 1.25,
      tail: clamp(rush),
      tip,
      roll: -steer[0] * 0.1,
      twist: 0.012 + steer[0] * 0.03,
      zoom: 1.06 - 0.16 * clamp(rush),
      steer,
      ...place,
    }, quality < 0.7 ? 0.6 : 1);

    glow.style.transform = `translate3d(${(steer[0] * 60).toFixed(1)}px, ${(-steer[1] * 40).toFixed(1)}px, 0) scale(${(0.85 + 0.15 * smooth(0, 1, rush)).toFixed(3)})`;
  };

  const start = () => {
    if (raf || still || dead || !onScreen || document.hidden) return;
    last = performance.now();
    prevTop = null;
    raf = requestAnimationFrame(tick);
  };
  function halt() { cancelAnimationFrame(raf); raf = 0; }

  const onMove = (e) => {
    if (e.pointerType === 'touch') return; // on touch the tube sways by itself
    aim[0] = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
    aim[1] = clamp(1 - (e.clientY / window.innerHeight) * 2, -1, 1);
    lastMove = performance.now();
  };
  const onLeave = () => { aim[0] = aim[1] = 0; };
  const onVisible = () => (document.hidden ? halt() : start());

  let io;
  if (!still) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisible);
    io = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1).isIntersecting;
      if (onScreen) start(); else halt();
    });
    io.observe(stage);
  }

  return {
    slow(on) { writing = on; },
    stop() {
      halt();
      io?.disconnect();
      ro.disconnect();
      offTheme();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisible);
      glow.style.transform = '';
      dead = true;
      tunnel.destroy();
    },
  };
}
