// Drives the pinned chapter stage. Scroll sets how far the next chapter has
// opened; a critically damped spring follows it, so the edge has some weight.
// If scrolling rests halfway through a wipe, the wipe finishes by itself in the
// direction of travel, so nobody is left looking at two half chapters.
//
// Position `d` reads: -1 nothing open, 0 first chapter open, 1 second, and so on.
import { useLayoutEffect, useRef, useState } from "react";
import { apertureAt, clamp01, lerp, OPEN_FROM, toClipPath } from "./aperture";

const REST_MS = 200; // no scrolling for this long counts as "stopped"
const REST_ENTRY_MS = 420; // more patience while the section is still arriving
const DWELL_IN = 0.18; // share of a step where the open chapter simply holds
const DWELL_OUT = 0.1;
const TAIL = 0.14; // share of a step the last chapter stays pinned after opening
const PAST_EDGE = 10; // px the edge travels past a line before it settles

const stepFor = (vh) => Math.min(620, Math.max(400, vh * 0.62));

export default function useChapterWipe({ enabled, count, trackRef, pinRef, stageRef, railRef }) {
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const scrollForRef = useRef(() => 0);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const pin = pinRef.current;
    const stage = stageRef.current;
    if (!enabled || !track || !pin || !stage) return undefined;

    const panels = [...stage.querySelectorAll("[data-chapter]")].map((el, k) => ({
      el,
      from: OPEN_FROM[k % OPEN_FROM.length],
      plate: el.querySelector("[data-plate]"),
      art: el.querySelector("[data-art]"),
      lines: [...el.querySelectorAll("[data-line]")].map((node) => ({ node, on: false })),
      u: -1,
    }));
    const fills = railRef.current ? [...railRef.current.querySelectorAll("[data-fill]")] : [];

    let w = 0, h = 0, vh = 0, step = 0, stickTop = 0, stageOffset = 0;
    let d = -1, v = 0, raf = 0, last = 0;
    let scrollAt = window.scrollY, movedAt = 0, dir = 1, turn = 0;
    let hold = null, opened = false, inView = false;

    const measure = () => {
      w = stage.offsetWidth;
      h = stage.offsetHeight;
      vh = window.innerHeight;
      step = stepFor(vh);
      pin.style.setProperty("--pin-h", `${pin.offsetHeight}px`);
      stickTop = parseFloat(getComputedStyle(pin).top) || 0;
      stageOffset = stage.offsetTop;
      track.style.height = `${pin.offsetHeight + step * (count - 1 + TAIL)}px`;
      panels.forEach((p) => {
        const { offsetLeft: x, offsetTop: y, offsetWidth: pw, offsetHeight: ph } = p.plate;
        p.box = { l: x, t: y, r: w - x - pw, b: h - y - ph };
        p.lines.forEach((ln) => {
          // Lines inside the picture are positioned against it, not the panel.
          const host = p.plate.contains(ln.node) ? p.plate : null;
          ln.x = ln.node.offsetLeft + (host ? x : 0);
          ln.y = ln.node.offsetTop + (host ? y : 0);
          ln.w = ln.node.offsetWidth;
          ln.h = ln.node.offsetHeight;
        });
        p.u = -1; // force a redraw with the new sizes
      });
    };

    // Page position at which chapter k is open and holding still.
    scrollForRef.current = (k) =>
      window.scrollY + track.getBoundingClientRect().top - stickTop + step * (k + 0.06);

    // Where the scroll position alone says we should be.
    const fromScroll = () => {
      const top = track.getBoundingClientRect().top;
      const pinnedStage = stickTop + stageOffset;
      const start = vh * 0.96;
      const end = Math.max(vh * 0.42, pinnedStage);
      const entry = clamp01((start - (top + stageOffset)) / Math.max(1, start - end));
      if (entry < 1) return entry - 1;
      const q = Math.max(0, stickTop - top) / step;
      const k = Math.floor(q);
      return Math.min(count - 1, k + clamp01((q - k - DWELL_IN) / (1 - DWELL_IN - DWELL_OUT)));
    };

    // Which whole chapter to finish on when scrolling stops at `raw`.
    const finish = (raw) => {
      const base = Math.floor(raw);
      const f = raw - base;
      if (f === 0) return raw;
      if (base < 0) return f > 0.04 ? 0 : -1;
      if (dir > 0) return f > 0.12 ? base + 1 : base;
      return f < 0.88 ? base : base + 1;
    };

    const draw = () => {
      let now = 0;
      panels.forEach((p, k) => {
        const u = clamp01(d - k + 1);
        if (u > 0.5) now = k;
        if (u === p.u) return;
        p.u = u;
        const a = apertureAt(u, p.box, w, h, p.from);
        p.el.style.clipPath = u <= 0 ? "inset(50%)" : u >= 1 ? "inset(0px)" : toClipPath(a);
        p.art.style.transform = `scale(${lerp(1.16, 1, u).toFixed(4)})`;
        if (fills[k]) fills[k].style.transform = `scaleX(${u.toFixed(4)})`;
        p.lines.forEach((ln) => {
          const right = w - a.r, bottom = h - a.b;
          const cx = ln.x + ln.w / 2, cy = ln.y + ln.h / 2;
          const passed = u > 0 && cx > a.l + PAST_EDGE && cx < right && cy > a.t + PAST_EDGE && cy < bottom;
          const gone = u <= 0 || ln.x > right || ln.x + ln.w < a.l || ln.y > bottom || ln.y + ln.h < a.t;
          const on = ln.on ? !gone : passed || u >= 1;
          if (on === ln.on) return;
          ln.on = on;
          ln.node.toggleAttribute("data-on", on);
        });
      });
      if (now !== activeRef.current) {
        activeRef.current = now;
        setActive(now);
      }
    };

    const tick = (t) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
      last = t;

      const y = window.scrollY;
      if (y !== scrollAt) {
        const move = y - scrollAt;
        scrollAt = y;
        movedAt = t;
        turn = Math.sign(move) === dir ? 0 : turn + move;
        if (Math.abs(turn) > 4) { dir = Math.sign(turn); turn = 0; hold = null; }
      }

      const raw = fromScroll();
      const resting = t - movedAt > (raw < 0 ? REST_ENTRY_MS : REST_MS);
      // Once a wipe has finished itself, more scrolling the same way never undoes it.
      const ahead = (a, b) => (dir > 0 ? Math.max(a, b) : Math.min(a, b));
      if (resting) hold = hold === null ? finish(raw) : ahead(hold, finish(raw));
      let goal = resting ? hold : hold === null ? raw : ahead(hold, raw);
      if (d > -0.02) opened = true;
      if (opened) goal = Math.max(0, goal); // stays open until the section has left the screen

      const k = resting ? 10 : 16;
      for (let i = 0; i < 4; i += 1) {
        v += (k * k * (goal - d) - 2 * k * v) * (dt / 4);
        d += v * (dt / 4);
      }
      const still = Math.abs(goal - d) < 0.002 && Math.abs(v) < 0.03;
      if (still) { d = goal; v = 0; }
      draw();
      if (!still || !resting) wake();
      else last = 0;
    };

    const wake = () => {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver((entries) => {
      inView = entries.at(-1).isIntersecting;
      cancelAnimationFrame(raf);
      raf = 0; last = 0; v = 0; hold = null;
      // Start from wherever the page is now: closed when coming from above, on a
      // whole chapter when landing in the middle or coming back up from below.
      const raw = fromScroll();
      opened = raw >= 0;
      d = opened ? Math.round(raw) : -1;
      draw();
      scrollAt = window.scrollY;
      movedAt = performance.now();
      wake();
    });
    const refresh = () => { measure(); draw(); wake(); };
    const ro = new ResizeObserver(refresh);
    // A tablet's address bar sliding away is not a real resize; ignore it.
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width && Math.abs(window.innerHeight - vh) < 110) return;
      width = window.innerWidth;
      refresh();
    };

    measure();
    draw();
    io.observe(track);
    ro.observe(stage);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", wake);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", wake);
      track.style.height = "";
      panels.forEach((p) => {
        p.el.style.clipPath = "";
        p.art.style.transform = "";
        p.lines.forEach((ln) => ln.node.removeAttribute("data-on"));
      });
    };
  }, [enabled, count, trackRef, pinRef, stageRef, railRef]);

  return { active, scrollFor: (k) => scrollForRef.current(k) };
}
