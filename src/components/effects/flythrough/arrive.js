// The landing. When the page opens, the first tiles come up out of the depth,
// low over the runway, tip upright and set down in their places. The headings
// never move, and the page keeps its layout: only transforms change.
// Any input ends it on the spot, so nothing is ever kept from the visitor.
import { whenSmooth } from "../afterPaint";
import { camera, clamp, easeOutBack, lerp, matrixFor } from "./geometry";

const TRIP = 1130; // ms in the air
const GAP = 26; // ms between tiles
const DEEP = 3000;
const LEAN = (74 * Math.PI) / 180; // lying back on the runway
const REACH = 1.7; // screens of tiles that take part
const STOP = ["wheel", "touchstart", "pointerdown", "keydown", "resize"];

export function arrive({ stage, world, onDone }) {
  const root = document.documentElement;
  const W = root.clientWidth;
  const H = window.innerHeight;
  const items = [];
  let horizon = Infinity;
  stage.querySelectorAll('[data-fly="tile"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top > H * REACH) return;
    horizon = Math.min(horizon, r.top - 8);
    items.push({ el, left: r.left, top: r.top, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, hue: el.dataset.flyHue || "" });
  });
  if (horizon > H - 60) { // no tile on the first screen, nothing to show
    onDone();
    return { finish() {}, cancel() {} };
  }

  // The runway starts right under the headings, so tiles never cross them.
  const cam = Object.assign(camera(W, H), { vy: horizon });
  const drop = (H - horizon) * 1.1;
  const floor = horizon + drop;
  const first = Math.min(...items.map((it) => it.y));
  const total = TRIP + GAP * (items.length - 1);
  const holder = items[0].el.closest(".cv-auto-lg"); // would clip the tiles; stays drawn, switching back costs a jump
  const rest = holder?.getBoundingClientRect().top;
  let raf = 0;
  let ms = 0;
  let last = 0;
  let born = 0;
  let over = false;

  function paint() {
    // Web fonts can still move the tiles' places a little while they travel.
    const moved = holder ? holder.getBoundingClientRect().top - rest : 0;
    const bodies = items.map((it, i) => {
      const k = clamp((ms - i * GAP) / TRIP, 0, 1);
      const go = 1 - (1 - k) ** 2.5;
      const up = k < 0.18 ? 0 : easeOutBack((k - 0.18) / 0.82, 0.7);
      const sink = clamp((k - 0.7) / 0.3, 0, 1) ** 2; // hovers, then sets down
      const far = DEEP - (it.y - first) * 0.9;
      const lean = LEAN * (1 - up);
      const under = horizon + moved + 8 + (it.h / 2) * Math.cos(lean); // top edge stays below the headings
      const o = {
        cy: Math.max(lerp(floor - 24, it.y + moved, go), Math.min(under, it.y + moved)),
        cz: lerp(-far, cam.lift * 0.6 * (1 - sink), go),
        lean,
      };
      it.el.style.transform = k === 1 ? "" : matrixFor(cam, o, it.x, it.w, it.h, it.left, it.top + moved);
      return { it, o, x: it.x, deep: 1 - sink };
    });
    world.approach({ cam, floor, bodies, k: clamp(ms / total, 0, 1), run: DEEP });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (!last) born = now;
    // Slow frames while the page loads stretch the move, up to a point.
    const dt = now - (last || now);
    ms += now - born > 1400 ? dt : Math.min(dt, 40);
    last = now;
    if (ms >= total) finish();
    else paint();
  }

  function end() {
    if (over) return;
    over = true;
    cancelStart();
    cancelAnimationFrame(raf);
    clearTimeout(guard);
    STOP.forEach((n) => window.removeEventListener(n, finish, true));
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", finish);
    items.forEach(({ el }) => { el.style.transform = ""; el.classList.remove("fly-arrive"); });
    stage.classList.remove("fly-land");
    world.clear();
  }
  function finish() {
    if (over) return;
    end();
    onDone();
  }
  const from = window.scrollY;
  const onScroll = () => { if (Math.abs(window.scrollY - from) > 2) finish(); };

  world.resize(cam, stage.offsetWidth);
  stage.classList.add("fly-land");
  if (holder) holder.style.contentVisibility = "visible";
  items.forEach(({ el }) => {
    el.classList.add("fly-arrive");
    el.dataset.flySeen = ""; // no scroll reveal on top of this
    el.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
  });
  STOP.forEach((n) => window.addEventListener(n, finish, { capture: true, passive: true }));
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", finish);
  // The tiles wait out there until the frames come in time: before that the
  // whole flight would pass without a picture of it.
  let guard = setTimeout(finish, 4200);
  paint();
  const cancelStart = whenSmooth(() => {
    clearTimeout(guard);
    guard = setTimeout(finish, 3200);
    raf = requestAnimationFrame(step);
  });
  return { finish, cancel: end };
}
