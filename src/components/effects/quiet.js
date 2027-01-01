// Waits for a quiet moment. An effect that is not on the first screen does each
// of its heavier steps behind `await quiet()`, so none of them falls into the
// loading of the page, or under a hand that presses or scrolls.
//
// Quiet means: the page is there, and for CALM ms nobody has pressed, typed or
// scrolled, no task held the page up and every frame came in time. Frames stop
// while the graphics card is still busy with the page itself, and whoever asks
// it for anything then holds up the page until it is done.
// Somebody who scrolls down in one go should find the effect there when they
// arrive. So a scroll is no reason to wait where the frames have come evenly
// for STEADY ms all along it: that machine has room for the step as well. A slow
// one has not, and there a scroll counts as over only after PAUSE ms, because
// between two turns of a wheel there can be more than CALM. Its long tasks tell:
// while the page opened they were more than HEAVY ms together.
// A page that is never done loading or always works at something would put an
// effect off for ever, so after LONGEST ms only the hand and the scroll count.
// They always end: a scroll does at the latest where the page does.
// Checked by scripts/test-quiet.mjs.
const CALM = 250;
const LONGEST = 5000;
const LATE = 60; // ms from one frame to the next
const UNEVEN = 34; // the same, for a scroll
const STEADY = 400;
const HEAVY = 1500, OPENING = 10_000, PAUSE = 600;

/** When to ask again, in ms, or 0 for "it is quiet". All times in ms on one clock: `frame` is the last one that came, `uneven` the last one that came late for a scroll, `heavy` the long tasks of the opening together. */
export function waitFor({ now, since, hand, scroll, held, work, uneven, heavy, frame, loading }) {
  if (held) return CALM;
  const patient = now - since <= LONGEST;
  if (patient && (loading || now - frame > LATE)) return CALM;
  const left = (at, ms = CALM) => ms - (now - at);
  const even = now - frame > LATE ? CALM : left(Math.max(uneven, work), STEADY);
  const scrolled = heavy > HEAVY ? left(scroll, PAUSE) : Math.min(left(scroll), even);
  return Math.max(0, Math.ceil(Math.max(left(hand), scrolled, patient ? left(work) : 0)));
}

let hand = -CALM, scroll = -CALM, work = -CALM, held = false, watching = false;
let waiting = 0, beat = 0, frame = 0, uneven = 0, heavy = 0;

function watch() {
  watching = true;
  const moved = () => { hand = performance.now(); };
  const scrolled = () => { scroll = performance.now(); count(); };
  const on = (kinds, fn) => kinds.forEach((kind) => window.addEventListener(kind, fn, { capture: true, passive: true }));
  on(['scroll', 'wheel', 'touchmove'], scrolled);
  on(['keydown', 'input'], moved);
  on(['pointerdown'], () => { held = true; moved(); });
  on(['pointerup', 'pointercancel', 'blur'], () => { held = false; moved(); });
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        work = Math.max(work, e.startTime + e.duration);
        if (e.startTime < OPENING) heavy += e.duration;
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch { /* only Chromium tells; elsewhere the frames do */ }
}

// Counts the frames, only while somebody waits or scrolls.
function onFrame() {
  const now = performance.now();
  if (now - frame > LATE) work = now;
  if (now - frame > UNEVEN) uneven = now;
  frame = now;
  beat = waiting || now - scroll < CALM ? requestAnimationFrame(onFrame) : 0;
}
function count() {
  if (beat) return;
  frame = uneven = performance.now(); // of the frames before nothing is known
  beat = requestAnimationFrame(onFrame);
}

const loading = () => document.readyState !== 'complete' || !!document.querySelector('[data-page-boot]');
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 30));

/** Resolves in a quiet moment, or as soon as `gone()` says that nobody waits any more. */
export const quiet = (gone = () => false) => new Promise((resolve) => {
  if (!watching) watch();
  let since = performance.now();
  waiting++;
  if (!beat) { count(); work = since; }
  const done = () => { waiting--; resolve(); };
  const left = () => {
    if (document.hidden) { since = performance.now(); return CALM; } // a tab in the back gets no frames
    return waitFor({ now: performance.now(), since, hand, scroll, held, work, uneven, heavy, frame, loading: loading() });
  };
  const ask = () => {
    if (gone()) { done(); return; }
    const ms = left();
    if (ms) setTimeout(ask, Math.max(16, ms));
    else idle(() => (gone() || !left() ? done() : ask())); // something may have come in between
  };
  ask();
});
