// Runs the photo spiral: scroll moves you through it, time keeps it turning,
// and the pointer takes a picture off the wall. Scroll is only read.
import { ASPECT, END, OUT, TAU, assign, clamp, lattice, middle, profile, smooth } from './shape.js';
import { PLANS, frameAt, range, toScreen } from './frame.js';
import { createRenderer } from './gl.js';
import { currentTheme, onThemeChange } from '../../redesign/theme';
import { getTier } from '../../../lib/perfTier';
import list from './pictures/list.json';
import summary from './pictures/summary.json';
import darkLarge from './pictures/dark.webp';
import lightLarge from './pictures/light.webp';
import darkSmall from './pictures/dark-small.webp';
import lightSmall from './pictures/light-small.webp';

const ATLAS = { large: { dark: darkLarge, light: lightLarge }, small: { dark: darkSmall, light: lightSmall } };
const SHEET = { count: list.length, cols: summary.cols };
const TURN = 0.055;      // radians per second while nothing else happens
const FOLLOW = 0.13;     // seconds the view trails the scrollbar
const SETTLED = 0.12;    // screens per second: slower than this and pictures can be picked
const CLEAR = 0.58;       // progress at which the light starts to open
const OPEN = 0.7;        // from here the next section can be used, not the wall
const LIFT = 0.16;       // seconds for a picture to come off the wall

const breathe = () => new Promise((done) => { setTimeout(done, 0); });
// Frame-rate independent easing: `tau` is the time to cover about 63% of the way.
const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));

// Each atlas is fetched once per visit, however often the section comes and goes.
const files = new Map();
const fetchAtlas = (url, priority = 'auto') => {
  if (!files.has(url)) {
    const file = fetch(url, { priority }).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.blob(); });
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return files.get(url);
};
const load = async (url) => createImageBitmap(await fetchAtlas(url), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const screenSize = () => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 'small' : 'large');

// Gets the pictures on their way before the section is near.
export const warm = () => { fetchAtlas(ATLAS[screenSize()][currentTheme()], 'low').catch(() => {}); };

// els: { track, stage, host, link, name, words, scrim, glow, iris }, and next:
// the section you come out at. onFail: it can't be shown.
export function mount({ track, stage, host, link, name, words, scrim, glow, iris, next }, { onFail }) {
  const size = screenSize();
  const plan = PLANS[size];
  const quit = new AbortController(), { signal } = quit;
  let renderer = null, canvas = null, raf = 0, dead = false, onScreen = false, crashes = 0;
  let theme = currentTheme(), swap = 1, show = 0;
  let width = 1, height = 1, quality = 1;

  // ── The wall ──
  const wall = lattice(range(plan)), { tiles, w, h, tilt } = wall;
  // Corners of every picture on the unrolled wall, for the pointer.
  const CORNERS = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
  const cornersOf = (t) => CORNERS.map(([x, y]) => {
    const px = x * w, py = y * h;
    const [r, Y] = profile(t.u + px * Math.sin(tilt) + py * Math.cos(tilt)), c = middle(Y);
    return [t.angle + px * Math.cos(tilt) - py * Math.sin(tilt), r, Y, c[0], c[1]];
  });
  let corners = null;
  // Which picture goes where, a few milliseconds at a time.
  const hangPictures = async () => {
    if (corners) return;
    const found = [];
    let since = performance.now();
    const share = async () => { if (performance.now() - since > 4) { await breathe(); since = performance.now(); } };
    for (const _ of assign(wall, list.length)) await share(); // eslint-disable-line no-unused-vars
    for (const t of tiles) { found.push(cornersOf(t)); await share(); }
    corners = found;
  };

  // ── State of the flight ──
  let p = null, last = 0, spin = 0.4, turning = 1, speed = 0, dim = 1, now = null;
  const aim = [0, 0], look = [0, 0], pointer = { x: 0, y: 0, on: false, touch: false };
  let lifted = [], hot = null, checked = 0;

  const place = () => {
    const box = track.getBoundingClientRect(), room = Math.max(1, box.height - height);
    return { at: clamp(-box.top / room) * END, rise: clamp(box.top / height), screens: room / height / END };
  };

  const measure = () => {
    width = stage.clientWidth || 1; height = stage.clientHeight || 1;
    const most = size === 'small' ? 2 : getTier() === 'high' ? 1.75 : 1.25;
    renderer?.resize(width, height, Math.min(window.devicePixelRatio || 1, most) * quality);
  };

  // ── Pointing ──
  const quad = (index, f) => {
    const out = [];
    for (const [angle, r, y, cx, cz] of corners[index]) {
      const a = angle + f.spin, s = toScreen(f.view, [Math.cos(a) * r + cx, y, Math.sin(a) * r + cz], width, height);
      if (!s) return null;
      out.push(s);
    }
    return out;
  };
  const inside = (q, x, y) => {
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = q[k], [bx, by] = q[(k + 1) % 4];
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) return false; // also refuses pictures seen from behind
    }
    return true;
  };
  const pick = (f, x, y) => {
    let best = -1, near = f.fog[0] + (f.fog[1] - f.fog[0]) * 0.55;
    for (let k = 0; k < tiles.length; k++) {
      if (tiles[k].u < f.ends[0] + 1.2) continue;
      const q = quad(k, f);
      if (q && q[0][2] < near && inside(q, x, y)) { best = k; near = q[0][2]; }
    }
    return best;
  };

  const choose = (index) => {
    if (hot?.index === index) return;
    if (hot) hot.on = false;
    hot = null;
    if (index >= 0) {
      hot = lifted.find((l) => l.index === index) ?? { index, lift: 0, half: [1, 1], at: [0, 0] };
      hot.on = true;
      if (!lifted.includes(hot)) lifted = [...lifted.slice(-2), hot];
      const [title, to] = list[tiles[index].picture];
      name.firstChild.textContent = title;
      link.setAttribute('href', to);
    } else link.removeAttribute('href');
    name.toggleAttribute('data-on', !!hot);
    link.toggleAttribute('data-touch', pointer.touch);
  };

  // Where a lifted picture hangs: upright, facing you, over its place on the wall.
  const hang = (l, f, dt) => {
    l.lift = clamp(ease(l.lift, l.on ? 1.02 : -0.02, dt, LIFT));
    const q = quad(l.index, f);
    if (!q) { l.lift = 0; return; }
    const side = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    const wide = Math.min(width * 0.62, clamp(side * 1.4, 280, 350)) / 2, tallness = wide / ASPECT;
    const mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2;
    const x = clamp(mx, wide + 16, width - wide - 16), y = clamp(my, tallness + 92, height - tallness - 70);
    l.at = [x, y]; l.half = [wide, tallness];
    const t = Math.tan(f.fov / 2), D = q[0][2] * 0.8, unitPx = 2 * t * D / height;
    const nx = (x / width * 2 - 1) * t * f.aspect * D, ny = (1 - y / height * 2) * t * D;
    // It turns the short way round to upright.
    const roll = Math.atan2(q[0][1] - q[1][1], q[1][0] - q[0][0]) * (1 - l.lift);
    const c = Math.cos(roll), s = Math.sin(roll), X = wide * unitPx, Y = tallness * unitPx;
    l.card = f.eye.map((e, k) => e + f.front[k] * D + f.right[k] * nx + f.up[k] * ny);
    l.x = f.right.map((r, k) => (r * c + f.up[k] * s) * X);
    l.y = f.right.map((r, k) => (f.up[k] * c - r * s) * Y);
  };

  const point = (f, time) => {
    if (speed > SETTLED || p >= OPEN || !pointer.on) { if (!pointer.touch || speed > SETTLED) choose(-1); return; }
    if (pointer.touch || time - checked < 60) return;
    checked = time;
    // The card stays while the pointer is on it, or on its place on the wall.
    if (hot) {
      const [x, y] = hot.at, [a, b] = hot.half, q = quad(hot.index, f);
      if (Math.abs(pointer.x - x) < a && Math.abs(pointer.y - y) < b) return;
      if (q && inside(q, pointer.x, pointer.y)) return;
    }
    choose(pick(f, pointer.x, pointer.y));
  };

  // ── A frame ──
  let sum = 0, frames = 0, was = 0;
  // Lower the resolution if this machine can't keep up. If that makes no
  // difference, the pixels were not the problem: back to the sharper picture.
  const watchCost = (ms) => {
    if (ms > 120 || was < 0) return;
    sum += ms; frames++;
    if (frames < 50) return;
    const mean = sum / frames;
    sum = frames = 0;
    if (was && mean > was * 0.92) { quality = quality === 0.5 ? 0.75 : 1; was = -1; measure(); }
    else if (mean > 20.5 && quality > 0.5) { was = mean; quality = quality === 1 ? 0.75 : 0.5; measure(); }
    else was = 0;
  };

  const tick = (time) => {
    raf = requestAnimationFrame(tick);
    if (!renderer?.ready()) return;
    const ms = time - last;
    if (ms < 5.5) return; // 240 Hz screens: every other frame is plenty
    last = time;
    const dt = clamp(ms / 1000, 0.001, 0.05);
    watchCost(ms);

    const { at, rise, screens } = place();
    if (p === null) p = at;
    const before = p;
    p = ease(p, at, dt, at === END ? 0.03 : FOLLOW); // done before the stage scrolls away, also after Skip
    if (Math.abs(at - p) < 1e-5) p = at;
    speed = ease(speed, Math.abs(p - before) * screens / dt, dt, 0.08);

    turning = ease(turning, hot ? 0 : 1, dt, 0.25);
    spin = (spin + TURN * turning * dt) % TAU;
    const t = time / 1000, sway = 0.02 * (1 - smooth(OUT - 0.1, OUT, p));
    look[0] = ease(look[0], aim[0] * 0.045 + Math.sin(t * 0.37) * sway, dt, 0.45);
    look[1] = ease(look[1], aim[1] * 0.03 + Math.cos(t * 0.29) * sway, dt, 0.45);
    dim = ease(dim, hot ? 0.5 : 1, dt, 0.18);
    show = ease(show, -1.5, dt, 0.42);
    if (swap < 1) { swap = Math.min(1, swap + dt / 0.5); if (swap === 1) renderer.swapped(); }

    now = frameAt(p, { plan, width, height, theme, spin, look, rise });
    now.show = Math.max(0, show);
    now.swap = swap;
    now.dim = dim;
    now.edge = 0.16 * smooth(0, 0.2, rise);
    point(now, time);
    lifted.forEach((l) => hang(l, now, dt));
    lifted = lifted.filter((l) => l.on || l.lift > 0.004);
    now.lifted = lifted.filter((l) => l.card);
    renderer.draw(now);
    paintAround(now);
  };

  // The few things that are HTML: words, name and the light at the end.
  const styled = new Map();
  const style = (el, prop, value) => { // only what changed
    const key = `${prop}/${el.className}`;
    if (styled.get(key) !== value) { styled.set(key, value); el.style.setProperty(prop, value); }
  };
  const paintAround = (f) => {
    const off = smooth(0.05, 0.16, p);
    style(words, 'opacity', (1 - off).toFixed(3));
    style(words, 'transform', `translate3d(0, ${(-off * 40).toFixed(1)}px, 0)`);
    style(words, 'visibility', off === 1 ? 'hidden' : 'visible');
    style(scrim, 'opacity', (1 - off).toFixed(3));
    if (hot) style(name, 'transform', `translate3d(${hot.at[0].toFixed(1)}px, ${(hot.at[1] + hot.half[1] + 12).toFixed(1)}px, 0) translateX(-50%)`);
    // The light fills the opening. Closer by, it clears from the middle, and
    // what comes after the spiral is seen through the end of the tube.
    const end = toScreen(f.view, f.far, width, height);
    const opening = end ? height / (2 * Math.tan(f.fov / 2) * end[2]) : Infinity, clear = smooth(CLEAR, CLEAR + 0.09, p);
    const seen = smooth(0, 0.6, clear), wide = 0.4 + 0.6 * clear; // fades open, not from a dot
    style(glow, 'opacity', end ? ((0.35 + 0.65 * smooth(0.2, 0.5, p)) * (1 - smooth(OUT - 0.01, END, p))).toFixed(3) : '0');
    if (end) {
      style(glow, 'transform', `translate3d(${end[0].toFixed(1)}px, ${end[1].toFixed(1)}px, 0) scale(${clamp(1.5 * opening / (Math.min(width, height) * 0.3), 0.1, 9).toFixed(3)})`);
      style(iris, 'opacity', seen.toFixed(3));
      style(iris, 'transform', `scale(${wide.toFixed(3)})`);
    }
    reveal(p, seen, end && [end[0], end[1], opening * wide]);
  };

  // Shows the next section (seen, 0 to 1) through the opening: [x, y, radius] in the stage.
  // It keeps its place in the page; only how much of it is visible changes.
  let through = null;
  const reveal = (at, seen, hole) => {
    const open = at >= OPEN;
    if (open !== through) {
      through = open;
      stage.toggleAttribute('data-out', open);
      if (open) choose(-1);
    }
    if (!next) return;
    style(next, 'pointer-events', open ? 'auto' : 'none');
    const holes = [], s = stage.getBoundingClientRect(), left = s.bottom < height - 1;
    if (at < END && (seen || left)) {
      const n = next.getBoundingClientRect();
      if (seen && hole && n.top < s.bottom) {
        const [x, y, r] = hole;
        if (r * 0.8 < Math.hypot(Math.max(x, width - x), Math.max(y, height - y))) {
          holes.push(`radial-gradient(circle ${Math.max(1, r * 0.97).toFixed(0)}px at ${(x + s.left - n.left).toFixed(0)}px ${(y + s.top - n.top).toFixed(0)}px, #000 80%, transparent)`);
        }
      }
      // A fast flick is past the stage before the fall is over: below it, all is open.
      if (left && (holes.length || !seen)) holes.push(`linear-gradient(transparent ${(s.bottom - n.top).toFixed(0)}px, #000 0)`);
    }
    style(next, 'opacity', left ? '1' : seen.toFixed(3));
    style(next, '-webkit-mask-image', holes.join(', ') || 'none');
  };
  // Without a wall on screen it is simply there: a jump can pass the stage by.
  const uncover = () => {
    through = null;
    stage.toggleAttribute('data-out', place().at >= OPEN);
    if (!next) return;
    for (const [prop, value] of [['opacity', '1'], ['-webkit-mask-image', 'none'], ['pointer-events', 'auto']]) style(next, prop, value);
  };

  // ── Start, stop, theme ──
  const wake = () => {
    if (raf || dead || !onScreen || document.hidden) return;
    last = performance.now(); sum = frames = 0;
    p = null; // from wherever the scrollbar is now
    raf = requestAnimationFrame(tick);
  };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };

  const build = async () => {
    canvas = document.createElement('canvas');
    canvas.className = 'ps-canvas';
    canvas.addEventListener('webglcontextlost', onCrash);
    const wanted = theme;
    const picture = load(ATLAS[size][wanted]);
    picture.catch(() => {});
    await hangPictures();
    if (dead) return;
    const made = await createRenderer(canvas, wall, { ...plan, gone: () => dead });
    if (dead) { made?.destroy(); return; }
    if (!made) throw new Error('no WebGL2');
    renderer = made;
    measure();
    const image = await picture, hung = !dead && renderer === made && await made.pictures(image, SHEET);
    image.close();
    if (!hung || dead || renderer !== made) return;
    host.append(canvas);
    // Seen while it loads, the wall fills up from the deep; otherwise it is just there.
    show = onScreen ? plan.length + 4 : 0;
    if (theme !== wanted) recolour();
    wake();
  };

  const recolour = async () => {
    const wanted = theme, target = renderer;
    if (!target?.ready()) return;
    try {
      const image = await load(ATLAS[size][wanted]);
      if (!dead && target === renderer && await target.pictures(image, SHEET, () => wanted === theme)) swap = 0;
      image.close();
    } catch { /* keeps the pictures it has */ }
  };

  const fail = () => { if (!dead) onFail(); };
  function onCrash(e) {
    e.preventDefault();
    if (dead) return;
    halt(); uncover();
    canvas.remove(); renderer = null; lifted = []; choose(-1);
    // One lost context is usually a driver reset: start over, twice at most.
    if (++crashes > 2) fail(); else setTimeout(() => { if (!dead) build().catch(fail); }, 400);
  }

  const offTheme = onThemeChange((t) => { theme = t; recolour(); });
  const io = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1).isIntersecting;
    if (onScreen) { wake(); return; }
    halt(); uncover();
  });
  const ro = new ResizeObserver(measure);
  io.observe(stage); ro.observe(stage);

  const at = (e) => { const b = link.getBoundingClientRect(); pointer.x = e.clientX - b.left; pointer.y = e.clientY - b.top; };
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal, passive: true });
  on(link, 'pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    at(e); pointer.on = true; pointer.touch = false;
    aim[0] = clamp(pointer.x / width * 2 - 1, -1, 1); aim[1] = clamp(1 - pointer.y / height * 2, -1, 1);
  });
  on(link, 'pointerleave', (e) => { if (e.pointerType !== 'touch') { pointer.on = false; aim[0] = aim[1] = 0; } });
  // A tap brings the picture forward; a tap on the picture itself opens it.
  on(link, 'pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    at(e); pointer.touch = pointer.on = true;
    const onCard = hot && Math.abs(pointer.x - hot.at[0]) < hot.half[0] && Math.abs(pointer.y - hot.at[1]) < hot.half[1] + 56;
    if (!onCard) link.removeAttribute('href');
  });
  on(link, 'click', () => {
    if (!pointer.touch || link.hasAttribute('href') || !now) return;
    choose(-1);
    const found = speed > SETTLED ? -1 : pick(now, pointer.x, pointer.y);
    setTimeout(() => { if (!dead) choose(found); }, 0); // after this tap is over
  });
  // Reached with the keyboard while it is still behind the wall: come out.
  if (next) on(next, 'focusin', () => { if (through === false) next.previousElementSibling.scrollIntoView({ block: 'start', behavior: 'instant' }); });
  on(document, 'visibilitychange', () => (document.hidden ? halt() : wake()));

  build().catch(fail);

  return function stop() {
    dead = true;
    halt(); quit.abort(); offTheme(); io.disconnect(); ro.disconnect();
    choose(-1);
    canvas?.removeEventListener('webglcontextlost', onCrash);
    canvas?.remove();
    renderer?.destroy(); renderer = null;
    for (const el of [words, scrim, glow, iris]) el.style.cssText = '';
    for (const prop of ['opacity', '-webkit-mask-image', 'pointer-events']) next?.style.removeProperty(prop);
  };
}
