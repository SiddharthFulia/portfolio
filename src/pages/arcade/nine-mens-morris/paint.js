// The still pictures of Nine Men's Morris, computed once in a worker: the floor
// of a cloister, the flagstone with the board cut into it, stones of carnelian
// and lapis lazuli, the light of a window, a candle, a lizard. Units: 1 is the
// way between two points of the inner square.
import { blend, boxAt, clamp, grain, hex, lit, mix, picture, relief, shine, smooth } from '../../../components/arcade/tabletop/paint'

export const RIM = 0.82
const HONEY = hex('#eac38a'), ROSE = hex('#d59a72'), SAND = hex('#b98a5a'), EARTH = hex('#3c2818'), MOSS = hex('#6d7f2a'), DEEP = hex('#2f3f14')

/* ── the floor: worn flagstones with moss in the joints ── */
export function floor(w, h, px, x0, y0) {
  const n = grain(6), face = [0, 0, 1], c = [0, 0, 0], HIGH = 2.35
  // Rows of stones of different length.
  const stone = (x, y) => {
    const row = Math.floor((y + 0.7) / HIGH), v = y + 0.7 - row * HIGH
    let u = x + 40 + (((row * 37) % 7) + 7) % 7 * 0.55, id = row * 31, long = 0
    for (let i = 0; i < 40; i++) { long = 2.5 + ((((row * 13 + i * 29) % 11) + 11) % 11) * 0.17; if (u < long) { id += i * 7; break } u -= long }
    const wob = n.at(x * 1.7, y * 1.7) * 0.035
    return [Math.min(u, long - u, v, HIGH - v) + wob, id]
  }
  const high = relief(w, h, (X, Y) => {
    const x = X / px + x0, y = Y / px + y0, [e, id] = stone(x, y)
    const top = smooth(0.02, 0.15, e) * 0.1 + n.fbm(x * 0.5 + id, y * 0.5, 3) * 0.05 + n.fbm(x * 3 + id, y * 3, 3) * 0.018 + n.at(x * 14, y * 14) * 0.004
    return (e < 0.05 ? top + n.fbm(x * 9, y * 9, 3) * 0.05 : top) * px
  })
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0, [e, id] = stone(x, y)
    high.face(X, Y, face)
    const own = ((id * 97) % 13 + 13) % 13 / 13
    blend(HONEY, ROSE, clamp(own * 0.75 + n.fbm(x * 0.5 + id, y * 0.5, 3) * 0.7), c)
    blend(c, SAND, clamp(0.35 + n.fbm(x * 2.2, y * 2.2 + id, 4) * 1.3), c)
    const green = smooth(0.12, -0.02, e - Math.max(0, n.fbm(x * 0.8 + 5, y * 0.8, 3)) * 0.34)
    const tuft = 0.55 + n.fbm(x * 13, y * 13, 3) * 1.1
    if (green > 0) blend(c, [mix(DEEP[0], MOSS[0], tuft), mix(DEEP[1], MOSS[1], tuft), mix(DEEP[2], MOSS[2], tuft)], green * 0.95, c)
    const l = (0.16 + lit(...face, 0.12) * 1.02) * mix(0.55, 1, smooth(-0.02, 0.09, e + green * 0.06))
    for (let i = 0; i < 3; i++) out[i] = c[i] * l
  })
}

/* ── the flagstone with the board ────────────────────────────── */
// How far it is to the nearest cut line, and to the nearest point.
const cut = (x, y) => {
  const u = Math.abs(x - 3), v = Math.abs(y - 3), m = Math.max(u, v)
  let d = Math.min(Math.abs(m - 1), Math.abs(m - 2), Math.abs(m - 3))
  if (m >= 1 && m <= 3) d = Math.min(d, Math.min(u, v))
  let p = 9
  for (const s of [1, 2, 3]) p = Math.min(p, Math.hypot(u - s, v - s), Math.hypot(u - s, v), Math.hypot(u, v - s))
  return [d, p]
}
export function board(px) {
  const n = grain(21), size = Math.round((6 + RIM * 2) * px), face = [0, 0, 1], c = [0, 0, 0]
  const LIGHT = hex('#efd9b4'), WARM = hex('#cfa67c'), VEIN = hex('#b98a78')
  const edge = (x, y) => boxAt(x, y, -RIM, -RIM, 6 + RIM, 6 + RIM, 0.22) + n.fbm(x * 1.4, y * 1.4, 3) * 0.05 + Math.max(0, n.at(x * 0.9 + 4, y * 0.9) - 0.42) * 0.34
  const crack = (x, y) => Math.abs(x * 0.42 + y - 6.62 + n.fbm(x * 1.1, y * 1.1, 4) * 0.55) + Math.max(0, 3.9 - x) * 0.05
  const high = relief(size, size, (X, Y) => {
    const x = X / px - RIM, y = Y / px - RIM, wob = n.at(x * 5, y * 5) * 0.008, [d, p] = cut(x + wob, y - wob), e = edge(x, y)
    let z = -0.16 * smooth(-0.2, 0, e) ** 2
    z += n.fbm(x * 0.7, y * 0.7, 3) * 0.035 + n.fbm(x * 4, y * 4, 3) * 0.012 + n.at(x * 2.2 + y * 9, y * 26 - x * 9) * 0.0028 // worn, with marks of the chisel
    z -= 0.085 * smooth(0.075, 0.016, d) * (0.85 + n.at(x * 7, y * 7) * 0.3) // the lines
    z -= 0.03 * smooth(0.78, 1, n.at(x * 8 + 40, y * 8) + n.at(x * 21, y * 21) * 0.5) // pits
    z -= 0.075 * smooth(0.235, 0.06, p) - 0.012 * Math.exp(-(((p - 0.25) / 0.03) ** 2)) // a hollow at every point
    z -= 0.05 * smooth(0.03, 0.006, crack(x, y))
    return z * px
  })
  return picture(size, size, (X, Y, out) => {
    const x = X / px - RIM, y = Y / px - RIM, e = edge(x, y)
    if (e > 0.6 / px) { out[3] = 0; return }
    high.face(X, Y, face)
    const [d, p] = cut(x, y), bed = n.fbm(x * 0.55 + 3, y * 0.7, 5)
    blend(LIGHT, WARM, clamp(0.4 + bed * 1.3 + n.fbm(x * 5, y * 5, 3) * 0.55), c)
    const vein = 1 - Math.abs(n.fbm(x * 0.5 + 9, y * 0.8, 4)) * 9
    if (vein > 0) blend(c, VEIN, vein * vein * 0.22, c)
    const speck = n.at(x * 24, y * 24), pit = n.at(x * 8 + 40, y * 8) + n.at(x * 21, y * 21) * 0.5
    if (speck > 0.4) blend(c, EARTH, (speck - 0.4) * 0.8, c)
    if (pit > 0.78) blend(c, EARTH, Math.min(0.5, (pit - 0.78) * 3), c)
    // Hands have polished the middle; dirt has stayed in the cuts.
    const dirt = Math.max(smooth(0.062, 0.014, d) * 0.8, smooth(0.22, 0.05, p) * 0.62, smooth(0.028, 0.008, crack(x, y)) * 0.8)
    blend(c, EARTH, dirt, c)
    const moss = smooth(-0.24, 0.02, e) * smooth(0.02, 0.3, n.fbm(x * 0.9 + 20, y * 0.9, 3)) + smooth(0.07, 0.01, crack(x, y)) * smooth(-0.1, 0.3, n.at(x * 1.5, y * 1.5)) * 0.6
    if (moss > 0) { const t = 0.5 + n.fbm(x * 14, y * 14, 3); blend(c, [mix(DEEP[0], MOSS[0], t), mix(DEEP[1], MOSS[1], t), mix(DEEP[2], MOSS[2], t)], clamp(moss), c) }
    const l = 0.24 + lit(...face, 0.12) * 1.02, s = 0.05 * shine(...face, 14) * smooth(4, 1, Math.max(Math.abs(x - 3), Math.abs(y - 3)))
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    out[3] = clamp(0.5 - e * px)
  })
}

/* ── stones ──────────────────────────────────────────────────── */
// Polished by a river, never quite round. Side 1 is carnelian, 2 lapis lazuli.
export function pebble(px, side, seed = 0) {
  const n = grain(70 + side * 10 + seed), face = [0, 0, 1], c = [0, 0, 0]
  const at = (X, Y) => [(X + 0.5) / px - 0.5, (Y + 0.5) / px - 0.5]
  const round = (x, y) => { const a = Math.atan2(y, x), r = 0.4 + n.at(Math.cos(a) * 0.9 + 5, Math.sin(a) * 0.9 + 5) * 0.034; return Math.hypot(x, y) / r }
  const high = relief(px, px, (X, Y) => { const [x, y] = at(X, Y), t = Math.min(1, round(x, y)); return 0.3 * (1 - t ** 2.7) ** 0.62 * px })
  const A = hex('#ff8a34'), B = hex('#c22c12'), C = hex('#ffd3a0'), BLUE = hex('#2a56d8'), DARK = hex('#0e1f6e'), GOLD = hex('#ffd873'), CHALK = hex('#c9d6f2')
  return picture(px, px, (X, Y, out) => {
    const [x, y] = at(X, Y), t = round(x, y), cover = clamp((1 - t) * 0.4 * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    let glow = 0
    if (side === 1) {
      const band = Math.sin((y * 0.9 + x * 0.35 + n.fbm(x * 2 + seed, y * 2, 3) * 0.34) * 30 + seed * 2) * 0.5 + 0.5
      blend(A, B, clamp(band * 0.62 + n.fbm(x * 3, y * 3, 3) * 0.6 + 0.1), c)
      if (band < 0.13) blend(c, C, (0.13 - band) * 4.2, c)
      glow = 0.55 * smooth(-0.25, 0.42, (x + y) * 0.75) * (1 - t * 0.35) // light goes through it and comes out below
    } else {
      blend(BLUE, DARK, clamp(0.42 + n.fbm(x * 4 + seed, y * 4, 4) * 1.5), c)
      const cloud = n.fbm(x * 5 + 9, y * 3 + seed, 4)
      if (cloud > 0.2) blend(c, CHALK, Math.min(0.55, (cloud - 0.2) * 2.4), c)
      const fleck = n.at(x * 34 + seed * 5, y * 34) + n.at(x * 7, y * 7 + seed) * 0.55
      if (fleck > 0.66) blend(c, GOLD, clamp((fleck - 0.66) * 7), c)
      glow = 0.14 * smooth(-0.25, 0.42, (x + y) * 0.75)
    }
    const l = 0.17 + lit(...face, 0.24) * 0.95 + glow, s = 0.95 * shine(...face, 110) + 0.1 * shine(...face, 9)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    out[3] = cover
  })
}

/* ── the light of the window ─────────────────────────────────── */
// Everything the tall window does not light, as a blue shadow. The window has
// three lancets and three rings of stone; its light lies aslant on the floor.
export function shadow(w, h, px, x0, y0) {
  const n = grain(9), TURN = -0.3, cos = Math.cos(TURN), sin = Math.sin(TURN)
  const lancet = (u, v, half, top) => { // < 0 inside a pointed arch
    if (v > top) return Math.abs(u) - half
    return Math.hypot(Math.abs(u) + half * 0.9, (v - top) * 0.86) - half * 1.9
  }
  const inside = (x, y) => {
    const dx = x - 3, dy = y - 3, u = dx * cos + dy * sin, v = dy * cos - dx * sin
    const frame = Math.max(lancet(u, v, 4.35, -2.6), v - 5.4)
    const bars = Math.min(lancet(u, v, 1.32, -2.2), lancet(u - 2.86, v, 1.32, -1.5), lancet(u + 2.86, v, 1.32, -1.5), Math.hypot(u, v + 5.2) - 1.0, Math.hypot(u - 1.75, v + 4.05) - 0.62, Math.hypot(u + 1.75, v + 4.05) - 0.62)
    return [frame, Math.max(frame, bars)]
  }
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0, wob = n.fbm(x * 0.7, y * 0.7, 2) * 0.12
    const [frame, bars] = inside(x, y)
    const dark = smooth(-0.12, 0.42, frame + wob), thin = smooth(-0.1, 0.16, bars + wob * 0.6) * (1 - dark)
    out[0] = 0.021; out[1] = 0.016; out[2] = 0.075
    out[3] = clamp(dark * 0.6 + thin * 0.2)
  })
}

/* ── a candle on a dish of brass ─────────────────────────────── */
export function candle(px) {
  const n = grain(52), WAX = hex('#fff0cf'), BRASS = hex('#d79a3a'), face = [0, 0, 1], c = [0, 0, 0]
  const at = (X, Y) => [(X + 0.5) / px - 0.5, (Y + 0.5) / px - 0.5]
  const drip = (x, y) => Math.hypot(x, y) - 0.205 - n.fbm(x * 5 + 3, y * 5, 2) * 0.09 - Math.max(0, n.at(Math.atan2(y, x) * 1.6, 2)) * 0.06
  const high = relief(px, px, (X, Y) => {
    const [x, y] = at(X, Y), r = Math.hypot(x, y)
    let z = 0.05 * smooth(0.3, 0.42, r) - 0.09 * smooth(0.44, 0.475, r) + 0.02 * Math.exp(-(((r - 0.33) / 0.012) ** 2))
    if (drip(x, y) < 0) z = 0.05 + 0.03 * Math.sqrt(clamp(-drip(x, y) / 0.05)) + 0.16 * smooth(0.165, 0.14, r) - 0.05 * smooth(0.12, 0.03, r)
    return z * px
  })
  return picture(px, px, (X, Y, out) => {
    const [x, y] = at(X, Y), r = Math.hypot(x, y), cover = clamp((0.475 - r) * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    const wax = drip(x, y) < 0
    blend(wax ? WAX : BRASS, wax ? BRASS : EARTH, wax ? 0.04 : clamp(0.12 + n.fbm(x * 6, y * 6, 3) * 0.6), c)
    // The flame lights its own wax from within.
    const own = wax ? 0.9 * smooth(0.2, 0, r) : 0.35 * smooth(0.45, 0.18, r), l = 0.2 + lit(...face, 0.2) * 0.62 + own, s = (wax ? 0.12 : 0.55) * shine(...face, wax ? 20 : 34)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l * [1.1, 0.95, 0.72][i] + s
    if (r < 0.02) out[0] = out[1] = out[2] = 0.02
    out[3] = cover
  })
}

/* ── the lizard ──────────────────────────────────────────────── */
// Its skin laid out straight, the head to the right: the scene bends it along
// its back. Half its width at t, 0 the tip of the tail, 1 the nose.
export const girthOf = (t) => {
  if (t < 0.5) return 0.012 + 0.075 * (t / 0.5) ** 1.5
  if (t < 0.82) return 0.087 + 0.034 * Math.sin((t - 0.5) / 0.32 * Math.PI)
  if (t < 0.87) return 0.087 - 0.012 * Math.sin((t - 0.82) / 0.05 * Math.PI / 2)
  return 0.092 * Math.sqrt(Math.max(0, 1 - ((t - 0.89) / 0.11) ** 2))
}
export const SKIN = 0.27 // the picture is so many times as high as it is wide
export function lizard(px) {
  const h = Math.round(px * SKIN), n = grain(81), face = [0, 0, 1], c = [0, 0, 0], LIME = hex('#9ed12f'), LEAF = hex('#2f8f3a'), DARK = hex('#0f2a18'), BELLY = hex('#f0e39a'), SKY = hex('#39a7c9')
  const at = (X, Y) => [(X + 0.5) / px, (Y + 0.5 - h / 2) / px]
  const high = relief(px, h, (X, Y) => { const [t, y] = at(X, Y), g = girthOf(t); return g > 0 && Math.abs(y) < g ? Math.sqrt(1 - (y / g) ** 2) * g * 0.9 * px + n.at(t * 90, y * 90) * 0.5 : 0 })
  return picture(px, h, (X, Y, out) => {
    const [t, y] = at(X, Y), g = girthOf(t), cover = clamp((g - Math.abs(y)) * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    const v = Math.abs(y) / g
    blend(LIME, LEAF, clamp(smooth(0.86, 0.35, t) + n.fbm(t * 9, y * 9, 2) * 0.5), c)
    if (t > 0.87) blend(c, SKY, 0.35 * smooth(0.55, 1, v), c)
    const scale = n.at(t * 52, y * 60), row = Math.sin(t * 95) * 0.3
    blend(c, DARK, clamp(smooth(0.05, 0.4, scale + row - Math.abs(v - 0.62) * 0.9 + 0.25)) * (t > 0.88 ? 0.35 : 0.85), c)
    if (Math.abs(v - 0.3) < 0.07 && t > 0.2 && t < 0.86) blend(c, BELLY, 0.6, c)
    const l = 0.24 + lit(...face, 0.25) * 1.05, s = 0.3 * shine(...face, 26)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    const eye = Math.hypot(t - 0.925, Math.abs(y) - 0.062)
    if (eye < 0.016) { const k = eye < 0.011 ? 0.01 : 0.5; out[0] = k; out[1] = k * 0.8; out[2] = k * 0.2; if (Math.hypot(t - 0.922, y - Math.sign(y) * 0.062 + 0.004) < 0.004) out[0] = out[1] = out[2] = 1 }
    out[3] = cover
  })
}
