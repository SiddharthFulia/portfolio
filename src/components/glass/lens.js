// The moving glass of the navigation rows and of every switch (rail.js). No
// React: it listens to the row, springs both ends of a capsule to the word
// under the pointer and draws. The loop runs only while something still moves.
//
// How the header's capsule changes width without being stretched: it is drawn
// twice, a long one held by its left end and a long one held by its right end,
// and each copy is clipped at the middle of the lens. Markup in GlassLens.jsx,
// looks in styles/glass.css.
export const LENS_LONG = 340; // length of one copy; the lens itself stays shorter
const LONGEST = 290;

const LEAD = { k: 520, c: 31 };  // the end facing the way it travels
const TRAIL = { k: 230, c: 23 }; // the other end lets go later, like a drop
const FALL = { k: 380, c: 32 };  // from line to line
const SQUEEZE = { k: 700, c: 30 };
const STEP = 1 / 240;

const stillness = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)"); } catch { return { matches: false }; } };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The graphics card sets up a new look the first time it is drawn, and that
// costs a visible stutter. So each look is drawn once while the page is idle,
// too faint to see (FAINT), and is ready when the pointer comes.
const FAINT = 0.004;
let warmed = false;

function whenIdle(fn) {
  if (!window.matchMedia?.("(hover: hover)").matches) return () => {};
  let gone = false;
  const go = () => (window.requestIdleCallback || setTimeout)(() => { if (!gone) fn(); });
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
  return () => { gone = true; window.removeEventListener("load", go); };
}

/** One capsule on springs, in the coordinates of its row.
    draw({ a, b, y, high, wide, tall, light, seen }): from a to b, middle at y,
    wide and tall are how much it is squeezed, light is where the highlight sits.
    show(yes): it is about to be drawn, or has faded. */
export function drop(draw, show) {
  const calm = stillness();
  const L = { x: 0, v: 0, to: 0 }, R = { x: 0, v: 0, to: 0 }, Y = { x: 0, v: 0, to: 0 }, S = { x: 1, v: 0, to: 1 };
  let light = 0, lightTo = 0, seen = 0, seenTo = 0, on = false;
  let high = 0, whole = 0; // whole: the wider of the two words it goes between
  let raf = 0, last = 0, owed = 0;

  const paint = () => {
    const a = L.x, b = Math.max(R.x, L.x + high * 0.7);
    const stretch = Math.max(0, b - a - whole);
    draw({ a, b, y: Y.x, high, wide: (1 + S.x) / 2, tall: (1 - Math.min(0.17, stretch / 520)) * S.x, light, seen });
  };
  const spring = (s, { k, c }) => { s.v += ((s.to - s.x) * k - s.v * c) * STEP; s.x += s.v * STEP; };
  const quiet = (s, e) => Math.abs(s.to - s.x) < e && Math.abs(s.v) < e * 20;

  const tick = (now) => {
    const dt = Math.min(last ? (now - last) / 1000 : 1 / 120, 1 / 20);
    last = now;
    owed += dt;
    const rightwards = L.to + R.to > L.x + R.x;
    while (owed >= STEP) {
      spring(L, rightwards ? TRAIL : LEAD);
      spring(R, rightwards ? LEAD : TRAIL);
      spring(Y, FALL);
      spring(S, SQUEEZE);
      owed -= STEP;
    }
    const most = Math.max(LONGEST, whole);
    if (R.x - L.x > most) { if (rightwards) L.x = R.x - most; else R.x = L.x + most; }
    light += (lightTo - light) * (1 - Math.exp(-dt / 0.045));
    seen += (seenTo - seen) * (1 - Math.exp(-dt / (seenTo ? 0.04 : 0.075)));
    const done = quiet(L, 0.05) && quiet(R, 0.05) && quiet(Y, 0.05) && quiet(S, 0.001)
      && Math.abs(lightTo - light) < 0.2 && Math.abs(seenTo - seen) < 0.01;
    if (done) rest(); else { paint(); raf = requestAnimationFrame(tick); }
  };
  // Settled: exact values, no loop, and nothing left on screen once it is gone.
  const rest = () => {
    cancelAnimationFrame(raf);
    for (const s of [L, R, Y, S]) { s.x = s.to; s.v = 0; }
    light = lightTo; seen = seenTo; raf = 0; last = 0; owed = 0;
    paint();
    if (!seen) { on = false; show(false); }
  };
  const run = () => { if (calm.matches) rest(); else if (!raf) raf = requestAnimationFrame(tick); };

  return {
    calm,
    get on() { return on; },
    get moving() { return !!raf; },
    /** To the word from l to r, middle at y. x: where the pointer came in. */
    aim({ l, r, y, h }, x) {
      L.to = l; R.to = r; Y.to = y; high = h;
      whole = Math.max(r - l, on ? R.x - L.x : 0);
      lightTo = calm.matches || x == null ? (l + r) / 2 : clamp(x, l, r);
      if (!on) {
        // a round drop where the pointer came in, which then opens up
        const at = clamp(lightTo, l + h / 2, r - h / 2);
        L.x = at - h / 2; R.x = at + h / 2; L.v = R.v = 0;
        Y.x = y; Y.v = 0;
        S.x = 0.8; S.v = 0; light = lightTo; seen = 0;
        on = true;
        show(true);
      }
      S.to = 1; seenTo = 1;
      run();
    },
    /** The words moved under it: go with them, without gliding. */
    snap() { for (const s of [L, R, Y]) { s.x = s.to; s.v = 0; } },
    /** At its place at once. */
    settle() { rest(); },
    stop() { cancelAnimationFrame(raf); },
    leave() { L.to += 7; R.to -= 7; S.to = 0.82; seenTo = 0; run(); },
    press(yes) { const to = yes ? 0.88 : 1; if (S.to !== to) { S.to = to; run(); } },
    shine(x) { lightTo = x == null ? (L.to + R.to) / 2 : clamp(x, L.to, R.to); run(); },
  };
}

/** Keeps a drop under the pointer, or on the word the keyboard is at.
    measure(el): { l, r, y, h } in the row and from, the row's zero in the window.
    skip(el): a word it leaves alone. Returns { check, stop }. */
export function followWords(row, lens, measure, skip = () => false) {
  let from = 0, hovered = null, focused = null, item = null;

  // The only place that reads layout: once per word, not per pointer move.
  const goTo = (el, x) => {
    const box = measure(el);
    from = box.from;
    lens.aim(box, x == null ? null : x - from);
    item = el;
  };
  const leave = () => { if (item) { item = null; lens.leave(); } };
  const settle = (x) => { const el = hovered || focused; if (el && !skip(el)) goTo(el, x); else leave(); };

  const link = (e) => { const el = e.target.closest?.("a, button"); return el && row.contains(el) ? el : null; };
  const onOver = (e) => {
    if (e.pointerType === "touch") return; // a finger has no hover to show
    const el = link(e);
    if (!el || (el === hovered && item === el)) return;
    hovered = el;
    settle(e.clientX);
  };
  const onMove = (e) => { if (e.pointerType !== "touch" && !lens.calm.matches && item && item === hovered) lens.shine(e.clientX - from); };
  const onLeave = () => { hovered = null; if (item) lens.press(false); settle(); };
  const onDown = (e) => { if (e.pointerType !== "touch" && item && !lens.calm.matches && link(e)) lens.press(true); };
  const onUp = () => { if (item) lens.press(false); };
  const onFocus = (e) => {
    const el = link(e);
    focused = el?.matches(":focus-visible") ? el : null;
    if (!focused) return;
    if (skip(focused)) leave(); else goTo(focused); // the keyboard moved last, so it wins
  };
  const onBlur = (e) => { if (!row.contains(e.relatedTarget)) { focused = null; settle(); } };
  const onShift = () => { if (item) { goTo(item); lens.snap(); } };

  row.addEventListener("pointerover", onOver);
  row.addEventListener("pointermove", onMove, { passive: true });
  row.addEventListener("pointerleave", onLeave);
  row.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  row.addEventListener("focusin", onFocus);
  row.addEventListener("focusout", onBlur);
  row.addEventListener("scroll", onShift, { passive: true, capture: true });
  window.addEventListener("resize", onShift);

  return {
    check: () => { if (item && skip(item)) leave(); },
    stop() {
      row.removeEventListener("pointerover", onOver);
      row.removeEventListener("pointermove", onMove);
      row.removeEventListener("pointerleave", onLeave);
      row.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      row.removeEventListener("focusin", onFocus);
      row.removeEventListener("focusout", onBlur);
      row.removeEventListener("scroll", onShift, { capture: true });
      window.removeEventListener("resize", onShift);
    },
  };
}

/** The lens of the header. `warm`: draw it once ahead of time. Only the lens
    that bends light is worth it. */
export function attachLens(layer, row, { height, reach, warm }) {
  const move = layer.firstElementChild;
  const [left, right] = [...move.children].map((half) => {
    const body = half.firstElementChild;
    return { body, top: body.querySelectorAll("[data-follow]"), low: body.querySelector("[data-against]") };
  });

  const draw = ({ a, b, y, wide, tall, light, seen }) => {
    const dpr = window.devicePixelRatio || 1;
    const mid = Math.round(((a + b) / 2) * dpr) / dpr; // whole pixels, or the join shows
    move.style.transform = `translate3d(${mid}px,${y}px,0) scale(${wide},${tall})`;
    const la = a - mid + LENS_LONG / 2, rb = b - mid - LENS_LONG;
    left.body.style.transform = `translate3d(${la}px,0,0)`;
    right.body.style.transform = `translate3d(${rb}px,0,0)`;
    left.body.style.opacity = right.body.style.opacity = seen;
    const lo = light, hi = a + b - light; // the lower edge answers from the other side
    for (const el of left.top) el.style.transform = `translate3d(${lo - a}px,0,0)`;
    for (const el of right.top) el.style.transform = `translate3d(${lo - b + LENS_LONG}px,0,0)`;
    left.low.style.transform = `translate3d(${hi - a}px,0,0)`;
    right.low.style.transform = `translate3d(${hi - b + LENS_LONG}px,0,0)`;
  };
  const lens = drop(draw, (yes) => layer.toggleAttribute("data-on", yes));
  const words = followWords(row, lens, (el) => {
    const box = el.getBoundingClientRect(), base = layer.getBoundingClientRect();
    return {
      from: base.left,
      l: Math.round(box.left - base.left - reach),
      r: Math.round(box.right - base.left + reach),
      y: Math.round(box.top + box.height / 2 - base.top),
      h: height,
    };
  });

  // A few frames in the sizes and squeezes to come.
  let gone = false;
  const cancelWarm = whenIdle(() => {
    if (!warm || warmed || lens.on) return;
    warmed = true;
    let n = 0;
    const pass = () => {
      if (lens.on || gone) return; // in use already, or taken away
      if (n++ === 8) { layer.removeAttribute("data-on"); return; }
      const a = 60 + n * 7.3, s = n % 2 ? 1 : 0.9;
      draw({ a, b: a + 60 + n * 9, y: 30, wide: (1 + s) / 2, tall: s, light: a + 20, seen: FAINT });
      requestAnimationFrame(pass);
    };
    layer.setAttribute("data-on", "");
    pass();
  });

  return () => {
    gone = true;
    cancelWarm();
    words.stop();
    lens.stop();
    layer.removeAttribute("data-on");
  };
}

/** Single glass buttons (.glass-btn): the light on the rim follows the pointer. */
export function attachRimLight(root) {
  let light = null, from = 0;
  const onOver = (e) => {
    const btn = e.pointerType === "touch" ? null : e.target.closest?.(".glass-btn");
    if (!btn) { light = null; return; }
    if (light && btn.contains(light)) return;
    light = btn.querySelector(".glass-edge > i");
    from = btn.getBoundingClientRect().left;
    onMove(e);
  };
  const onMove = (e) => { if (light) light.style.transform = `translate3d(${e.clientX - from}px,0,0)`; };
  root.addEventListener("pointerover", onOver);
  root.addEventListener("pointermove", onMove, { passive: true });
  let timer = 0;
  const cancelWarm = whenIdle(() => {
    root.dataset.warm = "";
    timer = setTimeout(() => { delete root.dataset.warm; }, 200);
  });
  return () => {
    cancelWarm();
    clearTimeout(timer);
    delete root.dataset.warm;
    root.removeEventListener("pointerover", onOver);
    root.removeEventListener("pointermove", onMove);
  };
}
