// The shape of the flight. Pure maths, no DOM.
//
// Flat page: every tile sits on the z = 0 plane at its own layout position.
// Flight: the page tips back and becomes a long ribbon. It rolls up towards
// you from below, lies back at the reading spot, then curls up again near
// the horizon. `e` (0 to 1) blends between the two; at 0 every matrix is
// exactly the identity, so the page always folds back to the pixel.
const RAD = Math.PI / 180;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
// Leaves at once, arrives slowly: the page tipping over.
export const tip = (t) => 1 - (1 - t ** 1.7) ** 3;
// Lands with a small overshoot: the tile pops up, then rests.
export const easeOutBack = (t, k = 1.35) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;

// How far the ribbon leans back (0 = facing you) at a distance along it,
// as [distance, angle] knots. Negative is nearer than the reading spot.
const LEAN = [[-1000, 26], [-150, 50], [300, 57], [2700, 8]].map(([d, a]) => [d, a * RAD]);

export function leanAt(d) {
  if (d <= LEAN[0][0]) return LEAN[0][1];
  for (let i = 1; i < LEAN.length; i++) {
    const [d1, a1] = LEAN[i];
    if (d <= d1) {
      const [d0, a0] = LEAN[i - 1];
      return lerp(a0, a1, (d - d0) / (d1 - d0));
    }
  }
  return LEAN[LEAN.length - 1][1];
}

// `shape` is the height that sets the view; H is the height on screen now. They
// differ on a phone while its address bar slides, so the scene does not jump.
export function camera(W, H, shape = H) {
  return { ...lens(W, shape), H, shape };
}

function lens(W, H) {
  const small = W < 640;
  return {
    W,
    small,
    f: Math.max(820, H * 1.3),
    vx: W / 2,
    vy: H * 0.36,
    anchor: H * 0.5, // flat screen height that maps to the reading spot
    spotY: H * (small ? 0.58 : 0.62),
    back: H * (small ? 0.16 : 0.26), // how far the camera steps back
    pull: 0,
    stretch: 1.16,
    spread: small ? 0 : 0.07, // gutters open up sideways
    lift: small ? 40 : 66,
  };
}

// Step back far enough that a row still fits the screen as it comes near and,
// where there is room, that its text stays clear of the button in the corner.
const CORNER = 120;
const PAD = 26; // from a tile's edge to its text
export function fitRow(cam, width) {
  const row = width * (1 + cam.spread);
  const wide = row / (cam.W * 0.97) - 1;
  cam.back = Math.max(cam.back, cam.f * wide + (cam.small ? 240 : 330));
  if (cam.W < 1300) return;
  const textAtButton = () => {
    cam.pull = cam.back;
    for (let q = 0; q < 1000; q += 20) {
      const o = pose(cam, q, 1, cam.lift * 1.6, 0);
      const p = project(cam, cam.W / 2 - row / 2 + PAD, o.cy, o.cz);
      if (p.y > cam.H - 70) return p.x;
    }
    return CORNER;
  };
  for (let i = 0; i < 40 && textAtButton() < CORNER; i++) cam.back += 12;
}

// Position on the ribbon for something `q` pixels below the reading spot on
// the flat page. The lean changes linearly between knots, so each piece is a
// circular arc and can be summed exactly.
export function onPath(cam, q, e) {
  const goal = -q;
  const dir = goal < 0 ? -1 : 1;
  let y = 0;
  let z = 0;
  let at = 0;
  while (at !== goal) {
    let stop = goal;
    for (const [d] of LEAN) if (dir > 0 ? d > at && d < stop : d < at && d > stop) stop = d;
    const a0 = leanAt(at) * e;
    const a1 = leanAt(stop) * e;
    const len = stop - at;
    const rate = (a1 - a0) / len;
    if (Math.abs(rate) < 1e-8) {
      y -= Math.cos(a0) * len;
      z -= Math.sin(a0) * len;
    } else {
      y -= (Math.sin(a1) - Math.sin(a0)) / rate;
      z += (Math.cos(a1) - Math.cos(a0)) / rate;
    }
    at = stop;
  }
  const k = lerp(1, cam.stretch, e);
  return {
    y: lerp(cam.anchor, cam.spotY, e) + y * k,
    z: -cam.pull * e + z * k,
    lean: leanAt(goal) * e,
  };
}

// Rigid pose of one tile: centre and lean, raised along its own normal.
export function pose(cam, q, e, lift, tilt) {
  const p = onPath(cam, q, e);
  return {
    cy: p.y - Math.sin(p.lean) * lift,
    cz: p.z + Math.cos(p.lean) * lift,
    lean: p.lean + tilt * e,
  };
}

// World point to screen. `w` at or below zero means behind the camera.
export function project(cam, x, y, z) {
  const w = 1 - z / cam.f;
  return { x: cam.vx + (x - cam.vx) / w, y: cam.vy + (y - cam.vy) / w, w };
}

// matrix3d for an element whose untransformed box starts at (ex, ey) on
// screen. Perspective is baked in, so tiles need no preserve-3d ancestors.
export function matrixFor(cam, o, cx, w, h, ex, ey) {
  const c = Math.cos(o.lean);
  const s = Math.sin(o.lean);
  const wy = -s / cam.f;
  const y0 = o.cy - (h / 2) * c;
  const w0 = 1 - (o.cz - (h / 2) * s) / cam.f;
  const ax = cam.vx - ex;
  const ay = cam.vy - ey;
  const n = (v) => v.toFixed(6);
  return `matrix3d(1,0,0,0,${n(ax * wy)},${n(ay * wy + c)},0,${wy.toFixed(9)},0,0,1,0,${n(ax * w0 + cx - w / 2 - cam.vx)},${n(ay * w0 + y0 - cam.vy)},0,${w0.toFixed(9)})`;
}
