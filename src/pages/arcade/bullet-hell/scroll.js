// The painted scroll and the desk it runs over. Five landscapes in ink wash,
// one for each paper figure. A landscape is as wide as the field and repeats
// after LONG units; it is painted bit by bit while the one before is flown over.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { H, W } from './rules.js'

export const LONG = 1440, BAND = 54
const TAU = Math.PI * 2
export const PLACES = [
  { name: 'Peaks in the mist', paper: '#efe8d8', ink: '58, 74, 98', cloth: ['#8f2b23', '#d9a441'], hue: '#e2604c' },
  { name: 'Bamboo by moonlight', paper: '#e5eadb', ink: '52, 86, 66', cloth: ['#27386f', '#a9b8e8'], hue: '#7f95ee' },
  { name: 'Lotus pond', paper: '#dcebe9', ink: '36, 92, 100', cloth: ['#b4551a', '#ffd9a0'], hue: '#f0954a' },
  { name: 'Maples in autumn', paper: '#f1e3cc', ink: '104, 70, 48', cloth: ['#1f5a45', '#d8c06a'], hue: '#4fb48b' },
  { name: 'Sea of clouds', paper: '#e6e0ea', ink: '74, 62, 104', cloth: ['#5e2766', '#e6b04f'], hue: '#c07fd0' },
]

/* ── Brushwork ─────────────────────────────────────── */
const line = (g, pts, wide, colour) => {
  g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'
  g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke()
}
const curve = (g, x0, y0, cx, cy, x1, y1, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke() }
// A leaf of a brush: thin, thick, thin.
const blade = (g, x, y, a, long, wide, colour) => {
  const ex = x + Math.cos(a) * long, ey = y + Math.sin(a) * long, nx = -Math.sin(a) * wide, ny = Math.cos(a) * wide, mx = (x + ex) / 2, my = (y + ey) / 2
  g.fillStyle = colour; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + nx, my + ny, ex, ey); g.quadraticCurveTo(mx - nx * 0.6, my - ny * 0.6, x, y); g.fill()
}
const mist = (g, x, y, r, paper, a) => { g.save(); g.translate(x, y); g.scale(1, 0.34); glow(g, 0, 0, r, paper, a); g.restore() }

function* mountain(g, next, y, high, ink, dark, peaks) {
  const tops = Array.from({ length: peaks }, (_, i) => [((i + 0.2 + next() * 0.6) / peaks) * (W + 120) - 60, 0.45 + next() * 0.55, 44 + next() * 60]), pts = []
  for (let x = -10; x <= W + 10; x += 4) {
    let h = 0
    for (const [px, ph, pw] of tops) h = Math.max(h, ph * Math.exp(-(((x - px) / pw) ** 2)) * (1 + 0.05 * Math.sin(x * 0.21 + px)))
    pts.push([x, y - high * h - next() * high * 0.025])
  }
  const shade = g.createLinearGradient(0, y - high, 0, y + high * 0.2)
  shade.addColorStop(0, `rgba(${ink}, ${dark})`); shade.addColorStop(0.45, `rgba(${ink}, ${dark * 0.5})`); shade.addColorStop(1, `rgba(${ink}, 0)`)
  g.fillStyle = shade; g.beginPath(); g.moveTo(-10, y + high * 0.2); pts.forEach(([x, a]) => g.lineTo(x, a)); g.lineTo(W + 10, y + high * 0.2); g.fill()
  line(g, pts, 1.3, `rgba(${ink}, ${dark * 0.7})`)
  yield
  for (let i = 0; i < peaks * 26; i++) { // strokes down the rock
    if (i % 9 === 8) yield
    const [x, a] = pts[Math.floor(next() * pts.length)], down = (y - a) * (0.15 + next() * 0.5), from = a + next() * down * 0.9, side = (next() - 0.5) * 22
    curve(g, x, from, x + side * 0.2, from + down * 0.4, x + side, from + down * 0.7, 0.5 + next() * 1.5, `rgba(${ink}, ${dark * (0.12 + next() * 0.3)})`)
  }
  return pts
}
function* pine(g, next, x, y, big, ink, dark) {
  const lean = (next() - 0.5) * 16 * big
  curve(g, x, y, x + lean * 0.2, y - 16 * big, x + lean, y - 34 * big, 2.2 * big, `rgba(${ink}, ${dark})`)
  for (let k = 0; k < 5; k++) {
    if (k % 2) yield
    const t = 0.35 + k * 0.16, cx = x + lean * t + (k % 2 ? 1 : -1) * (11 - k * 1.9) * big, cy = y - 34 * big * t
    for (let i = 0; i < 13; i++) { const a = Math.PI + next() * Math.PI; line(g, [[cx + (next() - 0.5) * 14 * big, cy], [cx + Math.cos(a) * 10 * big, cy + Math.sin(a) * 5 * big]], 0.8 * big, `rgba(${ink}, ${dark * 0.75})`) }
  }
}
const geese = (g, x, y, n, ink) => { for (let i = 0; i < n; i++) { const px = x + i * 13, py = y + Math.abs(i - n / 2) * 6; curve(g, px - 6, py - 3, px - 2, py - 4, px, py, 1, `rgba(${ink}, 0.42)`); curve(g, px, py, px + 2, py - 4, px + 6, py - 3, 1, `rgba(${ink}, 0.42)`) } }
const seal = (g, x, y, s = 15) => { g.fillStyle = 'rgba(190, 48, 38, 0.5)'; g.beginPath(); g.roundRect(x, y, s, s, 2); g.fill(); g.strokeStyle = 'rgba(255, 244, 230, 0.75)'; g.lineWidth = 1.1; g.strokeRect(x + 2.2, y + 2.2, s - 4.4, s - 4.4); g.beginPath(); g.moveTo(x + s / 2, y + 2); g.lineTo(x + s / 2, y + s - 2); g.moveTo(x + 2, y + s * 0.42); g.lineTo(x + s - 2, y + s * 0.42); g.stroke() }

/* ── The five landscapes: each a list of things to paint ── */
const LANDS = [
  (g, next, { ink, paper }) => [
    ...[[260, 210, 0.16, 3], [330, 150, 0.27, 2], [760, 260, 0.15, 3], [850, 170, 0.28, 3], [1230, 230, 0.16, 2], [1310, 150, 0.27, 3]].map(([y, high, dark, n]) => function* () {
      const pts = yield* mountain(g, next, y, high, ink, dark, n)
      if (dark > 0.2) for (let i = 0; i < 6; i++) { yield; const [x, a] = pts[Math.floor(8 + next() * (pts.length - 16))]; yield* pine(g, next, x, a + 6 + next() * 14, 0.5 + next() * 0.4, ink, 0.34) }
      for (let i = 0; i < 4; i++) mist(g, next() * W, y - 10 + next() * 30, 130 + next() * 90, paper, 0.75)
    }),
    () => { glow(g, 366, 500, 52, '#d8523c', 0.28); g.fillStyle = 'rgba(210, 76, 56, 0.26)'; g.beginPath(); g.arc(366, 500, 27, 0, TAU); g.fill(); geese(g, 120, 480, 6, ink) },
    () => { // a waterfall and a small roof beside it
      for (let i = 0; i < 9; i++) line(g, [[140 + i * 1.6, 690], [138 + i * 2.2, 742 + next() * 20]], 0.7, `rgba(${ink}, 0.2)`)
      const roof = (x, y, w) => { g.fillStyle = `rgba(${ink}, 0.4)`; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.4, y - w * 0.12, x, y - w * 0.62); g.quadraticCurveTo(x + w * 0.4, y - w * 0.12, x + w, y); g.quadraticCurveTo(x, y - w * 0.16, x - w, y); g.fill() }
      roof(334, 996, 15); roof(334, 1008, 23); for (const x of [320, 329, 339, 348]) line(g, [[x, 1008], [x, 1026]], 1.3, `rgba(${ink}, 0.34)`); line(g, [[314, 1027], [354, 1027]], 2, `rgba(${ink}, 0.34)`)
      for (let i = 0; i < 8; i++) curve(g, 40 + next() * 380, 1040 + i * 7, 60 + next() * 380, 1036 + i * 7, 90 + next() * 380, 1041 + i * 7, 0.8, `rgba(${ink}, 0.13)`)
      seal(g, 436, 1070)
    },
  ],
  (g, next, { ink, paper }) => [
    () => { g.fillStyle = `rgba(${ink}, 0.1)`; g.fillRect(0, 0, W, LONG); glow(g, 330, 420, 150, '#ffffff', 0.9); g.fillStyle = 'rgba(255, 255, 250, 0.75)'; g.beginPath(); g.arc(330, 420, 62, 0, TAU); g.fill() },
    ...[[34, 0.13, 7], [92, 0.24, 11], [148, 0.12, 6], [236, 0.1, 6], [300, 0.13, 7], [372, 0.25, 12], [414, 0.14, 7], [456, 0.26, 10]].map(([x, dark, wide], k) => function* () {
      const joint = LONG / (9 + (k % 3)), at = (y) => x + Math.sin((y / LONG) * TAU + k) * 9
      for (let y = 0; y < LONG; y += joint) {
        yield
        const cane = g.createLinearGradient(at(y) - wide / 2, 0, at(y) + wide / 2, 0)
        cane.addColorStop(0, `rgba(${ink}, ${dark * 1.3})`); cane.addColorStop(0.35, `rgba(${ink}, ${dark * 0.45})`); cane.addColorStop(1, `rgba(${ink}, ${dark})`)
        g.fillStyle = cane; g.beginPath(); g.moveTo(at(y) - wide / 2, y + 2); g.lineTo(at(y) + wide / 2, y + 2); g.lineTo(at(y + joint) + wide / 2, y + joint - 2); g.lineTo(at(y + joint) - wide / 2, y + joint - 2); g.fill()
        line(g, [[at(y) - wide * 0.62, y], [at(y) + wide * 0.62, y]], 1.6, `rgba(${ink}, ${dark * 1.4})`)
        if (next() < 0.62) { const side = next() < 0.5 ? -1 : 1, n = 3 + Math.floor(next() * 4), tx = at(y) + side * (20 + next() * 22), ty = y + 10 + next() * 24; curve(g, at(y), y, at(y) + side * 12, y + 2, tx, ty, 1, `rgba(${ink}, ${dark * 1.2})`); for (let i = 0; i < n; i++) blade(g, tx, ty, Math.PI / 2 - side * (i - n / 3) * 0.42, 30 + next() * 24, 3.6 + next() * 2, `rgba(${ink}, ${dark * (0.8 + next() * 0.6)})`) }
      }
    }),
    () => { for (const [x, y] of [[90, 700], [380, 820], [200, 1180], [60, 1390], [400, 160]]) mist(g, x, y, 190, paper, 0.7); seal(g, 26, 1012) },
  ],
  (g, next, { ink, paper }) => [
    function* () { for (let i = 0; i < 90; i++) { if (i % 15 === 14) yield; const x = next() * W, y = next() * LONG, w = 14 + next() * 40; curve(g, x, y, x + w / 2, y - 3, x + w, y, 0.8, `rgba(${ink}, ${0.08 + next() * 0.1})`) } },
    ...[[70, 120, 58], [410, 210, 66], [330, 90, 34], [120, 420, 44], [440, 560, 52], [36, 640, 60], [250, 760, 40], [400, 900, 62], [90, 1000, 50], [170, 1090, 34], [430, 1230, 48], [60, 1330, 56], [300, 1360, 38]].map(([x, y, r], k) => () => {
      g.save(); g.translate(x, y); g.rotate(k * 1.7); g.scale(1, 0.78)
      const leaf = g.createRadialGradient(0, 0, 2, 0, 0, r)
      leaf.addColorStop(0, `rgba(${ink}, 0.3)`); leaf.addColorStop(0.3, `rgba(${ink}, 0.13)`); leaf.addColorStop(0.9, `rgba(${ink}, 0.22)`); leaf.addColorStop(1, `rgba(${ink}, 0.3)`)
      g.fillStyle = leaf; g.beginPath()
      for (let i = 0; i <= 40; i++) { const a = 0.14 + (i / 40) * (TAU - 0.28), q = r * (1 + 0.045 * Math.sin(i * 1.7 + k)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
      g.lineTo(r * 0.12, 0); g.fill()
      for (let i = 0; i < 13; i++) { const a = 0.3 + (i / 12) * (TAU - 0.6); line(g, [[0, 0], [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92]], 0.7, `rgba(${ink}, 0.2)`) }
      g.restore()
    }),
    function* () { for (const [x, y, s] of [[196, 250, 1], [330, 660, 0.8], [150, 880, 1.1], [330, 1130, 0.9]]) { yield; curve(g, x, y + 12, x + 12, y + 70, x + 4, y + 120, 2, `rgba(${ink}, 0.22)`); for (let i = -3; i <= 3; i++) blade(g, x, y + 14 * s, -Math.PI / 2 + i * 0.33, 34 * s, 9 * s, `rgba(214, 92, 122, ${0.17 + 0.03 * (3 - Math.abs(i))})`) } },
    () => { for (const x of [14, 26, 452, 466]) for (let i = 0; i < 4; i++) blade(g, x + i * 5, 520 + i * 9, -Math.PI / 2 + (x < 240 ? 0.12 : -0.12) * (i + 1), 130 + next() * 60, 3.4, `rgba(${ink}, 0.2)`); mist(g, 240, 520, 200, paper, 0.7); seal(g, 440, 720) },
  ],
  (g, next, { ink, paper }) => {
    const reds = ['196, 74, 38', '214, 112, 36', '176, 52, 40', '206, 146, 52']
    const leaf = (x, y, s, a, dark) => { const c = reds[Math.floor(next() * 4)]; for (let i = -2; i <= 2; i++) blade(g, x, y, a + i * 0.62, s * (1 - Math.abs(i) * 0.17), s * 0.17, `rgba(${c}, ${dark})`); line(g, [[x, y], [x - Math.cos(a) * s * 0.5, y - Math.sin(a) * s * 0.5]], 0.8, `rgba(${ink}, ${dark})`) }
    return [
      ...[[340, 130, 0.15, 3], [980, 150, 0.16, 3]].map(([y, high, dark, n]) => function* () { yield* mountain(g, next, y, high, ink, dark, n); for (let i = 0; i < 4; i++) mist(g, next() * W, y + 10, 150, paper, 0.8) }),
      ...[[-10, 150, 1], [490, 420, -1], [-10, 700, 1], [490, 860, -1], [-10, 1160, 1], [490, 1300, -1]].map(([x, y, side]) => function* () {
        let px = x, py = y, a = side > 0 ? 0.2 : Math.PI - 0.2
        for (let k = 0; k < 8; k++) {
          yield
          a += (next() - 0.5) * 0.7; const nx = px + Math.cos(a) * 25, ny = py + Math.sin(a) * 18 + 4
          curve(g, px, py, (px + nx) / 2, (py + ny) / 2 + 3, nx, ny, 7 - k * 0.75, `rgba(${ink}, 0.34)`)
          for (let i = 0; i < 6; i++) { const at = next() * TAU, far = 12 + next() * 34; leaf(nx + Math.cos(at) * far, ny + Math.sin(at) * far, 9 + next() * 9, next() * TAU, 0.2 + next() * 0.2) }
          px = nx; py = ny
        }
      }),
      function* () { for (let i = 0; i < 26; i++) { if (i % 5 === 4) yield; leaf(next() * W, next() * LONG, 6 + next() * 6, next() * TAU, 0.24) } seal(g, 30, 560) },
    ]
  },
  (g, next, { ink, paper }) => {
    const curl = (x, y, r, side, dark) => { // a cloud as the old painters drew it: a spiral with a tail
      g.strokeStyle = `rgba(${ink}, ${dark})`; g.lineCap = 'round'
      for (const [q, w] of [[1, 2], [0.8, 1]]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 46; i++) { const a = i * 0.21, rr = r * q * (1 - i / 62); g.lineTo(x + side * Math.cos(a) * rr, y - Math.sin(a) * rr) } g.stroke() }
      curve(g, x + side * r, y, x + side * r * 1.3, y + r * 0.9, x - side * r * 2.4, y + r * 1.02, 2, `rgba(${ink}, ${dark})`)
      mist(g, x - side * r * 0.4, y + r * 1.1, r * 2.2, paper, 0.55)
    }
    return [
      () => { glow(g, 140, 300, 120, '#e8b04a', 0.34); g.fillStyle = 'rgba(226, 164, 66, 0.3)'; g.beginPath(); g.arc(140, 300, 46, 0, TAU); g.fill() },
      ...[[0, 180], [1, 620], [2, 1000], [3, 1300]].map(([k, y]) => function* () { yield* mountain(g, next, y, 110, ink, 0.17, 2 + (k % 2)) }),
      ...Array.from({ length: 13 }, (_, i) => () => { const side = i % 2 ? 1 : -1; curl(side > 0 ? 330 + next() * 110 : 60 + next() * 120, 70 + i * 107, 24 + next() * 24, side, 0.2 + next() * 0.12) }),
      function* () { // waves like scales of a fish
        for (const y0 of [440, 1140]) for (let row = 0; row < 5; row++) { yield; for (let i = -1; i < 13; i++) for (const r of [22, 15, 8]) { g.strokeStyle = `rgba(${ink}, ${0.2 - row * 0.032})`; g.lineWidth = 1; g.beginPath(); g.arc(i * 40 + (row % 2) * 20, y0 + row * 12, r, Math.PI, TAU); g.stroke() } }
        seal(g, 432, 842)
      },
    ]
  },
]

// Fibres and specks: the paper itself. The same for all sheets.
function* fibres(g) {
  const next = seeded(41)
  for (let i = 0; i < 620; i++) { if (i % 24 === 23) yield; const x = next() * W, y = next() * LONG, a = next() * TAU, l = 5 + next() * 20; curve(g, x, y, x + Math.cos(a) * l * 0.5 + (next() - 0.5) * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.5, i % 3 ? 'rgba(120, 96, 60, 0.07)' : 'rgba(255, 255, 255, 0.5)') }
}

function* painting(g, i) {
  yield* fibres(g)
  for (const part of LANDS[i](g, seeded(77 + i * 13), PLACES[i])) { yield; yield* part() ?? [] }
}

// The sheets, `k` canvas pixels per unit. bit(i, ms) paints for that long.
export function makeSheets(k) {
  const made = []
  const begin = (i) => {
    const c = document.createElement('canvas')
    c.width = Math.round(W * k); c.height = Math.round(LONG * k)
    const g = c.getContext('2d')
    g.scale(c.width / W, c.height / LONG)
    g.fillStyle = PLACES[i].paper; g.fillRect(0, 0, W, LONG)
    return (made[i] = { c, brush: painting(g, i) })
  }
  return {
    k,
    bit(i, ms) { const s = made[i] ?? begin(i), until = performance.now() + ms; while (s.brush && performance.now() < until) if (s.brush.next().done) s.brush = null },
    get(i) { const s = made[i] ?? begin(i); if (s.brush) { for (const _ of s.brush); s.brush = null } return s.c }, // eslint-disable-line no-unused-vars
  }
}

// The silk strip between two sheets, 480 x BAND.
export const paintSilk = (i) => (g) => {
  const [cloth, thread] = PLACES[i].cloth
  g.fillStyle = cloth; g.fillRect(0, 0, W, BAND)
  g.strokeStyle = thread; g.globalAlpha = 0.5; g.lineWidth = 1
  for (let x = -10; x < W + 20; x += 27) for (let row = 0; row < 2; row++) { const cx = x + row * 13.5, cy = 16 + row * 22; g.beginPath(); g.arc(cx, cy, 8, 0, TAU); g.moveTo(cx - 8, cy); g.quadraticCurveTo(cx, cy - 9, cx + 8, cy); g.quadraticCurveTo(cx, cy + 9, cx - 8, cy); g.stroke() }
  g.globalAlpha = 0.9; for (const y of [3, BAND - 3]) line(g, [[0, y], [W, y]], 1.6, thread)
  g.globalAlpha = 1
  const folds = g.createLinearGradient(0, 0, 0, BAND); folds.addColorStop(0, 'rgba(255,255,255,0.2)'); folds.addColorStop(0.3, 'rgba(255,255,255,0)'); folds.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = folds; g.fillRect(0, 0, W, BAND)
}

/* ── The desk ──────────────────────────────────────── */
const soft = (g, blur, dx, dy, a, paint) => { const k = g.getTransform().a; g.save(); g.shadowColor = `rgba(0, 0, 0, ${a})`; g.shadowBlur = blur * k; g.shadowOffsetX = dx * k; g.shadowOffsetY = dy * k; paint(); g.restore() }
const inkstone = (g, x, y) => {
  g.save(); g.translate(x, y); g.rotate(-0.09)
  soft(g, 20, 8, 12, 0.7, () => { g.fillStyle = '#2b3035'; g.beginPath(); g.roundRect(-66, -92, 132, 184, 20); g.fill() })
  const rim = g.createLinearGradient(-66, -92, 66, 92); rim.addColorStop(0, '#6a737b'); rim.addColorStop(0.3, '#3a4046'); rim.addColorStop(1, '#1b1f23')
  g.fillStyle = rim; g.beginPath(); g.roundRect(-66, -92, 132, 184, 20); g.fill()
  g.fillStyle = '#23282c'; g.beginPath(); g.roundRect(-52, -78, 104, 156, 14); g.fill()
  const slope = g.createLinearGradient(0, -20, 0, 76); slope.addColorStop(0, '#30363b'); slope.addColorStop(1, '#474f55'); g.fillStyle = slope; g.beginPath(); g.roundRect(-46, -26, 92, 98, 12); g.fill()
  g.fillStyle = '#07080c'; g.beginPath(); g.ellipse(0, -38, 45, 33, 0, 0, TAU); g.fill() // the wet ink
  g.save(); g.beginPath(); g.ellipse(0, -38, 45, 33, 0, 0, TAU); g.clip(); glow(g, -20, -54, 26, '#ffd9a0', 0.9); g.strokeStyle = 'rgba(255, 226, 176, 0.75)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -36, 39, 28, 0, Math.PI * 1.08, Math.PI * 1.5); g.stroke(); g.restore()
  for (let i = 0; i < 7; i++) curve(g, -30 + i * 9, 0, -26 + i * 9, 30, -32 + i * 10, 56, 1.4, 'rgba(8, 9, 13, 0.5)')
  g.restore()
}
const inkStick = (g, x, y, a) => {
  g.save(); g.translate(x, y); g.rotate(a)
  soft(g, 10, 5, 7, 0.65, () => { g.fillStyle = '#17181d'; g.beginPath(); g.roundRect(-12, -46, 24, 92, 4); g.fill() })
  const side = g.createLinearGradient(-12, 0, 12, 0); side.addColorStop(0, '#3b3c46'); side.addColorStop(0.3, '#1c1d23'); side.addColorStop(1, '#0d0e12'); g.fillStyle = side; g.beginPath(); g.roundRect(-12, -46, 24, 92, 4); g.fill()
  g.strokeStyle = '#c99b46'; g.lineWidth = 1.2; g.strokeRect(-7, -36, 14, 46); line(g, [[0, -31], [0, -20]], 1.6, '#c99b46'); line(g, [[-4, -14], [4, -14]], 1.6, '#c99b46'); line(g, [[0, -9], [0, 4]], 1.6, '#c99b46')
  g.restore()
}
const brush = (g, x, y, a, long, cane, wet) => {
  g.save(); g.translate(x, y); g.rotate(a)
  soft(g, 9, 5, 9, 0.6, () => { g.fillStyle = cane; g.beginPath(); g.roundRect(-4, -long, 8, long, 3); g.fill() })
  const round = g.createLinearGradient(-4, 0, 4, 0); round.addColorStop(0, 'rgba(255,255,255,0.4)'); round.addColorStop(0.4, 'rgba(255,255,255,0)'); round.addColorStop(1, 'rgba(0,0,0,0.45)')
  g.fillStyle = round; g.beginPath(); g.roundRect(-4, -long, 8, long, 3); g.fill()
  g.fillStyle = '#7a5a34'; g.fillRect(-5, -4, 10, 9)
  const hair = g.createLinearGradient(0, 4, 0, 46); hair.addColorStop(0, wet ? '#3c3a40' : '#e9dcc2'); hair.addColorStop(0.5, wet ? '#121217' : '#d9c7a4'); hair.addColorStop(1, '#0b0b10')
  g.fillStyle = hair; g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-10, 24, 0, 48); g.quadraticCurveTo(10, 24, 5, 4); g.fill()
  curve(g, -2, 8, -5, 24, -1, 40, 0.9, 'rgba(255, 235, 200, 0.35)')
  g.restore()
}
const cup = (g, x, y) => {
  soft(g, 24, 9, 14, 0.7, () => { g.fillStyle = '#41574f'; g.beginPath(); g.arc(x, y, 47, 0, TAU); g.fill() })
  const wall = g.createRadialGradient(x - 16, y - 18, 8, x, y, 47); wall.addColorStop(0, '#b8cbbd'); wall.addColorStop(0.7, '#6f8a7d'); wall.addColorStop(1, '#42584f')
  g.fillStyle = wall; g.beginPath(); g.arc(x, y, 47, 0, TAU); g.fill()
  g.fillStyle = '#33463e'; g.beginPath(); g.arc(x, y, 39, 0, TAU); g.fill()
  const tea = g.createRadialGradient(x - 8, y - 10, 4, x, y, 38); tea.addColorStop(0, '#c7963d'); tea.addColorStop(1, '#5f3d14'); g.fillStyle = tea; g.beginPath(); g.arc(x + 1, y + 2, 36, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(255, 236, 196, 0.7)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 29, Math.PI * 1.1, Math.PI * 1.45); g.stroke()
}
const sheets = (g, x, y) => ['#5e2766', '#d9a441', '#1f5a45', '#c43b2b', '#2f4a9c', '#f3ecdd'].forEach((colour, i) => {
  g.save(); g.translate(x + i * 3, y - i * 4); g.rotate(-0.2 + i * 0.075)
  soft(g, 7, 2, 4, 0.5, () => { g.fillStyle = colour; g.fillRect(-62, -62, 124, 124) })
  const lit = g.createLinearGradient(-62, -62, 62, 62); lit.addColorStop(0, 'rgba(255,255,255,0.26)'); lit.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = lit; g.fillRect(-62, -62, 124, 124)
  if (i === 5) { line(g, [[-62, -62], [62, 62]], 0.8, 'rgba(120,100,70,0.45)'); line(g, [[62, -62], [-62, 62]], 0.8, 'rgba(120,100,70,0.45)'); line(g, [[-62, 0], [62, 0]], 0.8, 'rgba(120,100,70,0.3)') }
  g.restore()
})
const stampAndPaste = (g, x, y) => {
  soft(g, 14, 6, 9, 0.65, () => { g.fillStyle = '#dfe6ea'; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill() })
  g.strokeStyle = '#4a6ea8'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 27, 0, TAU); g.stroke()
  const red = g.createRadialGradient(x - 6, y - 7, 2, x, y, 23); red.addColorStop(0, '#ee5b45'); red.addColorStop(1, '#9d2018'); g.fillStyle = red; g.beginPath(); g.arc(x, y, 22, 0, TAU); g.fill()
  g.save(); g.translate(x + 58, y - 14); g.rotate(0.3)
  soft(g, 12, 6, 9, 0.65, () => { g.fillStyle = '#8fae96'; g.beginPath(); g.roundRect(-15, -15, 30, 30, 4); g.fill() })
  const jade = g.createLinearGradient(-15, -15, 15, 15); jade.addColorStop(0, '#d9eedd'); jade.addColorStop(0.5, '#93b79c'); jade.addColorStop(1, '#4f7560'); g.fillStyle = jade; g.beginPath(); g.roundRect(-15, -15, 30, 30, 4); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(-3, -4, 7, 0, TAU); g.fill(); g.restore()
}

export function paintDesk(g, view) {
  const { left, top, w, h, right, bottom } = view, next = seeded(9)
  g.fillStyle = '#2a1a13'; g.fillRect(left, top, w, h)
  for (let y = top - (top % 118) - 118; y < bottom; y += 118) { // planks
    g.fillStyle = `rgba(${next() < 0.5 ? '255, 190, 130' : '0, 0, 0'}, ${0.03 + next() * 0.05})`; g.fillRect(left, y, w, 118)
    for (let i = 0; i < 22; i++) { const gy = y + next() * 118, x = left + next() * w, l = 120 + next() * 380; curve(g, x, gy, x + l / 2, gy + (next() - 0.5) * 7, x + l, gy, 0.6 + next(), next() < 0.6 ? 'rgba(10, 4, 2, 0.32)' : 'rgba(255, 196, 140, 0.07)') }
    g.fillStyle = 'rgba(0, 0, 0, 0.5)'; g.fillRect(left, y, w, 1.6); g.fillStyle = 'rgba(255, 210, 160, 0.09)'; g.fillRect(left, y + 1.6, w, 1)
  }
  soft(g, 26, 0, 10, 0.75, () => { g.fillStyle = '#23303a'; g.fillRect(-52, top - 40, W + 104, h + 80) }) // the felt it lies on
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.12)'; g.fillRect(i % 4 < 2 ? -52 + next() * 52 : W + next() * 52, top + next() * h, 2.4, 1) }
  for (const x of [-46, W + 46]) for (let y = top; y < bottom; y += 13) line(g, [[x, y], [x, y + 7]], 1.4, 'rgba(214, 178, 108, 0.6)')

  const wide = -52 - left // room beside the felt
  if (wide > 70) {
    const near = -52 - Math.min(wide, 300) / 2, far = W + 52 + Math.min(wide, 300) / 2
    inkstone(g, near, 214); inkStick(g, near - (wide > 230 ? 96 : 0), wide > 230 ? 236 : 370, 0.16)
    brush(g, near - 30, 640, 0.18, 210, '#b98d52', true); if (wide > 150) brush(g, near + 34, 648, 0.09, 190, '#7d2c22')
    cup(g, far + 6, 612); stampAndPaste(g, far - 32, 482)
    if (wide > 400) { sheets(g, near - 268, 330); brush(g, near - 210, 690, 0.42, 230, '#2f4b3c') }
  }
  // One lamp, up on the left, and the dark of the room.
  g.globalCompositeOperation = 'overlay'; glow(g, W / 2 - 200, 200, 760, '#ffc070', 0.55)
  g.globalCompositeOperation = 'source-over'; glow(g, left + w * 0.16, top, h * 0.8, '#ffb35c', 0.13)
  const dark = g.createRadialGradient(W / 2 - 60, H * 0.42, 330, W / 2, H * 0.5, Math.max(w, h) * 0.72)
  dark.addColorStop(0, 'rgba(8, 4, 6, 0)'); dark.addColorStop(1, 'rgba(8, 4, 6, 0.78)'); g.fillStyle = dark; g.fillRect(left, top, w, h)
}

// What lies over the paper and stands still: the two rollers, the shade of the
// curling edges, and the light of the lamp on it.
export function paintRollers(g, view) {
  for (const x of [0, W]) { const curl = g.createLinearGradient(x, 0, x ? W - 16 : 16, 0); curl.addColorStop(0, 'rgba(70, 48, 30, 0.34)'); curl.addColorStop(1, 'rgba(70, 48, 30, 0)'); g.fillStyle = curl; g.fillRect(x ? W - 16 : 0, 0, 16, H) }
  glow(g, 120, 130, 420, '#fff2cf', 0.28)
  const low = g.createLinearGradient(0, H * 0.45, 0, H); low.addColorStop(0, 'rgba(60, 36, 28, 0)'); low.addColorStop(1, 'rgba(60, 36, 28, 0.13)'); g.fillStyle = low; g.fillRect(0, 0, W, H)
  for (const [y, dir] of [[0, -1], [H, 1]]) {
    const shade = g.createLinearGradient(0, y, 0, y - dir * 22); shade.addColorStop(0, 'rgba(40, 24, 16, 0.55)'); shade.addColorStop(1, 'rgba(40, 24, 16, 0)'); g.fillStyle = shade; g.fillRect(0, Math.min(y, y - dir * 22), W, 22)
    const from = dir < 0 ? -30 : H, wood = g.createLinearGradient(0, from, 0, from + 30)
    wood.addColorStop(0, '#5a4630'); wood.addColorStop(0.28, '#fff6df'); wood.addColorStop(0.55, '#d9c9a6'); wood.addColorStop(1, '#4f3b28')
    soft(g, 14, 0, 7, 0.6, () => { g.fillStyle = '#4a3524'; g.fillRect(-4, from, W + 8, 30) }); g.fillStyle = wood; g.fillRect(-4, from, W + 8, 30)
    for (const x of [-22, W + 4]) { const knob = g.createLinearGradient(0, from + 3, 0, from + 27); knob.addColorStop(0, '#1b0d0b'); knob.addColorStop(0.35, '#c8503c'); knob.addColorStop(1, '#2a100c'); g.fillStyle = knob; g.beginPath(); g.roundRect(x, from + 3, 18, 24, 5); g.fill() }
  }
  if (view.top < -30) { const over = g.createLinearGradient(0, view.top, 0, -30); over.addColorStop(0, 'rgba(8,4,6,0.35)'); over.addColorStop(1, 'rgba(8,4,6,0)'); g.fillStyle = over; g.fillRect(view.left, view.top, view.w, -30 - view.top) }
}
