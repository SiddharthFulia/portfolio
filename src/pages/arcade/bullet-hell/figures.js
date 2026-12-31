// Everything folded from paper: the plane, its darts, and the five large
// figures. A figure is a list of facets, right half only; the left half is
// its mirror image. Facets on a hinge beat like wings.
import { bossAt } from './rules.js'

const TAU = Math.PI * 2
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
// light: -1 dark, 0 the paper itself, 1 white
const tone = (c, light) => { const to = light > 0 ? 255 : 14, q = Math.abs(light); return `rgb(${hex(c).map((v) => Math.round(v + (to - v) * q)).join(',')})` }
const tones = new Map()
const shade = (c, light) => { const q = Math.round(light * 24), key = c + q; let v = tones.get(key); if (!v) tones.set(key, v = tone(c, q / 24)); return v }

// [points, light, paper: 0 main 1 second 2 accent, hinge x or undefined]
const CRANE = [
  [[[4, -26], [16, -70], [0, -92], [0, -26]], -0.16, 0], [[[0, -92], [16, -70], [7, -56]], 0.3, 1],
  [[[8, -26], [44, -46], [58, -8], [12, 18]], 0.12, 0, 8], [[[44, -46], [92, -30], [58, -8]], -0.14, 0, 8], [[[92, -30], [100, -4], [58, -8]], 0.34, 1, 8], [[[58, -8], [100, -4], [66, 20], [44, 14]], -0.3, 0, 8], [[[12, 18], [58, -8], [44, 14]], -0.22, 0, 8],
  [[[0, -36], [15, -10], [0, 34]], 0.2, 0], [[[15, -10], [8, 26], [0, 34]], -0.12, 0],
  [[[0, 22], [7, 30], [3.4, 64], [0, 66]], 0.05, 0], [[[0, 58], [7, 64], [0, 76]], 0.42, 1], [[[0, 72], [3.4, 70], [0, 94]], -0.2, 2],
]
const MOTH = [
  [[[5, -18], [34, -58], [58, -30], [12, 4]], 0.14, 0, 5], [[[34, -58], [88, -62], [58, -30]], -0.16, 0, 5], [[[88, -62], [96, -20], [58, -30]], 0.2, 0, 5], [[[58, -30], [96, -20], [70, 8], [12, 4]], -0.28, 0, 5],
  [[[8, 4], [52, 8], [40, 34]], 0.24, 1, 5], [[[52, 8], [66, 34], [40, 34]], -0.1, 1, 5], [[[40, 34], [66, 34], [44, 62]], 0.1, 1, 5], [[[8, 4], [40, 34], [44, 62], [14, 40]], -0.24, 1, 5],
  [[[0, -26], [9, -10], [0, 4]], 0.2, 2], [[[0, 4], [9, -10], [10, 14], [0, 26]], -0.1, 2], [[[0, 26], [10, 14], [6, 42], [0, 50]], 0.12, 2], [[[0, 44], [7, 48], [5, 58], [0, 62]], 0.34, 1],
]
const CARP = [
  [[[0, -46], [10, -52], [30, -96], [6, -78], [0, -84]], 0.1, 0, 0, 'tail'], [[[10, -52], [30, -96], [22, -58]], -0.2, 1, 0, 'tail'],
  [[[18, 30], [54, 44], [44, 18]], 0.26, 1, 18], [[[18, 30], [44, 18], [22, 12]], -0.14, 0, 18], [[[13, -20], [36, -16], [20, -4]], 0.14, 1, 13],
  [[[0, -54], [13, -36], [0, -20]], 0.18, 1], [[[13, -36], [22, -6], [0, -20]], -0.04, 0], [[[0, -20], [22, -6], [0, 12]], 0.24, 0], [[[22, -6], [26, 22], [0, 12]], -0.16, 1], [[[0, 12], [26, 22], [0, 42]], 0.12, 1], [[[26, 22], [21, 48], [0, 42]], -0.2, 0], [[[0, 42], [21, 48], [11, 68], [0, 72]], 0.2, 0],
]
const BEETLE = [
  [[[0, -58], [22, -50], [34, -20], [0, -14]], 0.16, 0], [[[34, -20], [38, 10], [0, 22], [0, -14]], -0.06, 0], [[[22, -50], [40, -24], [38, 10], [34, -20]], -0.34, 0],
  [[[0, 22], [36, 12], [32, 36], [0, 42]], 0.24, 1], [[[0, 42], [27, 38], [21, 56], [0, 58]], -0.14, 0],
  [[[8, 54], [22, 58], [36, 78], [24, 80]], 0.12, 1, 8, 'jaw'], [[[24, 80], [36, 78], [30, 104], [14, 110]], -0.12, 1, 8, 'jaw'], [[[24, 80], [18, 90], [12, 84]], 0.3, 1, 8, 'jaw'],
]
const DRAGON = [
  [[[8, -22], [30, -66], [20, -18]], 0.3, 1], [[[30, -66], [46, -84], [27, -40]], -0.1, 1], [[[18, -14], [50, -34], [34, 4]], -0.2, 2, 14], [[[24, 6], [54, 2], [30, 22]], 0.05, 2, 14],
  [[[0, -34], [18, -20], [0, 6]], 0.24, 0], [[[18, -20], [34, 6], [0, 6]], -0.06, 0], [[[0, 6], [34, 6], [24, 32]], 0.12, 0], [[[0, 6], [24, 32], [0, 46]], -0.14, 0], [[[24, 32], [20, 62], [0, 46]], 0.2, 0], [[[0, 46], [20, 62], [13, 80], [0, 84]], -0.04, 0], [[[13, 80], [20, 62], [24, 72]], -0.3, 1],
]
// Second papers for the next round of the same five.
export const FIGURES = [
  { name: 'The crane', facets: CRANE, papers: [['#cf3f2e', '#f7efe2', '#e0a63a'], ['#d9a02c', '#fff6df', '#b33a2a']], reach: 92 },
  { name: 'The moth', facets: MOTH, papers: [['#34509f', '#8fa9e6', '#1d2550'], ['#a42f55', '#f2a9bd', '#4d1630']], reach: 84 },
  { name: 'The carp', facets: CARP, papers: [['#e2711d', '#fbeedb', '#3b2a20'], ['#33363f', '#f3e3c4', '#c43b2b']], reach: 78 },
  { name: 'The stag beetle', facets: BEETLE, papers: [['#1f6a4e', '#cfa941', '#123528'], ['#5a3a94', '#e3b95e', '#271944']], reach: 90 },
  { name: 'The dragon', facets: DRAGON, papers: [['#7b2f86', '#e6b04f', '#c9483a'], ['#157a78', '#f0d28a', '#d8654a']], reach: 92 },
]
export const figureOf = (wave) => FIGURES[(wave - 1) % 5]
export const papersOf = (wave) => figureOf(wave).papers[Math.floor((wave - 1) / 5) % 2]

const each = (figure, pose, does) => {
  for (const [pts, light, paper, hinge, what] of figure.facets) for (const side of [1, -1]) {
    let beat = 1, turn = 0, dark = 0
    if (what === 'tail') turn = pose.sway * 0.4
    else if (what === 'jaw') turn = side * -pose.open * 0.3
    else if (hinge !== undefined) { beat = pose.beat; dark = (1 - beat) * 0.5 * side }
    const c = Math.cos(turn), s = Math.sin(turn), px = what === 'jaw' ? side * 8 : 0, py = what === 'jaw' ? 54 : -46
    does(pts.map(([x, y]) => {
      let X = side * (hinge === undefined || what ? x : hinge + (x - hinge) * beat), Y = y - (hinge === undefined || what ? 0 : (x - hinge) * (1 - beat) * 0.35)
      if (turn) { const dx = X - px, dy = Y - py; X = px + dx * c - dy * s; Y = py + dx * s + dy * c }
      return [X + pose.sway * (figure.facets === CARP ? Math.sin(Y * 0.035) * 6 : 0), Y]
    }), light + (side < 0 ? -0.13 : 0.05) - dark, paper, side)
  }
}
const trace = (g, pts, back) => { const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[back ? n - 1 - i : i]; if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]) } g.closePath() }

// How it holds itself at a moment: t in steps.
export const poseAt = (t, still) => (still ? { beat: 0.96, sway: 0, open: 0.4 } : { beat: 0.8 + 0.2 * Math.cos(t * 0.1), sway: Math.sin(t * 0.07), open: 0.5 + 0.5 * Math.sin(t * 0.06) })

const LEGS = [[[30, 28], [56, 40], [66, 62]], [[36, 6], [66, 6], [82, 22]], [[36, -20], [62, -34], [72, -58]]]
const extras = (g, figure, papers, pose, shadow) => {
  g.lineJoin = g.lineCap = 'round'
  const stroke = (pts, wide, colour) => { g.strokeStyle = shadow ?? colour; g.lineWidth = wide; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke() }
  if (figure.facets === BEETLE) LEGS.forEach((leg, k) => [1, -1].forEach((side) => { const kick = Math.sin(pose.sway * 2 + k * 2) * 3; stroke(leg.map(([x, y], i) => [side * x, y + (i ? kick * i : 0)]), 5, shade(papers[2], -0.1)); stroke(leg.map(([x, y], i) => [side * x - 0.8, y - 1 + (i ? kick * i : 0)]), 1.4, shade(papers[0], 0.3)) }))
  if (figure.facets === MOTH) [1, -1].forEach((side) => { g.strokeStyle = shadow ?? papers[2]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(side * 4, 58); g.quadraticCurveTo(side * 10, 78, side * 26, 84 + pose.sway * 2); g.stroke() })
  if (figure.facets === DRAGON) [1, -1].forEach((side) => { g.strokeStyle = shadow ?? papers[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(side * 12, 74); g.quadraticCurveTo(side * 46, 78 + pose.sway * 6, side * 54, 46 + pose.sway * 9); g.stroke() })
}
const marks = (g, figure, papers, pose) => { // what is printed on the paper, and the eyes
  const both = (does) => { for (const side of [1, -1]) does(side) }
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
  const { facets } = figure
  if (facets === CRANE) both((s) => { dot(s * 3.4, 64, 1.5, '#1c1216'); g.strokeStyle = 'rgba(255, 246, 226, 0.6)'; g.lineWidth = 1; for (const [x, y] of [[26, -20], [36, -10], [30, -2], [44, -26]]) { g.beginPath(); g.arc(s * (8 + (x - 8) * pose.beat), y, 4.4, Math.PI, TAU); g.stroke() } })
  if (facets === MOTH) both((s) => { const x = s * (5 + 61 * pose.beat); dot(x, -28, 11, papers[1]); dot(x, -28, 7.4, '#fdf3d8'); dot(x, -28, 4.4, papers[2]); dot(s * (5 + 39 * pose.beat), 38, 5, papers[2]); dot(s * 3, 54, 1.8, '#fdf3d8') })
  if (facets === CARP) both((s) => { dot(s * 13, 52, 4, '#fff8e8'); dot(s * 13.6, 53, 2.4, '#15110f'); g.strokeStyle = 'rgba(60, 24, 10, 0.32)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(s * (4 + (i % 3) * 7), -30 + i * 7, 5, 0.1, Math.PI - 0.1); g.stroke() } })
  if (facets === BEETLE) both((s) => { dot(s * 17, 48, 3, '#ffe9a8'); dot(s * 17.4, 49, 1.5, '#0c1410'); g.strokeStyle = papers[1]; g.lineWidth = 1.2; for (const x of [9, 18, 27]) { g.beginPath(); g.moveTo(s * x * 0.62, -48 + x * 0.3); g.quadraticCurveTo(s * x * 1.2, -20, s * x, 12); g.stroke() } })
  if (facets === DRAGON) both((s) => { g.fillStyle = '#fff3cf'; g.beginPath(); g.moveTo(s * 9, 28); g.lineTo(s * 21, 20); g.lineTo(s * 18, 33); g.fill(); dot(s * 16.6, 27.6, 2.3, '#1a0d18'); dot(s * 6, 74, 1.6, '#2a0d2a') })
}
// The folded pieces that follow the head of the dragon.
const tailOf = (t, still) => Array.from({ length: 7 }, (_, i) => { const [x, y] = bossAt(t - (i + 1) * 17), [hx, hy] = bossAt(t); return [x - hx + (still ? 0 : Math.sin(t * 0.05 - i * 0.8) * 9), y - hy - 34 - i * 25, 1 - i * 0.09] })
const LINK = [[[[0, -22], [30, -4], [0, 4]], 0.2, 0], [[[0, 4], [30, -4], [0, 24]], -0.12, 0], [[[30, -4], [44, 8], [16, 10]], 0.1, 1]]
const links = (g, t, still, papers, paint) => { for (const [x, y, big] of tailOf(t, still).reverse()) { g.save(); g.translate(x, y); g.scale(big, big); for (const [pts, light, paper] of LINK) for (const side of [1, -1]) paint(pts.map(([a, b]) => [side * a, b]), light + (side < 0 ? -0.12 : 0.04), papers[paper], side); g.restore() } }

const fold = (g, pts, colour) => { g.fillStyle = colour; g.beginPath(); trace(g, pts); g.fill(); g.strokeStyle = colour; g.lineWidth = 0.7; g.stroke() }

export function drawFigure(g, wave, t, { still = false, flash = 0, torn = 0, open = 1 } = {}) {
  const figure = figureOf(wave), papers = papersOf(wave), pose = poseAt(t, still)
  pose.beat *= open
  if (figure.facets === DRAGON && open > 0.6) links(g, t, still, papers, (pts, light, paper) => fold(g, pts, shade(paper, light + flash)))
  extras(g, figure, papers, pose)
  let i = 0
  each(figure, pose, (pts, light, paper) => {
    fold(g, pts, shade(papers[paper], Math.max(-0.7, Math.min(0.9, light + flash))))
    g.strokeStyle = 'rgba(255, 255, 255, 0.28)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); g.stroke()
    // the more it is hit, the more its paper is stained and torn
    const at = (i++ * 0.618 + 0.13) % 1
    if (at < torn * 0.92) { const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, y = pts.reduce((a, p) => a + p[1], 0) / pts.length, r = 3.2 + ((at * 37) % 1) * 4; g.fillStyle = 'rgba(16, 12, 20, 0.78)'; g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + at * 9, q = r * (k % 2 ? 0.62 : 1.15); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.fill(); g.strokeStyle = 'rgba(255, 250, 238, 0.75)'; g.lineWidth = 0.9; g.stroke() }
  })
  if (open > 0.6) marks(g, figure, papers, pose)
}
export function shadowFigure(g, wave, t, { still = false, open = 1 } = {}) {
  const figure = figureOf(wave), pose = poseAt(t, still), papers = papersOf(wave)
  pose.beat *= open
  g.fillStyle = 'rgba(44, 30, 32, 0.2)'; g.beginPath()
  each(figure, pose, (pts, _, __, side) => trace(g, pts, side < 0))
  g.fill()
  if (figure.facets === DRAGON) { g.beginPath(); for (const [x, y, big] of tailOf(t, still)) trace(g, [[x, y - 22 * big], [x + 34 * big, y], [x, y + 24 * big], [x - 34 * big, y]]); g.fill() }
  extras(g, figure, papers, pose, 'rgba(44, 30, 32, 0.18)')
}

/* ── The plane ─────────────────────────────────────── */
// bank: -1 to the left, 1 to the right. Its hitbox is the red dot at 0,0.
const PLANE = [[[[0, -20], [18, 14], [5, 8]], 0], [[[0, -20], [5, 8], [0, 15]], -0.2]]
export function drawPlane(g, bank, flash = 0) {
  for (const side of [-1, 1]) {
    const wide = 1 - Math.max(0, bank * side) * 0.42
    PLANE.forEach(([pts, dark], i) => {
      const p = pts.map(([x, y]) => [side * x * (i ? 1 : wide), y]), light = dark + (side < 0 ? 0 : -0.13) + bank * side * -0.12
      g.fillStyle = flash > 0.5 ? '#ffffff' : shade(i ? '#e9a13a' : '#fffdf6', Math.min(0.3, light)); g.beginPath(); trace(g, p); g.fill()
    })
    g.strokeStyle = '#2a1c22'; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -20); g.lineTo(side * 18 * wide, 14); g.lineTo(side * 5, 8); g.lineTo(0, 15); g.stroke()
    g.strokeStyle = '#d9531f'; g.lineWidth = 2; g.beginPath(); g.moveTo(side * 14.4 * wide, 9.2); g.lineTo(side * 7.4 * wide, 6.6); g.stroke()
  }
}
export function shadowPlane(g, bank) { g.fillStyle = 'rgba(44, 30, 32, 0.24)'; g.beginPath(); trace(g, [[0, -20], [18 * (1 - Math.max(0, bank) * 0.42), 14], [5, 8], [0, 15], [-5, 8], [-18 * (1 - Math.max(0, -bank) * 0.42), 14]]); g.fill() }
