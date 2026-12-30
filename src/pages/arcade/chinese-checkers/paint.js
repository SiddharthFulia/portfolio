// The still pictures of Chinese Checkers, computed once in a worker: the night
// sky, a star of blue enamel with cups of brass, marbles of glass, planets.
// Units: 1 is the way from one cup to the next; the middle of the star is 0, 0.
import { blend, clamp, grain, hex, lit, mix, picture, relief, shine, smooth } from '../../../components/arcade/tabletop/paint'
import { BOARD } from './engine'

export const POINT = 8.03, CUP = 0.27 // from the middle to a point of the star; a cup
const WAIST = POINT / Math.sqrt(3)
const HOLES = BOARD.nodes.map((n) => [n.x + n.z / 2, n.z * Math.sqrt(3) / 2])

/* ── the sky ─────────────────────────────────────────────────── */
export function sky(w, h, px, x0, y0) {
  const n = grain(5), a = [0, 0, 0, 0, 0], c = [0, 0, 0]
  const NIGHT = hex('#0a1238'), BLUE = hex('#1c3f94'), VIOLET = hex('#43379c'), TEAL = hex('#1c8b9c'), ROSE = hex('#a8507e')
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0
    // The milky way runs across from the lower left to the upper right.
    const wx = n.fbm(x * 0.13, y * 0.13, 3) * 5, band = Math.exp(-(((x * 0.5 + y * 0.86 + wx) / 4.6) ** 2)), cloud = n.fbm(x * 0.2 + wx * 0.2, y * 0.2 + 7, 5)
    blend(NIGHT, BLUE, clamp(0.16 + band * 0.7 + cloud * 0.5), c)
    blend(c, VIOLET, clamp(band * (0.24 + cloud * 1.2)), c)
    blend(c, TEAL, clamp(n.fbm(x * 0.16 + 20, y * 0.16, 4) * 1.1 - 0.06) * 0.7, c)
    blend(c, ROSE, clamp(band * band * (n.fbm(x * 0.3 + 40, y * 0.3, 4) * 1.2 - 0.14)), c)
    const dust = smooth(0.05, 0.4, n.fbm(x * 0.36 + 60, y * 0.36, 5)) * band
    for (let i = 0; i < 3; i++) out[i] = c[i] * (1 - dust * 0.62)
    for (const [size, much, few] of [[1.1, 1.1, 0.42], [2.6, 0.7, 0.55]]) {
      n.cells(x * size, y * size, a)
      if (a[2] < few) continue
      const r = a[0] / size * px, s = Math.exp(-(r * r) / (0.32 + a[2] * a[2] * 0.75)) * much * a[2]
      if (s > 0.01) { out[0] += s * (a[2] > 0.8 ? 1 : 0.75); out[1] += s * 0.85; out[2] += s * (a[2] > 0.8 ? 0.8 : 1.1) }
    }
  })
}

/* ── the star ────────────────────────────────────────────────── */
// < 0 inside a six-pointed star: two triangles on top of each other.
const edgeOf = (x, y) => {
  const u = Math.abs(x), half = POINT / 2, s = Math.sqrt(3) / 2
  const up = Math.max(y - half, u * s - y * 0.5 - half), down = Math.max(-y - half, u * s + y * 0.5 - half)
  return Math.min(up, down)
}
export function star(px) {
  const W = POINT * s3 * 2 + 0.5, H = POINT * 2 + 0.5, w = Math.round(W * px), h = Math.round(H * px), n = grain(11), face = [0, 0, 1], c = [0, 0, 0]
  const DEEP = hex('#0c1c66'), BLUE = hex('#2a56c8'), BRASS = hex('#eab04a'), OLD = hex('#7a4712'), SKY = hex('#7fd0ff')
  // The nearest cup: rows are √3/2 apart, every other one half a step aside.
  const row = Math.sqrt(3) / 2, grid = new Map(HOLES.map(([x, y]) => [`${Math.round(y / row)},${Math.round(x * 2)}`, 1]))
  const cup = (x, y) => {
    let best = 9
    const r0 = Math.round(y / row)
    for (let r = r0 - 1; r <= r0 + 1; r++) { const odd = Math.abs(r) % 2 / 2, q = Math.round(x - odd) + odd, d = Math.hypot(x - q, y - r * row); if (d < best && grid.has(`${r},${Math.round(q * 2)}`)) best = d }
    return best
  }
  // Fine lines of brass from cup to cup, in three directions.
  const line = (x, y) => {
    let d = 9
    for (const [a, b] of [[0, 1], [s3, 0.5], [s3, -0.5]]) { const v = (x * a + y * b) / row; d = Math.min(d, Math.abs(v - Math.round(v)) * row) }
    return d
  }
  const wall = (e) => (e > -0.3 ? 0.13 * Math.sqrt(Math.max(0, 1 - ((e + 0.17) / 0.17) ** 2)) : 0)
  const high = relief(w, h, (X, Y) => {
    const x = X / px - W / 2, y = Y / px - H / 2, e = edgeOf(x, y), d = cup(x, y)
    if (e > 0.02) return -0.1 * px
    let z = wall(e)
    if (d < CUP + 0.09) z = d < CUP ? 0.03 - 0.3 * Math.sqrt(Math.max(0, 1 - (d / (CUP + 0.012)) ** 2)) : 0.035 * Math.sqrt(Math.max(0, 1 - ((d - CUP - 0.045) / 0.045) ** 2))
    return z * px
  })
  return picture(w, h, (X, Y, out) => {
    const x = X / px - W / 2, y = Y / px - H / 2, e = edgeOf(x, y), cover = clamp(0.5 - e * px)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    const d = cup(x, y), rim = e > -0.34 || d < CUP + 0.09, light = lit(...face, 0.12)
    if (rim) {
      const brushed = n.at(x * 3 + y, y * 30) * 0.1
      blend(BRASS, OLD, clamp(0.16 + brushed + n.fbm(x * 1.2, y * 1.2, 3) * 0.4), c)
      let l = 0.16 + light * 1.05, s = 0.75 * shine(...face, 38) + 0.12 * shine(...face, 7)
      if (d < CUP) { l *= 0.3 + 0.5 * (d / CUP) ** 2; s = 0.8 * shine(...face, 26) * smooth(0.04, 0.25, d) }
      for (let i = 0; i < 3; i++) out[i] = c[i] * l + s * [1, 0.86, 0.6][i]
    } else {
      // Enamel: glass over blue metal, with a star of rays cut under it.
      const a = Math.atan2(y, x), r = Math.hypot(x, y), ray = Math.abs(((a / Math.PI) * 6 + 24) % 1 - 0.5) * 2
      blend(BLUE, DEEP, clamp(0.24 + r / 11 + (ray - 0.5) * 0.34 + n.fbm(x * 0.7, y * 0.7, 3) * 0.45), c)
      const sheen = Math.max(0, 1 - Math.abs((x * 0.55 + y * 0.8 + 3.4) / 2.6)) ** 2 * 0.1
      const flake = n.at(x * 26, y * 26)
      const glint = flake > 0.62 ? (flake - 0.62) * 1.1 : 0
      for (let i = 0; i < 3; i++) out[i] = c[i] * (0.5 + light * 0.75) + sheen * SKY[i] + glint * [0.8, 0.9, 1][i]
      const l = 1 - smooth(0.012, 0.012 + 1.3 / px, line(x, y))
      if (l > 0) for (let i = 0; i < 3; i++) out[i] = mix(out[i], BRASS[i] * 0.72, l * 0.62)
      // Shade along the wall and beside every cup.
      const k = mix(0.55, 1, smooth(-0.34, -0.72, e)) * mix(0.72, 1, smooth(CUP + 0.08, CUP + 0.2, d))
      for (let i = 0; i < 3; i++) out[i] *= k
    }
    out[3] = cover
  })
}
const s3 = Math.sqrt(3) / 2

/* ── marbles ─────────────────────────────────────────────────── */
// Clear glass with ribbons of colour in it, in FRAMES steps of one full roll
// to the right, side by side. The light on it is a picture of its own, for it
// stays where it is when the marble rolls. Side 1 is sea blue, 2 ruby; in a room there
// are also leaf green, amber, violet and pearl.
export const FRAMES = 16
const GLASS = [null, ['#58c4ff', '#0a3f9c', '#e9fbff', '#1fe0c8'], ['#ff5a6e', '#8a0726', '#fff0d8', '#ffb02e'], ['#5fe08a', '#0b6a33', '#f6ffdc', '#d2f04a'], ['#ffd24a', '#a05206', '#fffbe4', '#ff6f2e'], ['#c08bff', '#46148c', '#ffe6f6', '#ff77c8'], ['#f1f4fb', '#76849f', '#ffffff', '#7fc4ff']]
export function marble(px, side) {
  const n = grain(30 + side), c = [0, 0, 0], R = 0.47
  const [CLEAR, DARK, A, B] = GLASS[side].map(hex)
  return picture(px * FRAMES, px, (X, Y, out) => {
    const f = Math.floor(X / px), x = ((X % px) + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y) / R, cover = clamp((1 - r) * R * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    // Glass bends what is inside towards the middle.
    const q = Math.min(1, r), bend = 0.72 + 0.28 * q * q, u = x / R * bend, v = y / R * bend, w = Math.sqrt(Math.max(0, 1 - u * u - v * v)), a = (f / FRAMES) * Math.PI * 2
    const u2 = u * Math.cos(a) - w * Math.sin(a), w2 = u * Math.sin(a) + w * Math.cos(a)
    blend(CLEAR, DARK, clamp(0.16 + q ** 3 * 0.72 - (x + y) * 0.42), c)
    // Three twisted ribbons around the axis across the way it rolls.
    const twist = Math.atan2(w2, u2) + v * 2.3 + n.fbm(u2 * 1.2, v * 1.2 + w2, 2) * 0.9, body = smooth(1, 0.62, Math.abs(v)) * (1 - q ** 5)
    const ribbon = Math.cos(twist * 3), thin = Math.cos(twist * 3 + 1.5)
    if (ribbon > 0.42) blend(c, A, smooth(0.42, 0.72, ribbon) * body * 0.8, c)
    if (thin > 0.7) blend(c, B, smooth(0.7, 0.9, thin) * body * 0.9, c)
    const l = 0.62 + 0.62 * smooth(-0.5, 0.55, (x + y) * 1.25) * (1 - q * 0.25) - 0.22 * q ** 4
    for (let i = 0; i < 3; i++) out[i] = c[i] * l
    out[3] = cover
  })
}
export function gloss(px) {
  const R = 0.47
  return picture(px, px, (X, Y, out) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y) / R
    if (r > 1.02) { out[3] = 0; return }
    // A window at the upper left, the sun it gathers at the lower right, a thin edge.
    const u = (x + 0.17) * 0.86 + (y + 0.19) * 0.5, v = (y + 0.19) * 0.86 - (x + 0.17) * 0.5
    const window = smooth(1, 0.55, Math.hypot(u / 0.075, v / 0.125)), dot = Math.exp(-(((x + 0.255) ** 2 + (y + 0.05) ** 2) / 0.0009)) * 0.8
    const gathered = Math.exp(-(((x - 0.17) ** 2 + (y - 0.19) ** 2) / 0.011)) * 0.55, edge = smooth(0.8, 0.96, r) * smooth(1.02, 0.97, r) * 0.42 * smooth(-0.3, 0.4, x + y)
    const a = clamp(window * 0.95 + dot + gathered + edge)
    out[0] = 1; out[1] = 1; out[2] = 1; out[3] = a
  })
}

/* ── planets ─────────────────────────────────────────────────── */
// 0 a blue one with clouds, 1 one with bands, 2 a red one, 3 a moon.
export function planet(px, kind) {
  const n = grain(100 + kind), c = [0, 0, 0], high = [0, 0, 1]
  const [A, B, C] = [['#2f7fe0', '#2f9a5a', '#ffffff'], ['#f2d3a0', '#c98a4e', '#fff4dc'], ['#e07a48', '#8e3417', '#ffd9b8'], ['#e4e2da', '#8f8d92', '#ffffff']][kind].map(hex)
  return picture(px, px, (X, Y, out) => {
    const x = ((X + 0.5) / px - 0.5) / 0.46, y = ((Y + 0.5) / px - 0.5) / 0.46, r2 = x * x + y * y, cover = clamp((1 - Math.sqrt(r2)) * 0.46 * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    const z = Math.sqrt(Math.max(0, 1 - r2)), u = x * 1.4 / (0.5 + z), v = y * 1.1 + x * 0.2
    if (kind === 1) blend(A, B, clamp(0.5 + Math.sin(v * 9 + n.fbm(u, v * 3, 3) * 2.4) * 0.5), c)
    else blend(A, B, smooth(0.02, 0.2, n.fbm(u * 1.6 + 3, y * 2, 5)), c)
    const white = kind === 0 ? smooth(0.12, 0.34, n.fbm(u * 1.5 + 11, y * 3.4, 4)) : kind === 1 ? 0 : smooth(0.85, 0.98, Math.abs(y)) * 0.8
    blend(c, C, white, c)
    high[0] = x; high[1] = y; high[2] = z
    const l = 0.05 + Math.max(0, lit(...high, 0.05)) * 1.35, edge = (1 - z) ** 3 * 0.5
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + (kind === 0 ? [0.1, 0.35, 0.9][i] * edge : 0)
    out[3] = cover
  })
}
