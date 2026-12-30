// Who comes up the road: five beetles, drawn once for each direction and step.
//
//   drawBug(g, kind, r, a, p)   r the size the rules count with, a where it
//                               looks, p 0..1 how far it is in its step

import { across, deep, egg, oval, overEgg, onEgg, shape, spot } from './solid.js'

const ring = (from, to, n, at) => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n))

const legs = (g, a, r, p, { roots, reach, high, thick, color }) => {
  g.lineCap = g.lineJoin = 'round'
  roots.forEach((f, i) => {
    for (const side of [-1, 1]) {
      const turn = (p + ((i + (side > 0 ? 1 : 0)) % 2) / 2) * Math.PI * 2
      const lift = Math.max(0, Math.cos(turn)) * 0.22 * r, fore = Math.sin(turn) * 0.3 * r, lean = (i / (roots.length - 1) - 0.5) * -0.68 * r
      const hip = spot(a, f * r, side * 0.42 * r, 0.42 * r), knee = spot(a, f * r + lean * 0.7 + fore * 0.4, side * reach * 0.72 * r, high * r + lift), foot = spot(a, f * r + lean * 1.5 + fore, side * reach * r, lift)
      for (const [w, c] of [[thick + 1, 'rgba(12,8,10,0.55)'], [thick, color]]) {
        g.strokeStyle = c; g.lineWidth = w
        g.beginPath(); g.moveTo(...hip); g.lineTo(...knee); g.lineTo(...foot); g.stroke()
      }
    }
  })
}
const feelers = (g, a, r, from, long, color, w = 1) => {
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'
  for (const side of [-1, 1]) {
    const p = spot(a, from * r, side * 0.14 * r, 0.6 * r), q = spot(a, (from + long * 0.6) * r, side * 0.42 * r, 1.15 * r), e = spot(a, (from + long) * r, side * 0.72 * r, 0.75 * r)
    g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...q, ...e); g.stroke()
  }
}
const eyes = (g, a, place, radii, color) => {
  for (const side of [-1, 1]) {
    const at = onEgg(a, place, radii, [0.55, side * 0.7, 0.46])
    if (!at) continue
    oval(g, at[0], at[1], radii[2] * 0.42, radii[2] * 0.42, '#0c070a')
    oval(g, at[0], at[1], radii[2] * 0.3, radii[2] * 0.3, color)
    oval(g, at[0] - radii[2] * 0.1, at[1] - radii[2] * 0.12, radii[2] * 0.11, radii[2] * 0.11, '#fff')
  }
}
// The parts of a body from the far end to the near one.
const inOrder = (a, parts) => parts.sort((p, q) => deep(a, p[0], 0) - deep(a, q[0], 0)).forEach((p) => p[1]())

// Wing cases with their seam and a lighter edge where they meet the body.
const wings = (g, a, place, radii, skin, { gloss = 0.7, seam = 'rgba(20,4,8,0.6)', edge } = {}) => {
  egg(g, a, place, radii, skin, gloss)
  g.lineCap = 'round'
  if (edge) {
    g.strokeStyle = edge; g.lineWidth = 0.9
    for (const side of [-1, 1]) overEgg(g, a, place, radii, ring(-1.45, 1.45, 14, (t) => [Math.sin(t) * 0.94, side * Math.cos(t) * 0.94, 0.34]))
  }
  g.strokeStyle = seam; g.lineWidth = 1
  overEgg(g, a, place, radii, ring(-1.5, 1.15, 14, (t) => [Math.sin(t), 0, Math.cos(t)]))
}
const dots = (g, a, place, radii, list, color) => {
  for (const [f, s, size] of list) {
    const u = Math.sqrt(Math.max(0, 1 - f * f - s * s)), at = onEgg(a, place, radii, [f, s, u])
    if (at) oval(g, at[0], at[1], size * radii[1], size * radii[1] * 0.78, color)
  }
}

const KINDS = {
  grunt(g, r, a, p) {
    legs(g, a, r, p, { roots: [0.5, 0.05, -0.45], reach: 1.05, high: 0.66, thick: 1.5, color: '#5a2320' })
    const back = [[-0.2 * r, 0, 0.56 * r], [0.94 * r, 0.76 * r, 0.6 * r]]
    inOrder(a, [
      [-0.2, () => { wings(g, a, ...back, ['#ff9a7e', '#d23a36', '#5d0f1d'], { edge: 'rgba(255,190,150,0.5)' }); dots(g, a, ...back, [[0.3, 0.42, 0.19], [0.3, -0.42, 0.19], [-0.35, 0.46, 0.22], [-0.35, -0.46, 0.22]], 'rgba(48,6,16,0.72)') }],
      [0.62, () => egg(g, a, [0.62 * r, 0, 0.5 * r], [0.4 * r, 0.6 * r, 0.42 * r], ['#7a4a4e', '#3b1a22', '#17070d'], 0.5)],
      [1, () => { egg(g, a, [1 * r, 0, 0.42 * r], [0.26 * r, 0.33 * r, 0.25 * r], ['#6b3f42', '#2c1219', '#12050a'], 0.4); eyes(g, a, [1 * r, 0, 0.42 * r], [0.26 * r, 0.33 * r, 0.25 * r], '#ffd36b') }],
    ])
    feelers(g, a, r, 1.1, 0.55, '#2c1219')
  },
  runner(g, r, a, p) {
    legs(g, a, r, p, { roots: [0.55, 0.1, -0.4], reach: 1.55, high: 1.05, thick: 1.3, color: '#7a4a12' })
    const back = [[-0.35 * r, 0, 0.74 * r], [1.02 * r, 0.5 * r, 0.42 * r]]
    inOrder(a, [
      [-0.35, () => {
        wings(g, a, ...back, ['#fff0a6', '#f2ae22', '#8a4a06'], { gloss: 0.6, seam: 'rgba(70,30,4,0.7)' })
        g.strokeStyle = 'rgba(66,30,8,0.85)'; g.lineWidth = r * 0.2
        for (const f of [-0.5, 0, 0.48]) { const w = Math.sqrt(1 - f * f); overEgg(g, a, ...back, ring(-1.35, 1.35, 10, (t) => [f, Math.sin(t) * w, Math.cos(t) * w])) }
      }],
      [0.68, () => egg(g, a, [0.68 * r, 0, 0.72 * r], [0.36 * r, 0.36 * r, 0.32 * r], ['#ffd776', '#b86c10', '#4d2703'], 0.5)],
      [1.12, () => { egg(g, a, [1.12 * r, 0, 0.7 * r], [0.3 * r, 0.36 * r, 0.28 * r], ['#e79c33', '#7d430a', '#321703'], 0.4); eyes(g, a, [1.12 * r, 0, 0.7 * r], [0.3 * r, 0.36 * r, 0.28 * r], '#e8fbff') }],
    ])
    feelers(g, a, r, 1.2, 0.95, '#6b3a0b', 0.9)
  },
  tank(g, r, a, p) {
    legs(g, a, r, p, { roots: [0.75, 0.38, 0, -0.38, -0.75], reach: 0.9, high: 0.4, thick: 1.5, color: '#39424f' })
    const plates = [[-0.98, 0.42], [-0.7, 0.62], [-0.38, 0.76], [-0.04, 0.82], [0.3, 0.78], [0.62, 0.64]]
    const parts = plates.map(([f, w], i) => [f, () => {
      const place = [f * r, 0, 0.46 * r], radii = [0.34 * r, w * r, (0.34 + w * 0.36) * r]
      egg(g, a, place, radii, i % 2 ? ['#eef4fa', '#93a3b6', '#38434f'] : ['#dfe8f1', '#8495a9', '#323c48'], 0.35)
      g.strokeStyle = 'rgba(20,26,34,0.55)'; g.lineWidth = 0.9
      overEgg(g, a, place, radii, ring(-1.5, 1.5, 12, (t) => [-0.72, Math.sin(t) * 0.69, Math.cos(t) * 0.69]))
    }])
    parts.push([0.96, () => { egg(g, a, [0.96 * r, 0, 0.36 * r], [0.24 * r, 0.42 * r, 0.27 * r], ['#aebccb', '#5b6878', '#252d37'], 0.3); eyes(g, a, [0.96 * r, 0, 0.36 * r], [0.24 * r, 0.42 * r, 0.27 * r], '#ff7a5c') }])
    inOrder(a, parts)
    feelers(g, a, r, 1.02, 0.45, '#39424f', 1.2)
  },
  shielded(g, r, a, p) {
    legs(g, a, r, p, { roots: [0.5, 0.05, -0.45], reach: 1, high: 0.62, thick: 1.4, color: '#3c2a63' })
    const back = [[-0.18 * r, 0, 0.56 * r], [0.86 * r, 0.7 * r, 0.6 * r]]
    inOrder(a, [
      [-0.18, () => {
        wings(g, a, ...back, ['#b8fff0', '#7a4fd6', '#2a1160'], { gloss: 0.85, edge: 'rgba(150,255,230,0.6)' })
        g.strokeStyle = 'rgba(190,240,255,0.35)'; g.lineWidth = 0.8
        for (const side of [-1, 1]) overEgg(g, a, ...back, ring(-1.3, 1.1, 10, (t) => [Math.sin(t) * 0.9, side * 0.43, Math.cos(t) * 0.9]))
      }],
      [0.6, () => egg(g, a, [0.6 * r, 0, 0.5 * r], [0.38 * r, 0.56 * r, 0.42 * r], ['#a8f0ff', '#4a34a0', '#1b0c45'], 0.6)],
      [0.96, () => { egg(g, a, [0.96 * r, 0, 0.42 * r], [0.25 * r, 0.32 * r, 0.24 * r], ['#8a7be0', '#33206f', '#140833'], 0.4); eyes(g, a, [0.96 * r, 0, 0.42 * r], [0.25 * r, 0.32 * r, 0.24 * r], '#b9ffe9') }],
    ])
    feelers(g, a, r, 1.05, 0.5, '#2a1a55')
    // What it carries around itself: a drop of dew that swallows part of every hit.
    const [x, y] = spot(a, 0, 0, 0.62 * r), R = 1.42 * r
    const dew = g.createRadialGradient(x - R * 0.35, y - R * 0.45, R * 0.05, x, y, R)
    dew.addColorStop(0, 'rgba(255,255,255,0.42)'); dew.addColorStop(0.3, 'rgba(200,240,255,0.08)'); dew.addColorStop(0.78, 'rgba(180,200,255,0.10)'); dew.addColorStop(1, 'rgba(216,236,255,0.62)')
    oval(g, x, y, R, R * 0.9, dew)
    g.strokeStyle = 'rgba(240,250,255,0.75)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, R, R * 0.9, 0, 0, 7); g.stroke()
    oval(g, x - R * 0.42, y - R * 0.46, R * 0.2, R * 0.11, 'rgba(255,255,255,0.85)', -0.6)
    oval(g, x + R * 0.46, y + R * 0.42, R * 0.13, R * 0.06, 'rgba(255,255,255,0.5)', -0.6)
  },
  boss(g, r, a, p) {
    legs(g, a, r, p, { roots: [0.5, 0.02, -0.5], reach: 1.12, high: 0.66, thick: 3, color: '#3a1218' })
    const back = [[-0.28 * r, 0, 0.58 * r], [0.92 * r, 0.76 * r, 0.62 * r]], neck = [[0.52 * r, 0, 0.54 * r], [0.36 * r, 0.66 * r, 0.46 * r]], head = [[0.86 * r, 0, 0.46 * r], [0.27 * r, 0.48 * r, 0.32 * r]]
    const horns = () => {
      for (const side of [-1, 1]) {
        const at = (f, s, u = 0.5) => spot(a, f * r, side * s * r, u * r)
        const line = [at(0.98, 0.26), at(1.3, 0.72), at(1.72, 0.62), at(1.86, 0.2)]
        for (const [w, c] of [[r * 0.27, '#1a0508'], [r * 0.18, '#5e161c'], [r * 0.05, '#e07a58']]) {
          g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'
          g.beginPath(); g.moveTo(...line[0]); g.bezierCurveTo(...line[1], ...line[2], ...line[3]); g.stroke()
          g.beginPath(); g.moveTo(...at(1.42, 0.62)); g.lineTo(...at(1.5, 0.3)); g.stroke()
        }
      }
    }
    const fore = Math.sin(a) >= 0
    if (!fore) horns()
    inOrder(a, [
      [-0.28, () => {
        wings(g, a, ...back, ['#ff8a63', '#7a1420', '#1e0409'], { gloss: 0.75, seam: '#f3b54a', edge: '#e0a03c' })
        g.strokeStyle = 'rgba(255,150,70,0.55)'; g.lineWidth = 1
        for (const side of [-1, 1]) for (const s of [0.3, 0.6]) overEgg(g, a, ...back, ring(-1.15, 1, 10, (t) => [Math.sin(t) * 0.85, side * s, Math.cos(t) * Math.sqrt(1 - s * s)]))
      }],
      [0.52, () => { egg(g, a, ...neck, ['#c24a3c', '#4a0d16', '#170307'], 0.6); g.strokeStyle = '#e0a03c'; g.lineWidth = 1.3; overEgg(g, a, ...neck, ring(-1.5, 1.5, 12, (t) => [-0.6, Math.sin(t) * 0.8, Math.cos(t) * 0.8])) }],
      [0.86, () => { egg(g, a, ...head, ['#a13a34', '#3a0a12', '#140306'], 0.5); eyes(g, a, ...head, '#ffb03a') }],
    ])
    if (fore) horns()
  },
}

export const drawBug = (g, kind, r, a, p) => KINDS[kind](g, r, a, p)

// As the list of the next wave shows them: from the side and a little from the front.
export const bugPicture = (kind, r) => (g) => { g.translate(-r * 0.12, r * 0.42); KINDS[kind](g, r, 0.62, 0.1) }

// Caught by frost: a thin coat of ice.
export const freeze = (g, r) => {
  g.globalCompositeOperation = 'source-atop'
  g.fillStyle = across(g, -r, -r * 1.4, r, r, 'rgba(235,254,255,0.7)', 'rgba(120,214,245,0.42)', 'rgba(60,140,214,0.45)')
  g.fillRect(-r * 3, -r * 3, r * 6, r * 6)
  g.globalCompositeOperation = 'source-over'
  for (const [x, y, h, w] of [[-0.62, 0.2, 0.9, 0.2], [-0.1, 0.34, 0.6, 0.17], [0.5, 0.26, 0.8, 0.2]]) {
    shape(g, [[(x - w) * r, y * r], [x * r, (y - h) * r], [(x + w) * r, y * r]], 'rgba(214,250,255,0.86)')
    shape(g, [[x * r, y * r], [x * r, (y - h) * r], [(x + w) * r, y * r]], 'rgba(96,186,232,0.75)')
  }
}
