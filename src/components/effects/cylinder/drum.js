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
const PULLED = 0.25;     // so does pulling a card this far aside
const HIDDEN = 4.5;      // half the wheel, in cards: 90 degrees, out of sight
const NARROW = 2.7;      // no further card fits a window up to three cards wide
const ELSEWHERE = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="dialog"], [role="menu"], [role="listbox"]';

const RAD = (CARD_DEG * Math.PI) / 180; // a card is w wide on this arc, so the radius is w / RAD

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;

// start: the card in front on arrival. rollIn: how many cards it rolls in from.
// onFront(i) another card faces the front. onTurn(at) every frame it moves.
// onRest(i) it came to rest with card i in front, -1 when it sets off again.
// onKey(d) an arrow key turned it one card back or on. onSize() sizes changed,
// called before the next onTurn.
//
// What is written every frame is plain numbers, never var(): the browser can then
// set it without matching all style rules of the page again.
export function createDrum({ stage, ring, slots, start = 0, rollIn = 1.6, onFront, onTurn, onRest, onKey, onSize }) {
  const n = slots.length;
  const places = new Array(n).fill(null);

  let pos = 0;
  let front = -1;
  let spring = null;   // critically damped: { to, a, b, w, t0 }
  let drag = null;
  let press = 0;       // 0..1, the drum gives way a little under the hand
  let lean = 0;        // extra turn from page scrolling, always falls back to 0
  let tug = 0;         // extra turn while the hint shows what a drag does
  let stepPx = 1;
  let cardW = 1;
  let reach = HIDDEN;
  let raf = 0;
  let last = 0;
  let onScreen = false;
  let central = false; // at least half of it is on screen
  let started = false;
  let resting = false;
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

  // The last bit of a spring is too small to see: the card counts as arrived.
  const arrived = () => !spring || (Math.abs(pos - spring.to) < 0.012 && Math.abs(speed()) < 0.06);

  function springTo(to, v0, w) {
    keepTug();
    const a = pos - to;
    spring = { to, a, b: v0 + w * a, w, t0: performance.now() };
    wake();
  }

  // Let go at speed v: glide like a heavy wheel, but aim for a card.
  // pulled: how far the hand has taken the drum from the card at home.
  function release(v, home, pulled = 0) {
    const travel = clamp(v * GLIDE, -MAX_THROW, MAX_THROW);
    let to = Math.round(pos + travel);
    if (to === home && Math.abs(v) > FLICK) to += Math.sign(v);
    else if (to === home && Math.abs(pulled) > PULLED && pulled * v >= 0) to += Math.sign(pulled);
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
    const at = pos + lean + tug;
    ring.style.transform =
      `translateZ(${(-cardW * (1 / RAD + press * 0.07)).toFixed(2)}px) rotateY(${(-at * STEP_DEG).toFixed(3)}deg)`;
    for (let i = 0; i < n; i++) {
      const k = i + n * Math.round((pos - i) / n);
      if (k !== places[i] && (places[i] === null || Math.abs(places[i] - pos) > HIDDEN)) {
        places[i] = k;
        slots[i].style.transform = `rotateY(${k * STEP_DEG}deg) translateZ(var(--r))`;
      }
      // Cards past the edge of the window are not drawn. Still there for Tab and
      // screen readers, which visibility would take away.
      const seen = Math.abs(places[i] - at) < reach ? '' : '0';
      if (slots[i].style.opacity !== seen) slots[i].style.opacity = seen;
    }
    onTurn(at);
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
    const still = !drag?.active && !wheelTimer && arrived();
    if (still !== resting) { resting = still; onRest(still ? front : -1); }
    if (busy) wake();
  }

  // The hint's hand on the rim, in pixels. Only while nothing else moves the drum.
  function pull(px) {
    if (drag || wheelTimer || !arrived()) return;
    tug = -px / stepPx;
    wake();
  }
  // A real move starts from where the hint has pulled the drum to.
  function keepTug() { pos += tug; tug = 0; }

  function wake() {
    if (raf || !onScreen) return;
    if (performance.now() - last > 100) { last = performance.now(); lastScroll = window.scrollY; }
    raf = requestAnimationFrame(frame);
  }

  /* ── Pointer ── */
  function onDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    if (tug) springTo(Math.round(pos + tug), 0, 6);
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
    const { active, caught, trail, home, want } = drag;
    drag = null;
    delete stage.dataset.dragging;
    if (active) {
      const recent = trail.filter(([t]) => e.timeStamp - t < 90);
      const [a, b] = [recent[0], recent[recent.length - 1]];
      const v = recent.length > 1 && b[0] > a[0] ? (-(b[1] - a[1]) / stepPx / (b[0] - a[0])) * 1000 : 0;
      release(v, home, caught ? 0 : want - home);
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
    keepTug();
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

  /* ── Keyboard: the arrows work anywhere on the page while the drum is on show ── */
  function onKeyDown(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const inside = ring.contains(e.target);
    if (!inside && (!central || e.target.closest?.(ELSEWHERE))) return;
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const to = d ? target() + d : inside ? { Home: 0, End: n - 1 }[e.key] : undefined;
    if (to === undefined) return;
    e.preventDefault();
    go(mod(to, n));
    // Enter opens the card in front, unless the focus is busy elsewhere.
    const take = inside || e.target === document.body;
    if (take) linkAt(to).focus({ preventScroll: true });
    if (d) onKey(d, take);
  }

  function onFocus(e) {
    const slot = e.target.closest('[data-slot]');
    if (!slot || !e.target.matches(':focus-visible')) return; // a mouse press also focuses
    const i = Number(slot.dataset.slot);
    if (mod(target(), n) !== i) go(i);
  }

  const measure = () => {
    const w = cardW = parseFloat(getComputedStyle(slots[0]).width) || 1;
    stepPx = (w * STEP_DEG) / CARD_DEG;
    reach = stage.clientWidth < w * 3 ? NARROW : HIDDEN;
    onSize();
    if (places[0] !== null) render();
  };
  const sizes = new ResizeObserver(measure);
  sizes.observe(slots[0]);
  sizes.observe(stage);

  const seen = new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    onScreen = entry.isIntersecting;
    central = entry.intersectionRatio >= 0.5;
    if (onScreen) {
      if (!started) { started = true; if (!spring) springTo(start, 0, 2.6); }
      wake();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      if (spring) { pos = spring.to; spring = null; }
      lean = tug = 0;
      if (started) render();
    }
  }, { threshold: [0, 0.5] });
  seen.observe(stage);

  // `overflow: clip` cannot scroll; older browsers get `hidden`, which can.
  const unscroll = () => { stage.scrollLeft = 0; };
  const listeners = [
    [stage, 'pointerdown', onDown], [stage, 'pointermove', onMove],
    [window, 'pointerup', onUp], [window, 'pointercancel', onUp],
    [window, 'click', onClick, true],
    [stage, 'wheel', onWheel, { passive: true }],
    [window, 'keydown', onKeyDown], [stage, 'focusin', onFocus],
    [stage, 'dragstart', (e) => e.preventDefault()],
    [stage, 'selectstart', (e) => { if (drag) e.preventDefault(); }],
    [stage, 'scroll', unscroll], [window, 'scroll', wake, { passive: true }],
  ];
  listeners.forEach(([el, type, fn, opt]) => el.addEventListener(type, fn, opt));

  measure();
  pos = start - rollIn; // rolls in the first time it is seen
  render();

  return {
    current: () => (started || spring ? mod(target(), n) : start),
    step: (d) => mod(go(mod(target() + d, n)), n),
    pull,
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
