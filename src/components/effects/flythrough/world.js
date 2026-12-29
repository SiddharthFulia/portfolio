// Everything around the tiles, on one 2D canvas behind them: the void, the
// runway with its edge lights, the slab under each tile and the name tags.
// It uses the same path and camera as the tiles, so both stay locked.
import { cssRgb, cssVar } from "../../redesign/theme";
import { clamp, lerp, onPath, project, smooth } from "./geometry";

const TAU = Math.PI * 2;
const RUNG = 130; // page pixels between runway lines
const THICK = 30;
const FAR = 4000; // how much runway to draw, ahead and behind
const NEAR = 980;

// Unit outline of a rounded tile, as [side x, side y, corner cos, corner sin].
const OUTLINE = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([sx, sy, from]) =>
  [0, 30, 60, 90].map((d) => {
    const a = ((from + d) * Math.PI) / 180;
    return [sx, sy, Math.cos(a), Math.sin(a)];
  })
);

export function createWorld(canvas) {
  const ctx = canvas.getContext("2d");
  const idle = () => {};
  if (!ctx) return { resize: idle, theme: idle, draw: idle, approach: idle, clear: idle };
  let cam = null;
  let half = 0;
  let ink = {};
  const hues = new Map();
  const glows = new Map();

  function theme() {
    hues.clear();
    glows.clear();
    ink = {
      light: document.documentElement.dataset.theme === "light",
      bg: cssRgb("--bg-c"),
      floor: cssRgb("--surface-1-c"),
      slab: cssRgb("--surface-2-c"),
      line: cssRgb("--line-c"),
      text: cssRgb("--ink-1-c"),
      accent: cssRgb("--accent-c"),
      rose: cssVar("--rose"),
      fuchsia: cssVar("--fuchsia"),
      font: getComputedStyle(document.body).fontFamily,
    };
  }
  const hueOf = (raw) => {
    if (!hues.has(raw)) {
      const name = /var\((--[\w-]+)/.exec(raw)?.[1];
      hues.set(raw, (name ? cssVar(name) : raw) || ink.accent);
    }
    return hues.get(raw);
  };

  function resize(camNow, width) {
    cam = camNow;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    half = (width / 2) * (1 + cam.spread) + (cam.W < 640 ? 2 : 20);
    const w = Math.round(cam.W * dpr);
    const h = Math.round(cam.H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // Same pixels as the tiles, whatever a phone's address bar is doing.
    canvas.style.width = `${cam.W}px`;
    canvas.style.height = `${cam.H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    theme();
  }

  // A wide glow, painted once at quarter size and then drawn as a picture. A
  // gradient on the big canvas needs a shader of its own, and building that
  // froze the first frame of the landing.
  function glowOf(key, h, { y, r, stops, fadeIn = 0 }) {
    const size = `${cam.W}x${Math.round(h)}`;
    if (glows.get(key)?.size === size) return glows.get(key).pic;
    const pic = document.createElement("canvas");
    pic.width = Math.ceil(cam.W / 4);
    pic.height = Math.ceil(h / 4);
    const g = pic.getContext("2d", { willReadFrequently: true }); // drawn without the graphics card
    g.scale(pic.width / cam.W, pic.height / h);
    const light = g.createRadialGradient(cam.W / 2, y, 0, cam.W / 2, y, r);
    [ink.accent, ink.rose, ink.fuchsia, "transparent"].forEach((c, i) => light.addColorStop(stops[i], c));
    g.fillStyle = light;
    g.fillRect(0, 0, cam.W, h);
    if (fadeIn) { // no hard edge at the top
      const haze = g.createLinearGradient(0, 0, 0, fadeIn);
      haze.addColorStop(0, "#000");
      haze.addColorStop(1, "transparent");
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = haze;
      g.fillRect(0, 0, cam.W, fadeIn);
    }
    glows.set(key, { size, pic });
    return pic;
  }

  const trace = (pts) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };

  function runway({ e, s, centre, slabs }) {
    const a = smooth(0.12, 0.7, e);
    if (a <= 0) return;
    const at = (q, side) => {
      const p = onPath(cam, q, e);
      return project(cam, centre + side * half, p.y, p.z);
    };
    const left = [];
    const right = [];
    for (let q = -FAR; q <= NEAR; q += 90) { left.push(at(q, -1)); right.unshift(at(q, 1)); }

    ctx.globalAlpha = a * (ink.light ? 0.75 : 0.6);
    ctx.fillStyle = ink.floor;
    trace([...left, ...right]);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = ink.line;
    const from = Math.ceil((s - FAR) / RUNG) * RUNG;
    for (let y = from; y - s < NEAR; y += RUNG) {
      const q = y - s;
      const far = 1 - smooth(1500, FAR, -q);
      const l = at(q, -1);
      const r = at(q, 1);
      if (l.y > cam.H + 20 || far <= 0) continue;
      ctx.globalAlpha = a * far * 0.1;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      // Edge lights take the category hue of the row beside them, so they tell
      // you where you are. Brightest at the reading spot.
      const glow = 1 - clamp(Math.abs(q) / 900, 0, 1);
      let near = null;
      for (const b of slabs) if (!near || Math.abs(b.q - q) < Math.abs(near.q - q)) near = b;
      ctx.fillStyle = near ? hueOf(near.it.hue) : ink.accent;
      for (const p of [l, r]) {
        const size = clamp(2.6 / p.w, 0.8, 5);
        ctx.globalAlpha = a * far * lerp(0.3, 0.95, glow);
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, TAU);
        ctx.fill();
        if (glow > 0.2) {
          ctx.globalAlpha = a * glow * 0.14;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size * 3.4, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = a * 0.28;
    for (const side of [left, right]) {
      ctx.beginPath();
      side.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  // Outline of a tile-shaped sheet, `drop` pixels under the pose along its normal.
  const sheet = (w, h, x, o, drop, grow = 0) => {
    const c = Math.cos(o.lean);
    const n = Math.sin(o.lean);
    const r = Math.min(20, w / 2) + grow;
    return OUTLINE.map(([sx, sy, ca, sa]) => {
      const lx = sx * (w / 2 + grow - r) + ca * r;
      const ly = sy * (h / 2 + grow - r) + sa * r;
      return project(cam, x + lx, o.cy + ly * c + n * drop, o.cz + ly * n - c * drop);
    });
  };

  function slab({ it, o, x, q, lift, up, fade }, e) {
    const a = clamp(up, 0, 1) * fade * e;
    if (a < 0.01) return;
    const hue = hueOf(it.hue);
    // Shadow (or hue glow in the dark) where the tile hovers over the runway.
    const p = onPath(cam, q, e);
    const ground = { cy: p.y, cz: p.z, lean: p.lean };
    ctx.fillStyle = ink.light ? ink.text : hue;
    for (let g = 44; g > 0; g -= 5) {
      ctx.globalAlpha = a * (ink.light ? 0.009 : 0.018);
      trace(sheet(it.w, it.h, x, ground, 0, g));
      ctx.fill();
    }
    body(it, o, x, THICK * clamp(lift / cam.lift, 0, 1), a);
  }

  // Stacked sheets read as one extruded body.
  function body(it, o, x, deep, a) {
    const hue = hueOf(it.hue);
    for (let k = 5; k >= 1; k--) {
      trace(sheet(it.w, it.h, x, o, (deep * k) / 5));
      ctx.globalAlpha = a;
      ctx.fillStyle = ink.slab;
      ctx.fill();
      ctx.globalAlpha = a * (ink.light ? 0.16 : 0.1) * (6 - k); // lighter towards the top edge
      ctx.fillStyle = hue;
      ctx.fill();
      if (k < 5) continue;
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = hue;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function tag({ it, o, x, q, fade }, t, centre) {
    if (cam.W < 1000 || !it.label) return;
    const off = x - centre;
    if (Math.abs(off) < 1 || Math.abs(off) + it.w * 0.55 < half * 0.9) return; // full width or inner column: no free side
    const a = smooth(0.78, 0.92, t) * fade * (1 - smooth(60, 420, q)) * (1 - smooth(1700, 2700, -q));
    if (a < 0.01) return;
    const side = Math.sign(off);
    const grow = smooth(0.8, 1, t);
    const p = project(cam, x + side * (it.w / 2 - 4), o.cy - (it.h / 2) * Math.cos(o.lean), o.cz - (it.h / 2) * Math.sin(o.lean));
    const size = clamp(15 / p.w, 9.5, 17);
    ctx.font = `600 ${size.toFixed(1)}px ${ink.font}`;
    const wide = ctx.measureText(it.label).width;
    const kink = { x: p.x + side * size * 1.6 * grow, y: p.y - size * 1.5 * grow };
    const tip = p.x + side * (size * 1.6 + wide);
    if (tip < 8 || tip > cam.W - 8) return; // no room beside the runway
    ctx.strokeStyle = ctx.fillStyle = ink.text;
    ctx.globalAlpha = a * 0.55;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(kink.x, kink.y);
    ctx.lineTo(kink.x + side * wide * grow, kink.y);
    ctx.stroke();
    ctx.globalAlpha = a * smooth(0.9, 1, t);
    ctx.textAlign = side > 0 ? "left" : "right";
    ctx.fillText(it.label, kink.x, kink.y - size * 0.45);
    ctx.fillStyle = hueOf(it.hue);
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp(3 / p.w, 1.6, 4), 0, TAU);
    ctx.fill();
  }

  function draw(view) {
    const { e, t, slabs, centre } = view;
    ctx.clearRect(0, 0, cam.W, cam.H);
    ctx.globalAlpha = smooth(0, 0.42, e);
    ctx.fillStyle = ink.bg;
    ctx.fillRect(0, 0, cam.W, cam.H);
    // First light on the horizon, in the site's own gradient.
    const sky = cam.H * 0.8;
    ctx.globalAlpha = smooth(0.4, 1, e) * (ink.light ? 0.07 : 0.13);
    ctx.drawImage(glowOf("sky", sky, { y: -cam.H * 0.12, r: cam.W * 0.62, stops: [0, 0.35, 0.7, 1] }), 0, 0, cam.W, sky);
    runway(view);
    slabs.sort((a, b) => a.q - b.q);
    for (const item of slabs) slab(item, e);
    for (const item of slabs) tag(item, t, centre);
    ctx.globalAlpha = 1;
  }

  // The landing: a stretch of runway under the arriving tiles. `k` is progress,
  // `run` how far it travels. Drawn below the horizon only.
  function approach({ cam: c, floor, bodies, k, run }) {
    ctx.clearRect(0, 0, cam.W, cam.H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, c.vy, cam.W, cam.H);
    ctx.clip();
    const a = 1 - smooth(0.42, 0.92, k);
    ctx.globalAlpha = a * (ink.light ? 0.1 : 0.15);
    const below = cam.H - c.vy;
    ctx.drawImage(glowOf("floor", below, { y: 0, r: cam.W * 0.55, stops: [0, 0.4, 0.75, 1], fadeIn: 64 }), 0, c.vy, cam.W, below);
    const on = (side, z) => project(c, cam.W / 2 + side * half, floor, z);
    ctx.lineWidth = 1;
    ctx.fillStyle = hueOf(bodies[0].it.hue);
    const shift = (run * (1 - (1 - k) ** 2.5)) % 240;
    for (let z = shift - 240; z > -run * 1.5; z -= 240) {
      const l = on(-1, z);
      const r = on(1, z);
      const far = 1 - smooth(run * 0.5, run * 1.5, -z);
      ctx.strokeStyle = ink.text;
      ctx.globalAlpha = a * far * 0.16;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.globalAlpha = a * far;
      for (const p of [l, r]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, clamp(3.4 / p.w, 0.8, 4), 0, TAU);
        ctx.fill();
      }
    }
    for (const { it, o, x, deep } of bodies) if (deep > 0.02) body(it, o, x, THICK * deep, 1);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  return { resize, theme, draw, approach, clear: () => ctx.clearRect(0, 0, canvas.width, canvas.height) };
}
