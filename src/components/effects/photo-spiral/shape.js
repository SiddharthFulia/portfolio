// The shape of the hole and everything that has to agree about it: the shader
// draws from these numbers and the pointer is tested against the same ones.
//
// Distances are in tube radii, y is up and the floor is y = 0. A place on the
// wall is (angle, u): u is 0 where the straight tube begins, grows outward over
// the lip and the floor, and is negative down the tube. u is chosen so that a
// step in u is as long as the same step in angle, everywhere. That keeps every
// picture 16:10 and upright-angled, whether it lies on the floor or hangs deep
// in the tube, and turns a tilted row into a true spiral.
const { PI, sqrt, tan, atan, cos, sin, exp, hypot, ceil } = Math;
export const TAU = PI * 2;
export const ASPECT = 1.6;

export const FLARE = 1.3;                       // radius of the rounded lip
const Q = sqrt(1 + 2 * FLARE);
export const LIP = (2 * FLARE / Q) * atan(Q);   // u where the lip has become floor
export const BEND = 0.85, WIND = 0.42;          // how far the tube swings, and how often

// → [radius, y, normal towards the axis, normal upwards]
export function profile(u) {
  if (u <= 0) return [1, u - FLARE, 1, 0];
  if (u >= LIP) return [(1 + FLARE) * exp(u - LIP), 0, 0, 1];
  const phi = 2 * atan(tan(u * Q / (2 * FLARE)) / Q);
  return [1 + FLARE * (1 - cos(phi)), FLARE * (sin(phi) - 1), cos(phi), sin(phi)];
}

// Where the middle of the tube is at height y.
export function middle(y) {
  const d = Math.max(0, -FLARE - y), m = BEND * d * d / (d * d + 9);
  return [m * sin(d * WIND), m * (cos(d * WIND) - 1)];
}

export const GLSL = /* glsl */`
const float FLARE = ${FLARE.toFixed(6)}, Q = ${Q.toFixed(6)}, LIP = ${LIP.toFixed(6)};
vec2 middle(float y) {
  float d = max(0., -FLARE - y), m = ${BEND.toFixed(4)} * d * d / (d * d + 9.);
  return m * vec2(sin(d * ${WIND.toFixed(4)}), cos(d * ${WIND.toFixed(4)}) - 1.);
}
vec3 wall(float angle, float u, out vec3 normal) {
  float r = 1., y = u - FLARE; vec2 n = vec2(1., 0.);
  if (u >= LIP) { r = (1. + FLARE) * exp(u - LIP); y = 0.; n = vec2(0., 1.); }
  else if (u > 0.) {
    float phi = 2. * atan(tan(u * Q / (2. * FLARE)) / Q);
    r = 1. + FLARE * (1. - cos(phi)); y = FLARE * (sin(phi) - 1.); n = vec2(cos(phi), sin(phi));
  }
  vec2 dir = vec2(cos(angle), sin(angle)), c = middle(y);
  // Along the row and up the wall. The tube leans where it swings, so does the wall.
  vec2 lean = (middle(y + .02) - middle(y - .02)) / .04 * n.x;
  vec3 up = vec3(dir.x * n.y + lean.x, n.x, dir.y * n.y + lean.y);
  normal = normalize(cross(vec3(-dir.y, 0., dir.x), up));
  return vec3(dir.x * r + c.x, y, dir.y * r + c.y);
}`;

// Tiles round the wall in rows that climb: `arms` rows start side by side, so
// one turn along a row ends exactly `arms` rows higher. `round` tiles per turn.
export function lattice({ round: a, arms: b, from, to }) {
  const tilt = atan(b / (ASPECT * a));
  const w = TAU / (a * cos(tilt) + (b / ASPECT) * sin(tilt)), h = w / ASPECT;
  const tiles = [];
  for (let i = 0; i < a; i++) {
    const lift = i * w * sin(tilt), row = h * cos(tilt);
    for (let j = ceil((from - lift) / row); lift + j * row <= to; j++) {
      tiles.push({ angle: i * w * cos(tilt) - j * h * sin(tilt), u: lift + j * row });
    }
  }
  // Deepest first: whatever is further out can only ever lie in front.
  tiles.sort((x, y) => x.u - y.u);
  return { tiles, w, h, tilt };
}

// Which picture goes where: every tile, from the outside in, takes the picture
// whose copies are furthest away. No two neighbours match, across the whole wall.
// Yields now and then, so that the page can do something else in between.
export function* assign({ tiles }, count) {
  const used = Array.from({ length: count }, () => []);
  for (let k = tiles.length - 1; k >= 0; k--) {
    const { angle, u } = tiles[k];
    let far = -1;
    for (let n = 0; n < count; n++) {
      const pic = (k * 7 + n) % count, seen = used[pic];
      let near = 1e9;
      for (let s = seen.length - 1; s >= 0 && s > seen.length - 5; s--) {
        const turn = Math.abs(angle - seen[s].angle) % TAU, across = Math.min(turn, TAU - turn);
        near = Math.min(near, across * across + (u - seen[s].u) ** 2);
      }
      if (near > far) { far = near; tiles[k].picture = pic; }
    }
    used[tiles[k].picture].push(tiles[k]);
    if (k % 64 === 0) yield;
  }
}

// ── The way through ───────────────────────────────────────────────────
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const OUT = 0.76; // progress at which you are through
export const END = 0.8;  // and at which the stage lets go of the page

// Camera for progress p, 0 at the mouth, OUT at the far end, END at most. `length` is
// the tube, `tall` how upright the screen is (0 wide, 1 phone), `look` a small
// turn of the head [x, y], `rise` 1 → 0 while the section is still arriving.
export function camera(p, { length, tall, look, rise = 0 }) {
  const tip = smooth(0, 0.27, p), drop = clamp((p - 0.1) / (OUT - 0.1));
  // Over the edge first, then down the middle, a little faster towards the end.
  const start = [0, mix(2.55, 3.5, tall) + rise * 0.7, mix(3.05, 2.7, tall) + rise * 0.5];
  const end = -length - FLARE;
  const depth = mix(drop, drop * drop, 0.35) * (0.45 - end);
  // Past the end there is nothing to follow any more: straight on.
  const inside = middle(Math.max(end, -depth)), ahead = middle(Math.max(end, -depth - 2.6));
  const eye = [
    inside[0] * tip,
    mix(start[1], 0.9, tip) - depth,
    mix(start[2], inside[1], smooth(0, 0.3, p)),
  ];
  const down = unit([ahead[0] - inside[0], -2.6, ahead[1] - inside[1]]);
  const over = unit(sub([0, mix(-1.25, -0.9, tall), mix(-0.15, 0, tall)], eye));
  const t = smooth(0.02, 0.3, p);
  let front = unit([0, 1, 2].map((k) => mix(over[k], down[k], t)));
  const hint = unit([0, 1 - t, -0.25 - t]);
  let right = unit(cross(front, hint));
  let up = cross(right, front);
  front = unit(front.map((v, k) => v + right[k] * look[0] + up[k] * look[1]));
  right = unit(cross(front, up)); up = cross(right, front);
  return { eye, front, right, up, depth };
}

// Column-major view × projection, near 0.04, no far plane.
export function project({ eye, front, right, up }, fov, aspect) {
  const f = 1 / tan(fov / 2), g = f / aspect;
  const e = [dot(right, eye), dot(up, eye), dot(front, eye)];
  const m = new Float32Array(16);
  for (let k = 0; k < 3; k++) {
    m[k * 4] = right[k] * g; m[k * 4 + 1] = up[k] * f; m[k * 4 + 2] = front[k]; m[k * 4 + 3] = front[k];
  }
  m[12] = -e[0] * g; m[13] = -e[1] * f; m[14] = -e[2] - 0.08; m[15] = -e[2];
  return m;
}
