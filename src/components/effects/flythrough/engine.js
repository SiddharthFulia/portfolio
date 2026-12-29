// Runs the flight. The real page elements marked data-fly are moved with
// matrix3d; nothing is cloned, so links, focus and hover keep working.
//
// While airborne the stage is position: fixed (transforms and scroll then
// never disagree by a frame) and the section keeps the page its scroll
// length. The native scroll position is the only throttle.
import { camera, clamp, easeInOut, easeOutBack, fitRow, lerp, matrixFor, pose, project, smooth, tip } from "./geometry";
import { bindControls } from "./controls";

const IN_MS = 1300;
const OUT_MS = 950;
// Parked, not hidden: Tab must still reach it.
const HIDDEN = "translate(-300vw, 0)";
const FOG = [2600, 4000];

export function createFlight({ section, stage, world, getLenis, onPhase }) {
  const root = document.documentElement;
  const items = new Map(); // element -> state
  let cam = camera(root.clientWidth, window.innerHeight);
  let active = false; // stage is lifted off the page
  let dir = 0; // +1 taking off or flying, -1 folding back
  let t = 0;
  let home = 0; // scroll position to return to
  let pos = 0; // smoothed scroll, the camera
  let wind = 0;
  let windV = 0;
  let raf = 0;
  let last = 0;
  let out = { from: 1, u: 0, ms: OUT_MS };
  let dirty = true;
  let aim = { y: 0, until: 0 }; // where the last hop is heading
  let box = { left: 0, top: 0, sectionTop: 0, natural: 0, end: 0, first: 0 };

  const setScroll = (y, opts) => {
    const lenis = getLenis();
    if (opts) {
      if (lenis) lenis.scrollTo(y, { duration: 1.1, easing: easeInOut, ...opts });
      else window.scrollTo({ top: y, behavior: "smooth" });
      return;
    }
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    if (Math.abs(window.scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: "instant" });
  };

  // Offsets ignore transforms, so this is safe mid-flight.
  function measure() {
    if (!active) return;
    const W = root.clientWidth;
    const H = window.innerHeight;
    const bar = W === cam.W && Math.abs(H - cam.shape) < 140 && window.matchMedia("(hover: none)").matches;
    cam = camera(W, H, bar ? cam.shape : H);
    const pad = parseFloat(getComputedStyle(section).paddingTop) || 0;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const top = sectionTop + pad;
    const seen = new Set();
    let end = 0;
    let first = Infinity;
    let wide = 0;
    stage.querySelectorAll("[data-fly]").forEach((el, i) => {
      const x = el.offsetLeft + el.offsetWidth / 2;
      const y = top + el.offsetTop + el.offsetHeight / 2;
      const tile = el.dataset.fly === "tile";
      let it = items.get(el);
      if (!it) {
        it = { el, dx: 0, dy: 0, grow: t > 0 ? 0 : 1, rank: 0, shown: null, vary: (i * 0.618) % 1 };
        items.set(el, it);
      } else if (t > 0) {
        it.dx += it.x - x; // glide from the old spot after a filter change
        it.dy += it.y - y;
      }
      Object.assign(it, { x, y, tile, w: el.offsetWidth, h: el.offsetHeight, ox: el.offsetLeft, oy: el.offsetTop, label: el.dataset.flyLabel || "", hue: el.dataset.flyHue || "" });
      if (tile) {
        end = Math.max(end, y - cam.anchor);
        first = Math.min(first, y - cam.anchor);
      }
      wide = Math.max(wide, Math.abs(x - stage.offsetWidth / 2) * 2 + el.offsetWidth);
      seen.add(el);
    });
    for (const [el] of items) if (!seen.has(el)) items.delete(el);
    // Lower rows are nearer, so they paint last.
    [...items.values()].sort((a, b) => a.y - b.y).forEach((it, i) => { it.el.style.zIndex = i + 1; });
    box = { left: stage.offsetLeft, top, sectionTop, natural: pad + stage.offsetHeight, end, first };
    fitRow(cam, wide);
    fitScroll();
    world.resize(cam, stage.offsetWidth);
    dirty = true;
  }

  // Airborne, the page ends where the last row reaches the reading spot.
  function fitScroll() {
    const rest = root.scrollHeight - section.offsetHeight - box.sectionTop;
    const need = Math.max(box.end + 60, home) + cam.H - rest - box.sectionTop;
    section.style.minHeight = "0";
    section.style.height = `${dir > 0 ? Math.max(need, 0) : box.natural}px`;
    getLenis()?.resize();
  }

  // Tiles lift in a wave that starts at the bottom of the screen.
  const rankTiles = (s) => items.forEach((it) => { it.rank = clamp(1 - (it.y - s) / cam.H, 0, 1); });

  function paint() {
    const e = tip(clamp(t / 0.86, 0, 1));
    const base = dir > 0 ? home : window.scrollY;
    const s = lerp(base, pos, e);
    const top = box.top - base;
    stage.style.top = `${top}px`;
    cam.pull = cam.back * (1 + Math.abs(wind) * 0.6);
    const slabs = [];
    const centre = box.left + stage.offsetWidth / 2;
    items.forEach((it) => {
      const y = it.y + it.dy * e;
      const flat = box.left + it.x + it.dx * e;
      const x = flat + (flat - centre) * cam.spread * e;
      const q = y - s - cam.anchor;
      const up = easeOutBack(clamp((t - 0.24 - it.rank * 0.3) / 0.46, 0, 1)) * it.grow;
      const lift = it.tile ? cam.lift * (0.7 + it.vary * 0.9) * up : cam.lift * 1.2 * e; // headings float too, or the tiles would hide them
      const o = pose(cam, q, e, lift, it.tile ? wind * 0.09 : 0);
      const c = Math.cos(o.lean);
      const sn = Math.sin(o.lean);
      const far = project(cam, x, o.cy - (it.h / 2) * c, o.cz - (it.h / 2) * sn);
      const near = project(cam, x, o.cy + (it.h / 2) * c, o.cz + (it.h / 2) * sn);
      const out = far.w < 0.12 || far.y > cam.H + 40 || (near.w > 0 && near.y < -40) || -q > FOG[1];
      const seen = e < 0.001 || !out;
      if (seen !== it.shown) {
        it.shown = seen;
        if (!seen) it.el.style.transform = HIDDEN;
      }
      if (!seen) return;
      it.el.style.transform = matrixFor(cam, o, x, it.w, it.h, box.left + it.ox, top + it.oy);
      const fade = lerp(1, (1 - smooth(FOG[0], FOG[1], -q)) * it.grow, smooth(0, 0.35, e));
      if (Math.abs(fade - (it.fade ?? 1)) > 0.004) {
        it.fade = fade;
        it.el.style.opacity = fade > 0.996 ? "" : fade.toFixed(3);
      }
      if (it.tile) slabs.push({ it, o, x, q, lift, up, fade });
    });
    world.draw({ cam, e, t, s, slabs, centre });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    // A slow frame stretches the move instead of skipping part of it.
    const dt = Math.min(now - (last || now), 34);
    last = now;
    const t0 = t;
    if (dir > 0) t = Math.min(t + dt / IN_MS, 1);
    else {
      out.u = Math.min(out.u + dt / out.ms, 1);
      t = out.from * (1 - out.u) ** 1.7;
    }
    if (dir > 0) {
      const goal = Math.min(window.scrollY, Math.max(box.end + 60, home));
      const before = pos;
      pos += (goal - pos) * (1 - Math.exp(-dt / 55));
      if (Math.abs(goal - pos) < 0.05) pos = goal;
      if (pos !== before) dirty = true;
      const v = dt ? clamp((pos - before) / dt / 2.6, -1, 1) : 0;
      windV += ((v - wind) * 70 - windV * 11) * (dt / 1000);
    } else windV -= (wind * 90 + windV * 14) * (dt / 1000);
    wind += windV * (dt / 1000);
    if (Math.abs(wind) + Math.abs(windV) > 0.002) dirty = true;
    else wind = windV = 0;
    const ease = 1 - Math.exp(-dt / 170);
    items.forEach((it) => {
      if (!it.dx && !it.dy && it.grow === 1) return;
      it.dx = Math.abs(it.dx) < 0.3 ? 0 : it.dx * (1 - ease);
      it.dy = Math.abs(it.dy) < 0.3 ? 0 : it.dy * (1 - ease);
      it.grow = it.grow > 0.997 ? 1 : it.grow + (1 - it.grow) * ease;
      dirty = true;
    });
    if (t !== t0 || dirty || dir < 0) paint();
    dirty = false;
    if (t === 1 && t0 < 1) { rankTiles(pos); root.dataset.fly = "deep"; stage.classList.add("fly-cruise"); onPhase("flying"); }
    if (t === 0 && dir < 0) land();
  }

  // Everything a tile needs to be visible the moment it lifts.
  const prepare = () => {
    stage.classList.add("fly-warm");
    stage.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
  };

  function open() {
    if (dir > 0) return;
    const resume = active;
    dir = 1;
    if (!resume) {
      prepare();
      home = window.scrollY;
      pos = home;
      wind = windV = last = 0;
      active = true;
      cam = camera(root.clientWidth, window.innerHeight);
      const height = section.offsetHeight;
      const top = stage.getBoundingClientRect().top;
      section.style.height = `${height}px`;
      stage.style.top = `${top}px`;
      stage.classList.add("fly-stage");
      root.dataset.fly = "on";
      measure();
      rankTiles(pos);
      paint();
      // From the top of the page, glide on to the first projects.
      const start = Math.min(Math.max(box.first, cam.H * 0.55), box.end);
      if (home < start - 40) setScroll(start, { duration: 1.9 });
      raf = requestAnimationFrame(step);
    } else {
      root.dataset.fly = "on";
      fitScroll();
      setScroll(pos);
    }
    onPhase("opening");
  }

  function close() {
    if (dir <= 0) return;
    dir = -1;
    out = { from: t, u: 0, ms: OUT_MS + Math.min(450, Math.abs(pos - home) / 9) };
    if (t === 1) rankTiles(pos);
    root.dataset.fly = "on";
    fitScroll();
    setScroll(home);
    onPhase("closing");
  }

  function land() {
    cancelAnimationFrame(raf);
    const y = window.scrollY;
    active = false;
    dir = 0;
    t = 0;
    items.forEach((it) => { it.el.style.transform = it.el.style.opacity = it.el.style.zIndex = ""; });
    items.clear();
    stage.classList.remove("fly-stage", "fly-cruise"); // fly-warm stays: switching sections back to auto costs a jump
    stage.style.top = section.style.height = section.style.minHeight = "";
    delete root.dataset.fly;
    world.clear();
    if (Math.abs(window.scrollY - y) > 0.5) setScroll(y);
    getLenis()?.resize();
    onPhase("flat");
  }

  // Rows as stops, for the left and right arrow keys.
  function hop(way) {
    const stops = [...new Set([...items.values()].filter((i) => i.tile).map((i) => Math.round(i.y - cam.anchor)))].sort((a, b) => a - b);
    const now = performance.now();
    const from = now < aim.until ? aim.y : window.scrollY; // quick presses add up
    const next = way > 0 ? stops.find((y) => y > from + 60) : stops.reverse().find((y) => y < from - 60);
    aim = { y: next ?? (way > 0 ? box.end : 0), until: now + 700 };
    setScroll(aim.y, {});
  }
  const flyTo = (el) => {
    const it = items.get(el);
    if (it) setScroll(Math.max(0, it.y - cam.anchor), {});
  };

  const unbind = bindControls({ stage, root, isFlying: () => dir > 0, hop, flyTo, close, setScroll });
  const onResize = () => measure();
  window.addEventListener("resize", onResize);

  return {
    open,
    close,
    prepare,
    measure,
    repaint: () => { world.theme(); dirty = true; },
    toggle: () => (dir > 0 ? close() : open()),
    destroy: () => {
      if (active) land();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      unbind();
    },
  };
}
