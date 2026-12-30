// What the ten people wear, put together from the parts in build.js. One should
// know them by their outline from behind: that is how they are seen all day.
import makeBuilder, { ball, block, egg, limb, mix, onto, rgb, ring, side, smooth, tin } from './build'
import { FOLK } from './folk'
import { PROP } from './joints'

const { cos, sin, PI, abs, max } = Math
const LR = [0, 1], o = (i) => (i ? 1 : -1)

// Curls: balls spread evenly over a head, without the face.
const curls = (h, { many, wide, r, at = [0, 0.05, 0.03], squash = [1, 1, 1], face = 0.35, low = -0.75 }) => {
  const out = []
  for (let i = 0; i < many; i++) {
    const y = 1 - ((i + 0.5) / many) * 2, a = i * 2.39996, s = Math.sqrt(1 - y * y), x = cos(a) * s, z = sin(a) * s
    if (y < low || (z < -face && y < 0.62)) continue
    const k = 0.85 + 0.3 * ((i * 0.618) % 1)
    out.push(ball('head', h.skull(at[0] + x * wide * squash[0], at[1] + y * wide * squash[1], at[2] + z * wide * squash[2]), r * k, 0.012))
  }
  return out
}
// A thing on the back: from a point there straight outwards.
const back = (h, f, y, x = 0) => onto(f, x, y, 0.5, 0, 0, -1)

// A lock of hair: a soft rope through some points, r is its thickness at each.
const lock = (K, way, r, k = 0.005, bone = 'head') => way.slice(1).map((q, i) => limb(bone, K(...way[i]), K(...q), r[i], r[i + 1], i ? k * 0.7 : k * 1.6))
// Hair combed back over the head to one spot. `from`: [angle, height] at the hairline, 0 is the nape.
const combed = (K, to, from, [r0, r1] = [0.022, 0.026]) => {
  const mid = [0, 0.022, 0.008], size = [0.172, 0.171, 0.175]
  const unit = (p) => { const v = p.map((x, i) => (x - mid[i]) / size[i]), l = Math.hypot(...v); return v.map((x) => x / l) }
  const B = unit(to)
  return from.map(([a, y]) => {
    const e = (y - mid[1]) / size[1], c = Math.sqrt(1 - e * e), A = [sin(a) * c, e, cos(a) * c]
    const way = [0, 0.25, 0.5, 0.75, 1].map((t) => { const v = A.map((x, i) => x + (B[i] - x) * t), l = Math.hypot(...v); return v.map((x, i) => mid[i] + (x / l) * size[i]) })
    return lock(K, way, [r0 * 0.7, r0, r1, r1, r1 * 0.8], 0.006)
  })
}
const around = (n, wide, y) => Array.from({ length: n }, (_, i) => { const a = ((i / (n - 1)) * 2 - 1) * wide; return [a, y(a)] })

const DRESS = {
  // ── the city ──────────────────────────────────────────────────────
  // Saffron jacket, a roll of plans across the back, a red scarf.
  ines(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#b9744e', hair = '#241816'
    h.head({ skin, jaw: 0.92, nose: [0.85, 0.92], blush: 0.45 })
    h.face({ skin, iris: '#4a2f1c', brow: '#1d1411', lashes: 1, lips: '#a5483f', wide: 0.95 })
    h.hands({ skin })
    h.trousers({ color: '#2b4a66', knee: 0.053, hem: 0.039, to: 0.03 })
    h.shoes({ color: '#f3efe6', sole: '#e8573f', lace: '#e8573f' })
    const f = h.top({ color: '#eda52a', chest: [0.143, 0.125, 0.1], belly: [0.12, 0.13, 0.098], hem: 0.015 })
    h.cuffs('#2b4a66')
    h.add({ cell: 0.013, color: '#2b4a66', shapes: [ring('hips', [0, J.hips[1] + 0.012, 0.002], 0.118, 0.014, 0.01, null, 0.87)] })
    h.strap(f, Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI * 2; return [sin(a), J.chest[1] - 0.045, cos(a)] }), 0.012, { color: '#fff3d6', rough: 0.35, glow: 0.25 }, h.belt)
    h.cap({ // bob
      cell: 0.0135, color: hair, rough: 0.58, weave: 7,
      shapes: [
        egg('head', K(0, 0.035, 0.012), [0.18, 0.176, 0.178], 0.03),
        egg('head', K(0, -0.03, 0.045), [0.176, 0.105, 0.132], 0.06),
        // from the parting down, thick at the cheeks, the ends turned in
        Array.from({ length: 11 }, (_, i) => {
          const a = ((i - 5) / 5) * 2.12, wild = 0.008 * sin(i * 2.7), f = abs(a) > 1.8 ? 0.93 : 1
          const at = (r, y) => [sin(a) * r * f, y + wild, 0.018 + cos(a) * r * 0.98 * f]
          return lock(K, [[0.045 + sin(a) * 0.03, 0.198, cos(a) * 0.04], at(0.14, 0.14), at(0.183, 0.03), at(0.19, -0.065), at(0.158, -0.142)], [0.028, 0.048, 0.056, 0.054, 0.028], 0.017)
        }),
        lock(K, [[0.05, 0.19, -0.06], [0.0, 0.155, -0.145], [-0.085, 0.105, -0.155], [-0.15, 0.04, -0.11]], [0.034, 0.042, 0.036, 0.016], 0.01),
        lock(K, [[0.055, 0.19, -0.06], [0.1, 0.14, -0.125], [0.15, 0.05, -0.105]], [0.03, 0.036, 0.018], 0.01),
      ],
      cuts: [egg(0, K(0, -0.075, -0.16), [0.127, 0.155, 0.13], 0.02)],
    })
    // scarf
    h.add({ cell: 0.014, color: '#c8382f', shapes: [ring('neck', [0, J.neck[1] + 0.012, 0.004], 0.076, 0.026, 0.02, [0.16, 0, 0]), ball('chest', [0.03, J.neck[1] - 0.004, 0.092], 0.027, 0.02)] })
    for (const [x, l] of [[0.03, 0.34], [0.045, 0.26]]) h.ribbon({ anchor: 'chest', points: [0, 1, 2, 3, 4].map((k) => [x + k * 0.012, J.neck[1] - (k / 4) * l, 0.105 + k * 0.012]), wide: [0.042, 0.07], color: '#c8382f', back: '#a52c27', wind: 0.9, stiff: 0.012, weight: 0.8 })
    // the plans
    const p = back(h, f, J.chest[1] + 0.03), z = p[2] + 0.052, a = [-0.17, J.chest[1] - 0.13, z], b = [0.19, J.chest[1] + 0.25, z + 0.005]
    const part = (t) => a.map((v, i) => v + (b[i] - v) * t)
    const roll = h.loose('chest', part(0.5), { fly: [2.9, 1.1], spin: [7, 1.5, 4], rolls: true, long: [0.688, 0.726, 0] })
    h.add({ cell: 0.015, color: '#f0e6cf', rough: 0.6, shapes: [limb(roll, part(0.02), part(0.98), 0.044, 0.044)], cuts: [side([-0.36, -0.38, 0], part(0.0)), side([0.36, 0.38, 0], part(1))] })
    for (const [t, l] of [[0.0, 0.1], [0.9, 0.1]]) h.add({ cell: 0.013, color: '#2b4a66', rough: 0.45, shapes: [tin(roll, part(t + l / 2), 0.05, 0.028, 0.01, 0.01, [0, 0, -Math.atan2(0.36, 0.38)])] })
    h.sling(f, { from: 1, color: '#2b4a66' })
  },

  // Tall and thin, white hair in the wind, tails and a violin case.
  anton(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#e3b593', hair = '#dcdbe0', coat = '#28304c', wine = '#8d2536'
    h.head({ skin, jaw: 0.88, long: 1.06, nose: [1.7, 1.05], blush: 0.6, cheeks: 0.85, ears: 1.1 })
    h.face({ skin, iris: '#5f7f95', brow: '#c9c8cd', thick: 1.5, arch: 0.7, lips: '#b5695c', wide: 0.95 })
    h.hands({ skin, size: 1.12 })
    h.trousers({ color: '#20263c', hip: 0.86, thigh: 0.064, knee: 0.046, hem: 0.038, to: 0.02 })
    h.shoes({ color: '#17181f', sole: '#3a2a26', fat: 0.92, rough: 0.25 })
    const f = h.top({ color: '#f5f1ea', chest: [0.122, 0.13, 0.088], belly: [0.1, 0.13, 0.082], hem: 0.03, arm: [0.044, 0.038, 0.035], shoulder: 0.045, collar: 0.055 })
    h.cuffs('#f5f1ea', 0.04, 0.0, 0.012)
    h.coat({ color: coat, chest: [0.132, 0.137, 0.099], belly: [0.111, 0.13, 0.093], hem: 0.04, open: 0.055, arm: [0.053, 0.046, 0.043], shoulder: 0.053, sleeve: 0.94, lapel: '#3a4468' })
    h.skirt({ from: 0.06, to: 1.15, strings: 3, parts: 4, top: [0.115, 0.1, J.hips[1] + 0.03], low: [0.15, 0.15, 0.24], narrow: 0.62, color: coat, lining: wine, wind: 0.62, stiff: 0.02, weight: 0.9 })
    h.skirt({ from: -1.15, to: -0.06, strings: 3, parts: 4, top: [0.115, 0.1, J.hips[1] + 0.03], low: [0.15, 0.15, 0.24], narrow: 0.62, color: coat, lining: wine, wind: 0.62, stiff: 0.02, weight: 0.9 })
    const y = J.neck[1] - 0.012 // bow tie
    const tie = h.loose('neck', [0, y, J.neck[2] - 0.075], { slip: { turn: [0, 0, 1.25], move: [0.006, -0.012, -0.004] } })
    h.add({ cell: 0.0085, color: wine, shapes: [ball(tie, [0, y, -0.076], 0.0125), LR.map((i) => limb(tie, [o(i) * 0.012, y, -0.076], [o(i) * 0.045, y, -0.07], 0.008, 0.022, 0.008))] })
    h.cap({ // hair, thrown back
      cell: 0.0145, color: hair, rough: 0.7, weave: 7,
      shapes: [
        egg('head', K(0, 0.045, 0.034), [0.179, 0.168, 0.17], 0.03),
        Array.from({ length: 9 }, (_, i) => { // from the forehead over the head to the nape, there it curls out
          const u = ((i - 4) / 4) * 1.5, wild = 0.012 * sin(i * 2.4)
          const at = (f, R) => { const x = sin(f) * sin(u) * R, y = sin(f) * cos(u) * R, z = -cos(f) * R; return [x * 0.97, 0.012 + y * 0.83 - z * 0.56, 0.01 + z * 0.83 + y * 0.56] }
          const way = [at(0.75, 0.148 + wild), at(1.2, 0.172 + wild), at(1.7, 0.172), at(2.15, 0.17 + wild), at(2.55, 0.176), at(2.75, 0.225 + wild * 2)]
          const R = [0.026, 0.04, 0.045, 0.043, 0.036, 0.013]
          return way.slice(1).map((q, k) => limb('head', K(...way[k]), K(...q), R[k], R[k + 1], k ? 0.005 : 0.012))
        }),
        LR.map((i) => [limb('head', K(o(i) * 0.16, 0.06, -0.06), K(o(i) * 0.178, -0.0, 0.03), 0.03, 0.034, 0.012), limb('head', K(o(i) * 0.178, 0.0, 0.03), K(o(i) * 0.215, -0.075, 0.075), 0.034, 0.01, 0.01)]),
      ],
      cuts: [egg(0, K(0, -0.03, -0.17), [0.142, 0.17, 0.15], 0.02)],
    })
    // violin case
    const p = back(h, h.coat_, J.chest[1]), z = p[2] + 0.04, c = J.chest[1] + 0.035
    const V = (x, yy, zz = 0) => { const a = 0.32; return [x * cos(a) + yy * sin(a) + 0.01, c - x * sin(a) + yy * cos(a), z + zz] }
    const violin = h.loose('chest', V(0, 0.02), { fly: [2.5, 0.8], spin: [5, 2, -3], late: 0.03, long: [sin(0.32), cos(0.32), 0] })
    h.add({ cell: 0.016, color: '#a8402f', rough: 0.4, shapes: [egg(violin, V(0, -0.11), [0.092, 0.092, 0.05], 0.03), egg(violin, V(0, 0.02), [0.072, 0.08, 0.046], 0.04), limb(violin, V(0, 0.08), V(0, 0.27), 0.042, 0.034, 0.04)], cuts: [side([0, 0, 1], [0, 0, z + 0.036]), side([0, 0, -1], [0, 0, z - 0.03])] })
    h.add({ cell: 0.012, color: '#e4bf74', rough: 0.3, shapes: [limb(violin, V(-0.055, -0.03, 0.036), V(0.055, -0.03, 0.036), 0.006), ball(violin, V(0, 0.2, 0.036), 0.01), ball(violin, V(0, -0.15, 0.036), 0.011)] })
    h.sling(h.coat_, { from: 1, color: '#5a2a22', slack: 0.004 })
  },

  // Strong and broad, helmet with a lamp, orange vest, a belt full of tools.
  marta(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#e2a988', hair = '#b4552a', blue = '#3a4f78', orange = '#f4772a'
    h.head({ skin, wide: 1.05, jaw: 1.08, nose: [0.9, 1.15], blush: 0.85, cheeks: 1.15 })
    h.face({ skin, iris: '#4c7a55', brow: '#97471f', thick: 1.25, lashes: 0.6, lips: '#b3574b', wide: 1.05 })
    h.hands({ skin: '#d9b36a', isSkin: 0, rough: 0.8, size: 1.28 })
    h.trousers({ color: blue, hip: 1.16, thigh: 0.09, knee: 0.069, hem: 0.057, to: 0.01, top: 0.1 })
    h.shoes({ color: '#6b4630', sole: '#2b2523', lace: '#f0c96a', high: 0.055, fat: 1.14, rough: 0.6 })
    h.top({ color: '#e9e4da', chest: [0.168, 0.137, 0.118], belly: [0.15, 0.14, 0.125], front: 0.012, hem: 0.03, arm: [0.064, 0.056, 0.05], shoulder: 0.064, sleeve: 0.92 })
    const f = h.vest({ color: orange, trim: '#d95c17', cell: 0.0125, chest: [0.183, 0.142, 0.133], belly: [0.163, 0.14, 0.138], front: 0.012, hem: 0.012, shoulder: 0.081, collar: 0.092, hole: [0.262, 0.108], open: [0.004, 0.3] })
    const all = Array.from({ length: 25 }, (_, i) => PI * 0.06 + (i / 24) * PI * 1.88).map((a) => [-sin(a), 0, -cos(a)])
    for (const y of [J.belly[1] + 0.012, J.chest[1] - 0.005]) h.strap(f, all.map((p) => [p[0], y, p[2]]), 0.015, { color: '#f4f6df', rough: 0.25, glow: 0.35 }, h.belt)
    for (const i of LR) h.strap(f, Array.from({ length: 6 }, (_, k) => [o(i) * 0.095, J.chest[1] - 0.005 + k * 0.032, 0.12]), 0.015, { color: '#f4f6df', rough: 0.25, glow: 0.35 }, h.belt)
    // belt and tools
    h.add({ cell: 0.014, color: '#6b4630', rough: 0.55, shapes: [ring('hips', [0, J.hips[1] + 0.0, 0.003], 0.15, 0.019, 0.01, null, 0.9), block('hips', [-0.155, J.hips[1] - 0.045, 0.02], [0.02, 0.045, 0.045], 0.014, 0.01), block('hips', [0.06, J.hips[1] - 0.035, 0.137], [0.045, 0.038, 0.02], 0.014, 0.01)] })
    const w = h.string('hips', [[0.168, J.hips[1] - 0.01, 0.03], [0.175, J.hips[1] - 0.11, 0.035], [0.18, J.hips[1] - 0.2, 0.04]], { stiff: 0.05, wind: 0.25, thick: 0.02, lively: 0.6, legs: 1 })
    h.add({ cell: 0.0095, color: '#aeb7c4', rough: 0.28, shapes: [limb(w[0], [0.17, J.hips[1] - 0.02, 0.03], [0.178, J.hips[1] - 0.17, 0.038], 0.011, 0.012, 0.01), ball(w[1], [0.18, J.hips[1] - 0.19, 0.039], 0.026, 0.01)], cuts: [limb(0, [0.18, J.hips[1] - 0.195, 0.039], [0.182, J.hips[1] - 0.24, 0.041], 0.011, 0.013)] })
    // plait at the nape, helmet, lamp
    h.cap({ cell: 0.0135, color: hair, rough: 0.6, weave: 7, shapes: [egg('head', K(0, -0.02, 0.03), [0.174, 0.134, 0.152], 0.03), egg('head', K(0, 0.035, 0.012), [0.179, 0.174, 0.177], 0.02), combed(K, [0, -0.085, 0.16], around(11, 2.0, () => 0.05)), LR.map((i) => limb('head', K(o(i) * 0.168, 0.02, -0.05), K(o(i) * 0.168, -0.075, -0.035), 0.022, 0.011, 0.02))], cuts: [egg(0, K(0, -0.06, -0.17), [0.15, 0.16, 0.14], 0.02)] })
    h.plait({ anchor: 'head', points: [Z(0, -0.09, 0.165), Z(0, -0.16, 0.19), Z(0, -0.24, 0.195), Z(0, -0.31, 0.19)], r: 0.036, color: hair, tie: '#f4f6df', stiff: 0.03, wind: 0.5 })
    const white = '#f7f3e8'
    const U = (x, y, z) => K(x, y + 0.014, z) // clear of the brows
    const dome = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI * 0.5; return [cos(a) * 0.206, 0.075 + sin(a) * 0.152] })
    const helmet = h.loose('head', U(0, 0.12, 0), { fly: [3.3, 0.9], spin: [6, 1, 2.4], rolls: true, flat: [0, 1, 0] })
    h.lathe(helmet, [0, J.skull[1] + 0.014, J.skull[2]], [[0.19, 0.05], [0.232, 0.038], [0.243, 0.04], [0.246, 0.046], [0.24, 0.052], [0.214, 0.062], [0.208, 0.068], [0.208, 0.068, '#2f3340'], [0.206, 0.092, '#2f3340'], [0.205, 0.092], ...dome.slice(1)], { grow: J.big, squash: 1.07, tilt: -0.06, color: white, rough: 0.32 })
    h.cap({ cell: 0.0125, color: white, rough: 0.35, shapes: [[0, 0.02], [-0.08, 0.014], [0.08, 0.014]].map(([x, r]) => {
      const f = Math.sqrt(1 - (x / 0.206) ** 2)
      return lock(U, [0.75, 1.15, 1.57, 2, 2.4].map((a) => [x, 0.075 + 0.15 * sin(a) * f + 0.012 * cos(a), -cos(a) * 0.215 * f]), [r * 0.4, r, r, r, r * 0.4], 0.004, helmet)
    }) })
    h.cap({ cell: 0.0105, color: '#2f3340', rough: 0.35, shapes: [tin(helmet, U(0, 0.128, -0.205), 0.05, 0.03, 0.01, 0.01, [PI / 2 + 0.3, 0, 0])] })
    h.cap({ cell: 0.0075, color: '#ffd66b', rough: 0.2, glow: 1.5, ao: false, shapes: [egg(helmet, U(0, 0.139, -0.234), [0.041, 0.041, 0.017], 0.01, [0.3, 0, 0])] })
  },

  // A cloud of curls with headphones, short jacket, wide trousers.
  noor(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#7a4a32', hair = '#2c1a1c', lilac = '#a486e6', mint = '#d8efe2'
    h.head({ skin, jaw: 0.93, nose: [0.7, 1.12], blush: 0.4, warm: '#c0392f' })
    h.face({ skin, iris: '#3a2114', brow: '#150c0c', lashes: 1.4, arch: 0.6, lips: '#8d3440', thick: 0.95 })
    h.hands({ skin })
    h.trousers({ color: mint, hip: 0.98, thigh: 0.079, knee: 0.07, hem: 0.066, flare: 0.03, to: -0.012, top: 0.12 })
    h.shoes({ color: '#ffffff', sole: '#ff8a5c', lace: lilac, fat: 1.05 })
    h.top({ color: '#2f2a45', chest: [0.128, 0.12, 0.09], belly: [0.106, 0.13, 0.085], hem: 0.07, sleeve: 0, collar: 0.074, shoulder: 0.045 })
    const f = h.top({ color: lilac, chest: [0.153, 0.125, 0.113], belly: [0.142, 0.08, 0.112], hem: 0.125, sleeve: 0.98, arm: [0.063, 0.058, 0.05], shoulder: 0.058, collar: 0.088, rough: 0.5, cuts: [{ k: 0.035, d: (x, y, z) => (z < -0.03 ? abs(x) - 0.025 - max(0, y - J.chest[1]) * 0.35 : 1) }] })
    h.cuffs('#ff8a5c', 0.046, -0.014, 0.018)
    h.add({ cell: 0.014, color: '#ff8a5c', shapes: [ring('chest', [0, J.hips[1] + 0.112, 0.004], 0.138, 0.018, 0.01, null, 0.83)], cuts: [side([0, 0, -1], [0, 0, -0.075])] })
    h.strap(f, Array.from({ length: 13 }, (_, i) => { const a = -1.3 + (i / 12) * 2.6; return [sin(a), J.chest[1] + 0.06, cos(a)] }), 0.017, { color: '#ff8a5c', rough: 0.5 }, h.belt)
    h.cap({ cell: 0.0165, color: (x, y, z, a, b) => mix(rgb(hair), rgb('#6b3b33'), smooth(-0.1, 1, b) * 0.55), rough: 0.85, shapes: [egg('head', K(0, 0.05, 0.03), [0.19, 0.19, 0.185], 0.03), curls(h, { many: 120, wide: 0.205, r: 0.058, at: [0, 0.075, 0.045], squash: [1.1, 0.98, 1], face: 0.42, low: -0.72 }), Array.from({ length: 15 }, (_, i) => { const a = ((i - 7) / 7) * 2.05; return ball('head', K(sin(a) * 0.158, -0.01 + cos(a) * 0.128, -0.128 + abs(sin(a)) * 0.05), 0.034 + 0.006 * (i % 2), 0.01) })], cuts: [egg(0, K(0, -0.055, -0.19), [0.138, 0.165, 0.14], 0.02)] })
    // headphones
    const phones = h.loose('head', K(0, 0.0, 0.02), { slip: { turn: [-0.95, 0, 0.34], move: [0.012, -0.02, -0.035] } })
    h.cap({ cell: 0.0125, color: '#ffd9a0', rough: 0.35, shapes: [ring(phones, K(0, 0.045, 0.02), 0.292, 0.016, 0.01, [PI / 2, 0, 0])], cuts: [side([0, -1, 0], K(0, 0.03, 0))] })
    h.cap({ cell: 0.0135, color: '#ff8a5c', rough: 0.4, shapes: LR.map((i) => tin(phones, K(o(i) * 0.275, 0.0, 0.02), 0.064, 0.036, 0.022, 0.01, [0, 0, PI / 2])) })
  },

  // Round, white cap, apron strings behind, a basket with loaves.
  teo(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#dba176', hair = '#4a3429', white = '#f7f2e6', cobalt = '#3e6fb0'
    h.head({ skin, wide: 1.08, jaw: 1.18, long: 1.02, nose: [1.1, 1.45], blush: 1, cheeks: 1.3, chin: 1.2, extra: [egg('head', Z(0, -0.165, -0.05), [0.1, 0.05, 0.08], 0.05)] })
    h.face({ skin, iris: '#5a3d22', brow: hair, thick: 1.7, arch: 0.5, lips: '#b0564a' })
    h.hands({ skin, size: 1.15 })
    h.trousers({ color: '#5b6784', hip: 1.28, thigh: 0.095, knee: 0.068, hem: 0.057, to: 0.004, top: 0.08 })
    h.shoes({ color: '#3a3230', sole: '#efe6d2', fat: 1.12 })
    const f = h.top({ color: white, chest: [0.166, 0.13, 0.13], belly: [0.182, 0.155, 0.158], front: 0.045, hem: -0.005, arm: [0.063, 0.057, 0.05], shoulder: 0.06, sleeve: 0.86, collar: 0.075 })
    h.hands({ skin, size: 1.15, bare: 0.25 })
    for (const i of LR) h.add({ cell: 0.012, color: white, shapes: [tin(`fore${i ? 'R' : 'L'}`, h.hand(i, 0, -0.054, 0), 0.0575, 0.019, 0.012, 0.01, [0, 0, o(i) * 0.62])] })
    // apron: a bib that lies on the belly, a skirt that swings, strings with a bow
    const bib = Array.from({ length: 11 }, (_, k) => k / 10)
    h.net(12, 14, (u, v) => {
      const y = J.chest[1] + 0.075 - v * 0.235, a = (u - 0.5) * (1.25 + 1.5 * smooth(0.2, 0.75, v)), p = onto(f, -sin(a) * 0.5, y, -cos(a) * 0.5, sin(a), 0, cos(a)), edge = u === 0 || u === 1 || v === 0 ? 0 : 0.007
      return [p[0] + p[3] * edge, p[1], p[2] + p[5] * edge, p[3], p[4], p[5]]
    }, h.belt, { color: cobalt })
    h.skirt({ from: PI - 1.38, to: PI + 1.38, strings: 5, parts: 2, top: [0.193, 0.222, J.hips[1] + 0.022], low: [0.22, 0.235, 0.3], color: cobalt, lining: '#315a92', wind: 0.35, stiff: 0.05, center: -0.012, legs: 1.45 })
    h.strap(f, Array.from({ length: 15 }, (_, i) => { const a = -1.85 + (i / 14) * 3.7; return [sin(a), J.belly[1] + 0.005, cos(a)] }), 0.012, { color: '#315a92' }, h.belt)
    const b = back(h, f, J.belly[1] + 0.005)
    h.add({ cell: 0.0105, color: cobalt, shapes: [ball('belly', [0, b[1], b[2] + 0.014], 0.017), LR.map((i) => egg('belly', [o(i) * 0.042, b[1] + 0.012, b[2] + 0.016], [0.036, 0.021, 0.012], 0.006, [0, 0, o(i) * 0.35]))] })
    for (const i of LR) h.ribbon({ anchor: 'belly', points: [0, 1, 2, 3].map((k) => [o(i) * (0.01 + k * 0.02), b[1] - k * 0.085, b[2] + 0.018 + k * 0.006]), wide: [0.02, 0.026], color: cobalt, back: '#315a92', wind: 0.8, weight: 0.8, stiff: 0.01 })
    // buttons
    h.add({ cell: 0.008, color: '#d8cdb5', shapes: LR.map((i) => ({ ...onto(f, o(i) * 0.05, J.neck[1] - 0.05, -0.5, 0, 0, 1), i })).map((p) => ball('chest', [p[0], p[1], p[2]], 0.011)) })
    // hair, moustache, cap
    h.cap({ cell: 0.0145, color: hair, rough: 0.8, weave: 7, shapes: [egg('head', K(0, 0.0, 0.022), [0.192, 0.155, 0.168], 0.03), LR.map((i) => limb('head', K(o(i) * 0.178, 0.02, -0.04), K(o(i) * 0.178, -0.07, -0.04), 0.02, 0.012, 0.02))], cuts: [egg(0, K(0, -0.05, -0.18), [0.164, 0.18, 0.15], 0.02), side([0, -1, -0.38], K(0, -0.062, 0)), side([0, 1, 0], K(0, 0.08, 0))] })
    h.cap({ cell: 0.0095, color: hair, rough: 0.8, weave: 7, shapes: LR.map((i) => [limb('head', K(o(i) * 0.012, -0.082, -0.194), K(o(i) * 0.058, -0.09, -0.176), 0.016, 0.0135, 0.012), limb('head', K(o(i) * 0.058, -0.09, -0.176), K(o(i) * 0.092, -0.07, -0.152), 0.0135, 0.004, 0.01)]) })
    const U = (x, y, z) => K(x, y + 0.016, z) // clear of the brows
    const cap = h.loose('head', K(0, 0.16, 0.02), { fly: [3, 0.9], spin: [-4, 2, 1.5], thin: 0.6, flat: [0, 1, 0] })
    h.lathe(cap, [0, J.skull[1] + 0.016, J.skull[2]], [[0.186, 0.066], [0.197, 0.062], [0.201, 0.068], [0.2, 0.1], [0.202, 0.142], [0.19, 0.152], [0.12, 0.155]], { grow: J.big, squash: 1.04, tilt: 0.05, color: white, rough: 0.9 })
    h.cap({ cell: 0.0155, color: white, rough: 0.9, shapes: [egg(cap, U(0, 0.178, 0.025), [0.215, 0.07, 0.212], 0.035, [-0.1, 0, 0]), LR.map((i) => egg(cap, U(o(i) * 0.09, 0.195, 0.055), [0.12, 0.056, 0.13], 0.03))] })
    // basket with bread
    const q = back(h, f, J.chest[1] - 0.02), z = q[2] + 0.088, y = J.chest[1] - 0.035
    h.add({ cell: 0.0165, color: '#b07c3e', weave: 4, rough: 0.9, shapes: [tin('chest', [0, y, z], 0.108, 0.105, 0.03, 0.02), ring('chest', [0, y + 0.1, z], 0.108, 0.017, 0.01), ring('chest', [0, y - 0.095, z], 0.1, 0.014, 0.01)] })
    const bread = [[-0.05, 0.0, 0.3, 0.14], [0.012, 0.03, 0.36, -0.03], [0.06, -0.02, 0.27, -0.2], [0.0, -0.045, 0.24, 0.05]]
    for (const [i, [x, dz, l, a]] of bread.entries()) h.add({ cell: 0.013, color: '#d08537', weave: 6, rough: 0.75, shapes: [limb(h.loose('chest', [x, y + 0.03 + l / 2, z + dz], { fly: [2.4 + 0.5 * i, 0.9 - 0.2 * i], spin: [6 - 2 * i, 3 * i - 4, 3], late: 0.02 + 0.012 * i, long: [-sin(a), cos(a), 0] }), [x, y + 0.03, z + dz], [x - sin(a) * l, y + 0.03 + l, z + dz + 0.012], 0.034, 0.025, 0.004)] })
    h.shoulders(f, '#8a5a2b', 0.014)
  },

  // ── the ruins ─────────────────────────────────────────────────────
  // Straw hat, long white plait, ferns growing out of the bag.
  hedda(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#eac0a0', hair = '#f1eee9', blue = '#4f86c4', red = '#d2483a', ochre = '#c98f3a'
    h.head({ skin, jaw: 0.95, nose: [1.15, 0.95], blush: 0.9, cheeks: 1.05 })
    h.face({ skin, iris: '#4f7f6b', brow: '#d5cfc8', thick: 1.1, arch: 0.8, lips: '#b9645a', lashes: 0.4 })
    h.hands({ skin })
    h.trousers({ color: '#5d5148', hip: 1.02, thigh: 0.076, knee: 0.06, hem: 0.05, to: 0.09 })
    h.shoes({ color: red, sole: '#f3e6cf', high: 0.135, fat: 1.06, rough: 0.28, trim: '#f3e6cf' })
    h.top({ color: blue, chest: [0.139, 0.125, 0.1], belly: [0.126, 0.13, 0.104], hem: 0.02, arm: [0.053, 0.047, 0.041], collar: 0.06 })
    h.cuffs('#e9eef4', 0.043, -0.006, 0.012)
    const f = h.vest({ color: ochre, trim: '#a3702a', cell: 0.0125, chest: [0.153, 0.131, 0.115], belly: [0.139, 0.13, 0.117], hem: -0.02, hemWide: 0.012, shoulder: 0.072, collar: 0.092, hole: [0.242, 0.098], open: [0.01, 0.35] })
    for (const i of LR) { // pockets
      const p = onto(f, o(i) * 0.083, J.belly[1] + 0.0, -0.5, 0, 0, 1)
      h.add({ cell: 0.011, color: '#dba64f', shapes: [block('belly', [p[0], p[1], p[2]], [0.034, 0.036, 0.012], 0.01, 0.01, [0, o(i) * 0.55, 0])] })
    }
    // hair and plait
    h.cap({ cell: 0.0135, color: hair, rough: 0.6, weave: 7, shapes: [egg('head', K(0, 0.032, 0.012), [0.175, 0.17, 0.174], 0.02), egg('head', K(0, 0.01, 0.018), [0.174, 0.158, 0.168], 0.03), combed(K, [0, -0.055, 0.172], around(11, 2.0, () => 0.07)), LR.map((i) => limb('head', K(o(i) * 0.12, 0.07, -0.125), K(o(i) * 0.17, -0.03, -0.05), 0.028, 0.02, 0.03)), limb('head', K(-0.07, 0.085, -0.14), K(0.09, 0.085, -0.138), 0.026, 0.024, 0.03)], cuts: [egg(0, K(0, -0.055, -0.17), [0.142, 0.155, 0.14], 0.02), side([0, -1, -0.38], K(0, -0.062, 0))] })
    h.plait({ anchor: 'head', points: [0, 1, 2, 3, 4, 5].map((k) => Z(0, -0.06 - k * 0.088, 0.17 + 0.03 * sin(k * 0.7))), r: 0.043, thin: 0.45, color: hair, tie: red, stiff: 0.012, wind: 0.6 })
    // glasses
    const glasses = h.loose('head', [0, J.eye[0][1], J.eye[0][2] - 0.03], { slip: { turn: [0.12, 0, 0.42], move: [0.008, -0.02, -0.008] } })
    const brass = { color: '#c9973a', rough: 0.25, sides: 6 }, rim = (i, t, w = 0.053) => {
      const [x, y, z] = J.eye[i], p = [x + sin(t) * w, y - 0.004 + cos(t) * w * 0.95]
      return [...p, Math.min(z - J.eyeSize[2] - 0.004, onto(h.face_, ...p, J.skull[2] - 0.35, 0, 0, 1)[2] - 0.005), 0.0036]
    }
    for (const i of LR) {
      h.tube(Array.from({ length: 25 }, (_, k) => rim(i, (k / 24) * PI * 2)), glasses, brass)
      const a = rim(i, o(i) * 1.3), e = Z(o(i) * 0.178, 0.01, 0.0)
      h.tube([a, [o(i) * 0.158 * J.big, a[1], J.eye[i][2] + 0.03, 0.0034], [...e, 0.0034]], glasses, brass)
    }
    h.tube([rim(0, 1.2), [0, J.eye[0][1] + 0.022, rim(0, 1.2)[2] - 0.008, 0.0034], rim(1, -1.2)], glasses, brass)
    // hat
    const hat = h.loose('head', K(0, 0.13, 0.01), { fly: [2.7, 1], spin: [-1.2, 5, 0.8], thin: 0.4, flat: [0, 1, 0] })
    const crown = Array.from({ length: 7 }, (_, i) => { const a = 0.35 + (i / 6) * (PI / 2 - 0.35); return [cos(a) * 0.182, 0.112 + sin(a) * 0.125] })
    const brim = (r, a) => (r > 0.17 ? 0.012 * sin(a * 3) * ((r - 0.17) / 0.17) : 0)
    h.lathe(hat, J.skull, [[0.168, 0.098], [0.25, 0.085], [0.325, 0.045], [0.341, 0.04], [0.345, 0.046], [0.327, 0.058], [0.252, 0.1], [0.182, 0.118], [0.178, 0.12], [0.178, 0.12, red], [0.181, 0.124, red], [0.179, 0.158, red], [0.174, 0.16, red], [0.172, 0.16], ...crown], { grow: J.big, squash: 1.04, tilt: -0.05, cols: 44, bend: brim, color: '#e6bd68', weave: 2, rough: 0.85 })
    for (const x of [-0.02, 0.025]) h.ribbon({ anchor: hat, points: [0, 1, 2, 3].map((k) => Z(x * (1 + k), 0.125 - k * 0.03, 0.18 + k * 0.075)), wide: [0.026, 0.034], color: red, back: '#a93a30', wind: 0.75, stiff: 0.02 })
    // bag with ferns
    const q = back(h, f, J.chest[1] - 0.01), z = q[2] + 0.055, y = J.chest[1] - 0.025
    h.add({ cell: 0.016, color: '#7a5636', rough: 0.7, shapes: [block('chest', [0, y, z], [0.108, 0.115, 0.055], 0.04, 0.02), block('chest', [0, y + 0.075, z + 0.012], [0.112, 0.05, 0.055], 0.035, 0.01), LR.map((i) => block('chest', [o(i) * 0.055, y - 0.045, z + 0.058], [0.036, 0.04, 0.016], 0.014, 0.01))] })
    h.add({ cell: 0.011, color: '#e8c27a', rough: 0.4, shapes: LR.map((i) => limb('chest', [o(i) * 0.055, y + 0.07, z + 0.07], [o(i) * 0.055, y - 0.02, z + 0.076], 0.0085)) })
    h.shoulders(f, '#7a5636')
    for (const [x, lean, l, dz] of [[-0.07, -0.62, 0.32, 0.03], [0.0, -0.08, 0.32, 0.07], [0.075, 0.58, 0.34, 0.03], [0.035, 0.28, 0.27, 0.08]]) h.fern([x, y + 0.11, z + dz - 0.02], lean, l)
    // the leaf in her hand
    h.leaf(PROP, 0.13)
  },

  // Long brick-red coat, locs tied back, map rolls at the side.
  kwame(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#4f3024', hair = '#1b1416', coat = '#b5432f', dark = '#7d2b25', gold = '#e0ad55'
    h.head({ skin, jaw: 1.02, long: 1.03, nose: [0.85, 1.25], blush: 0.3, warm: '#8a2f24', beard: '#1a1112' })
    h.face({ skin, iris: '#2d1a10', brow: hair, thick: 1.3, lips: '#6d3431' })
    h.hands({ skin })
    h.trousers({ color: '#33323f', hip: 0.96, thigh: 0.073, knee: 0.054, hem: 0.046, to: 0.05 })
    h.shoes({ color: '#6a4125', sole: '#2a1d18', high: 0.1, fat: 1.04, rough: 0.45, trim: '#8a5b36' })
    h.top({ color: '#efe2c4', chest: [0.143, 0.13, 0.098], belly: [0.117, 0.13, 0.092], hem: 0.03, arm: [0.05, 0.044, 0.04], shoulder: 0.052, collar: 0.05 })
    h.add({ cell: 0.0135, color: '#efe2c4', shapes: [ring('neck', [0, J.neck[1] + 0.02, 0.008], 0.062, 0.02, 0.01, [0.1, 0, 0])] })
    const f = h.coat({ color: coat, chest: [0.158, 0.137, 0.112], belly: [0.132, 0.13, 0.106], hem: 0.01, hemWide: 0.004, open: 0.05, arm: [0.062, 0.055, 0.052], shoulder: 0.061, sleeve: 0.95, lapel: dark, collar: 0.08 })
    h.cuffs(dark, 0.054, -0.026, 0.02)
    // slit up the back like a riding coat, so that the legs are seen
    for (const [from, to] of [[-2.45, -0.03], [0.03, 2.45]]) h.skirt({ from, to, strings: 4, parts: 4, top: [0.142, 0.116, J.hips[1] + 0.035], low: [0.205, 0.215, 0.34], color: coat, lining: '#e7c88f', hem: dark, wind: 0.95, stiff: 0.02, weight: 0.8, lively: 1.5 })
    h.strap(f, Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * PI * 2; return [sin(a), J.hips[1] + 0.055, cos(a)] }), 0.016, { color: '#4a2d1f', rough: 0.45 }, h.belt)
    h.add({ cell: 0.01, color: gold, rough: 0.25, shapes: [block('hips', [0, J.hips[1] + 0.055, -0.122], [0.022, 0.018, 0.009], 0.006)] })
    // locs: over the head to the knot, then loose
    const knot = [0, 0.02, 0.185]
    h.cap({
      cell: 0.0125, color: hair, rough: 0.65, weave: 7,
      shapes: [egg('head', K(0, 0.028, 0.012), [0.176, 0.17, 0.176], 0.03), Array.from({ length: 13 }, (_, i) => {
        const a = ((i - 6) / 6) * 1.5, p = [sin(a) * 0.17, 0.05 + cos(a) * 0.125, -0.07 + 0.03 * abs(a)], m = [sin(a) * 0.15, 0.05 + cos(a) * 0.15, 0.06]
        return [limb('head', K(...p), K(...m), 0.017, 0.019, 0.004), limb('head', K(...m), K(...knot), 0.019, 0.016, 0.004)]
      })],
      cuts: [egg(0, K(0, -0.05, -0.17), [0.146, 0.165, 0.135], 0.014), side([0, -1, -0.38], K(0, -0.062, 0))],
    })
    h.cap({ cell: 0.012, color: gold, rough: 0.5, shapes: [ring('head', K(0, 0.0, 0.205), 0.036, 0.013, 0.01, [PI / 2 - 0.5, 0, 0])] })
    for (const [x, l, s] of [[-0.05, 0.27, 1], [-0.017, 0.34, 0.9], [0.02, 0.3, 1], [0.052, 0.25, 0.9]]) {
      const pts = [0, 1, 2, 3].map((k) => Z(x * (0.5 + k * 0.4), 0.0 - (k / 3) * l, 0.2 + 0.03 * sin(k)))
      const ids = h.string('head', pts, { stiff: 0.02, wind: 0.6, thick: 0.02 })
      h.add({ cell: 0.0115, soft: 0.02, color: hair, rough: 0.65, shapes: ids.map((b, k) => limb(b, pts[k], pts[k + 1], 0.0185 * s, 0.0165 * s, 0.006)) })
    }
    const P = (x, y, deep) => { const [px, py] = Z(x, y, 0), p = onto(h.face_, px, py, J.skull[2] - 0.35, 0, 0, 1); return [p[0], p[1], p[2] + deep] }
    h.add({ cell: 0.0085, color: hair, rough: 0.8, weave: 7, shapes: LR.map((i) => [limb('head', P(o(i) * 0.008, -0.079, 0.002), P(o(i) * 0.04, -0.084, 0.003), 0.0105, 0.009, 0.006), limb('head', P(o(i) * 0.04, -0.084, 0.003), P(o(i) * 0.066, -0.1, 0.004), 0.009, 0.004, 0.006)]) })
    h.add({ cell: 0.0095, color: hair, rough: 0.8, weave: 7, shapes: [egg('jaw', P(0, -0.15, 0.012), [0.034, 0.024, 0.024], 0.016), egg('jaw', P(0, -0.172, 0.022), [0.026, 0.028, 0.022], 0.016)] })
    // quiver of maps
    const q = back(h, f, J.chest[1] - 0.03, -0.05), a = [-0.085, J.hips[1] + 0.02, q[2] + 0.052], b = [0.07, J.chest[1] + 0.14, q[2] + 0.055], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u), t = [u[0] / l, u[1] / l]
    h.add({ cell: 0.0145, color: '#5a3823', rough: 0.55, shapes: [limb('chest', a, b, 0.05, 0.056), ring('chest', b, 0.05, 0.011, 0.01, [0, 0, -Math.atan2(u[0], u[1])])], cuts: [side([t[0], t[1], 0], [b[0] + t[0] * 0.01, b[1] + t[1] * 0.01, 0])] })
    for (const [n, [dx, dz, e]] of [[-0.018, -0.014, 0.15], [0.02, -0.004, 0.11], [0.0, 0.022, 0.18]].entries()) h.add({ cell: 0.0105, color: '#f6ead0', rough: 0.7, shapes: [limb(h.loose('chest', [b[0] + t[0] * 0.05 + dx, b[1] + t[1] * 0.05, b[2] + dz], { fly: [3.1 - 0.4 * n, 0.5 + 0.35 * n], spin: [5 - 3 * n, 2, 3 * n - 4], thin: 0.7, late: 0.02 + 0.02 * n, rolls: true, long: [t[0], t[1], 0] }), [b[0] - t[0] * 0.05 + dx, b[1] - t[1] * 0.05, b[2] + dz], [b[0] + t[0] * e + dx, b[1] + t[1] * e, b[2] + dz], 0.018)], cuts: [side([t[0], t[1], 0], [b[0] + t[0] * e + dx, b[1] + t[1] * e, 0]), limb(0, [b[0] + t[0] * e + dx, b[1] + t[1] * e - 0.02, b[2] + dz], [b[0] + t[0] * (e + 0.05) + dx, b[1] + t[1] * (e + 0.05), b[2] + dz], 0.009)] })
    h.sling(f, { from: 1, color: '#4a2d1f', width: 0.015, slack: 0.004 })
    h.map(PROP)
  },

  // Bare arms, a pink rope over the shoulder, hair in a short knot.
  ayla(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#c98a5c', hair = '#3b2417', teal = '#f2efe6', pink = '#ff4f8b', grey = '#3c4557'
    h.head({ skin, jaw: 1.0, nose: [1, 0.95], blush: 0.65, open: 1 })
    h.face({ skin, iris: '#6b4a25', brow: '#2c1a11', thick: 1.35, lashes: 0.9, lips: '#ae5648', wide: 1 })
    h.add({ cell: 0.0165, soft: 0.022, rough: 0.6, skin: 1, color: skin, shapes: [limb('chest', [-0.12, J.sh[0][1] - 0.004, 0.01], [0.12, J.sh[0][1] - 0.004, 0.01], 0.044, 0.044, 0.05), LR.map((i) => [ball(`arm${i ? 'R' : 'L'}`, [J.sh[i][0], J.sh[i][1] - 0.006, J.sh[i][2]], 0.05, 0.03), limb(`arm${i ? 'R' : 'L'}`, J.sh[i], J.el[i], 0.047, 0.036, 0.02), ball(`elbow${i ? 'R' : 'L'}`, J.el[i], 0.036, 0.02), limb(`fore${i ? 'R' : 'L'}`, h.hand(i, 0, 0.05, 0, J.el[i]), J.wr[i], 0.041, 0.028, 0.03), limb(`fore${i ? 'R' : 'L'}`, J.el[i], h.hand(i, 0, 0.06, 0, J.el[i]), 0.035, 0.041, 0.02)])] })
    h.hands({ skin })
    h.cuffs('#f7f4ea', 0.0335, -0.022, 0.02)
    h.trousers({ color: grey, hip: 1.0, thigh: 0.078, knee: 0.055, hem: 0.041, to: 0.045 })
    h.shoes({ color: pink, sole: '#2a2d38', lace: '#fff4e0', fat: 0.98 })
    const f = h.top({ color: teal, chest: [0.143, 0.128, 0.103], belly: [0.119, 0.13, 0.096], hem: 0.03, sleeve: 0, shoulder: 0.048, collar: 0.092, cuts: [LR.map((i) => ball(0, [o(i) * 0.216, J.sh[0][1] + 0.0, 0.01], 0.092, 0.03))] })
    // harness, chalk bag, hooks
    const y0 = J.hips[1]
    h.add({ cell: 0.0125, color: '#ffb13d', rough: 0.55, shapes: [ring('hips', [0, y0 + 0.035, 0.003], 0.128, 0.015, 0.01, null, 0.87), LR.map((i) => ring(`leg${i ? 'R' : 'L'}`, [J.hip[i][0], J.hip[i][1] - 0.085, 0.004], 0.078, 0.0125, 0.01, [0, 0, o(i) * 0.12])), limb('hips', [0, y0 + 0.03, -0.112], [0, y0 - 0.05, -0.1], 0.012)] })
    h.add({ cell: 0.0105, color: '#cfd6e2', rough: 0.22, shapes: LR.map((i) => [0, 1].map((k) => ring('hips', [o(i) * (0.137 - k * 0.012), y0 - 0.002, 0.045 - k * 0.055], 0.021, 0.0055, 0.004, [PI / 2, o(i) * 1.2, 0]))) })
    const bag = h.string('hips', [[0, y0 + 0.02, 0.125], [0, y0 - 0.04, 0.142], [0, y0 - 0.12, 0.148]], { stiff: 0.06, wind: 0.2, thick: 0.03 })
    h.add({ cell: 0.0125, color: '#6d5bd0', shapes: [tin(bag[1], [0, y0 - 0.065, 0.152], 0.043, 0.047, 0.02, 0.01), limb(bag[0], [0, y0 + 0.015, 0.13], [0, y0 - 0.03, 0.15], 0.007)] })
    h.add({ cell: 0.0105, color: '#ffffff', shapes: [ring(bag[1], [0, y0 - 0.018, 0.152], 0.038, 0.011, 0.01)] })
    // the rope: a coil slung over the right shoulder, one end loose
    const T = [0.085, J.sh[0][1] + 0.075], L = [-0.15, y0 + 0.03]
    const coil = (k) => {
      const C = [(T[0] + L[0]) / 2, (T[1] + L[1]) / 2], out = []
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * PI * 2, w = (k - 1.5) * 0.018 * (0.6 + 0.4 * sin(a * 2 + k)), d = [(T[0] - C[0]) * cos(a), (T[1] - C[1]) * cos(a), 0.2 * sin(a)]
        const p = onto(f, C[0] + d[0] * 2 + w, C[1] + d[1] * 2 - w * 0.5, 0.005 + d[2] * 2, -d[0], -d[1], -d[2])
        out.push([p[0] + p[3] * (0.014 + 0.007 * (k % 2)), p[1] + p[4] * (0.014 + 0.007 * (k % 2)), p[2] + p[5] * (0.014 + 0.007 * (k % 2)), 0.0135])
      }
      return out
    }
    for (let k = 0; k < 4; k++) h.tube(coil(k), (r, x, y) => h.belt(x, y), { color: pink, weave: 5, rough: 0.8, sides: 7 })
    const c = back(h, f, J.chest[1] - 0.03)
    for (let k = 0; k < 6; k++) {
      const wide = 0.088 + 0.012 * (k % 3), high = 0.135 + 0.013 * ((k * 2) % 3), off = (k - 2.5) * 0.011
      h.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI * 2 + k; return [cos(a) * wide + 0.012 * sin(k * 2), c[1] - 0.02 + sin(a) * high, c[2] + 0.045 + off * 0.9 + 0.012 * sin(a * 2 + k), 0.0145] }), (r, x, y) => h.belt(x, y), { color: pink, weave: 5, rough: 0.8, sides: 7 })
    }
    h.tube(Array.from({ length: 34 }, (_, i) => { const a = (i / 33) * PI * 2 * 4.5; return [cos(a) * 0.034, c[1] + 0.075 + i * 0.0019, c[2] + 0.045 + sin(a) * 0.05, 0.0135] }).map((q) => [q[0], q[1], q[2], q[3]]), 'chest', { color: pink, weave: 5, rough: 0.8, sides: 6 })
    const p = back(h, f, J.belly[1] + 0.02, -0.05), end = [0, 1, 2, 3].map((k) => [p[0] - k * 0.008, p[1] - k * 0.085, p[2] + 0.035 + k * 0.004])
    const ids = h.string('belly', end, { stiff: 0.012, wind: 0.5, thick: 0.02, weight: 1.2, legs: 1 })
    h.tube(end.map((q) => [...q, 0.0125]), (r) => ids[Math.min(2, r)], { color: pink, weave: 5, sides: 7 })
    // hair
    h.cap({ cell: 0.0125, color: hair, rough: 0.6, weave: 7, shapes: [egg('head', K(0, 0.022, 0.008), [0.174, 0.173, 0.177], 0.03), egg('head', K(0, -0.03, 0.04), [0.158, 0.078, 0.136], 0.03), combed(K, [0, 0.185, 0.085], around(17, 2.95, (a) => (abs(a) < 1.2 ? -0.085 + 0.01 * abs(a) : -0.073 + (abs(a) - 1.2) * 0.11))), ball('head', K(0, 0.2, 0.105), 0.06, 0.02), ball('head', K(0.02, 0.235, 0.125), 0.035, 0.02)], cuts: [egg(0, K(0, -0.05, -0.17), [0.146, 0.16, 0.135], 0.014)] })
    const tail = [Z(0, 0.22, 0.14), Z(0, 0.19, 0.2), Z(0, 0.12, 0.235)], t = h.string('head', tail, { stiff: 0.05, wind: 0.5, thick: 0.02 })
    h.add({ cell: 0.012, color: hair, rough: 0.6, weave: 7, shapes: [limb(t[0], tail[0], tail[1], 0.036, 0.034, 0.02), limb(t[1], tail[1], tail[2], 0.034, 0.012, 0.02)] })
    h.cap({ cell: 0.0115, color: '#ffb13d', shapes: [ring('head', K(0, 0.185, 0.085), 0.048, 0.013, 0.01, [0.45, 0, 0])] })
  },

  // A mountain of a bag: bedroll on top, pan and pot swinging, shorts and big calves.
  bruno(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#d9936c', hair = '#7a4325', check = '#3f7fb5', green = '#5d6b3a'
    h.head({ skin, wide: 1.06, jaw: 1.12, nose: [1.25, 1.4], blush: 1, cheeks: 1.15 })
    h.face({ skin, iris: '#3f6a86', brow: '#5e321b', thick: 1.8, lips: '#a04a40', wide: 1 })
    h.hands({ skin })
    const G = J.knee
    h.add({ cell: 0.017, soft: 0.024, rough: 0.62, skin: 1, color: skin, shapes: LR.map((i) => { const s = i ? 'R' : 'L', N = G[i], A = J.ank[i]; return [limb(`leg${s}`, [N[0], N[1] + 0.09, 0], [N[0], N[1], -0.004], 0.075, 0.06, 0.02), ball(`knee${s}`, [N[0], N[1], -0.006], 0.06, 0.02), limb(`shin${s}`, [N[0], N[1] - 0.03, 0.006], [N[0], N[1] - 0.09, 0.018], 0.056, 0.066, 0.03), limb(`shin${s}`, [N[0], N[1] - 0.09, 0.016], [A[0], A[1] + 0.03, 0.004], 0.066, 0.044, 0.02)] }) })
    h.trousers({ color: '#a98a5c', hip: 1.22, thigh: 0.098, knee: 0.093, hem: 0.09, to: J.shin - 0.012, top: 0.1 })
    h.add({ cell: 0.0145, color: '#e8dfca', rough: 0.95, shapes: LR.map((i) => [limb(`shin${i ? 'R' : 'L'}`, [J.ank[i][0], J.ank[i][1] + 0.115, 0.013], [J.ank[i][0], J.ank[i][1] + 0.02, 0.005], 0.0665, 0.05, 0.02), ring(`shin${i ? 'R' : 'L'}`, [J.ank[i][0], J.ank[i][1] + 0.128, 0.013], 0.06, 0.0165, 0.01)]) , cuts: [side([0, 1, 0], [0, J.ank[0][1] + 0.142, 0])] })
    h.shoes({ color: '#7b4a2b', sole: '#2b221d', lace: '#d8433a', high: 0.05, fat: 1.2, rough: 0.6 })
    const f = h.top({ color: check, weave: 1, chest: [0.177, 0.145, 0.133], belly: [0.172, 0.155, 0.148], front: 0.03, hem: 0.01, arm: [0.068, 0.062, 0.056], shoulder: 0.066, sleeve: 0.62, collar: 0.08 })
    h.hands({ skin, bare: 0.85 })
    h.shoulders(f, '#4a3a28', 0.021)
    h.add({ cell: 0.0145, color: '#4a3a28', rough: 0.5, shapes: [ring('hips', [0, J.hips[1] + 0.028, 0], 0.166, 0.017, 0.01, null, 0.93)] })
    // beard and scarf on the head
    h.cap({ cell: 0.0125, color: hair, rough: 0.85, weave: 7, shapes: [egg('head', K(0, -0.118, -0.062), [0.14, 0.1, 0.1], 0.03), egg('head', K(0, -0.19, -0.095), [0.088, 0.075, 0.062], 0.05), LR.map((i) => [limb('head', K(o(i) * 0.166, -0.005, -0.035), K(o(i) * 0.15, -0.09, -0.055), 0.022, 0.04, 0.03), limb('head', K(o(i) * 0.008, -0.079, -0.192), K(o(i) * 0.07, -0.094, -0.165), 0.0165, 0.0125, 0.012)])], cuts: [egg(0, K(0, -0.103, -0.19), [0.05, 0.0165, 0.06], 0.012), egg(0, K(0, -0.015, -0.17), [0.135, 0.062, 0.1], 0.02)] })
    h.cap({ cell: 0.0145, color: hair, rough: 0.8, weave: 7, shapes: [egg('head', K(0, -0.0, 0.025), [0.19, 0.14, 0.17], 0.03)], cuts: [side([0, 1, 0], K(0, 0.06, 0)), egg(0, K(0, -0.05, -0.17), [0.165, 0.2, 0.15], 0.02), side([0, -1, -0.38], K(0, -0.062, 0))] })
    const scarf = h.cap({ cell: 0.0145, color: '#d8433a', rough: 0.85, shapes: [egg('head', K(0, 0.045, 0.008), [0.189, 0.172, 0.19], 0.03)], cuts: [{ ...side([0, -1, 0.06], K(0, 0.082, 0)), k: 0.02 }] })
    h.lathe('head', J.skull, [[0.18, 0.064], [0.193, 0.058], [0.199, 0.066], [0.199, 0.09], [0.193, 0.098], [0.178, 0.096]], { grow: J.big, squash: 1.01, tilt: 0.0, color: '#c23a32', rough: 0.85 })
    for (let i = 0; i < 17; i++) { const e = [0.52, 0.95, 1.35][i % 3], a = i * 2.39996; h.spot(scarf, Z(sin(a) * cos(e) * 0.4, 0.045 + sin(e) * 0.4, cos(a) * cos(e) * 0.4), Z(0, 0.045, 0), 0.017, 'head', { color: '#fff1d8', rough: 0.85 }) }
    h.cap({ cell: 0.0115, color: '#d8433a', shapes: [ball('head', K(0, 0.03, 0.2), 0.024)] })
    for (const x of [-0.03, 0.03]) h.ribbon({ anchor: 'head', points: [0, 1, 2].map((k) => Z(x * (1 + k * 0.8), 0.03 - k * 0.055, 0.2 + k * 0.04)), wide: [0.026, 0.055], color: '#d8433a', back: '#b0352e', wind: 0.6, stiff: 0.02 })
    // the kitchen on his back
    const q = back(h, f, J.chest[1]), z = q[2] + 0.098, y = J.chest[1] + 0.0
    h.add({ cell: 0.019, color: green, rough: 0.8, shapes: [block('chest', [0, y, z], [0.158, 0.19, 0.092], 0.06, 0.02), LR.map((i) => block('chest', [o(i) * 0.16, y - 0.075, z], [0.045, 0.082, 0.062], 0.034, 0.02))] })
    h.add({ cell: 0.018, color: '#6f7f45', rough: 0.8, shapes: [block('chest', [0, y + 0.145, z + 0.01], [0.166, 0.062, 0.102], 0.05, 0.02), block('chest', [0, y - 0.075, z + 0.088], [0.096, 0.07, 0.03], 0.026, 0.01)] })
    h.add({ cell: 0.0165, color: (x, yy, zz) => { const r = Math.hypot(yy - (y + 0.252), zz - z); return abs(x) > 0.185 ? (sin(r * 230) > 0 ? rgb('#f0c98a') : rgb('#c9702f')) : rgb('#e08a3c') }, rough: 0.9, shapes: [tin('chest', [0, y + 0.252, z], 0.068, 0.195, 0.02, 0.01, [0, 0, PI / 2])] })
    h.add({ cell: 0.0125, color: '#4a3a28', rough: 0.5, shapes: LR.map((i) => [ring('chest', [o(i) * 0.1, y + 0.252, z], 0.068, 0.0095, 0.008, [0, 0, PI / 2]), limb('chest', [o(i) * 0.08, y + 0.17, z + 0.11], [o(i) * 0.08, y + 0.03, z + 0.105], 0.01)]) })
    const hang = (x, l) => h.string('chest', [[x, y - 0.02, z + 0.06], [x * 1.04, y - 0.02 - l * 0.35, z + 0.07], [x * 1.06, y - 0.02 - l, z + 0.075]], { stiff: 0.05, wind: 0.18, thick: 0.01, lively: 0.9 })
    const pan = hang(0.222, 0.32), P = [0.232, y - 0.25, z + 0.074]
    h.add({ cell: 0.0115, color: '#3a3e48', rough: 0.3, shapes: [tin(pan[1], P, 0.083, 0.017, 0.01, 0.01, [0, 0, PI / 2]), limb(pan[0], [0.224, y - 0.03, z + 0.062], [0.231, y - 0.17, z + 0.072], 0.0125, 0.0125, 0.01)], cuts: [tin(0, [P[0] + 0.012, P[1], P[2]], 0.071, 0.014, 0.008, 0.006, [0, 0, PI / 2])] })
    const pot = hang(-0.225, 0.27), Q = [-0.238, y - 0.2, z + 0.072]
    h.add({ cell: 0.0125, color: '#d98a4e', rough: 0.25, shapes: [tin(pot[1], Q, 0.06, 0.05, 0.02, 0.01), ring(pot[1], [Q[0], Q[1] + 0.05, Q[2]], 0.056, 0.009, 0.008), limb(pot[0], [-0.226, y - 0.03, z + 0.062], [-0.234, y - 0.14, z + 0.07], 0.007)] })
    h.ladle(PROP)
  },

  // Slight, hair in a bun, a kite on the back whose tails fly along.
  lin(h) {
    const { J, skull: K, skullAt: Z } = h, skin = '#edc3a0', hair = '#181820', white = '#fbf3e4', teal = '#2f8f9d', coral = '#ff6f4f', sun = '#ffc93f'
    h.head({ skin, jaw: 0.97, nose: [0.55, 0.85], blush: 0.85, warm: '#e8705f' })
    h.face({ skin, iris: '#2c1c16', brow: hair, thick: 0.95, arch: 0.35, lashes: 0.8, lips: '#c4625a', wide: 0.92 })
    h.hands({ skin })
    h.trousers({ color: teal, hip: 0.98, thigh: 0.078, knee: 0.069, hem: 0.066, flare: 0.012, to: 0.13, top: 0.08 })
    h.add({ cell: 0.0145, soft: 0.02, rough: 0.6, skin: 1, color: skin, shapes: LR.map((i) => limb(`shin${i ? 'R' : 'L'}`, [J.ank[i][0], J.ank[i][1] + 0.16, 0.008], [J.ank[i][0], J.ank[i][1] - 0.01, 0.002], 0.047, 0.032, 0.02)) })
    h.shoes({ color: coral, sole: white, fat: 0.94, high: 0.0, lace: white })
    const f = h.top({ color: white, chest: [0.137, 0.123, 0.099], belly: [0.127, 0.13, 0.1], hem: -0.06, hemWide: 0.022, sleeve: 0.8, arm: [0.056, 0.056, 0.06], shoulder: 0.052, collar: 0.066 })
    h.hands({ skin, bare: 0.5 })
    h.strap(f, Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * PI * 2; return [sin(a), J.belly[1] + 0.0, cos(a)] }), 0.021, { color: sun, rough: 0.7 }, h.belt)
    for (const x of [0.045, 0.07]) h.ribbon({ anchor: 'belly', points: [0, 1, 2, 3].map((k) => [x + k * 0.012, J.belly[1] - k * 0.07, -0.108 - k * 0.004]), wide: [0.03, 0.036], face: [0, 0, -1], color: sun, back: '#e0a92c', wind: 0.5, stiff: 0.02, legs: 1 })
    // hair: a fringe, a bun with a stick
    h.cap({ cell: 0.0125, color: hair, rough: 0.52, weave: 7, shapes: [egg('head', K(0, 0.025, 0.01), [0.176, 0.173, 0.177], 0.03), egg('head', K(0, -0.03, 0.04), [0.158, 0.078, 0.136], 0.03), combed(K, [0, 0.185, 0.06], around(15, 2.3, (a) => (abs(a) < 1.2 ? -0.085 : -0.06 + (abs(a) - 1.2) * 0.08))),
      Array.from({ length: 6 }, (_, i) => { const u = (i - 2.4) / 3, d = 0.012 * sin(i * 2.1); return lock(K, [[u * 0.05, 0.19, -0.05], [u * 0.105, 0.148, -0.13 + abs(u) * 0.02], [u * 0.128, 0.09, -0.165 + abs(u) * 0.035], [u * 0.135, 0.05 + d, -0.166 + abs(u) * 0.045]], [0.03, 0.03, 0.023, 0.007], 0.007) }),
      LR.map((i) => lock(K, [[o(i) * 0.135, 0.11, -0.09], [o(i) * 0.168, 0.02, -0.085], [o(i) * 0.168, -0.07, -0.085], [o(i) * 0.158, -0.125, -0.09]], [0.026, 0.024, 0.017, 0.005], 0.008)), ball('head', K(0, 0.205, 0.07), 0.078, 0.02), ring('head', K(0, 0.215, 0.07), 0.056, 0.03, 0.012, [0.5, 0.3, 0])], cuts: [egg(0, K(0, -0.05, -0.17), [0.142, 0.115, 0.13], 0.012)] })
    h.cap({ cell: 0.0095, color: coral, rough: 0.4, shapes: [limb('head', K(-0.12, 0.245, 0.05), K(0.12, 0.185, 0.095), 0.0085), ball('head', K(-0.125, 0.246, 0.049), 0.017)] })
    // the kite
    h.kite({ bone: h.loose('chest', [0, J.chest[1] - 0.05, back(h, f, J.chest[1])[2] + 0.03], { fly: [2.3, 0.35], spin: [0.9, 1.6, 0.7], thin: 0.2, flat: [0, 0, 1] }), z: back(h, f, J.chest[1])[2] + 0.03, coral, sun, white })
    h.sling(f, { from: 1, color: teal, width: 0.011, out: 0.1, slack: 0.005 })
    h.sling(f, { from: -1, color: teal, width: 0.011, out: 0.1, slack: 0.005 })
  },
}

/** Models one of them: numbers for the graphics card, see finish() in build.js. */
export default function model(id) {
  const h = makeBuilder(FOLK[id].body)
  DRESS[id](h)
  return h.finish()
}
