// Small maths helpers for the shape builders: seeded random, value noise,
// a counting sort, and the light direction shared with the shader.

export const LIGHT = norm([-0.62, 0.46, 0.64])

export function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (x, y, z) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Trilinear value noise, 0..1
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  let u = x - xi, v = y - yi, w = z - zi
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w)
  const mix = (a, b, t) => a + (b - a) * t
  const row = (yy, zz) => mix(hash(xi, yy, zz), hash(xi + 1, yy, zz), u)
  return mix(mix(row(yi, zi), row(yi + 1, zi), v), mix(row(yi, zi + 1), row(yi + 1, zi + 1), v), w)
}

export const fbm = (x, y, z) =>
  noise(x, y, z) * 0.55 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15

// Position of every item once sorted by key (0..n-1). Keys are binned to
// 16 bits, which is finer than the eye can follow here.
export function ranks(keys) {
  const n = keys.length
  let lo = Infinity, hi = -Infinity
  for (let i = 0; i < n; i++) { if (keys[i] < lo) lo = keys[i]; if (keys[i] > hi) hi = keys[i] }
  const k = 65535 / (hi - lo || 1)
  const start = new Uint32Array(65537)
  for (let i = 0; i < n; i++) start[((keys[i] - lo) * k | 0) + 1]++
  for (let i = 1; i < 65537; i++) start[i] += start[i - 1]
  const out = new Uint32Array(n)
  for (let i = 0; i < n; i++) out[i] = start[(keys[i] - lo) * k | 0]++
  return out
}
