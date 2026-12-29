// Where the pointer is, shared by the effects that follow it on every page: the
// light on the glass header and the headlines. One set of listeners and one
// frame loop for all of them; the loop sleeps as soon as nothing moves.
//
// follow(step) adds an effect. `step(dt, now)` runs once per frame, dt in
// seconds, and returns true while it still has something to move.
export const pointer = { x: 0, y: 0, here: false, touch: false, pressed: false, movedAt: 0, scrolledAt: -Infinity };

const followers = new Set();
let raf = 0, last = 0;

const tick = (now) => {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  let moving = false;
  for (const step of [...followers]) if (step(dt, now)) moving = true;
  raf = moving ? requestAnimationFrame(tick) : 0;
  if (!raf) last = 0;
};

export const wake = () => { if (!raf && followers.size) raf = requestAnimationFrame(tick); };

const at = ({ clientX, clientY }, touch) => {
  Object.assign(pointer, { x: clientX, y: clientY, here: true, touch, movedAt: performance.now() });
  wake();
};
const mouse = (fn) => (e) => { if (e.pointerType !== "touch") fn(e); };

// Fingers by touch events: pointer events stop as soon as the page scrolls. A
// lifted finger leaves its last place behind, so that a tap can be answered.
const LISTENERS = {
  pointermove: mouse((e) => at(e, false)),
  pointerdown: mouse((e) => { pointer.pressed = true; at(e, false); }),
  pointerup: mouse(() => { pointer.pressed = false; wake(); }),
  pointerout: mouse((e) => { if (!e.relatedTarget) { pointer.here = pointer.pressed = false; wake(); } }),
  touchstart: (e) => at(e.touches[0], true),
  touchmove: (e) => at(e.touches[0], true),
  scroll: () => { pointer.scrolledAt = performance.now(); wake(); },
};
const OPTIONS = { capture: true, passive: true }; // also where a page keeps its events to itself

export function follow(step) {
  if (!followers.size) for (const [type, fn] of Object.entries(LISTENERS)) document.addEventListener(type, fn, OPTIONS);
  followers.add(step);
  return () => {
    followers.delete(step);
    if (followers.size) return;
    cancelAnimationFrame(raf);
    raf = last = 0;
    for (const [type, fn] of Object.entries(LISTENERS)) document.removeEventListener(type, fn, OPTIONS);
  };
}
