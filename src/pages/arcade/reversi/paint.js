// The still pictures of Reversi, computed once in a worker: stones with a side
// of slate and a side of mother-of-pearl, a slab of jade, the bottom of a pond,
// koi, lily pads, the net of light under water. Units: 1 is one square.
import { blend, boxAt, clamp, grain, hex, lit, mix, picture, relief, shine, smooth } from '../../../components/arcade/tabletop/paint'

export const RIM = 0.46          // the slab reaches this far beyond the squares
export const STONE = { a: 0.425, c: 0.15 } // a stone: how wide and how high, from its middle
export const TURNS = 11          // pictures between one side and the other

/* ── stones ──────────────────────────────────────────────────── */
const rock = grain(3), shell = grain(11)
const SLATE = hex('#20262f'), SLATE2 = hex('#3d4855'), PEARL = hex('#efe6d6'), PEARL2 = hex('#d9c9b4')

// The colour of a stone where (u, v) is a spot on its face, and the way it faces.
function faceOf(pearl, u, v, nx, ny, nz, off, out) {
  const light = lit(nx, ny, nz, 0.35), up = clamp(nz)
  if (pearl) {
    // Shell grows in lines, and thin layers split the light into colours.
    const bend = shell.fbm(u * 1.5 + off, v * 1.5, 3)
    const line = Math.sin((v * 1.1 + u * 0.35 + bend * 0.35 + off) * 30) * 0.5 + 0.5
    const layer = (nx * 0.9 + ny * 0.6 + bend * 0.75 + u * 0.7 - v * 0.4) * 5.5
    const glow = 0.08 + 0.12 * smooth(1, 0.6, up)
    const r = Math.cos(layer) * glow, g = Math.cos(layer + 2.1) * glow * 0.55, b = Math.cos(layer + 4.2) * glow * 0.9
    const s = 0.13 * shine(nx, ny, nz, 14) + 0.95 * shine(nx, ny, nz, 200)
    const l = 0.2 + light * 0.76
    out[0] = mix(PEARL2[0], PEARL[0], 0.45 + line * 0.55) * l + r * l + s
    out[1] = mix(PEARL2[1], PEARL[1], 0.45 + line * 0.55) * l + g * l + s
    out[2] = mix(PEARL2[2], PEARL[2], 0.45 + line * 0.55) * l + b * l + s * 0.97
  } else {
    const seam = rock.fbm(u * 1.6 + off, v * 7 + u * 2, 3), dust = rock.at(u * 46 + off, v * 46) * 0.5 + rock.at(u * 23, v * 23 + off) * 0.5
    const t = clamp(0.34 + seam * 0.9 + dust * 0.32)
    const l = 0.2 + light * 1.0
    const s = 0.11 * shine(nx, ny, nz, 12) + 0.62 * shine(nx, ny, nz, 170) * (0.85 + dust * 0.4)
    const sky = 0.05 * (1 - up) ** 2
    out[0] = mix(SLATE[0], SLATE2[0], t) * l + s * 0.9 + sky * 0.5
    out[1] = mix(SLATE[1], SLATE2[1], t) * l + s * 0.97 + sky * 0.8
    out[2] = mix(SLATE[2], SLATE2[2], t) * l + s * 1.05 + sky
  }
}

// A stone turned by `angle` over the axis that lies at right angles to `way`:
// 0 shows slate, half a turn shows pearl. px is the size of one unit.
export function stone(px, angle, way = 0, off = 0) {
  const { a, c } = STONE, cw = Math.cos(way), sw = Math.sin(way), ca = Math.cos(angle), sa = Math.sin(angle)
  const A = 1 / (a * a), C = 1 / (c * c)
  // In the frame of `way`: s along it, t across it. The ellipse in s and z is turned.
  const Q = A * sa * sa + C * ca * ca, R = 2 * (A - C) * sa * ca, T = A * ca * ca + C * sa * sa
  return picture(px, px, (X, Y, out) => {
    let cover = 0, r = 0, g = 0, b = 0
    // Four looks at a pixel of the rim, one inside
    const one = (x, y) => {
      const s = x * cw + y * sw, t = -x * sw + y * cw
      const k = T * s * s + A * t * t - 1, m = R * s, dis = m * m - 4 * Q * k
      if (dis < 0) return false
      const z = (-m + Math.sqrt(dis)) / (2 * Q)
      const ls = s * ca + z * sa, lz = -s * sa + z * ca // where that is on the stone itself
      let ns = ls * A, nt = t * A, nz = lz * C
      const l = 1 / Math.hypot(ns, nt, nz)
      ns *= l; nt *= l; nz *= l
      const Ns = ns * ca - nz * sa, Nz = ns * sa + nz * ca
      faceOf(lz < 0, ls, t, Ns * cw - nt * sw, Ns * sw + nt * cw, Nz, off, out)
      const seam = 1 - 0.55 * (1 - smooth(0, 0.02, Math.abs(lz))) // where the two halves are joined
      r += out[0] * seam; g += out[1] * seam; b += out[2] * seam
      return true
    }
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, d = 0.25 / px
    const rim = Math.hypot(x, y)
    if (rim > a + 0.02) { out[3] = 0; return }
    if (one(x, y)) cover = 1
    if (rim > a - 0.035 || Math.abs(ca) < 0.98) {
      cover = 0; r = g = b = 0
      for (const [i, j] of [[-d, -d], [d, -d], [-d, d], [d, d]]) if (one(x + i, y + j)) cover++
    }
    if (!cover) { out[3] = 0; return }
    out[0] = r / cover; out[1] = g / cover; out[2] = b / cover
    out[3] = (rim > a - 0.035 || Math.abs(ca) < 0.98) ? cover / 4 : 1
  })
}

// All pictures of a turn in one direction, side by side.
export function turning(px, way) {
  const data = new Uint8ClampedArray(px * TURNS * px * 4)
  for (let i = 0; i < TURNS; i++) {
    const one = stone(px, ((i + 1) / (TURNS + 1)) * Math.PI, way * Math.PI / 4).data
    for (let y = 0; y < px; y++) data.set(one.subarray(y * px * 4, (y + 1) * px * 4), (y * px * TURNS + i * px) * 4)
  }
  return { w: px * TURNS, h: px, data }
}

/* ── the slab ────────────────────────────────────────────────── */
// Jade: clouds of light green in dark green, thin milky veins, polished.
export function slab(px) {
  const n = grain(21), size = Math.round((8 + RIM * 2) * px)
  const DEEP = hex('#062c26'), MID = hex('#17664f'), PALE = hex('#4fae86'), MILK = hex('#b6ecc8'), GOLD = hex('#e2b65c')
  const face = [0, 0, 1], c = [0, 0, 0]
  const high = relief(size, size, (X, Y) => {
    const x = X / px - RIM, y = Y / px - RIM, d = boxAt(x, y, -RIM, -RIM, 8 + RIM, 8 + RIM, 0.3)
    const edge = -0.11 * smooth(-0.13, 0, d) ** 2 * px
    const e = boxAt(x, y, 0, 0, 8, 8, 0.05)
    const sunk = -0.022 * px * smooth(0.02, -0.02, e)
    if (e > 0) return edge + sunk
    const u = x - Math.floor(x) - 0.5, v = y - Math.floor(y) - 0.5
    return edge + sunk + (u * u + v * v) * 0.05 * px // every square is a shallow dish
  })
  return picture(size, size, (X, Y, out) => {
    const x = X / px - RIM, y = Y / px - RIM, d = boxAt(x, y, -RIM, -RIM, 8 + RIM, 8 + RIM, 0.3)
    if (d > 0.5 / px) { out[3] = 0; return }
    high.face(X, Y, face)
    const wx = n.fbm(x * 0.32, y * 0.32, 3) * 2.2, wy = n.fbm(x * 0.32 + 40, y * 0.32, 3) * 2.2
    const cloud = n.fbm(x * 0.42 + wx, y * 0.42 + wy, 5)
    const vein = 1 - Math.abs(n.fbm(x * 0.5 + wy * 0.8 + 9, y * 0.5 - wx * 0.8, 4)) * 9
    blend(DEEP, MID, 0.2 + 0.8 * smooth(-0.62, 0.16, cloud), c)
    blend(c, PALE, smooth(0.06, 0.6, cloud) * 0.55, c)
    if (vein > 0) blend(c, MILK, vein * vein * vein * 0.17 * smooth(-0.1, 0.35, n.at(x * 0.5 + 70, y * 0.5)), c)
    const fleck = n.at(x * 9, y * 9)
    if (fleck > 0.62) blend(c, DEEP, (fleck - 0.62) * 1.4, c)
    const l = (0.3 + lit(...face, 0.2) * 0.95) * (1.14 - 0.3 * smooth(0, 12, x * 0.6 + y))
    // The sky in the polish: broad and soft, brighter towards the light.
    const sky = 0.006 + 0.032 * smooth(9, -1, x * 0.45 + y * 0.7)
    const s = 0.5 * shine(...face, 60) * smooth(-0.14, -0.02, d) + sky
    const through = 0.35 * smooth(-0.24, 0, d) * smooth(2, 14, x + y) // light that comes out of the far edge
    for (let i = 0; i < 3; i++) out[i] = c[i] * (l + through) + s * (i === 0 ? 0.72 : 1)
    // An inlaid line of gold runs round the squares.
    const e = Math.abs(boxAt(x, y, -0.16, -0.16, 8.16, 8.16, 0.12)), g = 1 - smooth(0.018, 0.018 + 1.4 / px, e)
    if (g > 0) { const w = 0.62 + 0.75 * lit(...face, 0) * (0.75 + 0.45 * Math.sin((x - y) * 1.1)); for (let i = 0; i < 3; i++) out[i] = mix(out[i], GOLD[i] * w + 0.05, g) }
    out[3] = clamp(0.5 - d * px)
  })
}

/* ── the pond ────────────────────────────────────────────────── */
// Round stones under clear water. (x0, y0) is the corner of the picture in units.
export function pond(w, h, px, x0, y0) {
  const n = grain(5), cell = [0, 0, 0, 0, 0], face = [0, 0, 1], c = [0, 0, 0]
  const TONES = ['#6f7a78', '#8a7c63', '#4d5f66', '#a3947a', '#5d6b52', '#7d8f93', '#94705a', '#39484f'].map(hex)
  const DEEP = hex('#04424f'), WATER = hex('#0f7f86')
  const at = (X, Y) => {
    const x = X / px + x0, y = Y / px + y0, bend = n.at(x * 1.3, y * 1.3) * 0.24
    n.cells((x + bend) * 1.7, (y - bend) * 1.9, cell)
    return cell
  }
  const bed = relief(w, h, (X, Y) => {
    at(X, Y)
    const r = clamp((cell[1] - cell[0]) * 2.1) * clamp(1.5 - cell[0] * 1.35)
    return Math.sqrt(clamp(r)) * 0.17 * px * (0.6 + cell[2] * 0.7)
  })
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0
    at(X, Y)
    const gap = smooth(0.02, 0.3, clamp((cell[1] - cell[0]) * 2.1) * clamp(1.5 - cell[0] * 1.35)), id = cell[2]
    bed.face(X, Y, face)
    const tone = TONES[(id * 7.99) | 0]
    const rough = 0.82 + n.fbm(x * 5 + id * 30, y * 5, 3) * 0.5, moss = smooth(0.05, 0.4, n.fbm(x * 0.7 + 3, y * 0.7, 3))
    const l = (0.22 + lit(...face, 0.15) * 1.05) * rough * mix(0.22, 1, gap)
    for (let i = 0; i < 3; i++) c[i] = tone[i] * l * 1.25
    c[0] *= 1 - moss * 0.5; c[2] *= 1 - moss * 0.45
    // Water swallows red first, and more of everything the deeper it is.
    const deep = clamp(0.42 + n.fbm(x * 0.16, y * 0.16 + 7, 3) * 0.9 + smooth(-3, 13, x * 0.6 + y * 0.6) * 0.3)
    const sun = smooth(9, -4, x * 0.6 + y)
    c[0] *= 0.42; c[1] *= 0.92; c[2] *= 0.9
    for (let i = 0; i < 3; i++) {
      const water = mix(WATER[i], DEEP[i], deep)
      out[i] = mix(c[i], water, 0.36 + deep * 0.4) * (0.86 + sun * 0.5) + water * 0.16
    }
  })
}

// The net of light that waves throw on the ground. Repeats at its edges.
export function net(px, many = 5) {
  const n = grain(9, many), m = grain(14, many), a = [0, 0, 0, 0, 0]
  return picture(px, px, (X, Y, out) => {
    const x = (X / px) * many, y = (Y / px) * many
    const bx = m.at(x, y) * 0.5, by = m.at(x + 2, y + 3) * 0.5
    n.cells(x + bx, y + by, a)
    const line = 1 - smooth(0, 0.42, a[1] - a[0])
    out[0] = 0.86; out[1] = 1; out[2] = 0.92
    out[3] = line ** 3 * 0.85 + line ** 1.4 * 0.12
  })
}

/* ── koi ─────────────────────────────────────────────────────── */
// Straight, head to the right. The scene bends it. Three coats.
const COATS = [['#fbf3e6', '#f0531c', '#f0531c', 0.02], ['#fff6ea', '#e8411a', '#20242c', 0.12], ['#ffb52e', '#ff8a1c', '#fff0d0', 0.5]]
export const girth = (t) => (t < 0 || t > 1 ? 0 : 0.5 * Math.min(1, (t / 0.16) ** 0.55) * (1 - smooth(0.3, 1, t) * 0.86)) // 0 the nose, 1 where the tail begins
export function koi(px, coat) {
  const n = grain(31 + coat * 7), w = px, h = Math.round(px * 0.28), [skin, one, two, bar] = COATS[coat], base = hex(skin), spot = hex(one), ink = hex(two)
  return picture(w, h, (X, Y, out) => {
    const t = 1 - (X + 0.5) / w, v = ((Y + 0.5) / h - 0.5) * 2, half = girth(t) * 1.9
    if (half <= 0) { out[3] = 0; return }
    const u = v / half
    if (Math.abs(u) > 1) { out[3] = 0; return }
    const nz = Math.sqrt(1 - u * u), s = n.fbm(t * 4 + 3, v * 1.1 + coat * 9, 3)
    const c = [...base]
    blend(c, spot, smooth(bar, bar + 0.05, s), c)
    blend(c, ink, smooth(0.2, 0.25, n.fbm(t * 5 + 40, v * 1.4 + 5, 3)) * (t > 0.12 ? 1 : 0), c)
    const scale = t > 0.2 ? 0.9 + 0.13 * Math.sin(t * 150 + (Math.floor(v * 16) % 2) * 3) * Math.cos(v * 40) : 1
    const back = 1 - 0.25 * (1 - smooth(0, 0.14, Math.abs(u))) * smooth(0.22, 0.3, t) * smooth(0.75, 0.6, t)
    const l = (0.34 + lit(0, u, nz, 0.3) * 0.85) * scale * back
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + 0.2 * shine(0, u, nz, 40)
    if (t < 0.075 && t > 0.035 && Math.abs(Math.abs(u) - 0.72) < 0.17) out[0] = out[1] = out[2] = 0.01
    out[3] = smooth(1, 0.9, Math.abs(u))
  })
}

/* ── lily pads ───────────────────────────────────────────────── */
export function pad(px, seed) {
  const n = grain(50 + seed), R = 0.47, open = 0.17 + seed * 0.03, face = [0, 0, 1], c = [0, 0, 0]
  const DARK = hex('#1c6b36'), LEAF = hex('#4fae4a'), YOUNG = hex('#a9d65c'), RED = hex('#b9604a')
  const edge = (a) => R * (1 + 0.018 * Math.sin(a * 7 + seed) + 0.012 * Math.sin(a * 13 + seed * 2))
  const high = relief(px, px, (X, Y) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x)
    const vein = Math.abs(Math.sin(a * 6.5 + n.at(r * 5, a) * 0.3)) // 13 ribs from the stem
    return (smooth(0.86, 1, r / edge(a)) * 0.05 - (1 - smooth(0, 0.16, vein)) * 0.012 * smooth(0.02, 0.2, r) + n.fbm(x * 5, y * 5, 2) * 0.022) * px
  })
  return picture(px, px, (X, Y, out) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x), R1 = edge(a)
    const cut = Math.abs(a) - open * (0.35 + r) // the notch
    const cover = clamp((R1 - r) * px) * (r < 0.015 ? 1 : clamp(cut * r * px))
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    const vein = 1 - smooth(0, 0.2, Math.abs(Math.sin(a * 6.5 + n.at(r * 5, a) * 0.3)))
    blend(DARK, LEAF, smooth(-0.35, 0.35, n.fbm(x * 3 + seed, y * 3, 3) + (r / R - 0.5) * 0.5), c)
    blend(c, YOUNG, vein * 0.5 * smooth(0.44, 0.1, r) + 0.1, c)
    blend(c, RED, smooth(0.93, 1, r / R1) * 0.55, c)
    const l = 0.28 + lit(...face, 0.2) * 0.95, s = 0.32 * shine(...face, 30) * (0.7 + n.at(x * 12, y * 12) * 0.4)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s * 0.6
    out[3] = cover
  })
}

/* ── a bowl of turned wood, for the stones that wait ─────────── */
export function bowl(px) {
  const n = grain(77), WOOD = hex('#8a4f2a'), DARK = hex('#3e1d0d'), PALE = hex('#c98a52'), face = [0, 0, 1], c = [0, 0, 0]
  const R = 0.485
  const high = relief(px, px, (X, Y) => {
    const r = Math.hypot((X + 0.5) / px - 0.5, (Y + 0.5) / px - 0.5) / R
    return px * 0.5 * (r > 1 ? 0 : r > 0.8 ? 0.17 * Math.sqrt(Math.max(0, 1 - ((r - 0.9) / 0.1) ** 2)) : -0.32 * Math.sqrt(1 - (r / 0.8) ** 2))
  })
  return picture(px, px, (X, Y, out) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y) / R, cover = clamp((1 - r) * R * px)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    const ring = Math.sin((x * 1.5 + n.fbm(x * 1.4, y * 5, 3) * 0.5) * 60) * 0.5 + 0.5
    blend(WOOD, DARK, ring * 0.45, c)
    blend(c, PALE, smooth(0.2, 0.5, n.fbm(x * 3, y * 22, 3)) * 0.5, c)
    const inside = r < 0.8 ? mix(0.32, 0.75, smooth(0.2, -0.3, (x + y) * -1)) : 1
    const l = (0.2 + lit(...face, 0.1) * 1.05) * inside, s = 0.5 * shine(...face, 45) * (r > 0.8 ? 1 : 0.15)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    out[3] = cover
  })
}
