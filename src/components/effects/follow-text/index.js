// Headlines that look at the pointer: every letter turns towards it like a small
// plate on a pin, near ones more than far ones, on a spring of its own.
//
//   <h1 ref={followText}>…</h1>     SplitHeading does this for itself
//
// The letters never leave the heading's own space (follow-text.css), so they
// cannot come over the text and buttons around it.
//
// Once the heading is on screen and the page rests, a point passes over it and
// the letters follow that. They mind only what the pointer does from then on, not
// the click that opened the page. On touch they follow a finger on or near the
// heading. When the pointer rests, leaves or presses to select text, they turn
// back, and then only the plain heading is left. All headings share one loop
// (lib/pointer.js).
// Nothing moves with reduced motion or on the low tier.
import { follow, pointer, wake } from "../../../lib/pointer";
import { still } from "../../redesign/motion/play";
import { cutLetters } from "./letters";

const YAW = 58, PITCH = 46, LEAN = 24; // degrees, for the nearest letters
const STIFF = 150, DAMP = 12;          // the springs swing a little past their goal
const STEP = 1 / 240;
const RESTED = 1500;  // ms without a move until the letters turn back
const PASSING = 1700; // ms the point takes to pass by
const SETTLE = 600;   // ms on screen before that, so the page can load first
const CALM = 250;     // ms without scrolling until it may: cutting letters takes a frame's time

const heads = new Map(); // heading → its state
let seen = null, sizes = null, stop = null;

function open(h) {
  const { layer, letters } = cutLetters(h.el);
  h.layer = layer;
  h.letters = letters.map((l) => ({ ...l, now: [0, 0, 0], speed: [0, 0, 0] }));
  h.text = h.el.textContent;
  h.force = h.owed = 0;
  h.el.append(layer);
  h.el.dataset.ft = "on";
}
function close(h) {
  h.layer?.remove();
  h.layer = h.pass = null;
  h.el.dataset.ft = "";
}

// Where the heading is in the window. Measured while its letters are still, and
// from then on moved along with the page.
function placeOf(h, now) {
  if (!h.place || (!h.layer && now - h.place.read > 300)) {
    const { left, top, width, height } = h.el.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(h.el).fontSize);
    h.place = { left, top, width, height, size, zoom: width / h.el.offsetWidth || 1, scroll: window.scrollY, read: now };
  }
  return { ...h.place, top: h.place.top + h.place.scroll - window.scrollY };
}

const selected = (el) => { const s = document.getSelection(); return s?.type === "Range" && s.containsNode(el, true); };

// The point the letters look at, and how much they mind it (0 to 1).
function target(h, at, now) {
  const { x, y, here, touch, pressed, movedAt } = pointer;
  if (here && !pressed && movedAt > h.since && now - movedAt < RESTED) {
    const dx = Math.max(at.left - x, 0, x - at.left - at.width), dy = Math.max(at.top - y, 0, y - at.top - at.height);
    const reach = touch ? 90 : 120 + at.size * 2.5;
    const pull = Math.min(1, 1.6 - 1.6 * Math.hypot(dx, dy) / reach);
    if (pull > 0 && (h.layer || !selected(h.el))) { h.pass = null; return { x, y, pull }; }
  }
  if (!h.pass) return null;
  const p = Math.max(0, now - h.pass) / PASSING;
  if (p >= 1) { h.pass = null; return null; }
  return {
    x: at.left + at.width * (1.3 * p - 0.15),
    y: at.top + at.height / 2 - Math.cos(p * Math.PI) * at.height * 0.4,
    pull: Math.sin(p * Math.PI) ** 0.5,
  };
}

function step(h, dt, now) {
  if (h.layer && h.el.textContent !== h.text) close(h); // the page wrote another title
  const at = placeOf(h, now), to = target(h, at, now);
  if (!to && !h.layer) return false;
  if (!h.layer) open(h);
  if (to) h.to = to;
  h.force += ((to?.pull ?? 0) - h.force) * (1 - Math.exp(-dt / 0.09));
  h.owed += dt;
  const steps = Math.floor(h.owed / STEP);
  h.owed -= steps * STEP;

  let moving = !!to;
  const high = at.size * 0.8, wide = at.size * 3.2;
  for (const { el, x, y, now: turn, speed } of h.letters) {
    const dx = h.to.x - at.left - x * at.zoom, dy = h.to.y - at.top - y * at.zoom, far = Math.hypot(dx, dy);
    // Turned to a point that hangs `high` above the page, and bent over to it;
    // over a point further down the letter leans back instead.
    const much = h.force / (1 + (far / wide) ** 2) / Math.hypot(far, high);
    const goal = [dx * much * YAW, -dy * much * PITCH, dx * much * LEAN * (0.7 - Math.tanh(dy / at.size))];
    for (let axis = 0; axis < 3; axis++) {
      for (let i = 0; i < steps; i++) {
        speed[axis] += ((goal[axis] - turn[axis]) * STIFF - speed[axis] * DAMP) * STEP;
        turn[axis] += speed[axis] * STEP;
      }
      if (Math.abs(turn[axis]) > 0.15 || Math.abs(speed[axis]) > 2) moving = true;
    }
    el.style.transform = `perspective(${at.size * 5}px) rotateY(${turn[0].toFixed(2)}deg) rotateX(${turn[1].toFixed(2)}deg) rotate(${turn[2].toFixed(2)}deg)`;
  }
  if (!moving) close(h);
  return moving;
}

function run(dt, now) {
  // Both can change while the page is open. A font that arrives moves the words,
  // and the letters cut before that would stay behind.
  const calm = still() || document.fonts.status === "loading";
  let moving = false;
  for (const h of heads.values()) {
    if (calm) close(h);
    else if (h.shown && step(h, dt, now)) moving = true;
  }
  return moving;
}

async function passBy(h) {
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  await document.fonts.ready;
  await wait(SETTLE);
  while (h.shown && performance.now() - pointer.scrolledAt < CALM) await wait(CALM);
  if (!h.shown || h.layer || h.greeted) return;
  h.greeted = true;
  h.pass = performance.now();
  wake();
}

function start() {
  seen = new IntersectionObserver((entries) => {
    for (const { target: el, isIntersecting } of entries) {
      const h = heads.get(el);
      if (!h) continue;
      h.shown = isIntersecting;
      h.since = performance.now();
      h.place = null;
      if (!isIntersecting) close(h);
      else if (!h.greeted) passBy(h);
    }
  }, { threshold: 0.5 });
  sizes = new ResizeObserver((entries) => { for (const { target: el } of entries) if (heads.get(el)?.layer) close(heads.get(el)); });
  stop = follow(run);
}

/** Ref for a heading. */
export function followText(el) {
  if (el) {
    if (still()) return;
    if (!stop) start();
    heads.set(el, { el });
    el.dataset.ft = "";
    seen.observe(el);
    sizes.observe(el);
    return;
  }
  // React calls this just before the heading leaves the page.
  queueMicrotask(() => {
    for (const [head, h] of heads) if (!head.isConnected) { close(h); heads.delete(head); seen.unobserve(head); sizes.unobserve(head); }
    if (!heads.size && stop) { stop(); seen.disconnect(); sizes.disconnect(); stop = seen = sizes = null; }
  });
}
