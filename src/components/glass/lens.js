// The moving glass lens of the navigation rows. One per row, no React: it
// listens to the row, springs both ends of the capsule to the word under the
// pointer and writes transforms and opacity, nothing else. The loop runs only
// while something still moves.
//
// How a capsule changes width without being stretched: it is drawn twice, a
// long one held by its left end and a long one held by its right end, and each
// copy is clipped at the middle of the lens. Markup in GlassLens.jsx, looks in
// styles/glass.css.
export const LENS_LONG = 340; // length of one copy; the lens itself stays shorter
const LONGEST = 290;

const LEAD = { k: 520, c: 31 };  // the end facing the way it travels
const TRAIL = { k: 230, c: 23 }; // the other end lets go later, like a drop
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

/** `warm`: draw it once ahead of time. Only the lens that bends light is worth it. */
export function attachLens(layer, row, { height, reach, warm }) {
  const move = layer.firstElementChild;
  const [left, right] = [...move.children].map((half) => {
    const body = half.firstElementChild;
    return { body, top: body.querySelectorAll("[data-follow]"), low: body.querySelector("[data-against]") };
  });
  const calm = stillness();

  const L = { x: 0, v: 0, to: 0 }, R = { x: 0, v: 0, to: 0 }, S = { x: 1, v: 0, to: 1 };
  let light = 0, lightTo = 0;   // where the highlight sits, across the lens
  let y = 0, seen = 0, seenTo = 0, on = false;
  let from = 0;                 // the layer's own left edge in the window
  let hovered = null, focused = null, item = null;
  let raf = 0, last = 0;

  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    const a = L.x, b = Math.max(R.x, L.x + height * 0.7);
    const mid = Math.round(((a + b) / 2) * dpr) / dpr; // whole pixels, or the join shows
    const stretch = Math.max(0, b - a - (R.to - L.to));
    const tall = (1 - Math.min(0.17, stretch / 520)) * S.x;
    move.style.transform = `translate3d(${mid}px,${y}px,0) scale(${(1 + S.x) / 2},${tall})`;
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

  const spring = (s, { k, c }) => { s.v += ((s.to - s.x) * k - s.v * c) * STEP; s.x += s.v * STEP; };
  const quiet = (s, e) => Math.abs(s.to - s.x) < e && Math.abs(s.v) < e * 20;

  let owed = 0;
  const tick = (now) => {
    const dt = Math.min(last ? (now - last) / 1000 : 1 / 120, 1 / 20);
    last = now;
    owed += dt;
    const rightwards = L.to + R.to > L.x + R.x;
    while (owed >= STEP) {
      spring(L, rightwards ? TRAIL : LEAD);
      spring(R, rightwards ? LEAD : TRAIL);
      spring(S, SQUEEZE);
      owed -= STEP;
    }
    if (R.x - L.x > LONGEST) { if (rightwards) L.x = R.x - LONGEST; else R.x = L.x + LONGEST; }
    light += (lightTo - light) * (1 - Math.exp(-dt / 0.045));
    seen += (seenTo - seen) * (1 - Math.exp(-dt / (seenTo ? 0.04 : 0.075)));
    const done = quiet(L, 0.05) && quiet(R, 0.05) && quiet(S, 0.001)
      && Math.abs(lightTo - light) < 0.2 && Math.abs(seenTo - seen) < 0.01;
    if (done) rest(); else { draw(); raf = requestAnimationFrame(tick); }
  };
  const show = (yes) => { on = yes; layer.toggleAttribute("data-on", yes); };
  // Settled: exact values, no loop, and nothing left on screen once it is gone.
  const rest = () => {
    for (const s of [L, R, S]) { s.x = s.to; s.v = 0; }
    light = lightTo; seen = seenTo; raf = 0; last = 0; owed = 0;
    draw();
    if (!seen) show(false);
  };
  const run = () => {
    if (calm.matches) { cancelAnimationFrame(raf); rest(); } else if (!raf) raf = requestAnimationFrame(tick);
  };

  // The only place that reads layout: once per word, not per pointer move.
  const goTo = (el, x) => {
    const box = el.getBoundingClientRect(), base = layer.getBoundingClientRect();
    from = base.left;
    y = Math.round(box.top + box.height / 2 - base.top);
    L.to = Math.round(box.left - from - reach);
    R.to = Math.round(box.right - from + reach);
    lightTo = calm.matches || x == null ? (L.to + R.to) / 2 : clamp(x - from, L.to, R.to);
    if (!on) {
      // a round drop where the pointer came in, which then opens up
      const at = clamp(lightTo, L.to + height / 2, R.to - height / 2);
      L.x = at - height / 2; R.x = at + height / 2; L.v = R.v = 0;
      S.x = 0.8; S.v = 0; light = lightTo; seen = 0;
      show(true);
    }
    item = el; S.to = 1; seenTo = 1;
    run();
  };
  const leave = () => {
    if (!item) return;
    item = null;
    L.to += 7; R.to -= 7; S.to = 0.82; seenTo = 0;
    run();
  };
  const settle = (x) => { const el = hovered || focused; if (el) goTo(el, x); else leave(); };

  const link = (e) => { const el = e.target.closest?.("a, button"); return el && row.contains(el) ? el : null; };
  const onOver = (e) => {
    if (e.pointerType === "touch") return; // a finger has no hover to show
    const el = link(e);
    if (!el || (el === hovered && item === el)) return;
    hovered = el;
    goTo(el, e.clientX);
  };
  const onMove = (e) => {
    if (e.pointerType === "touch" || calm.matches || item !== hovered || !item) return;
    lightTo = clamp(e.clientX - from, L.to, R.to);
    run();
  };
  const onLeave = () => { hovered = null; S.to = 1; settle(); };
  const onDown = (e) => { if (e.pointerType !== "touch" && item && !calm.matches && link(e)) { S.to = 0.88; run(); } };
  const onUp = () => { if (item && S.to !== 1) { S.to = 1; run(); } };
  const onFocus = (e) => {
    const el = link(e);
    focused = el?.matches(":focus-visible") ? el : null;
    if (focused) goTo(focused); // the keyboard moved last, so it wins
  };
  const onBlur = (e) => { if (!row.contains(e.relatedTarget)) { focused = null; settle(); } };
  // The words moved under the lens (row scrolled, window resized): go with them.
  const onShift = () => {
    if (!item) return;
    goTo(item);
    L.x = L.to; R.x = R.to; L.v = R.v = 0;
  };

  // A few frames in the sizes and squeezes to come.
  let gone = false;
  const cancelWarm = whenIdle(() => {
    if (!warm || warmed || on) return;
    warmed = true;
    let n = 0;
    const pass = () => {
      if (on || gone) return; // in use already, or taken away
      if (n++ === 8) { seen = 0; layer.removeAttribute("data-on"); return; }
      L.x = 60 + n * 7.3; R.x = L.x + 60 + n * 9; L.to = R.to = L.x;
      S.x = n % 2 ? 1 : 0.9; y = 30; light = L.x + 20; seen = FAINT;
      draw();
      requestAnimationFrame(pass);
    };
    layer.setAttribute("data-on", "");
    pass();
  });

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

  return () => {
    cancelAnimationFrame(raf);
    gone = true;
    cancelWarm();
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
