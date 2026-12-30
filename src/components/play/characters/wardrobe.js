// Hats, bags, and the hair that shows when somebody takes off the hat they came
// with. Modelled like the people themselves, with the parts of the runners'
// builder, and fitted to each of them. No three.js here: it runs beside the page
// (sewing.worker.js).
//
// What takes the colour of the shoes is modelled in plain white.
import makeBuilder, { ball, block, egg, limb, onto, rgb, side, tin } from '../../arcade/runner/build'
import { FOLK } from '../../arcade/runner/folk'
import { PEOPLE } from '../shared/look.js'

const { abs, cos, max, min, PI, sin, sqrt } = Math
const TINT = '#ffffff'
const LR = [-1, 1]
const row = (n, make) => Array.from({ length: n }, (_, i) => make(i, n > 1 ? i / (n - 1) : 0))

// ── hair ────────────────────────────────────────────────────────────
const MID = [0, 0.022, 0.008], SKULL = [0.173, 0.171, 0.176]
const onHead = (v, out = 1) => { const l = Math.hypot(...v) || 1; return v.map((x, i) => MID[i] + (x / l) * SKULL[i] * out) }
const strand = (h, way, r) => way.slice(1).map((q, i) => limb('head', h.skull(...way[i]), h.skull(...q), r[i], r[i + 1], i ? 0.004 : 0.01))
/** From spots at the hairline over the head to one place. A spot: [angle from the nape, height]. */
const swept = (h, to, from, [thin, thick]) => from.map(([a, y], i) => {
  const e = (y - MID[1]) / SKULL[1], c = sqrt(max(0, 1 - e * e)), A = [sin(a) * c, e, cos(a) * c], Z = to.map((x, k) => (x - MID[k]) / SKULL[k])
  const way = row(6, (_, t) => onHead(A.map((x, k) => x + (Z[k] - x) * t), 1.05 + 0.012 * sin(i * 2.4 + t * 3)))
  return strand(h, way, [thin * 0.6, thin, thick, thick, thick, thick * 0.8])
})
const FACE = (h, down = 0) => egg(0, h.skull(0, -0.055 - down, -0.17), [0.146, 0.16, 0.138], 0.018)
const NECK = (h) => side([0, -1, -0.38], h.skull(0, -0.062, 0))
const scalp = (h, out = 0) => egg('head', h.skull(0, 0.024, 0.01), [0.176 + out, 0.172 + out, 0.178 + out], 0.03)
const brow = (a) => (abs(a) > 1.9 ? 0.075 - (abs(a) - 1.9) * 0.02 : abs(a) > 1.2 ? 0.02 + (abs(a) - 1.2) * 0.08 : -0.06)

const HAIR = {
  marta(h, color) {
    h.cap({ cell: 0.013, color, rough: 0.6, weave: 7, shapes: [scalp(h, 0.013), swept(h, [0, -0.085, 0.165], row(19, (_, t) => { const a = (t - 0.5) * 5.9; return [a, brow(a)] }), [0.024, 0.028])], cuts: [FACE(h, 0.018), NECK(h)] })
  },
  hedda(h, color) {
    const half = (o) => row(10, (_, t) => [o * (0.35 + t * 2.7), brow(0.35 + t * 2.7)])
    h.cap({ cell: 0.013, color, rough: 0.6, weave: 7, shapes: [scalp(h, 0.013), LR.map((o) => swept(h, [o * 0.03, -0.055, 0.17], half(o), [0.024, 0.026]))], cuts: [FACE(h, 0.018), NECK(h), limb(0, h.skull(0, 0.205, -0.13), h.skull(0, 0.215, 0.06), 0.012, 0.01)] })
  },
  teo(h, color) {
    const tufts = []
    for (let i = 0; i < 86; i++) {
      const y = 1 - ((i + 0.5) / 86) * 1.45, a = i * 2.39996, s = sqrt(1 - y * y), v = [cos(a) * s, y, sin(a) * s]
      if (v[2] < -0.45 && y < 0.5) continue
      const p = onHead(v, 1.0), q = onHead([v[0] + 0.2 * sin(i), v[1] + 0.1, v[2] - 0.22], 1.1)
      tufts.push(limb('head', h.skull(...p), h.skull(...q), 0.03, 0.013, 0.012))
    }
    h.cap({ cell: 0.0125, color, rough: 0.8, weave: 7, shapes: [scalp(h), tufts], cuts: [FACE(h), NECK(h)] })
  },
  bruno(h, color) {
    h.cap({
      cell: 0.0125, color, rough: 0.8, weave: 7, cuts: [egg(0, h.skull(0, -0.05, -0.17), [0.15, 0.165, 0.14], 0.018), NECK(h)],
      shapes: [scalp(h, 0.012), row(11, (i, t) => {
        const u = (t - 0.5) * 2.5, wild = 0.02 * sin(i * 2.3)
        return strand(h, [[0.09, -0.75], [0.6, -0.8], [0.95, -0.2], [0.7, 0.6], [0.15, 1]].map(([y, z], k) => onHead([sin(u) * (0.75 - 0.1 * k) + wild, y * cos(u * 0.55) + 0.1, z], [1.0, 1.1, 1.12, 1.07, 1][k] + (k === 1 ? wild : 0))), [0.02, 0.036, 0.04, 0.034, 0.018])
      })],
    })
  },
  // where the headphones were
  noor(h, color) {
    h.cap({ cell: 0.0165, color, rough: 0.85, shapes: [LR.map((o) => [[0.225, 0.0, 0.03, 0.07], [0.235, 0.06, 0.0, 0.055], [0.225, -0.05, 0.06, 0.055], [0.2, 0.0, -0.03, 0.04]].map(([x, y, z, r]) => ball('head', h.skull(o * x, y, z), r, 0.012)))] })
  },
}

// ── hats ────────────────────────────────────────────────────────────
// Half a circle of [radius, height] from the rim to the top.
const dome = (r, y, up, n = 9) => row(n, (_, t) => [max(0.002, cos(t * PI / 2) * r), y + sin(t * PI / 2) * up])
const COVER = { squash: 1.05, tilt: -0.2 } // lower at the back
const lathe = (h, profile, look) => h.lathe('head', h.J.skull, profile, { grow: h.J.big, cols: 40, ...look })
// A spot in the hat's own tilted space.
const tilted = (h, x, y, z, tilt = COVER.tilt) => h.skullAt(x, y * cos(tilt) + z * sin(tilt), z * cos(tilt) - y * sin(tilt))
const pompom = (h, at, r, color) => h.add({ cell: 0.011, soft: 0.02, color, rough: 1, shapes: row(26, (i) => { const y = 1 - ((i + 0.5) / 26) * 2, a = i * 2.39996, s = sqrt(1 - y * y); return ball('head', [at[0] + cos(a) * s * r * 0.62, at[1] + y * r * 0.62, at[2] + sin(a) * s * r * 0.62], r * (0.46 + 0.08 * (i % 3)), 0.006) }) })
const flower = (h, at, n, size, color, back, turn) => {
  const w = abs(n[1]) > 0.9 ? [1, 0, 0] : (() => { const l = Math.hypot(n[2], n[0]); return [n[2] / l, 0, -n[0] / l] })()
  const u = [n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]]
  const lift = (k) => at.map((x, i) => x + n[i] * k)
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * PI * 2, d = w.map((x, k) => (x * cos(a) + u[k] * sin(a)) * 0.92 + n[k] * 0.38)
    h.blade(lift(0.006), d, n.map((x, k) => x * 0.92 - (w[k] * cos(a) + u[k] * sin(a)) * 0.38), size, size * 0.42, 'head', color, back)
  }
  return ball('head', lift(0.012), size * 0.24, 0.004)
}

const HATS = {
  beanie(h) {
    lathe(h, [[0.186, 0.036], [0.206, 0.028], [0.216, 0.036], [0.219, 0.062], [0.216, 0.09], [0.206, 0.1]], { ...COVER, color: TINT, weave: 3, rough: 0.95 })
    lathe(h, [[0.203, 0.09], ...dome(0.204, 0.1, 0.142).slice(1)], { ...COVER, color: '#f4ead6', weave: 3, rough: 0.95 })
    pompom(h, tilted(h, 0, 0.262, 0), 0.056, TINT)
  },
  cap(h) {
    lathe(h, [[0.188, 0.05], [0.2, 0.046], [0.203, 0.056], [0.203, 0.085], ...dome(0.201, 0.1, 0.128).slice(1)], { ...COVER, tilt: -0.16, color: TINT, rough: 0.8 })
    for (const up of [1, -1]) h.net(7, 18, (u, v) => {
      const a = (u - 0.5) * 2.3, e = abs(u - 0.5) * 2, r = 0.198 + v * 0.125 * (1 - e ** 3.2), y = 0.066 - 0.045 * e * e * v - 0.02 * v + up * 0.0035
      const p = tilted(h, sin(a) * r, y, -cos(a) * r * 1.05, -0.02)
      return [...p, sin(a) * 0.35 * v, up, -cos(a) * 0.1]
    }, 'head', { color: up > 0 ? '#2a2c38' : '#454a5c', rough: 0.75 })
    h.add({ cell: 0.009, color: '#2a2c38', rough: 0.6, shapes: [egg('head', tilted(h, 0, 0.23, 0, -0.16), [0.016, 0.009, 0.016], 0.004)] })
    const badge = [0, 0.125, -0.2]
    h.add({ cell: 0.0085, color: '#fff3d6', rough: 0.55, shapes: [tin('head', tilted(h, ...badge, -0.05), 0.036, 0.007, 0.004, 0.004, [PI / 2 + 0.42, 0, 0])] })
  },
  topper(h) {
    const look = { ...COVER, tilt: -0.12, rough: 0.42, color: '#262533' }, curl = (r, a) => (r > 0.21 ? 0.035 * sin(a) ** 2 * ((r - 0.21) / 0.09) : 0)
    lathe(h, [[0.19, 0.068], [0.25, 0.06], [0.292, 0.062], [0.301, 0.07], [0.29, 0.077], [0.245, 0.074], [0.2, 0.082]], { ...look, bend: curl })
    lathe(h, [[0.202, 0.078], [0.203, 0.088], [0.2, 0.128], [0.193, 0.134]], { ...look, color: TINT, rough: 0.5 })
    lathe(h, [[0.194, 0.12], [0.19, 0.18], [0.193, 0.25], [0.208, 0.318], [0.21, 0.33], [0.202, 0.336], [0.12, 0.332], [0.002, 0.33]], look)
    h.add({ cell: 0.009, color: '#f6cf6d', rough: 0.3, shapes: [ball('head', tilted(h, 0.198, 0.112, -0.02, -0.12), 0.015, 0.004)] })
    const root = tilted(h, 0.196, 0.11, 0, -0.12), up = [0.32, 0.86, 0.4]
    h.blade(root, up, [0.75, -0.42, 0.3], 0.2, 0.03, 'head', '#f6b23c', '#f43f5e')
  },
  crown(h, { ring: r, tall }) {
    const n = 7, w = max(0.15, r + 0.006), y = tall - 0.075, gold = '#f2c14e'
    const spike = (u) => { const t = abs(((u * n) % 1) - 0.5) * 2; return 0.035 + 0.075 * (1 - t) ** 1.15 }
    for (const o of [1, -1]) h.net(3, n * 8, (u, v) => {
      const a = u * PI * 2, rr = w + (o > 0 ? 0.007 : 0) + v * 0.022
      return [...tilted(h, sin(a) * rr, y + v * spike(u), cos(a) * rr * 1.04, -0.1), sin(a) * o, 0.15, cos(a) * o]
    }, 'head', { color: o > 0 ? gold : '#c08a2a', rough: 0.24 })
    h.tube(row(49, (_, t) => { const a = t * PI * 2; return [...tilted(h, sin(a) * (w + 0.004), y, cos(a) * (w + 0.004) * 1.04, -0.1), 0.0115] }), 'head', { color: gold, rough: 0.24 })
    const at = (i, up, out) => { const a = ((i + 0.5) / n) * PI * 2 + PI; return tilted(h, sin(a) * (w + out), y + up, cos(a) * (w + out) * 1.04, -0.1) }
    h.add({ cell: 0.0085, color: gold, rough: 0.2, shapes: row(n, (i) => ball('head', at(i, 0.118, 0.024), 0.0145, 0.004)) })
    h.add({ cell: 0.0075, color: TINT, rough: 0.12, shapes: row(n, (i) => ball('head', at(i, 0.036, 0.012), 0.0125, 0.003)) })
  },
  party(h, { tall }) {
    const lean = 0.16, y = tall - 0.03, n = 14
    const spot = (r, up, a) => { const x = sin(a) * r + 0.035, p = up; return h.skullAt(x * cos(lean) + p * sin(lean), y + p * cos(lean) - x * sin(lean), cos(a) * r + 0.0 - p * 0.05) }
    h.net(n, 28, (u, v) => { const a = u * PI * 2; return [...spot(0.1 * (1 - v) + 0.003, v * 0.255, a), sin(a), 0.35, cos(a)] }, 'head', {
      rough: 0.5,
      color: (u, v) => { const k = (v * 5 + u) % 1; return k < 0.5 ? rgb(TINT) : k < 0.56 || k > 0.94 ? rgb('#fff3d6') : rgb('#f6b23c') },
    })
    h.tube(row(33, (_, t) => [...spot(0.102, 0.004, t * PI * 2), 0.009]), 'head', { color: '#fff3d6', rough: 0.95 })
    pompom(h, spot(0, 0.265, 0), 0.034, '#fff3d6')
  },
  wizard(h) {
    const night = '#41327e', tilt = -0.12
    lathe(h, [[0.186, 0.072], [0.26, 0.055], [0.335, 0.026], [0.349, 0.026], [0.345, 0.036], [0.27, 0.074], [0.204, 0.1]], { ...COVER, tilt, color: night, rough: 0.8, cols: 48, bend: (r, a) => (r > 0.2 ? 0.02 * sin(a * 2 + 0.6) * ((r - 0.2) / 0.14) : 0) })
    lathe(h, [[0.206, 0.088], [0.208, 0.096], [0.2, 0.13], [0.194, 0.134]], { ...COVER, tilt, color: TINT, rough: 0.6 })
    // the cone bends back, its tip hangs and sways
    const way = [[0, 0.1, 0.0, 0.198], [0, 0.17, 0.004, 0.172], [0.004, 0.24, 0.014, 0.138], [0.012, 0.31, 0.034, 0.106], [0.024, 0.37, 0.07, 0.08], [0.04, 0.405, 0.122, 0.058], [0.055, 0.405, 0.18, 0.038], [0.066, 0.375, 0.23, 0.02]]
    const pts = way.map(([x, y, z, r]) => [...tilted(h, x, y, z, tilt), r * h.J.big])
    const tip = h.string('head', pts.slice(4).map((p) => p.slice(0, 3)), { stiff: 0.09, wind: 0.5, weight: 0.5, thick: 0 })
    h.tube(pts, (r) => (r < 4 ? 'head' : tip[min(tip.length - 1, r - 4)]), { color: night, rough: 0.8, sides: 26 })
    h.add({ cell: 0.011, color: '#ffd76a', rough: 0.4, glow: 0.35, shapes: [ball(tip[tip.length - 1], pts[7].slice(0, 3), 0.021, 0.004)] })
    // stars that lie on the cloth
    for (const [a, k, s] of [[PI + 0.35, 1.5, 0.03], [PI - 0.7, 1.1, 0.02], [PI - 0.15, 2.7, 0.02], [0.6, 1.6, 0.03], [-0.9, 1.3, 0.024], [1.9, 1.8, 0.022]]) {
      const i = Math.floor(k), f = k - i, c = [0, 1, 2, 3].map((j) => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * f), n = [sin(a), 0.42, cos(a)], w = [cos(a), 0, -sin(a)]
      h.net(1, 10, (u, v, r, q) => { const b = u * PI * 2, R = v * s * (q % 2 ? 0.45 : 1); return [c[0] + n[0] * (c[3] + 0.004) + w[0] * sin(b) * R, c[1] + cos(b) * R, c[2] + n[2] * (c[3] + 0.004) + w[2] * sin(b) * R + 0.0, ...n] }, 'head', { color: '#ffd76a', rough: 0.4, glow: 0.35 })
    }
  },
  ears(h, { ring: r, tall }) {
    const w = max(0.18, r + 0.004), band = (a) => h.skullAt(sin(a) * w, 0.02 + cos(a) * (tall - 0.012), 0.0)
    h.tube(row(25, (_, t) => [...band((t - 0.5) * 3.0), 0.0105]), 'head', { color: '#2a2733', rough: 0.4 })
    for (const o of LR) {
      const c = band(o * 0.62), up = [o * 0.34, 0.94, 0], out = [0.94, -o * 0.34, 0], high = 0.125, wide = 0.062
      for (const [front, grow, color, z] of [[-1, 1, TINT, 0], [1, 1, TINT, 0], [-1, 0.66, '#f7a3b6', -0.0075]]) h.net(6, 8, (u, v) => {
        const e = (u - 0.5) * 2, half = wide * grow * (1 - v ** 1.5), deep = (front < 0 ? 0.012 : 0.03) * (1 - e * e) * (1 - v)
        const t = v * high * grow + (grow < 1 ? 0.014 : 0), p = [0, 1, 2].map((k) => c[k] + up[k] * t + out[k] * e * half)
        return [p[0], p[1], p[2] + (front < 0 ? (z ? z + 0.006 * (1 - e * e) : deep * 0.4 - 0.004) : deep), e * 0.5 * -front * 0 + out[0] * e * 0.4, 0.2, front]
      }, 'head', { color, rough: 0.9 })
    }
  },
  wreath(h, { ring: r, tall }) {
    const w = max(0.165, r + 0.002), n = 13, y = tall - 0.085
    const at = (t, out = 0, up = 0) => { const a = t * PI * 2; return tilted(h, sin(a) * (w + out), y + up, cos(a) * (w + out) * 1.03, -0.16) }
    h.tube(row(41, (_, t) => [...at(t), 0.009]), 'head', { color: '#4f7a35', weave: 5, rough: 0.8 })
    const tones = [['#ff8fb0', '#e8608b'], ['#fff1dc', '#f0d9b8'], ['#ffc94d', '#ef9f2c'], ['#b89bee', '#8d6fd6']]
    const hearts = []
    row(n, (i) => {
      const t = i / n, a = t * PI * 2, big = 0.05 + 0.014 * ((i * 0.618) % 1), up = 0.012 * sin(i * 2.4)
      const s = [sin(a) * 0.88, 0.46, cos(a) * 0.88]
      hearts.push(flower(h, at(t, 0.012, up), s, big, ...tones[(i * 3) % 4], i))
      for (const o of LR) h.blade(at(t + 0.04 * o, 0.004, o * 0.018), [cos(a) * o * 0.8 + sin(a) * 0.4, o * 0.45, -sin(a) * o * 0.8 + cos(a) * 0.4], s, 0.062, 0.018, 'head', '#6aa845', '#3f7a35')
    })
    h.add({ cell: 0.0075, color: '#f6b23c', rough: 0.9, shapes: hearts })
  },
}

// ── bags ────────────────────────────────────────────────────────────
// How thick each of them is with what they wear, so that straps lie on it.
const TRUNK = {
  ines: { chest: [0.143, 0.125, 0.1], belly: [0.12, 0.13, 0.098] },
  anton: { chest: [0.132, 0.137, 0.099], belly: [0.111, 0.13, 0.093], shoulder: 0.053 },
  marta: { chest: [0.183, 0.142, 0.133], belly: [0.163, 0.14, 0.138], front: 0.012, shoulder: 0.081 },
  noor: { chest: [0.153, 0.125, 0.113], belly: [0.142, 0.08, 0.112], shoulder: 0.058 },
  teo: { chest: [0.166, 0.13, 0.13], belly: [0.182, 0.155, 0.158], front: 0.045, shoulder: 0.06 },
  hedda: { chest: [0.153, 0.131, 0.115], belly: [0.139, 0.13, 0.117], hem: -0.02, hemWide: 0.012, shoulder: 0.072 },
  kwame: { chest: [0.158, 0.137, 0.112], belly: [0.132, 0.13, 0.106], shoulder: 0.061 },
  ayla: { chest: [0.143, 0.128, 0.103], belly: [0.119, 0.13, 0.096], shoulder: 0.048 },
  bruno: { chest: [0.177, 0.145, 0.133], belly: [0.172, 0.155, 0.148], front: 0.03, shoulder: 0.066 },
  lin: { chest: [0.137, 0.123, 0.099], belly: [0.127, 0.13, 0.1], shoulder: 0.052 },
}
const trunkOf = (who) => makeBuilder(FOLK[who].body).top({ ...TRUNK[who], sleeve: 0, cell: 0.07, color: TINT })
const backAt = (f, y) => onto(f, 0, y, 0.5, 0, 0, -1)[2]

// Two straps over the shoulders. Closer together than the runners' own, so that they stay on narrow ones.
const straps = (h, f, color, width) => {
  const { chest } = h.J, [half] = TRUNK[h.who].chest, x = min(0.112, half * 0.78)
  for (const o of LR) h.band(row(25, (_, t) => {
    const a = t * PI * 1.1 - 0.05 * PI, y = sin(a), z = cos(a)
    return onto(f, o * (x - 0.012 * y), chest[1] - 0.05 + y * 0.4, z * 0.4, 0, -y, -z)
  }), width, { color, rough: 0.6 }, h.belt, 0.006)
}

const BAGS = {
  rucksack(h, f) {
    const y = h.J.chest[1] - 0.02, z = backAt(f, y) + 0.062, dark = '#2b2e3b'
    h.add({ cell: 0.016, color: TINT, rough: 0.82, shapes: [block('chest', [0, y - 0.01, z], [0.115, 0.135, 0.06], 0.05, 0.02), egg('chest', [0, y + 0.1, z], [0.11, 0.06, 0.06], 0.03)] })
    h.add({ cell: 0.013, color: TINT, rough: 0.82, shapes: [block('chest', [0, y - 0.065, z + 0.06], [0.082, 0.055, 0.026], 0.024, 0.01)] })
    h.add({ cell: 0.0125, color: dark, rough: 0.6, shapes: [block('chest', [0, y + 0.075, z + 0.022], [0.104, 0.052, 0.056], 0.034, 0.01)] })
    h.add({ cell: 0.0095, color: '#f6cf6d', rough: 0.3, shapes: LR.map((o) => block('chest', [o * 0.045, y + 0.022, z + 0.074], [0.011, 0.016, 0.006], 0.004)) })
    h.tube(row(9, (_, t) => [0.035 * cos(PI * (1 - t)), y + 0.15 + 0.03 * sin(PI * t), z - 0.02, 0.008]), 'chest', { color: dark, rough: 0.6 })
    h.tube([-1, -0.4, 0.4, 1].map((x) => [x * 0.06, y - 0.03, z + 0.0885 - 0.004 * x * x, 0.004]), 'chest', { color: dark, sides: 5 })
    straps(h, f, dark, 0.017)
  },
  guitar(h, f) {
    const { J } = h, c = J.chest[1] - 0.02, z = backAt(f, c) + 0.055, a = -0.42
    const V = (x, y, out = 0) => [x * cos(a) - y * sin(a) - 0.015, c + x * sin(a) + y * cos(a), z + out], turn = [0, 0, a]
    const wood = '#b8652a', face = '#eab56c', dark = '#33201a'
    const body = (grow, k) => [egg('chest', V(0, -0.1), [0.112 + grow, 0.1 + grow, 0.07], k, turn), egg('chest', V(0, 0.03), [0.083 + grow, 0.078 + grow, 0.07], 0.03, turn)]
    h.add({ cell: 0.0145, color: wood, rough: 0.32, shapes: body(0, 0.02), cuts: [side([0, 0, 1], [0, 0, z + 0.03]), side([0, 0, -1], [0, 0, z - 0.03])] })
    h.add({ cell: 0.0125, color: face, rough: 0.3, shapes: body(-0.006, 0.02), cuts: [side([0, 0, 1], [0, 0, z + 0.036]), side([0, 0, -1], [0, 0, z + 0.022])] })
    h.add({ cell: 0.009, color: dark, rough: 0.7, shapes: [tin('chest', V(0, -0.005, 0.036), 0.03, 0.004, 0.003, 0.003, [PI / 2, 0, 0])] })
    h.add({ cell: 0.009, color: dark, rough: 0.5, shapes: [block('chest', V(0, 0.2, 0.034), [0.017, 0.13, 0.011], 0.008, 0.006, turn), block('chest', V(0, -0.115, 0.04), [0.042, 0.009, 0.007], 0.004, 0.004, turn), block('chest', V(0, 0.36, 0.03), [0.026, 0.045, 0.011], 0.009, 0.01, turn)] })
    h.add({ cell: 0.0075, color: '#f2e3c4', rough: 0.3, shapes: LR.map((o) => row(3, (i) => ball('chest', V(o * 0.034, 0.335 + i * 0.024, 0.03), 0.0075, 0.002))) })
    for (const x of [-0.0095, 0, 0.0095]) h.tube([[...V(x, -0.115, 0.05), 0.0014], [...V(x * 0.8, 0.33, 0.049), 0.0014]], 'chest', { color: '#fff6e0', rough: 0.2, sides: 4 })
    h.sling(f, { from: 1, color: TINT, width: 0.018, slack: 0.004 })
  },
  wings(h, f) {
    const y = h.J.chest[1] + 0.03, z = backAt(f, y) + 0.012
    for (const o of LR) {
      const arm = [[0.02, 0], [0.1, 0.085], [0.2, 0.125], [0.3, 0.115]].map(([x, up], k) => [o * x, y + up, z + 0.02 + k * 0.022])
      const ids = h.string('chest', arm, { stiff: 0.16, wind: 0.25, weight: 0.12, thick: 0, lively: 1.6 })
      const on = (t) => { const s = min(2.999, t * 3), i = Math.floor(s), k = s - i; return { p: [0, 1, 2].map((j) => arm[i][j] + (arm[i + 1][j] - arm[i][j]) * k), id: ids[i] } }
      // three rows of feathers, the long ones behind
      for (const [many, long, wide, deep, tone] of [[10, 0.27, 0.034, 0.0, TINT], [9, 0.18, 0.032, 0.009, '#fff3dc'], [8, 0.1, 0.03, 0.018, '#fffaf0']]) row(many, (i, t) => {
        const { p, id } = on(0.06 + t * 0.94), fan = -1.35 + t * 1.3 // from down to outwards
        const d = [o * cos(fan) * 0.98, sin(fan) * 0.98, 0.16], l = Math.hypot(...d)
        h.blade([p[0], p[1], p[2] + deep], d.map((x) => x / l), [0, 0.12, 0.99], long * (0.72 + 0.4 * sin(PI * (0.15 + t * 0.7))), wide, id, tone, '#efe4d2')
      })
      h.tube(arm.map((p, k) => [p[0], p[1], p[2] + 0.016, 0.019 - k * 0.0032]), (r) => ids[min(2, r)], { color: '#fffaf0', rough: 0.9 })
    }
    straps(h, f, '#fff3dc', 0.012)
  },
  rocket(h, f) {
    const y = h.J.chest[1] - 0.02, z = backAt(f, y) + 0.062, steel = '#c9d2de'
    for (const o of LR) {
      const c = [o * 0.066, y, z]
      h.lathe('chest', c, [[0.002, -0.128], [0.05, -0.125], [0.058, -0.115], [0.06, -0.08], [0.06, 0.07], [0.058, 0.08]], { color: steel, rough: 0.22, cols: 24 })
      h.lathe('chest', c, [[0.0625, 0.05], [0.0635, 0.056], [0.0635, 0.084], [0.06, 0.092], [0.046, 0.13], [0.026, 0.162], [0.002, 0.18]], { color: TINT, rough: 0.35, cols: 24 })
      h.lathe('chest', c, [[0.0625, -0.07], [0.0635, -0.066], [0.0635, -0.04], [0.0625, -0.036]], { color: TINT, rough: 0.35, cols: 24 })
      h.lathe('chest', c, [[0.026, -0.12], [0.03, -0.135], [0.046, -0.172], [0.042, -0.174], [0.02, -0.14]], { color: '#4a4f5e', rough: 0.35, cols: 20 })
      h.add({ cell: 0.0095, color: '#ffb03a', rough: 0.4, glow: 1.6, ao: false, shapes: [egg('chest', [c[0], c[1] - 0.15, c[2]], [0.024, 0.014, 0.024], 0.004)] })
      for (const t of [0.5, 2.6]) h.net(3, 2, (u, v) => { // fins
        const a = t * o, r = 0.056 + v * 0.05, up = -0.125 + u * (0.09 - v * 0.035) - v * 0.02
        return [c[0] + sin(a) * r, c[1] + up, c[2] + cos(a) * r, cos(a), 0, -sin(a)]
      }, 'chest', { color: TINT, rough: 0.35 })
    }
    h.add({ cell: 0.012, color: '#4a4f5e', rough: 0.45, shapes: [block('chest', [0, y + 0.02, z - 0.012], [0.055, 0.012, 0.016], 0.006), block('chest', [0, y - 0.06, z - 0.012], [0.055, 0.012, 0.016], 0.006)] })
    h.add({ cell: 0.0085, color: '#fff3d6', rough: 0.4, shapes: [tin('chest', [0, y + 0.02, z + 0.026], 0.022, 0.01, 0.004, 0.004, [PI / 2, 0, 0])] })
    h.tube([[0, y + 0.022, z + 0.038, 0.0022], [0.011, y + 0.03, z + 0.038, 0.0016]], 'chest', { color: '#c8382f', sides: 5 })
    straps(h, f, '#4a4f5e', 0.017)
  },
}

/**
 * One piece for one person: numbers for the graphics card, as finish() in the
 * runners' build.js gives them. fit: { ring, tall }, how far the hair reaches.
 */
export default function sew({ who, kind, id, fit }) {
  const h = Object.assign(makeBuilder(FOLK[who].body), { who })
  if (kind === 'hair') HAIR[who](h, PEOPLE[who].hair)
  else if (kind === 'hat') HATS[id](h, fit)
  else BAGS[id](h, trunkOf(who))
  return h.finish()
}
export const hasHair = (who) => who in HAIR
