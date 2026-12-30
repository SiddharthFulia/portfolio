// The still pictures of Checkers, computed once in a worker: a painted garden
// table with leaves and a cup on it, an inlaid board, pieces from the lathe, the
// shade of a tree. Units: 1 is one square.
import { blend, boxAt, clamp, grain, hex, lit, mix, picture, relief, shine, smooth } from '../../../components/arcade/tabletop/paint'

export const RIM = 0.52

/* ── the table: painted boards, worn at the edges, grass between them ── */
export function table(w, h, px, x0, y0) {
  const n = grain(4), WIDE = 1.62, face = [0, 0, 1], c = [0, 0, 0]
  const PAINT = hex('#f9e6bd'), COOL = hex('#f2d49c'), WOOD = hex('#b9773c'), GRASS = hex('#2e4a1c')
  const across = (y) => { const k = Math.floor(y / WIDE); return [k, (y / WIDE - k) * WIDE] }
  const surface = (X, Y) => {
    const x = X / px + x0, y = Y / px + y0, [k, v] = across(y + 0.4)
    const e = Math.min(v, WIDE - v)
    const brush = n.at(x * 0.8 + k * 13, y * 22) * 0.006 + n.at(x * 2 + k * 5, y * 60) * 0.004
    const flake = smooth(0.31, 0.36, n.fbm(x * 1.3 + k * 31, y * 2.6, 4) + 0.26 * smooth(0.24, 0.02, e)) * 0.016
    return (e < 0.045 ? -0.2 : -0.05 * smooth(0.13, 0.045, e) + brush - flake) * px
  }
  const high = relief(w, h, surface)
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0, [k, v] = across(y + 0.4), e = Math.min(v, WIDE - v)
    high.face(X, Y, face)
    if (e < 0.045) {
      const g = 0.35 + n.at(x * 14, y * 9) * 0.5
      for (let i = 0; i < 3; i++) out[i] = GRASS[i] * g * 0.55
      return
    }
    blend(PAINT, COOL, clamp(0.3 + n.fbm(x * 0.35 + k * 7, y * 0.5, 3) * 0.9), c)
    const worn = smooth(0.31, 0.36, n.fbm(x * 1.3 + k * 31, y * 2.6, 4) + 0.26 * smooth(0.24, 0.02, e))
    if (worn > 0) { const g = 0.75 + n.fbm(x * 1.1 + k * 3, y * 16, 3) * 0.7; blend(c, [WOOD[0] * g, WOOD[1] * g, WOOD[2] * g], worn * 0.9, c) }
    const l = (0.3 + lit(...face, 0.15) * 1.12) * (1.1 - 0.2 * smooth(-2, 12, x * 0.5 + y * 0.8)) * (0.95 + n.fbm(x * 0.6, y * 9 + k, 2) * 0.12)
    const s = 0.06 * shine(...face, 40)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
  })
}

/* ── the board ───────────────────────────────────────────────── */
// Wood: maple and walnut in a walnut frame. Stone: marble and slate. Crimson:
// ivory lacquer and red lacquer.
const KINDS = {
  wood:    { light: ['#e7c691', '#d3a566'], dark: ['#8a5229', '#5a3015'], rim: ['#663618', '#38190b'], grain: 1, gloss: 0.5 },
  stone:   { light: ['#e6e8ea', '#b9c0c9'], dark: ['#566271', '#343d49'], rim: ['#3b4551', '#1f262e'], grain: 0, gloss: 0.8 },
  crimson: { light: ['#f3e3c8', '#e4c9a2'], dark: ['#971f27', '#5e0f18'], rim: ['#4a0d14', '#230509'], grain: 0.35, gloss: 1 },
}
export function board(px, kind) {
  const K = KINDS[kind], n = grain(12), size = Math.round((8 + RIM * 2) * px), face = [0, 0, 1], c = [0, 0, 0]
  const [L1, L2] = K.light.map(hex), [D1, D2] = K.dark.map(hex), [R1, R2] = K.rim.map(hex), BRASS = hex('#d9a441')
  const high = relief(size, size, (X, Y) => {
    const x = X / px - RIM, y = Y / px - RIM, d = boxAt(x, y, -RIM, -RIM, 8 + RIM, 8 + RIM, 0.16), e = boxAt(x, y, 0, 0, 8, 8, 0.02)
    let z = -0.1 * smooth(-0.12, 0, d) ** 2 - 0.035 * smooth(0.09, 0, e) // a rounded edge outside, a step down inside
    if (e < 0) { const u = x - Math.floor(x), v = y - Math.floor(y), s = Math.min(u, 1 - u, v, 1 - v); z -= 0.007 * (1 - smooth(0, 0.018, s)) }
    return z * px
  })
  return picture(size, size, (X, Y, out) => {
    const x = X / px - RIM, y = Y / px - RIM, d = boxAt(x, y, -RIM, -RIM, 8 + RIM, 8 + RIM, 0.16)
    if (d > 0.5 / px) { out[3] = 0; return }
    high.face(X, Y, face)
    const e = boxAt(x, y, 0, 0, 8, 8, 0.02), inside = e < 0
    let light = false, gloss = K.gloss
    if (inside) {
      const col = Math.floor(x), row = Math.floor(y), id = col * 7.3 + row * 13.7
      light = (col + row) % 2 === 0
      const a = light ? L1 : D1, b = light ? L2 : D2
      if (K.grain) {
        // Every square is a slice of its own, the dark ones with the grain across.
        const [u, v] = light ? [x, y] : [y, x], bow = n.fbm(u * 0.5 + id, v * 0.8 + id, 2)
        const ring = Math.sin((v + bow * 0.55 + id) * (light ? 21 : 30) + n.at(u * 1.3 + id, v * 3) * 1.6) * 0.5 + 0.5
        const pore = n.at(u * 3.5 + id, v * 55)
        blend(a, b, clamp(ring * 0.55 + n.fbm(u * 0.8 + id * 3, v * 1.4, 2) * 0.7 + 0.15) * mix(0.75, 1, K.grain), c)
        const p = 1 - 0.3 * K.grain * smooth(0.25, 0.7, pore)
        c[0] *= p; c[1] *= p; c[2] *= p
      } else {
        const wx = n.fbm(x * 0.7, y * 0.7, 3) * 1.6, vein = 1 - Math.abs(n.fbm(x * 0.6 + wx + (light ? 0 : 30), y * 0.9 - wx, 4)) * (light ? 11 : 17)
        blend(a, b, clamp(0.35 + n.fbm(x * 1.1 + wx, y * 1.1, 4) * 0.9), c)
        if (vein > 0) blend(c, light ? hex('#8792a0') : hex('#a9b8c8'), vein * vein * (light ? 0.5 : 0.28), c)
      }
    } else {
      // The frame, its corners cut at an angle.
      const side = Math.abs(x - 4) > Math.abs(y - 4), u = side ? y : x, v = side ? x : y
      const ring = Math.sin((v * 1.2 + n.fbm(u * 0.35 + (side ? 9 : 0), v * 1.2, 3) * 0.7) * 26) * 0.5 + 0.5
      blend(R1, R2, clamp(ring * 0.6 + n.at(u * 4, v * 50) * 0.25 + 0.12), c)
      const mitre = Math.abs(Math.abs(x - 4) - Math.abs(y - 4))
      if (mitre < 0.012) { c[0] *= 0.45; c[1] *= 0.45; c[2] *= 0.45 }
      gloss = Math.max(0.7, gloss)
    }
    const l = (0.22 + lit(...face, 0.12) * 1.02) * (1.1 - 0.22 * smooth(0, 12, x * 0.6 + y))
    const s = gloss * (0.42 * shine(...face, 50) * smooth(0.02, 0.18, 1 - face[2]) + 0.02 + 0.05 * smooth(8, -1, x * 0.6 + y * 0.8))
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    // A thin line of brass between frame and squares.
    const b = Math.abs(e - 0.1), g = 1 - smooth(0.02, 0.02 + 1.4 / px, b)
    if (g > 0) { const w = 0.55 + 0.75 * (0.6 + 0.4 * Math.sin((x - y) * 1.3)); for (let i = 0; i < 3; i++) out[i] = mix(out[i], BRASS[i] * w + 0.04, g) }
    out[3] = clamp(0.5 - d * px)
  })
}

/* ── pieces ──────────────────────────────────────────────────── */
// Turned on a lathe: a round lip, grooves, a hollow in the middle. `side` 1 is
// beech in red varnish, 2 is dark plum wood. With `king` a crown of brass is let in.
// The side of the piece shows below and to the right of its top.
const R = 0.42, THICK = [0.018, 0.05]
const profile = (r) => {
  const t = r / R
  if (t > 1) return -1
  let z = 0.13 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.86) / 0.14) ** 2)) - 0.13 // the lip
  z -= 0.03 * smooth(0.82, 0.74, t) // a step inside it
  z += 0.022 * Math.exp(-(((t - 0.62) / 0.05) ** 2)) + 0.02 * Math.exp(-(((t - 0.44) / 0.045) ** 2)) // two rings
  return z - 0.03 * smooth(0.36, 0, t) // the hollow
}
const inCrown = (x, y) => { // 0 outside, 1 inside; about 0.36 wide
  const u = x / 0.25, v = (y - 0.01) / 0.22
  if (v > 0.62 && v < 0.9 && Math.abs(u) < 0.78) return 1
  if (v > 0.5 || v < -0.95 || Math.abs(u) > 1) return Math.hypot(Math.abs(u) - 1, v + 0.52) < 0.16 || Math.hypot(u, v + 0.92) < 0.17 ? 1 : 0
  const peak = Math.abs(u) < 0.5 ? -0.86 + Math.abs(u) * 2.05 : -0.52 + (1 - Math.abs(u)) * 1.3
  return v > peak && Math.abs(u) < 0.92 + v * -0.18 ? 1 : 0
}
export function piece(px, side, king = 0, off = 0) {
  const n = grain(60 + side), face = [0, 0, 1], c = [0, 0, 0]
  const [A, B] = (side === 1 ? ['#e23428', '#a01512'] : ['#43362e', '#1a110d']).map(hex), BRASS = hex('#f0bd55'), DEEP = hex('#7a4a10')
  const at = (X, Y) => [(X + 0.5) / px - 0.5 + THICK[0] / 2, (Y + 0.5) / px - 0.5 + THICK[1] / 2]
  const high = relief(px, px, (X, Y) => { const [x, y] = at(X, Y); return (profile(Math.hypot(x, y)) + (king ? inCrown(x, y) * 0.018 : 0)) * px })
  return picture(px, px, (X, Y, out) => {
    const [x, y] = at(X, Y), r = Math.hypot(x, y), cover = clamp((R - r) * px + 0.5)
    if (cover < 1) {
      const along = clamp((x * THICK[0] + y * THICK[1]) / (THICK[0] ** 2 + THICK[1] ** 2)), d = Math.hypot(x - THICK[0] * along, y - THICK[1] * along), body = clamp((R - d) * px + 0.5)
      if (body <= 0) { out[3] = 0; return }
      const l = (0.34 + 0.5 * smooth(0.5, -0.4, (x - y) / R)) * (0.8 + 0.3 * Math.sin(along * 7))
      for (let i = 0; i < 3; i++) out[i] = B[i] * l + 0.02 * smooth(0.1, -0.3, x)
      out[3] = body
      if (cover <= 0) return
    }
    high.face(X, Y, face)
    const under = cover < 1 ? [out[0], out[1], out[2]] : null
    const ring = Math.sin((y * 1.2 + n.fbm(x * 1.6 + off, y * 5, 3) * 0.42 + off) * 46) * 0.5 + 0.5, pore = n.at(x * 7 + off, y * 80)
    blend(A, B, clamp(ring * 0.42 + n.fbm(x * 2 + off, y * 3, 2) * 0.5 + 0.12), c)
    const p = 1 - 0.18 * smooth(0.2, 0.7, pore), t = r / R
    // Dirt and shade sit in the grooves.
    const groove = 1 - 0.42 * Math.exp(-(((t - 0.76) / 0.035) ** 2)) - 0.3 * Math.exp(-(((t - 0.53) / 0.04) ** 2)) - 0.26 * Math.exp(-(((t - 0.35) / 0.045) ** 2))
    const l = (0.2 + lit(...face, 0.2) * 1.08) * groove * p
    // Varnish: a hard window of light and a soft one.
    let s = 0.85 * shine(...face, 75) + 0.1 * shine(...face, 9)
    if (king && inCrown(x, y)) { const g = 0.5 + 0.6 * smooth(-0.2, 0.2, x * -0.5 - y); blend(DEEP, BRASS, g, c); s = 0.5 * shine(...face, 20); for (let i = 0; i < 3; i++) out[i] = c[i] * (0.55 + lit(...face, 0.1) * 0.75) + s; out[3] = 1; return }
    s *= side === 1 ? 1 : 0.8
    for (let i = 0; i < 3; i++) out[i] = under ? mix(under[i], c[i] * l + s, cover) : c[i] * l + s
    out[3] = 1
  })
}

/* ── the shade of the tree ───────────────────────────────────── */
// Dark where leaves hold back the sun. Repeats at its edges. The spots of sun
// are round, as they are under every tree.
export function shadeOf(px, many = 7) {
  const n = grain(18, many), a = [0, 0, 0, 0, 0], m = grain(27, many)
  return picture(px, px, (X, Y, out) => {
    const x = (X / px) * many, y = (Y / px) * many
    n.cells(x + m.at(x, y) * 0.6, y + m.at(x + 3, y + 1) * 0.6, a)
    const spot = smooth(0.5 + a[2] * 0.1, 0.16, a[0]) * (0.45 + a[2] * 0.55)
    const open = smooth(-0.3, 0.3, m.at(x, y) * 0.5 + m.at(x * 2, y * 2) * 0.2)
    out[0] = 0.045; out[1] = 0.03; out[2] = 0.035
    out[3] = 0.36 * (1 - clamp(spot * 0.8 + open * 0.85))
  })
}

/* ── autumn leaves ───────────────────────────────────────────── */
// A maple leaf seen from above, a little curled. `seed` 0..3 is another leaf.
const TINTS = [['#e9682a', '#b8301a'], ['#f4b22f', '#d06f16'], ['#c93a22', '#7f1a14'], ['#dfa534', '#8d8a2c']]
export function leaf(px, seed) {
  const n = grain(90 + seed), [ONE, TWO] = TINTS[seed].map(hex), face = [0, 0, 1], c = [0, 0, 0]
  const TIPS = [[0, 0.47], [0.92, 0.43], [-0.92, 0.43], [1.85, 0.31], [-1.85, 0.31]] // which way, how far
  // How far the leaf reaches in direction a (0 is up).
  const reach = (a) => {
    let r = 0.17
    for (const [t, l] of TIPS) { const d = Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))), w = l > 0.4 ? 0.5 : 0.42; if (d < w) r = Math.max(r, 0.17 + (l - 0.17) * (1 - d / w) ** 0.92 * (1 + 0.2 * Math.abs(Math.sin(d * 17)))) }
    return r
  }
  const at = (X, Y) => [(X + 0.5) / px - 0.5, (Y + 0.5) / px - 0.5]
  const veins = (x, y) => { let v = 1; const r = Math.hypot(x, y), a = Math.atan2(x, -y); for (const [t, l] of TIPS) { const d = Math.atan2(Math.sin(a - t), Math.cos(a - t)); if (Math.abs(d) < 0.8 && r < l) v = Math.min(v, Math.abs(d) * r * 46 + (r / l) * 0.35) } return v }
  const high = relief(px, px, (X, Y) => { const [x, y] = at(X, Y); return (n.fbm(x * 3.2, y * 3.2, 3) * 0.09 - 0.012 * (1 - smooth(0, 0.7, veins(x, y))) + Math.hypot(x, y) ** 2 * 0.4) * px })
  return picture(px, px, (X, Y, out) => {
    const [x, y] = at(X, Y), r = Math.hypot(x, y), a = Math.atan2(x, -y)
    const stem = y > 0 && y < 0.44 && Math.abs(x - 0.05 * Math.sin(y * 6)) < 0.011, cover = stem ? 1 : clamp((reach(a) - r) * px * 0.55)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    blend(ONE, TWO, clamp(0.4 + n.fbm(x * 4, y * 4, 3) * 1.1 + r * 0.7), c)
    const v = veins(x, y)
    blend(c, hex('#ffd99a'), (1 - smooth(0.05, 0.42, v)) * 0.55, c)
    const l = 0.34 + lit(...face, 0.35) * 0.9, s = 0.12 * shine(...face, 18)
    for (let i = 0; i < 3; i++) out[i] = (stem ? TWO[i] * 0.6 : c[i]) * l + s
    out[3] = cover
  })
}

/* ── a cup of coffee on its saucer ───────────────────────────── */
export function cup(px) {
  const n = grain(44), CHINA = hex('#f7f4ec'), BLUE = hex('#2f5fa8'), MILK = hex('#f6e2c0'), COFFEE = hex('#8a4a1e'), DARK = hex('#4a220c'), face = [0, 0, 1], c = [0, 0, 0]
  const S = 0.47, C = 0.29, handle = (x, y) => Math.abs(Math.hypot((x - 0.34) / 1.05, y / 0.8) - 0.105) - 0.027
  const high = relief(px, px, (X, Y) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y)
    let z = r > S ? 0 : 0.02 + 0.07 * smooth(0.3, S - 0.02, r) - 0.09 * smooth(S - 0.022, S, r)
    if (r < C) z = 0.32 + (r > C - 0.026 ? 0.026 * Math.sqrt(Math.max(0, 1 - ((r - C + 0.013) / 0.013) ** 2)) : r > C - 0.05 ? -0.05 : -0.045 + 0.0015 * n.at(x * 20, y * 20))
    else if (handle(x, y) < 0) z = 0.22 + 0.04 * Math.sqrt(clamp(-handle(x, y) / 0.027))
    return z * px
  })
  return picture(px, px, (X, Y, out) => {
    const x = (X + 0.5) / px - 0.5, y = (Y + 0.5) / px - 0.5, r = Math.hypot(x, y), cover = clamp((S - r) * px + 0.5)
    if (cover <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    let g = 1, gloss = 0.8
    blend(CHINA, CHINA, 0, c)
    if (r < C - 0.03) {
      // Milk poured into the coffee: a leaf of light bands.
      const v = y / 0.22, u = x / 0.22, wave = Math.sin((v * 1.05 + Math.abs(u) * 0.95) * 11 + n.fbm(x * 6, y * 6, 2) * 1.4), body = smooth(0.86, 0.62, Math.hypot(u * 1.25, v * 0.98)), line = smooth(0.012, 0.024, Math.abs(x))
      blend(COFFEE, DARK, smooth(0.5, 1.1, r / (C - 0.03)) * 0.8 + n.fbm(x * 9, y * 9, 2) * 0.2, c)
      blend(c, MILK, smooth(-0.25, 0.25, wave) * body * line, c)
      gloss = 0.25
      g = mix(0.6, 1.05, smooth(-0.24, 0.12, x + y)) // the wall of the cup throws its shade on it
    } else if (r > C && handle(x, y) >= 0) {
      if (Math.abs(r - 0.425) < 0.008 || Math.abs(r - 0.443) < 0.003) blend(c, BLUE, 0.9, c)
      const sh = Math.hypot(x - 0.055, y - 0.075); g = mix(0.42, 1, smooth(C - 0.03, C + 0.1, sh)) // and the cup its own on the saucer
    }
    const l = (0.3 + lit(...face, 0.25) * 0.84) * g, s = gloss * (0.65 * shine(...face, 60) + 0.06 * shine(...face, 6))
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s * g
    out[3] = cover
  })
}

/* ── the great tit ───────────────────────────────────────────── */
// Seen from above, looking to the right; as wide as high * 1.8.
export function bird(px) {
  const w = px, h = Math.round(px / 1.8), n = grain(33), face = [0, 0, 1], c = [0, 0, 0]
  const MOSS = hex('#8c9c34'), SUN = hex('#f6d23a'), BLUE = hex('#5f7fa6'), NIGHT = hex('#15171c'), SNOW = hex('#fbfaf2'), DEEP = hex('#2c3d57')
  const at = (X, Y) => [(X + 0.5) / px - 0.5, (Y + 0.5 - h / 2) / px]
  const dome = (x, y, cx, cy, rx, ry, a = 0) => { const dx = x - cx, dy = y - cy, u = (dx * Math.cos(a) + dy * Math.sin(a)) / rx, v = (dy * Math.cos(a) - dx * Math.sin(a)) / ry; return 1 - u * u - v * v }
  const parts = (x, y) => {
    const s = Math.sign(y) || 1, t = (x + 0.48) / 0.34
    return {
      tail: t > 0 && t < 1.2 ? 0.042 + 0.012 * (1 - t) - Math.abs(y) - (t < 0.06 ? (Math.abs(y) < 0.012 ? 0.02 : 0) : 0) : -1,
      body: dome(x, y, 0, 0, 0.225, 0.138),
      wing: dome(x, y, -0.085, s * 0.082, 0.215, 0.056, -s * 0.13),
      head: dome(x, y, 0.225, 0, 0.11, 0.1),
      beak: x > 0.31 && x < 0.392 ? 0.021 * (1 - (x - 0.31) / 0.082) - Math.abs(y) : -1,
    }
  }
  const high = relief(w, h, (X, Y) => {
    const [x, y] = at(X, Y), p = parts(x, y)
    let z = 0
    if (p.tail > 0) z = 0.05 + Math.min(p.tail, 0.01)
    if (p.body > 0) z = Math.max(z, 0.125 * Math.sqrt(p.body))
    if (p.wing > 0) z = Math.max(z, 0.07 + 0.05 * Math.sqrt(p.wing) + 0.004 * Math.sin((y - x * 0.13 * Math.sign(y)) * 210))
    if (p.head > 0) z = Math.max(z, 0.03 + 0.105 * Math.sqrt(p.head))
    if (p.beak > 0) z = Math.max(z, 0.07 + p.beak)
    return (z + n.fbm(x * 9, y * 26, 2) * 0.006) * px
  })
  return picture(w, h, (X, Y, out) => {
    const [x, y] = at(X, Y), p = parts(x, y), a = Math.abs(y)
    const most = Math.max(p.tail * px, p.body * px * 0.08, p.wing * px * 0.05, p.head * px * 0.06, p.beak * px)
    if (most <= 0) { out[3] = 0; return }
    high.face(X, Y, face)
    let gloss = 0.05
    if (p.beak > 0 && p.head <= 0) { blend(NIGHT, SNOW, 0.18, c); gloss = 0.3 } else if (p.head > 0) {
      blend(NIGHT, BLUE, 0.05, c); gloss = 0.24
      const cheek = dome(x, y, 0.215, Math.sign(y) * 0.078, 0.062, 0.036)
      if (cheek > 0) blend(c, SNOW, smooth(0, 0.3, cheek), c)
      const nape = dome(x, y, 0.125, 0, 0.03, 0.03)
      if (nape > 0) blend(c, SNOW, smooth(0, 0.6, nape) * 0.85, c)
    } else if (p.wing > 0) {
      const bar = 1 - smooth(0.008, 0.018, Math.abs(x + 0.005 - a * 0.3))
      const vane = Math.sin((a - x * 0.13) * 210)
      blend(BLUE, DEEP, clamp(smooth(-0.05, -0.28, x) * 0.7 + (vane < -0.4 ? 0.35 : 0)), c)
      blend(c, SNOW, bar * 0.95, c)
    } else if (p.body > 0) blend(MOSS, SUN, clamp(smooth(0.06, 0.125, a) + smooth(0.1, 0.18, x) * 0.4), c)
    else { blend(BLUE, DEEP, 0.35 + (Math.sin(y * 260) < -0.3 ? 0.3 : 0), c); if (a > 0.034) blend(c, SNOW, 0.8, c) }
    const eye = Math.hypot(x - 0.272, a - 0.056)
    if (eye < 0.0165) { blend(NIGHT, NIGHT, 0, c); if (Math.hypot(x - 0.268, y + 0.004 - Math.sign(y) * 0.056) < 0.006) blend(c, SNOW, 1, c) }
    const l = 0.3 + lit(...face, 0.35) * 0.95 + n.at(x * 40, y * 90) * 0.05, s = gloss * shine(...face, 24)
    for (let i = 0; i < 3; i++) out[i] = c[i] * l + s
    out[3] = clamp(most)
  })
}
