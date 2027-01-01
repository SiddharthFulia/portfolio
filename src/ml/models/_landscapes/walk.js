// What the lessons about training share: where a walk starts, where its flow comes to rest, and the pictures of a walk.
import { say, sayPair } from '../../core/fit.js';
import { arrows, bendsAt, eig2, flowAt, inside, landscape, lowest, picture } from './landscapes.js';

/** The choices for a setting `start`, and the place it means. random draws from rng, so another seed starts somewhere else. */
export const STARTS = [['usual', 'The usual place'], ['mirror', 'The opposite side'], ['random', 'Drawn by chance']];
export function startOf(land, which, rng) {
  const [a, b] = land.start, turn = (v, [l, h]) => l + h - v;
  if (which === 'mirror') return [turn(a, land.x), turn(b, land.y)];
  if (which === 'random') return [land.x, land.y].map(([l, h]) => l + (0.06 + 0.88 * rng.next()) * (h - l));
  return [a, b];
}

/** The place where the gradient flow from `start` comes to rest, and its way there: { goal: [a, b], curve: [[a, b]…], values: [λ₁, λ₂], vectors }. */
export function settle(land, start, points = 90) {
  const low = lowest(land, start).at, small = Math.max(1e-3, Math.min(...land.goals.filter((g) => g.kind !== 'saddle').map((g) => bendsAt(land, ...g.at)[1])));
  const big = Math.max(bendsAt(land, ...low)[0], 1e-6), T0 = 0.02 / big, T = 24 / small, times = [0];
  for (let k = 0; k < points; k++) times.push(T0 * (T / T0) ** (k / (points - 1)));
  const curve = flowAt(land, start, times);
  let [a, b] = curve[curve.length - 1];
  for (let k = 0; k < 12; k++) {                                    // the last digits by Newton's method, where the ground is a hollow
    const [u, v] = land.slope(a, b), [aa, ab, bb] = land.bend(a, b), det = aa * bb - ab * ab;
    if (!(det > 1e-12 && aa + bb > 0)) break;
    const da = (bb * u - ab * v) / det, db = (aa * v - ab * u) / det;
    if (!(Math.hypot(da, db) < 0.5)) break;
    a -= da; b -= db;
  }
  return { goal: [a, b], curve, ...eig2(land.bend(a, b)) };
}

/**
 * The pictures of one walk: const p = walkOf(land, start, curve); p.add(θ) after every step; p.surface(whole), p.flow(whole).
 * The first 160 steps are all kept, then only those that were shown (add(θ, true)). others: [{ label, path, tone }] further paths.
 */
export function walkOf(land, { curve = null, label = 'the steps', others = [] } = {}) {
  const path = [], short = curve?.map((p) => inside(land, p));
  let count = 0;
  const now = () => path[path.length - 1];
  return {
    path,
    add(theta, shown = false) { if (count++ <= 160 || shown) path.push(inside(land, [theta[0], theta[1]])); },
    surface(whole, more = others) {
      const list = [...(short ? [{ label: 'gradient flow', path: short, tone: 'quiet' }] : []), ...more];
      return { ...(whole ? picture(land) : {}), at: now(), path: path.slice(), ...(whole || more.length ? { others: list } : {}) };
    },
    flow(whole, more = others) {
      const paths = [...(short ? [{ points: short, tone: 'quiet', label: 'gradient flow', dash: true }] : []), ...more.map((o) => ({ points: o.path, tone: o.tone, label: o.label })), { points: path.slice(), tone: 'main', label }];
      return { ...(whole ? { title: 'Downhill everywhere', x: [...land.x], y: [...land.y], axes: land.axes, arrows: arrows(land) } : {}), at: now(), paths };
    },
  };
}

/** What predict() and score() of a lesson give: the loss at any places (rows of a and b), and how good the last place is. */
export const heights = ({ ground, stretch }, X, n) => {
  const land = landscape(ground, { stretch }), d = n ? X.length / n : 2, out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = land.f(X[i * d], d > 1 ? X[i * d + 1] : 0);
  return out;
};
export const judged = ({ ground, stretch, theta }) => {
  const land = landscape(ground, { stretch }), [u, v] = land.slope(theta[0], theta[1]), goal = lowest(land, theta).at;
  return { loss: land.f(theta[0], theta[1]), slope: Math.hypot(u, v), distance: Math.hypot(theta[0] - goal[0], theta[1] - goal[1]) };
};

/** Numbers for sentences. spot(θ): a place, to four places behind the point. num(v): any size, without long tails of zeros. pair(a, b): “goes from a to b”. */
export const num = (v, digits = 3) => { const t = say(v, digits); return /\.\d{6,}/.test(t) ? v.toExponential(digits - 1).replace(/\.?0+e/, 'e').replace('e+', 'e') : t; };
export const spot = (theta) => `(${Array.from(theta, (v) => (Math.abs(v) < 0.1 ? String(Number(v.toFixed(4)) || 0) : say(v))).join(', ')})`;
export const pair = (a, b) => sayPair(a, b, { show: num });
export const between = (p, q) => (spot(p) === spot(q) ? `at ${spot(q)}` : `from ${spot(p)} to ${spot(q)}`);
