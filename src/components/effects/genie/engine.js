// Ties each card's pour to where its slot sits in the viewport.
//
// Both edges of a card (see shape.js) chase the same scroll-driven target at
// different speeds, which is what makes it stretch on a flick and settle when
// the scroll stops.
import { paintCard, readColor } from "./paintCard";
import { LAND, MARGIN, clamp, isOn, shapeOf, targetFor } from "./shape";
import { createWarp } from "./warp";
import { getTier } from "../../../lib/perfTier";
import "./genie.css";

const chase = (from, to, dt, tau) => {
  const next = from + (to - from) * (1 - Math.exp(-dt / tau));
  return Math.abs(to - next) < 0.003 ? to : next;
};
// The browser paints boxes on whole device pixels; so must the picture, or the
// text would tick sideways when the real card takes over.
const snap = (v) => Math.round(v * window.devicePixelRatio) / window.devicePixelRatio;
const density = () => Math.min(2, window.devicePixelRatio || 1);
const onIdle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 30);
const cancelIdle = window.cancelIdleCallback ? (id) => window.cancelIdleCallback(id) : clearTimeout;

export function createGenie(section, slots) {
  const warp = createWarp();
  if (!warp) return null;
  const { canvas } = warp;
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.genie = "";
  canvas.className = "print:!hidden";
  canvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;display:none";
  section.appendChild(canvas);

  const less = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isCalm = () => getTier() === "low" || less.matches;
  const view = { top: 0, vh: 0, width: 0, cols: 1 };
  const cards = slots.map((slot) => ({ slot, el: slot.firstElementChild, far: 1, near: 1, side: 1, tex: null, stale: true, shown: 1 }));
  let raf = 0;
  let last = 0;
  let near = false; // is the section on, or close to, the screen?
  let ready = document.fonts?.status === "loaded"; // have the fonts arrived?
  let held = false; // is someone in here with the keyboard?
  let dead = false;
  let idle = 0;
  let first = true;

  const measure = () => {
    const box = section.getBoundingClientRect();
    const [left, top] = [snap(box.left), snap(box.top)];
    view.width = box.width;
    view.vh = window.innerHeight;
    canvas.style.left = `${left - box.left}px`;
    canvas.style.top = `${top - box.top}px`;
    const rects = slots.map((s) => s.getBoundingClientRect());
    view.cols = Math.max(1, rects.filter((r) => Math.abs(r.top - rects[0].top) < 2).length);
    cards.forEach((c, i) => {
      const r = rects[i];
      const x = snap(r.left);
      const y = snap(r.top);
      const place = { x: x - left, y: y - top, w: snap(r.right) - x, h: snap(r.top + c.el.offsetHeight) - y, col: i % view.cols };
      const print = [place.w, place.h, density(), (r.left - x).toFixed(1), (r.top - y).toFixed(1)].join();
      if (print !== c.print) c.stale = true;
      Object.assign(c, place, { print });
    });
    if (near) sizeCanvas();
  };

  const sizeCanvas = () => {
    const h = view.vh + MARGIN * 2;
    const [w2, h2] = [Math.round(view.width * density()), Math.round(h * density())];
    if (canvas.width !== w2 || canvas.height !== h2) Object.assign(canvas, { width: w2, height: h2 });
    view.w = w2 / density();
    view.h = h2 / density();
    canvas.style.width = `${view.w}px`;
    canvas.style.height = `${view.h}px`;
  };

  const paint = (c) => {
    c.stale = false;
    c.slot.dataset.genieStill = "";
    try {
      c.hue = readColor(c.slot.dataset.hue, c.slot);
      c.radius = parseFloat(getComputedStyle(c.el).borderTopLeftRadius) || 0;
      c.tex = warp.upload(paintCard(c.el, c.w, c.h, c.hue, density()), density(), c.tex);
    } catch {
      c.tex = null; // no 2D canvas, a poster from another origin: this card just fades
    }
    delete c.slot.dataset.genieStill;
  };
  // one picture per idle moment, well before the cards are needed
  const paintAhead = () => {
    cancelIdle(idle);
    if (!near || !ready || dead || isCalm()) return;
    const next = cards.find((c) => c.stale && !c.slot.matches(":hover"));
    if (next) idle = onIdle(() => { paint(next); kick(); paintAhead(); });
  };

  // Picture and card are the same to the pixel once flat, so they swap in one
  // frame; a cross-fade would draw the shadow and the glass twice.
  const showReal = (c, opacity, live) => {
    if (c.shown !== opacity) c.slot.style.opacity = opacity === 1 ? "" : opacity;
    c.shown = opacity;
    const events = live ? "" : "none";
    if (c.slot.style.pointerEvents !== events) c.slot.style.pointerEvents = events;
  };
  // a card that leaves from under a resting pointer must not come back tilted
  const levelOut = (c) => ["--tx:0deg", "--ty:0deg", "--lift:0px"].forEach((v) => c.el.style.setProperty(...v.split(":")));

  const tick = (now) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(50, now - last || 16);
    last = now;
    view.top = -snap(section.getBoundingClientRect().top);
    const still = held || isCalm();
    let moving = false;
    let drawing = false;

    for (const c of cards) {
      const y0 = c.y - view.top;
      const want = still ? { p: 1, side: c.side } : targetFor(y0, c.h, view.vh, c.col, view.cols);
      if (first || y0 > view.vh || y0 + c.h < 0) {
        // off screen: nothing to see, so nothing to animate
        c.far = c.near = want.p;
        c.side = want.side;
      } else {
        // change ends only where it cannot be seen: flat at home or gone in the neck
        const parked = c.far === c.near && (c.far === 1 || c.far === 0);
        if (parked && want.p < 1) c.side = want.side;
        const p = c.side === want.side ? want.p : 1; // finish one journey before the next
        c.far = chase(c.far, p, dt, p > c.far ? 60 : 125);
        c.near = chase(c.near, p, dt, p > c.near ? 125 : 60);
        moving ||= c.far !== p || c.near !== p || p !== want.p;
      }
      const low = Math.min(c.far, c.near);
      if (low < 1 && !c.left) levelOut(c);
      c.left = low < 1;
      c.out = low < LAND;
      if (c.out && c.stale && ready) paint(c);
      c.drawn = c.out && !!c.tex && (c.far > 0 || c.near > 0);
      if (c.tex) showReal(c, c.out ? 0 : 1, !c.out);
      else showReal(c, clamp(low * 1.4), low > 0.5);
      drawing ||= c.drawn;
    }
    first = false;

    canvas.style.display = drawing ? "block" : "none";
    if (drawing) {
      // canvas and picture move together, so scrolling never tears them apart
      const y = view.top - snap(MARGIN);
      canvas.style.transform = `translate3d(0,${y}px,0)`;
      warp.begin(0, y, view.w, view.h);
      for (const c of cards) if (c.drawn) warp.draw(c, shapeOf(c, view));
    }
    if (moving) raf = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (raf || dead || !near) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  // for changes that must be on screen in this very frame
  const redraw = () => {
    if (!near) return;
    cancelAnimationFrame(raf);
    last = performance.now();
    tick(last);
  };

  const arrive = () => { near = true; measure(); kick(); paintAhead(); };
  const io = new IntersectionObserver((entries) => {
    if (entries.at(-1).isIntersecting) arrive();
    else { near = false; canvas.width = canvas.height = 1; canvas.style.display = "none"; }
  }, { rootMargin: "80% 0px" });
  // End, Home and links can land here before the observer has noticed
  const onScroll = () => {
    if (!near) {
      const r = section.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) arrive();
    }
    kick();
  };
  const onResize = () => { measure(); redraw(); paintAhead(); };
  const ro = new ResizeObserver(onResize);

  // New theme: cards on the move change at once, the rest when the page's own
  // colour fades have finished.
  let themeTimer = 0;
  const repaint = () => { cards.forEach((c) => (c.stale = true)); paintAhead(); kick(); };
  const mo = new MutationObserver((list) => {
    if (list.every((m) => m.attributeName === "data-tier")) { kick(); return; }
    if (near && ready) { cards.forEach((c) => { if (c.out) c.stale = true; }); redraw(); }
    clearTimeout(themeTimer);
    themeTimer = setTimeout(repaint, 340);
  });

  // Tabbing in brings the cards home, the focused one at once, until focus leaves.
  const cardAt = (el) => el && cards.find((c) => c.slot.contains(el));
  const onFocus = (e) => {
    const c = cardAt(e.target);
    if (!c || !e.target.matches(":focus-visible")) return;
    held = true;
    c.far = c.near = 1;
    if (near) redraw();
    else showReal(c, 1, true);
  };
  const onBlur = (e) => { if (held && !cardAt(e.relatedTarget)) { held = false; kick(); } };

  // A bent card is still a link: find the one that was drawn under the pointer.
  const under = (e) => {
    if (canvas.style.display === "none" || e.target.closest?.("a")) return null;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top + view.top - snap(MARGIN)];
    return cards.findLast((c) => c.drawn && isOn(c, shapeOf(c, view), x, y));
  };
  const onMove = (e) => { section.style.cursor = under(e) ? "pointer" : ""; };
  const onClick = (e) => {
    const c = under(e);
    if (!c) return;
    const { ctrlKey, metaKey, shiftKey, altKey } = e;
    c.el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, ctrlKey, metaKey, shiftKey, altKey }));
  };

  const listeners = [
    [window, "scroll", onScroll], [window, "resize", onResize], [less, "change", kick],
    [section, "focusin", onFocus], [section, "focusout", onBlur],
    [section, "pointermove", onMove], [section, "click", onClick],
    [document.fonts, "loadingdone", repaint],
  ];
  const dispose = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    cancelIdle(idle);
    clearTimeout(themeTimer);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    listeners.forEach(([on, type, fn]) => on?.removeEventListener?.(type, fn));
    section.style.cursor = "";
    cards.forEach((c) => showReal(c, 1, true));
    warp.dispose();
  };

  measure();
  io.observe(section);
  ro.observe(section);
  ro.observe(document.body); // anything above growing moves the section
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-tier"] });
  listeners.forEach(([on, type, fn]) => on?.addEventListener?.(type, fn, { passive: true }));
  canvas.addEventListener("webglcontextlost", dispose);
  (document.fonts?.ready ?? Promise.resolve()).then(() => { ready = true; paintAhead(); kick(); });
  onScroll();
  redraw(); // no-op unless the page opened inside this section
  return dispose;
}
