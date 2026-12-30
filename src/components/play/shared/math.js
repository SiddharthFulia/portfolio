// Arithmetic that gives the same bits in every browser and in Node. The language
// promises that for + - * / and Math.sqrt, not for Math.sin and its relatives, so
// the rules of the games use these instead.

const TAU = 6.283185307179586;
export const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const length = (x, y) => Math.sqrt(x * x + y * y);
/** Moves v towards `to` by `by` at most. */
export const approach = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/** An angle between -PI and PI. */
export function wrap(a) {
  const r = a - TAU * Math.floor((a + TAU / 2) / TAU);
  return r;
}

export function sin(a) {
  let x = wrap(a);
  if (x > TAU / 4) x = TAU / 2 - x; else if (x < -TAU / 4) x = -TAU / 2 - x;
  const q = x * x;
  return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110)))));
}
export const cos = (a) => sin(a + TAU / 4);

export function atan2(y, x) {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (ax === 0 && ay === 0) return 0;
  const steep = ay > ax, t = steep ? ax / ay : ay / ax;
  // atan(t) = 2 atan(t / (1 + sqrt(1 + t t))) brings t below 0.42, where the row is short
  const u = t / (1 + Math.sqrt(1 + t * t)), q = u * u;
  let a = 2 * u * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q * (1 / 13 - q / 15)))))));
  if (steep) a = TAU / 4 - a;
  if (x < 0) a = TAU / 2 - a;
  return y < 0 ? -a : a;
}

/** The next number of a row from 0 up to 1. The place in the row is `box.rand`, a part of the state. */
export function random(box) {
  box.rand = (box.rand + 0x6d2b79f5) | 0;
  let t = Math.imul(box.rand ^ (box.rand >>> 15), 1 | box.rand);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randomInt = (box, below) => Math.floor(random(box) * below);
export function shuffle(box, list) {
  for (let i = list.length - 1; i > 0; i--) { const j = randomInt(box, i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
