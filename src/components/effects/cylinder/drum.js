// The physics behind ModuleWheel: a drum that is dragged, thrown and settles
// on the nearest card. Plain DOM, no React: one transform per frame on the
// ring, and nothing at all while it rests.
//
// Position is counted in cards (1.0 = one card further). The cards repeat
// around the drum: each real card hops to the far side, out of sight, when
// the drum has turned past it, so nine cards make an endless wheel.

export const STEP_DEG = 20; // angle between two cards
export const CARD_DEG = 18.6; // the part of it a card covers

const GLIDE = 0.4;       // seconds; how far a throw carries (distance = speed * GLIDE)
const MAX_THROW = 6;     // cards
const HAND_LAG = 0.045;  // seconds the drum trails the hand, which gives it weight
const DRAG_SLOP = 6;     // px before a press becomes a drag
const FLICK = 0.9;       // cards per second that always moves at least one card
const HIDDEN = 4.5;      // half the wheel, in cards: 90 degrees, out of sight

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;

export function createDrum({ stage, ring, slots, start = 0, onFront }) {
  const n = slots.length;
  const places = new Array(n).fill(null);

  let pos = 0;
  let front = -1;
  let spring = null;   // critically damped: { to, a, b, w, t0 }
  let drag = null;
  let press = 0;       // 0..1, the drum gives way a little under the hand
  let lean = 0;        // extra turn from page scrolling, always falls back to 0
  let stepPx = 1;
  let raf = 0;
  let last = 0;
  let onScreen = false;
  let started = false;
  let lastScroll = window.scrollY;
  let swallowClick = false;
  let pressTarget = 0;
  let wheelTimer = 0;
  let wheelHome = 0;

  const target = () => Math.round(spring ? spring.to : pos);
  const linkAt = (i) => slots[mod(i, n)].querySelector('a');

  function speed(now = performance.now()) {
    if (!spring) return 0;
    const t = Math.max(0, now - spring.t0) / 1000;
    return (spring.b - spring.w * (spring.a + spring.b * t)) * Math.exp(-spring.w * t);
  }

  function springTo(to, v0, w) {
    const a = pos - to;
    spring = { to, a, b: v0 + w * a, w, t0: performance.now() };
    wake();
  }

  // Let go at speed v: glide like a heavy wheel, but aim for a card.
  function release(v, home) {
    const travel = clamp(v * GLIDE, -MAX_THROW, MAX_THROW);
    let to = Math.round(pos + travel);
    if (to === home && Math.abs(v) > FLICK) to += Math.sign(v);
    const left = to - pos;
    // The rate at which this throw would coast to a stop exactly there. The
    // weaker the throw for the way left, the more the card pulls us in.
    const coast = left * v > 0 ? v / left : 0;
    const w = clamp(Math.max(coast, 5.5 - coast), 2.8, 6);
    springTo(to, clamp(v, -MAX_THROW / GLIDE, MAX_THROW / GLIDE), w);
    if (stage.contains(document.activeElement)) linkAt(to).focus({ preventScroll: true });
  }

  // Turn to card i the short way round.
  function go(i) {
    const from = target();
    const to = i + n * Math.round((from - i) / n);
    springTo(to, speed(), 6.5);
    return to;
  }

  function render() {
    const at = pos + lean;
    ring.style.transform =
      `translateZ(calc(var(--r) * -1 - var(--w) * ${(press * 0.07).toFixed(4)})) rotateY(${(-at * STEP_DEG).toFixed(3)}deg)`;
    for (let i = 0; i < n; i++) {
      const k = i + n * Math.round((pos - i) / n);
      if (k === places[i] || (places[i] !== null && Math.abs(places[i] - pos) <= HIDDEN)) continue;
      places[i] = k;
      slots[i].style.transform = `rotateY(${k * STEP_DEG}deg) translateZ(var(--r))`;
    }
    const f = mod(Math.round(pos), n);
    if (f !== front) onFront((front = f));
  }

  function frame(now) {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    let busy = false;

    if (drag?.active) {
      pos += (drag.want - pos) * (1 - Math.exp(-dt / HAND_LAG));
      busy = Math.abs(drag.want - pos) > 0.0002;
    } else if (spring) {
      const t = Math.max(0, now - spring.t0) / 1000;
      pos = spring.to + (spring.a + spring.b * t) * Math.exp(-spring.w * t);
      if (Math.abs(pos - spring.to) < 0.0004 && Math.abs(speed(now)) < 0.004) {
        pos = spring.to;
        spring = null;
      } else busy = true;
    }

    const held = drag?.active ? 1 : 0;
    press += (held - press) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(held - press) > 0.002) busy = true;
    else press = held;

    // Scrolling the page past the drum rolls it slightly; it rolls back.
    const y = window.scrollY;
    const wind = held ? 0 : clamp((y - lastScroll) / dt / 3200, -0.42, 0.42);
    lastScroll = y;
    lean += (wind - lean) * (1 - Math.exp(-dt / 0.16));
    if (Math.abs(wind) + Math.abs(lean) > 0.0006) busy = true;
    else lean = 0;

    render();
    if (busy) wake();
  }

  function wake() {
    if (raf || !onScreen) return;
    if (performance.now() - last > 100) { last = performance.now(); lastScroll = window.scrollY; }
    raf = requestAnimationFrame(frame);
  }

  /* ── Pointer ── */
  function onDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    const caught = Math.abs(speed()) > 0.6;
    pressTarget = target();
    swallowClick = caught;
    drag = { id: e.pointerId, x0: e.clientX, from: pos, want: pos, home: pressTarget, active: false, caught, trail: [[e.timeStamp, e.clientX]] };
    if (caught) { drag.home = Math.round(pos); spring = null; }
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      if (Math.abs(e.clientX - drag.x0) < DRAG_SLOP) return;
      drag.active = true;
      drag.x0 = e.clientX;
      drag.from = pos;
      spring = null;
      swallowClick = true;
      stage.dataset.dragging = '';
      try { stage.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }
    drag.want = drag.from - (e.clientX - drag.x0) / stepPx;
    drag.trail.push([e.timeStamp, e.clientX]);
    if (drag.trail.length > 12) drag.trail.shift();
    wake();
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { active, caught, trail, home } = drag;
    drag = null;
    delete stage.dataset.dragging;
    if (active) {
      const recent = trail.filter(([t]) => e.timeStamp - t < 90);
      const [a, b] = [recent[0], recent[recent.length - 1]];
      const v = recent.length > 1 && b[0] > a[0] ? (-(b[1] - a[1]) / stepPx / (b[0] - a[0])) * 1000 : 0;
      release(v, home);
    } else if (caught) release(0, home);
  }

  // On window, in the capture phase: ViewTransitionNav listens on document.
  function onClick(e) {
    if (!stage.contains(e.target) || e.detail === 0) return; // detail 0: keyboard or assistive tech
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (swallowClick) { swallowClick = false; stop(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const slot = e.target.closest('[data-slot]');
    if (!slot || Number(slot.dataset.slot) === mod(pressTarget, n)) return;
    stop();
    go(Number(slot.dataset.slot)); // a card at the side comes to the front first
  }

  // Sideways swipes on a trackpad. Vertical wheel stays with the page.
  function onWheel(e) {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    if (!wheelTimer) wheelHome = target();
    spring = null;
    pos += clamp(e.deltaX, -160, 160) / stepPx;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      wheelTimer = 0;
      const moved = pos - wheelHome;
      const to = Math.abs(moved) > 0.12 && Math.round(pos) === wheelHome ? wheelHome + Math.sign(moved) : Math.round(pos);
      springTo(to, 0, 6);
    }, 110);
    wake();
  }

  /* ── Keyboard ── */
  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = { ArrowLeft: target() - 1, ArrowRight: target() + 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(mod(to, n));
    linkAt(to).focus({ preventScroll: true });
  }

  function onFocus(e) {
    const slot = e.target.closest('[data-slot]');
    if (!slot || !e.target.matches(':focus-visible')) return; // a mouse press also focuses
    const i = Number(slot.dataset.slot);
    if (mod(target(), n) !== i) go(i);
  }

  const measure = () => { stepPx = (slots[0].offsetWidth * STEP_DEG) / CARD_DEG || 1; };
  const sizes = new ResizeObserver(measure);
  sizes.observe(slots[0]);

  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) {
      if (!started) { started = true; if (!spring) springTo(start, 0, 2.6); }
      wake();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      if (spring) { pos = spring.to; spring = null; }
      lean = 0;
      if (started) render();
    }
  });
  seen.observe(stage);

  // `overflow: clip` cannot scroll; older browsers get `hidden`, which can.
  const unscroll = () => { stage.scrollLeft = 0; };
  const listeners = [
    [stage, 'pointerdown', onDown], [stage, 'pointermove', onMove],
    [window, 'pointerup', onUp], [window, 'pointercancel', onUp],
    [window, 'click', onClick, true],
    [stage, 'wheel', onWheel, { passive: true }],
    [stage, 'keydown', onKey], [stage, 'focusin', onFocus],
    [stage, 'dragstart', (e) => e.preventDefault()],
    [stage, 'selectstart', (e) => { if (drag) e.preventDefault(); }],
    [stage, 'scroll', unscroll], [window, 'scroll', wake, { passive: true }],
  ];
  listeners.forEach(([el, type, fn, opt]) => el.addEventListener(type, fn, opt));

  measure();
  pos = start - 1.6; // rolls in the first time it is seen
  render();

  return {
    current: () => (started || spring ? mod(target(), n) : start),
    step: (d) => mod(go(mod(target() + d, n)), n),
    destroy() {
      cancelAnimationFrame(raf);
      clearTimeout(wheelTimer);
      onScreen = false;
      sizes.disconnect();
      seen.disconnect();
      listeners.forEach(([el, type, fn, opt]) => el.removeEventListener(type, fn, opt));
    },
  };
}
