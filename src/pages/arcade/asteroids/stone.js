// Stones with a real relief: the shape is worked out once, and the sun shines
// on it from the same side however the stone turns. For every tenth of a radian
// or so the light is worked out anew, the first time it is needed.
//
//   const stones = makeStones(k)              k: canvas pixels per unit
//   stones.draw(ctx, size, kind, x, y, turn, scale)     size 3, 2, 1
//   stones.ahead(ms)                          works ahead while there is time
//   relief(r, seed, { planes, craters, rough, bite })    the shape alone, r in pixels
//   shine(shape, turn, { sun, bright })       a canvas of it in the sun
import { seeded } from '../../../components/arcade/canvasArt'
import { makeNoise, smooth } from '../../../components/arcade/noise'
import { RADIUS } from './rules.js'

export const KINDS = 5
const TURNS = 40, ROOM = 1.16 // the picture is a little larger than the stone
export const SUN = [-0.82, -0.5, 0.27], BACK = [0.86, 0.42, 0.28] // where the light comes from; the second is what the dust throws back

export function relief(r, seed, { planes = 17, craters = 7, rough = 0.34, bite = false } = {}) {
  const n = Math.ceil(r * ROOM) * 2, any = seeded(seed * 97 + 5), noise = makeNoise(seed), mid = n / 2, z = new Float32Array(n * n)
  // Cut with a chisel: what lies below all of these planes is stone.
  const cuts = Array.from({ length: planes }, (_, i) => {
    const up = i < planes * 0.55 ? 0.08 + any() * 0.25 : 0.4 + any() * 0.6, a = (i / (planes * 0.55)) * Math.PI * 2 + any() * 0.7, flat = Math.sqrt(1 - up * up)
    return [Math.cos(a) * flat, Math.sin(a) * flat, up, 0.86 + any() * 0.16]
  })
  const holes = Array.from({ length: craters }, () => { const a = any() * Math.PI * 2, d = Math.sqrt(any()) * 0.8; return [Math.cos(a) * d, Math.sin(a) * d, 0.1 + any() ** 2 * 0.24] })
  const height = (x, y) => {
    let h = 9
    for (const [a, b, c, d] of cuts) { const v = (d - a * x - b * y) / c; if (v < h) h = v }
    const round = 1.06 - x * x - y * y
    h = Math.min(h, round > 0 ? Math.sqrt(round) : round * 2)
    for (const [a, b, c] of holes) { const d = Math.hypot(x - a, y - b) / c; if (d < 1.5) h += c * (d < 1 ? (d * d - 1) * 0.55 : 0) + c * 0.2 * Math.exp(-(((d - 1) / 0.2) ** 2)) }
    if (bite) { const d = Math.hypot(x - 0.62, y - 0.34) + (noise.fine(x * 5, y * 5, 3) - 0.5) * 0.3; if (d < 0.5) h -= (0.5 - d) * 2.6 }
    return h + (noise.fine(x * 2.6 + 9, y * 2.6, 5) - 0.5) * rough
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) z[j * n + i] = height((i + 0.5 - mid) / r, (j + 0.5 - mid) / r)
  const nx = new Float32Array(n * n), ny = new Float32Array(n * n), nz = new Float32Array(n * n), tone = new Float32Array(n * n), cover = new Uint8ClampedArray(n * n)
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const p = j * n + i, dx = ((z[p + 1] - z[p - 1]) * r) / 2, dy = ((z[p + n] - z[p - n]) * r) / 2, long = Math.hypot(dx, dy, 1)
    nx[p] = -dx / long; ny[p] = -dy / long; nz[p] = 1 / long
    cover[p] = (z[p] * r / Math.max(1, Math.hypot(dx, dy)) + 0.5) * 255
    tone[p] = 0.62 + noise.fine(i / r * 3.4, j / r * 3.4, 4) * 0.62 + (noise(i * 0.9, j * 0.9) - 0.5) * 0.16
  }
  return { n, r, nx, ny, nz, tone, cover }
}

export function shine({ n, nx, ny, nz, tone, cover }, turn = 0, { sun = SUN, bright = 1 } = {}) {
  const c = document.createElement('canvas'), cos = Math.cos(turn), sin = Math.sin(turn), at = ([x, y, z]) => [x * cos + y * sin, y * cos - x * sin, z]
  c.width = c.height = n
  const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data, [a, b, e] = at(sun), [f, h, k] = at(BACK)
  for (let p = 0, o = 0; p < cover.length; p++, o += 4) {
    if (!cover[p]) continue
    const lit = Math.max(0, nx[p] * a + ny[p] * b + nz[p] * e), back = Math.max(0, nx[p] * f + ny[p] * h + nz[p] * k), t = tone[p]
    const light = lit * (0.75 + lit * 0.75) * t * bright, rest = back * back * t * bright
    d[o] = 13 + light * 250 + rest * 50; d[o + 1] = 13 + light * 214 + rest * 58; d[o + 2] = 17 + light * 162 + rest * 88; d[o + 3] = cover[p]
  }
  g.putImageData(img, 0, 0)
  return c
}

export default function makeStones(k) {
  const all = {}, waiting = []
  for (const size of [1, 2, 3]) all[size] = Array.from({ length: KINDS }, (_, kind) => ({ seed: size * 40 + kind * 7 + 3, shape: null, lit: Array(TURNS) }))
  for (const size of [3, 2, 1]) for (let i = 0; i < TURNS; i++) for (const s of all[size]) waiting.push([size, s, i])
  const make = (size, s, i) => {
    s.shape ??= relief(Math.min(96, RADIUS[size] * k), s.seed, { planes: 13 + (s.seed % 7), craters: 2 + size * 2 })
    return (s.lit[i] ??= shine(s.shape, (i / TURNS) * Math.PI * 2))
  }
  return {
    draw(ctx, size, kind, x, y, turn, scale = 1) {
      const i = ((Math.round((turn / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS, s = all[size][kind], c = make(size, s, i), w = RADIUS[size] * ROOM * 2 * scale
      ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.drawImage(c, -w / 2, -w / 2, w, w); ctx.restore()
    },
    ahead(ms) { for (const until = performance.now() + ms; waiting.length && performance.now() < until;) make(...waiting.shift()) },
  }
}
