// Vectors with many numbers on a flat picture: the plane in which a set of points spreads most.
import { eigSym } from '../../core/linalg.js';

/**
 * The plane of n points with d numbers each: { mean, e, f, share }, e and f two directions of length 1 at right angles (f is null for d = 1).
 * old: the plane of the frame before; the new directions are turned inside their plane so that the picture does not jump.
 */
export function planeOf(P, n, d, old = null) {
  const mean = new Float64Array(d), C = new Float64Array(d * d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) mean[j] += P[i * d + j] / n;
  for (let i = 0; i < n; i++) for (let a = 0; a < d; a++) { const v = P[i * d + a] - mean[a]; for (let b = a; b < d; b++) C[a * d + b] += v * (P[i * d + b] - mean[b]); }
  for (let a = 1; a < d; a++) for (let b = 0; b < a; b++) C[a * d + b] = C[b * d + a];
  const { values, vectors } = eigSym(C, d), all = values.reduce((s, v) => s + Math.max(0, v), 0);
  let e = Float64Array.from(vectors.subarray(0, d)), f = d > 1 ? Float64Array.from(vectors.subarray(d, 2 * d)) : null;
  if (old && f) {                                        // the turn (or mirror) that brings e and f nearest to the old ones
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), a = dot(old.e, e), b = dot(old.e, f), c = dot(old.f, e), g = dot(old.f, f);
    const mirror = a * g - b * c < 0 ? -1 : 1, x = a + mirror * g, y = b - mirror * c, r = Math.hypot(x, y);
    if (r > 1e-9) {
      const cos = x / r, sin = y / r, E = e, F = f;
      e = E.map((v, i) => cos * v + sin * F[i]); f = E.map((v, i) => mirror * (cos * F[i] - sin * v));
    }
  }
  return { mean, e, f, share: all > 0 ? (Math.max(0, values[0]) + (d > 1 ? Math.max(0, values[1]) : 0)) / all : 1 };
}
/** The place of a vector on the plane: [x, y]. */
export function spotOf({ mean, e, f }, v, at = 0) {
  let x = 0, y = 0;
  for (let j = 0; j < mean.length; j++) { const c = v[at + j] - mean[j]; x += c * e[j]; if (f) y += c * f[j]; }
  return [x, y];
}
