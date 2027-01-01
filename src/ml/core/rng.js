// Chance that can be repeated: the same seed gives the same numbers everywhere (browser, Node, server).
// The generator is sfc32, 32 bits a draw. A seed is a number or a text.

const mix = (h) => {                         // one step of splitmix32: spreads a small seed over all bits
  h = (h + 0x9e3779b9) | 0;
  let z = h;
  z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
  z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
  return [h, (z ^ (z >>> 15)) >>> 0];
};

/** A whole number from any seed or label (FNV-1a), for forks and for seeds that are texts. */
export const hashOf = (value) => {
  const text = String(value);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
};

/**
 * makeRng(seed) gives { next, normal, int, shuffle, pick, fork, order, some, weighted }.
 * next() in [0, 1) · normal() mean 0, deviation 1 · int(n) 0 … n−1 · shuffle(array) in place, gives the array back
 * pick(array) one of them · fork(label) another generator, the same for the same seed and label however much was drawn before
 * order(n) the numbers 0 … n−1 in random order (Int32Array) · some(n, k) k different ones of them · weighted(weights) an index
 */
export function makeRng(seed = 1) {
  let h = typeof seed === 'number' && Number.isFinite(seed) ? Math.trunc(seed) ^ Math.trunc(seed / 4294967296) : hashOf(seed);
  const root = h >>> 0;
  let a, b, c, d = 1;
  [h, a] = mix(h); [h, b] = mix(h); [h, c] = mix(h);
  const bits = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 12; i++) bits();

  const next = () => bits() / 4294967296;
  let spare = NaN;
  const normal = () => {                     // Marsaglia's polar method, two at a time
    if (spare === spare) { const s = spare; spare = NaN; return s; }
    let u, v, s;
    do { u = next() * 2 - 1; v = next() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const f = Math.sqrt((-2 * Math.log(s)) / s);
    spare = v * f;
    return u * f;
  };
  const int = (n) => Math.floor(next() * n);
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = int(i + 1), t = list[i];
      list[i] = list[j]; list[j] = t;
    }
    return list;
  };
  const order = (n) => {
    const list = new Int32Array(n);
    for (let i = 0; i < n; i++) list[i] = i;
    return shuffle(list);
  };
  const some = (n, k) => {                   // Floyd's method: k draws, whatever n is
    if (k >= n) return order(n);
    const seen = new Set();
    for (let j = n - k; j < n; j++) { const t = int(j + 1); seen.add(seen.has(t) ? j : t); }
    return shuffle(Int32Array.from(seen));
  };
  const weighted = (w) => {
    let sum = 0;
    for (let i = 0; i < w.length; i++) sum += w[i];
    if (!(sum > 0)) return int(w.length);
    let left = next() * sum;
    for (let i = 0; i < w.length; i++) { left -= w[i]; if (left < 0) return i; }
    for (let i = w.length - 1; i >= 0; i--) if (w[i] > 0) return i;
    return w.length - 1;
  };
  return {
    next, normal, int, shuffle, order, some, weighted,
    pick: (list) => list[int(list.length)],
    fork: (label) => makeRng(hashOf(`${root}/${label}`)),
  };
}
