// Worlds that follow equations of motion: a pole on a cart, and a car in a valley. Like the grids of worlds.js a world is plain JSON:
//   { id, title, about, kind: 'physics', rules: 'pole' | 'car', most, set: { …its constants }, paid?: 'energy' }
//   makePhysics(world)      { world, d, columns, actions, scale, middle, start(rng), step(s, a, { push, free }), slope(s, u, push, out), energy(s), picture(s, …) }
//   problemOfPhysics(world) null, or one sentence
// A state s is a Float64Array of d numbers. step gives { next, pay, end }. Only start() needs chance. end: lost or won. An episode that is cut after `most`
// moves has not ended: whoever learns from it has to know the difference.

const POLE = { cart: 1, pole: 0.1, half: 0.5, gravity: 9.8, force: 10, dt: 0.02, far: 2.4, tilt: 12 };      // kilogram, metres, newton, seconds, degrees
const CAR = { motor: 0.001, pull: 0.0025, low: -1.2, high: 0.6, fast: 0.07, goal: 0.5 };                    // the classic units: one step is one unit of time
const LIMITS = {
  cart: [0.1, 100], pole: [0.001, 100], half: [0.05, 10], gravity: [0, 100], force: [0.1, 1000], dt: [0.001, 0.05], far: [0.5, 100], tilt: [1, 80],
  motor: [0, 0.01], pull: [0, 0.01], low: [-1.5, -0.8], high: [0.55, 1], fast: [0.01, 0.2], goal: [0, 0.6],
};
export const PHYSICS = [
  { id: 'pole', title: 'Pole on a cart', about: 'Every 20 milliseconds the cart is pushed to the left or to the right. The episode is lost when the pole leans by more than 12 degrees.', kind: 'physics', rules: 'pole', most: 500, set: POLE },
  { id: 'car-energy', title: 'Car, paid for energy', about: 'The motor is too weak for the hill, the car has to swing. Each step pays for the energy it has won, so there is a trace to follow.', kind: 'physics', rules: 'car', most: 200, set: CAR, paid: 'energy' },
  { id: 'car', title: 'Car, paid at the goal', about: 'The same valley, but every step costs 1 until the goal is reached. Random moves did not get there once in 2,000 episodes.', kind: 'physics', rules: 'car', most: 200, set: CAR },
];
export function problemOfPhysics(world) {
  const base = { pole: POLE, car: CAR }[world?.rules];
  if (world?.kind !== 'physics' || !base) return 'This is not a world that can be used here.';
  for (const k in base) { const v = world.set?.[k]; if (!Number.isFinite(v) || v < LIMITS[k][0] || v > LIMITS[k][1]) return `The setting “${k}” of this world must lie between ${LIMITS[k][0]} and ${LIMITS[k][1]}.`; }
  return Number.isInteger(world.most) && world.most >= 10 && world.most <= 2000 ? null : 'An episode must have 10 to 2000 moves.';
}
export const makePhysics = (world) => (world.rules === 'car' ? makeCar : makePole)(world);

/** One step of the classical Runge-Kutta method for s' = slope(s), with n numbers in s. */
function rungeKutta(slope, s, dt) {
  const n = s.length, a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n), z = new Float64Array(n);
  slope(s, a);
  for (let i = 0; i < n; i++) z[i] = s[i] + (dt / 2) * a[i];
  slope(z, b);
  for (let i = 0; i < n; i++) z[i] = s[i] + (dt / 2) * b[i];
  slope(z, c);
  for (let i = 0; i < n; i++) z[i] = s[i] + dt * c[i];
  slope(z, d);
  for (let i = 0; i < n; i++) z[i] = s[i] + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
  return z;
}

/* ── The pole on the cart ──
   x: place of the cart, h: angle of the pole from upright, to the right positive. The pole is an even rod 2l long with its middle at (x + l sin h, l cos h).
     T = ½ (M + m) x'² + m l x' h' cos h + ½ · 4/3 m l² h'²        V = m g l cos h
   Lagrange's equations d/dt ∂L/∂q' = ∂L/∂q + Q with L = T − V, the force F on the cart and a push P at the tip:
     (M + m) x'' + m l h'' cos h − m l h'² sin h = F + P
     x'' cos h + 4/3 l h'' = g sin h + 2 P cos h / m                                                                                    */
function makePole(world) {
  const { cart: M, pole: m, half: l, gravity: g, force, dt, far } = world.set, all = M + m, tilt = (world.set.tilt * Math.PI) / 180;
  const slope = (s, F, P, out) => {
    const v = s[1], h = s[2], w = s[3], sin = Math.sin(h), cos = Math.cos(h), side = (F + P + m * l * w * w * sin) / all;
    const turn = (g * sin + (2 * P * cos) / m - side * cos) / (l * (4 / 3 - (m * cos * cos) / all));
    out[0] = v; out[1] = side - (m * l * turn * cos) / all; out[2] = w; out[3] = turn;
    return out;
  };
  const wall = far + 0.5, floor = -0.28;
  return {
    world, d: 4, slope, tilt, force,
    columns: ['place of the cart', 'speed of the cart', 'angle of the pole', 'turning speed'],
    actions: ['push left', 'push right'],
    scale: [far, 2, tilt, 2], middle: [0, 0, 0, 0],                     // what a net divides the numbers by, so that all of them are about as large as 1
    start: (rng) => Float64Array.from({ length: 4 }, () => 0.1 * rng.next() - 0.05),
    step(s, a, { push = 0, free = false } = {}) {
      const F = a ? force : -force, next = rungeKutta((z, out) => slope(z, F, push, out), s, dt);
      return { next, pay: 1, end: Math.abs(next[0]) > far || Math.abs(next[2]) > (free ? 1.4 : tilt) };
    },
    /** T + V: without a force it stays the same. */
    energy: ([, v, h, w]) => 0.5 * all * v * v + m * l * v * w * Math.cos(h) + (2 / 3) * m * l * l * w * w + m * g * l * Math.cos(h),
    /** How quickly a leaning pole falls on a cart that is not pushed: the angle grows like exp(rate × seconds). */
    rate: Math.sqrt(g / (l * (4 / 3 - m / all))),
    picture(s, { a = null, push = 0 } = {}, whole = true) {
      const [x, , h] = s, tip = [x + 2 * l * Math.sin(h), 2 * l * Math.cos(h)], lost = Math.abs(h) > tilt || Math.abs(x) > far, moving = {
        lines: [
          line([[-wall, floor], [wall, floor]], 'quiet', 1.5), line([[-far, floor], [-far, floor + 0.16]], 'quiet', 3), line([[far, floor], [far, floor + 0.16]], 'quiet', 3),
          line([[x - 0.25, -0.18], [x + 0.25, -0.18], [x + 0.25, 0], [x - 0.25, 0], [x - 0.25, -0.18]], 'a', 4),
          line([[x, 0], tip], lost ? 'bad' : 'b', 8),
          ...arrow(a === null ? null : [x + (a ? 0.32 : -0.32), -0.09], a ? 0.35 : -0.35, 0, 'd', 0.09),
          ...arrow(push ? [tip[0] - Math.sign(push) * 0.75, tip[1]] : null, Math.sign(push) * 0.65, 0, 'e', 0.09),
        ],
        rings: [ring(x - 0.15, -0.23, 0.05, 'a'), ring(x + 0.15, -0.23, 0.05, 'a')],
      };
      return whole ? { title: 'The pole on the cart', points: { x: [], y: [] }, box: [-wall, wall, -0.5, 2 * l + 0.35], equal: true, axes: { x: 'place in metres', y: 'height in metres' }, ...moving } : moving;
    },
  };
}

/* ── The car in the valley ──
   The classic version by Moore and Sutton: x'' = motor · u − pull · cos 3x with u = −1, 0 or 1. It is a mass of 1 in the potential V(x) = pull / 3 · sin 3x.
   One step is one unit of time: first the speed changes, then the place moves with the new speed (half-implicit Euler).                   */
function makeCar(world) {
  const { motor, pull, low, high, fast, goal } = world.set, hill = (x) => 0.45 * Math.sin(3 * x) + 0.55;
  const ground = Array.from({ length: 61 }, (_, i) => { const q = low + (i / 60) * (high - low); return [q, hill(q)]; }), top = hill(goal);
  const energy = ([x, v]) => 0.5 * v * v + (pull / 3) * Math.sin(3 * x);
  return {
    world, d: 2, motor, energy,
    columns: ['place of the car', 'speed of the car'],
    actions: ['backward', 'no motor', 'forward'],
    scale: [0.9, 0.035], middle: [-0.3, 0],
    slope: (s, u, push, out) => { out[0] = s[1]; out[1] = motor * u - pull * Math.cos(3 * s[0]) + push; return out; },
    start: (rng) => Float64Array.of(-0.6 + 0.2 * rng.next(), 0),
    step(s, a, { push = 0 } = {}) {
      let v = bent(s[1] + (a - 1) * motor - pull * Math.cos(3 * s[0]) + push, -fast, fast);
      const x = bent(s[0] + v, low, high);
      if (x === low && v < 0) v = 0;
      return { next: Float64Array.of(x, v), pay: -1, end: x >= goal };
    },
    picture(s, { a = null, push = 0 } = {}, whole = true) {
      const [x] = s, rise = 1.35 * Math.cos(3 * x), long = Math.hypot(1, rise), t = [1 / long, rise / long], y = hill(x), W = 0.07, moving = a === null || a === 1 ? 0 : a - 1, hand = Math.sign(push);
      const at = (along, up) => [x + along * t[0] - up * t[1], y + along * t[1] + up * t[0]], parts = {
        lines: [
          line(ground, 'quiet', 3), line([[goal, top], [goal, top + 0.22]], 'quiet', 2), line([[goal, top + 0.22], [goal + 0.08, top + 0.18], [goal, top + 0.14]], 'good', 3),
          line([at(-W, 0.03), at(W, 0.03), at(W, 0.08), at(-W, 0.08), at(-W, 0.03)], 'a', 4),
          ...arrow(moving ? at(moving * 0.1, 0.055) : null, moving * 0.13 * t[0], moving * 0.13 * t[1], 'd', 0.04),
          ...arrow(hand ? at(-hand * 0.28, 0.14) : null, hand * 0.2 * t[0], hand * 0.2 * t[1], 'e', 0.05),
        ],
        rings: [-0.04, 0.04].map((q) => ring(...at(q, 0.022), 0.02, 'a')),
      };
      return whole ? { title: 'The car in the valley', points: { x: [], y: [] }, box: [low - 0.05, high + 0.05, 0, 1.35], equal: true, axes: { x: 'place', y: 'height of the ground' }, ...parts } : parts;
    },
  };
}

const bent = (v, low, high) => Math.min(high, Math.max(low, v));
const line = (points, tone, wide) => ({ points, tone, wide });
const ring = (x, y, r, tone) => ({ x, y, rx: r, ry: r, angle: 0, tone });
/** A shaft and a head, always two lines, so that the others keep their places; without a start both are empty. */
function arrow(from, dx, dy, tone, size) {
  if (!from) return [line([], tone, 3), line([], tone, 3)];
  const long = Math.hypot(dx, dy), u = dx / long, v = dy / long, X = from[0] + dx, Y = from[1] + dy;
  return [line([from, [X, Y]], tone, 3), line([[X - size * (u + 0.7 * v), Y - size * (v - 0.7 * u)], [X, Y], [X - size * (u - 0.7 * v), Y - size * (v + 0.7 * u)]], tone, 3)];
}
