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
    show(yes): it is about to be drawn, or has faded.
    film(states, times): optional. Plays a glide that is worked out to its end
    in one go, as animations of the browser: they stay smooth while the page is
    busy with what the choice changed. Returns { progress, stop }. */
export function drop(draw, show, film) {
  const calm = stillness();
  const L = { x: 0, v: 0, to: 0 }, R = { x: 0, v: 0, to: 0 }, Y = { x: 0, v: 0, to: 0 }, S = { x: 1, v: 0, to: 1 };
  let light = 0, lightTo = 0, seen = 0, seenTo = 0, on = false;
  let high = 0, whole = 0; // whole: the wider of the two words it goes between
  let raf = 0, last = 0, owed = 0;
  let playing = null, reel = [], ending = 0; // the film, where the springs are in it, and when it is over

  const shape = () => {
    const a = L.x, b = Math.max(R.x, L.x + high * 0.7);
    const stretch = Math.max(0, b - a - whole);
    return { a, b, y: Y.x, high, wide: (1 + S.x) / 2, tall: (1 - Math.min(0.17, stretch / 520)) * S.x, light, seen };
  };
  const paint = () => draw(shape());
  const spring = (s, { k, c }) => { s.v += ((s.to - s.x) * k - s.v * c) * STEP; s.x += s.v * STEP; };
  const quiet = (s, e) => Math.abs(s.to - s.x) < e && Math.abs(s.v) < e * 20;

  // Moves everything on by dt seconds. True: it has arrived.
  const advance = (dt) => {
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
    return quiet(L, 0.05) && quiet(R, 0.05) && quiet(Y, 0.05) && quiet(S, 0.001)
      && Math.abs(lightTo - light) < 0.2 && Math.abs(seenTo - seen) < 0.01;
  };
  const tick = (now) => {
    const dt = Math.min(last ? (now - last) / 1000 : 1 / 120, 1 / 20);
    last = now;
    if (advance(dt)) rest(); else { paint(); raf = requestAnimationFrame(tick); }
  };

  // Every frame of the quick start, every second one of the slow end.
  const play = () => {
    cancelAnimationFrame(raf); raf = 0; last = 0; owed = 0;
    const keep = () => { states.push(shape()); times.push(time); reel.push([time, L.x, L.v, R.x, R.v, Y.x, Y.v, S.x, S.v, light, seen]); };
    const states = [], times = [];
    let time = 0, there = false;
    reel = [];
    keep();
    while (!there && time < 2) { const dt = time < 0.3 ? 1 / 60 : 1 / 30; there = advance(dt); time += dt; keep(); }
    playing = film(states, times);
    ending = setTimeout(() => { const from = light; rest(); if (lightTo !== from) { light = from; run(); } }, time * 1000);
  };
  // Takes over from the film where it is now.
  const cut = () => {
    if (!playing) return;
    const now = playing.progress(), n = reel.findIndex(([time]) => time > now);
    const a = reel[n < 0 ? reel.length - 1 : Math.max(0, n - 1)], b = n < 0 ? a : reel[n];
    const part = b === a ? 0 : (now - a[0]) / (b[0] - a[0]);
    [, L.x, L.v, R.x, R.v, Y.x, Y.v, S.x, S.v, light, seen] = a.map((v, i) => v + (b[i] - v) * part);
    paint();
    stopFilm();
  };
  const stopFilm = () => { clearTimeout(ending); playing?.stop(); playing = null; };

  // Settled: exact values, no loop, and nothing left on screen once it is gone.
  const rest = () => {
    cancelAnimationFrame(raf);
    for (const s of [L, R, Y, S]) { s.x = s.to; s.v = 0; }
    light = lightTo; seen = seenTo; raf = 0; last = 0; owed = 0;
    paint();
    stopFilm();
    if (!seen) { on = false; show(false); }
  };
  const run = () => {
    if (calm.matches) return rest();
    cut();
    if (!raf) raf = requestAnimationFrame(tick);
  };

  return {
    calm,
    get on() { return on; },
    get moving() { return !!raf || !!playing; },
    /** To the word from l to r, middle at y. x: where the pointer came in.
        still: be there at once. */
    aim({ l, r, y, h }, x, still) {
      cut();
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
      if (still) rest(); else if (film && !calm.matches) play(); else run();
    },
    /** The words moved under it: go with them, without gliding. */
    snap() { for (const s of [L, R, Y]) { s.x = s.to; s.v = 0; } },
    stop() { cancelAnimationFrame(raf); stopFilm(); },
    leave() { L.to += 7; R.to -= 7; S.to = 0.82; seenTo = 0; run(); },
    press(yes) { const to = yes ? 0.88 : 1; if (S.to !== to) { S.to = to; run(); } },
    shine(x) {
      const to = x == null ? (L.to + R.to) / 2 : clamp(x, L.to, R.to);
      if (to === lightTo) return;
      lightTo = to;
      if (!playing) run(); // during a glide the light goes to the middle, and here after it
    },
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

/** Draws a capsule by moving its two halves (Half in GlassLens.jsx), without a
    size that changes: that would lay out the row again in every frame.
    layers: every part keeps a layer of its own on the graphics card. Good for
    what follows a pointer; what mostly stands still would only make each frame
    of the page dearer. Returns { draw, film } for drop(). */
export function inHalves(move, { long = () => LENS_LONG, layers = true } = {}) {
  const halves = [...move.children].map((half) => half.firstElementChild);
  const parts = [move, ...halves];
  halves.forEach((body) => parts.push(...body.querySelectorAll("[data-follow]"), body.querySelector("[data-against]")));
  const px = (v) => Math.round(v * 100) / 100;
  const each = (parts.length - 3) / 2; // lights per half, the last one is the lower edge's

  // Where every part stands, in the order of `parts`. In a film the middle may
  // lie between two pixels, at rest the join would show.
  const by = layers ? (x, y = 0) => `translate3d(${x}px,${y}px,0)` : (x, y = 0) => `translate(${x}px,${y}px)`;
  const places = ({ a, b, y, wide, tall, light }, whole) => {
    const L = long(), dpr = window.devicePixelRatio || 1;
    const middle = (a + b) / 2, mid = whole ? Math.round(middle * dpr) / dpr : middle;
    const lit = (from) => Array.from({ length: each }, (_, i) => by(px((i < each - 1 ? light : a + b - light) - from)));
    return [
      `${by(mid, px(y))} scale(${wide.toFixed(4)},${tall.toFixed(4)})`,
      by(px(a - mid + L / 2)), by(px(b - mid - L)),
      ...lit(a), ...lit(b - L),
    ];
  };
  const draw = (at) => {
    places(at, true).forEach((place, i) => { parts[i].style.transform = place; });
    halves.forEach((body) => { body.style.opacity = at.seen; });
  };
  // Three things move in a film. The lights stand at once where they belong in
  // the new shape: whatever is animated costs a style in every frame of the page.
  const film = (states, times) => {
    const end = times[times.length - 1];
    places(states[states.length - 1], true).forEach((place, i) => { if (i > 2) parts[i].style.transform = place; });
    const all = states.map((at) => places(at, false)), fades = states.some((at) => at.seen < 0.99);
    const reels = [move, ...halves].map((el, i) => el.animate(
      all.map((place, n) => ({ transform: place[i], offset: times[n] / end, ...(fades && i && { opacity: states[n].seen }) })),
      { duration: end * 1000, fill: "forwards" },
    ));
    return { progress: () => (reels[0].currentTime ?? 0) / 1000, stop: () => reels.forEach((r) => r.cancel()) };
  };
  return { draw, film };
}

/** The lens of the header. `warm`: draw it once ahead of time. Only the lens
    that bends light is worth it. */
export function attachLens(layer, row, { height, reach, warm }) {
  const { draw } = inHalves(layer.firstElementChild);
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
