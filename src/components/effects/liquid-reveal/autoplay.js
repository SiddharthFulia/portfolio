// What the liquid does with nobody touching it. On landing one generous sweep
// opens the heading and the mark, breaks into drops and closes. Later, when the
// page has been left alone for a while, a small slow pool wanders for a moment.
// The visitor always wins: the first real move of the pointer ends either one.
const LAND_AT = 180;     // ms the page is seen first; the drawing is made meanwhile
const QUIET = 450;       // a pointer already moving is left alone until it rests
const BARELY = 1300;     // ms of the sweep; cut short before that, it plays once more
const FOUND = 4000;      // ms of moving about after which the sweep is not needed
const IDLE = 7000;       // left alone this long, the pool comes out
const ROUNDS = 8;        // then it stays in until somebody moves again
const NUDGE = 10;        // px a hand may tremble without counting as a move

const POOL = { size: 1.15, push: 0.75, lazy: true };

// A smooth path through [ms, x, y, size] stops; each stop sets the pace too.
function pathThrough(stops) {
  const slope = (i, k) => {
    const a = stops[Math.max(0, i - 1)], b = stops[Math.min(stops.length - 1, i + 1)];
    return (b[k] - a[k]) / (b[0] - a[0]);
  };
  return (ms) => {
    let i = 0;
    while (i < stops.length - 2 && ms > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1], d = b[0] - a[0], t = Math.min(1, (ms - a[0]) / d), t2 = t * t, t3 = t2 * t;
    return [1, 2, 3].map((k) => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * d * slope(i, k)
      + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * d * slope(i + 1, k));
  };
}

// The boxes the paths are built from, in the hero's own pixels.
function places(root) {
  const o = root.getBoundingClientRect(), h1 = root.querySelector('h1');
  const range = document.createRange();
  range.selectNodeContents(h1);
  const box = (r) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, seen: r.top > -20 && r.top < window.innerHeight * 0.8 });
  const of = (sel) => { const el = root.querySelector(sel); return el?.offsetWidth ? box(el.getBoundingClientRect()) : null; };
  return { head: box(range.getBoundingClientRect()), mark: of('[data-lr-mark]'), system: of('[data-lr-system]'), w: o.width };
}

function sweep(root) {
  const { head: h, mark: m, system: g, w } = places(root);
  if (!h.seen) return null;
  const mid = h.y + h.h / 2;
  if (!m) { // one column: across the heading, back over the lines under it
    const x0 = h.x, x1 = Math.min(w - 20, h.x + Math.max(h.w, w * 0.7)), low = h.y + h.h;
    return { ms: 2900, drops: 9, throwTo: [520, 330], dry: 1.5, at: pathThrough([
      [0, x0 - 50, h.y + 8, 1.5], [620, x0 + (x1 - x0) * 0.5, h.y + h.h * 0.3, 1.7], [1150, x1 - 6, mid + 6, 1.6],
      [1650, x0 + (x1 - x0) * 0.55, low + 44, 1.75], [2150, x0 + 26, low + 96, 1.6], [2550, x0 + (x1 - x0) * 0.36, low + 158, 1.5], [2900, x0 + (x1 - x0) * 0.74, low + 176, 1.2],
    ]) };
  }
  // Two columns: along the heading, round the mark, and down over the system
  // drawing, where there is nothing to read and the drops have room to fall.
  const X = (f) => m.x + m.w * f, Y = (f) => m.y + m.h * f;
  const low = g ? g.y + g.h * 0.42 : Y(1.1);
  return { ms: 3100, drops: 11, throwTo: [-620, 420], dry: 1.3, at: pathThrough([
    [0, h.x - 80, mid + 20, 1.25], [430, h.x + h.w * 0.34, mid - 8, 1.5], [860, h.x + h.w * 0.96, mid + 12, 1.5],
    [1240, (h.x + h.w + m.x) / 2 + 30, Y(0.34), 1.5], [1620, X(0.36), Y(0.28), 1.8], [1990, X(0.84), Y(0.4), 1.85],
    [2360, X(0.8), Y(0.98), 1.7], [2700, X(0.52), low, 1.7], [3100, X(0.06), low + 40, 1.2],
  ]) };
}

// The pool keeps to the pictures, or to the heading where there are none, so it
// never drifts over a paragraph somebody is reading.
function wander(root, round) {
  const { head, mark, system } = places(root);
  const b = mark ? [mark, system || mark][round % 2] : head;
  if (!b?.seen) return null;
  const ms = 6500, cx = b.x + b.w / 2, cy = b.y + b.h / 2, turn = round % 4 > 1 ? -1 : 1;
  return { ms, style: POOL, at: (t) => {
    const a = (t / ms) * Math.PI * 2;
    return [cx + turn * b.w * 0.36 * Math.sin(a - 1.2), cy + b.h * 0.3 * Math.sin(a * 2 + 0.6), POOL.size];
  } };
}

export function autoplay(root, liquid, { ready, shown, again }) {
  let raf = 0, timer = 0, seen = false, landed = false, round = 0, left = ROUNDS, since = 0, closed = 0, lastMove = -1e9, from = null;
  let progress = 0, retry = true;

  const wait = (ms) => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; next(); }, ms); };
  const quit = () => {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = 0;
    liquid.leave();
  };

  function play(run) {
    let ms = 0, last = performance.now();
    from = null;
    const go = (now) => {
      ms += Math.min(50, now - last); last = now; // a slow frame slows it down, it never skips
      progress = ms;
      const [x, y, size] = run.at(Math.min(ms, run.ms));
      liquid.move(x, y, run.style || { size, push: 1, dry: run.dry });
      if (ms < run.ms) { raf = requestAnimationFrame(go); return; }
      raf = 0;
      if (run.drops) liquid.burst(run.drops, ...run.throwTo);
      liquid.leave();
      closed = performance.now() + 2200;
      wait(IDLE);
    };
    raf = requestAnimationFrame(go);
  }

  function next() {
    if (!seen || document.hidden || shown() || raf) return;
    const now = performance.now(), quiet = now - lastMove;
    if (!landed) {
      // Somebody who has been playing with it since they arrived has found it.
      if (quiet < QUIET && now - since > FOUND) { landed = true; return wait(IDLE); }
      if (quiet < QUIET || !ready()) return wait(120);
      const early = LAND_AT - (performance.now() - since);
      if (early > 0) return wait(early);
      const run = sweep(root);
      if (!run) { since = now; return wait(800); } // opened further down the page
      landed = true;
      return play(run);
    }
    if (quiet < IDLE) return wait(IDLE - quiet);
    if (!left) return;
    const run = wander(root, round);
    if (!run) return wait(3000);
    left--; round++;
    play(run);
  }

  return {
    get playing() { return raf !== 0; },
    get showing() { return raf !== 0 || performance.now() < closed; }, // and closing
    // A real move ends the show. Returns false while it is only a tremble, or a
    // finger scrolling the page.
    takeOver(x, y, touch) {
      if (raf) {
        from ??= [x, y];
        const dx = Math.abs(x - from[0]), dy = Math.abs(y - from[1]);
        if (Math.hypot(dx, dy) < NUDGE || (touch && dx < dy * 1.5)) return false;
        quit();
        // Most people arrive with a hand still moving from the click. If that is
        // what stopped the sweep, it starts over when the hand has come to rest.
        if (retry && !round && progress < BARELY) { landed = retry = false; wait(QUIET); }
      }
      lastMove = performance.now(); left = ROUNDS; closed = 0;
      if (!timer) wait(IDLE);
      return true;
    },
    release() { from = null; },
    see(on) {
      seen = on; since = performance.now();
      clearTimeout(timer); timer = 0;
      if (!on) { quit(); if (again) landed = false; return; }
      wait(landed ? IDLE : 0);
    },
    quit() { quit(); clearTimeout(timer); timer = 0; landed = true; },
    resume() { if (seen) wait(IDLE); },
  };
}
