// Label art: Strategy, Reflex and Sim packs.
import { box, dot, oval, poly, line, arc, shape, text, at, star, grid, field } from './brush'

const tower = (c, p) => { poly(c, p.b, [-0.55, 0.95, -0.42, -0.35, 0.42, -0.35, 0.55, 0.95]); box(c, p.b, -0.62, -0.6, 1.24, 0.35); for (const x of [-0.62, -0.15, 0.32]) box(c, p.b, x, -0.88, 0.3, 0.35); shape(c, p.ink, (k) => { k.arc(0, 0.45, 0.17, Math.PI, 0); k.lineTo(0.17, 0.95); k.lineTo(-0.17, 0.95) }) }
const banner = (k) => (c, p) => { line(c, p.hi, 0.12, [-0.5, -0.95, -0.5, 0.95]); poly(c, p[k], [-0.45, -0.9, 0.85, -0.9, 0.5, -0.45, 0.85, 0, -0.45, 0]) }
const sword = (c, p) => { poly(c, p.hi, [-0.13, 0.3, -0.13, -0.75, 0, -1, 0.13, -0.75, 0.13, 0.3]); box(c, p.a, -0.42, 0.28, 0.84, 0.18, 0.08); box(c, p.b, -0.1, 0.44, 0.2, 0.42, 0.08) }
const house = (k, h) => (c, p) => { box(c, p[k], -0.6, 1 - h, 1.2, h); grid(3, Math.floor(h / 0.36), (i, j) => box(c, p.hi, -0.44 + i * 0.32, 1.12 - h + j * 0.36, 0.2, 0.2)) }
const apple = (c, p) => { dot(c, p.b, -0.22, 0.12, 0.6); dot(c, p.b, 0.22, 0.12, 0.6); line(c, p.ink, 0.13, [0, -0.3, 0.1, -0.8]); oval(c, p.c, 0.42, -0.68, 0.32, 0.16, -0.4) }
const crate = (c, p) => { box(c, p.a, -0.85, -0.85, 1.7, 1.7, 0.14); box(c, p.hi, -0.62, -0.62, 1.24, 1.24, 0.06); line(c, p.a, 0.24, [-0.55, 0.55, 0.55, -0.55]); line(c, p.a, 0.24, [-0.55, -0.55, 0.55, 0.55]) }
const mole = (c, p) => { shape(c, p.b, (k) => { k.arc(0, -0.15, 0.62, Math.PI, 0); k.lineTo(0.62, 0.9); k.lineTo(-0.62, 0.9) }); for (const s of [-0.24, 0.24]) dot(c, p.ink, s, -0.28, 0.09); oval(c, p.hi, 0, 0.1, 0.32, 0.22); oval(c, p.ink, 0, -0.02, 0.13, 0.09) }
const hammer = (c, p) => { line(c, p.hi, 0.2, [0, -0.2, 0, 0.95]); box(c, p.a, -0.75, -0.8, 1.5, 0.75, 0.16); box(c, p.hi, -0.75, -0.8, 0.22, 0.75, 0.08); box(c, p.hi, 0.53, -0.8, 0.22, 0.75, 0.08) }
const bolt = (k) => (c, p) => poly(c, p[k], [0.25, -1, -0.6, 0.12, -0.08, 0.12, -0.3, 1, 0.62, -0.2, 0.08, -0.2])
const note = (k) => (c, p) => { line(c, p[k], 0.15, [0.3, 0.55, 0.3, -0.8, 0.8, -0.55]); oval(c, p[k], 0, 0.6, 0.38, 0.28, -0.3) }
const quarter = (k, q) => (c, p) => shape(c, p[k], (o) => { const a = (q * Math.PI) / 2 + 0.08, b = a + Math.PI / 2 - 0.16; o.arc(0, 0, 0.95, a, b); o.arc(0, 0, 0.42, b - 0.08, a + 0.08, true) })
const GLIDER = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]
const glider = (k) => (c, p) => GLIDER.forEach(([i, j]) => box(c, p[k], -0.95 + i * 0.65, -0.95 + j * 0.65, 0.58, 0.58, 0.1))
const flame = (c, p) => { shape(c, p.a, (k) => { k.moveTo(0, -1); k.bezierCurveTo(0.9, -0.1, 0.8, 0.9, 0, 0.9); k.bezierCurveTo(-0.8, 0.9, -0.8, 0.1, 0, -1) }); shape(c, p.c, (k) => { k.moveTo(0, -0.1); k.bezierCurveTo(0.5, 0.3, 0.4, 0.8, 0, 0.8); k.bezierCurveTo(-0.4, 0.8, -0.4, 0.4, 0, -0.1) }) }
const gem = (k) => (c, p) => { poly(c, p[k], [-0.9, -0.25, -0.45, -0.75, 0.45, -0.75, 0.9, -0.25, 0, 0.9]); poly(c, p.hi, [-0.3, -0.25, 0, -0.7, 0.3, -0.25, 0, 0.75]); line(c, p.ink, 0.05, [-0.9, -0.25, 0.9, -0.25]) }
const pick = (c, p) => { line(c, p.b, 0.2, [-0.6, 0.85, 0.4, -0.45]); shape(c, p.hi, (k) => { k.moveTo(-0.55, -0.85); k.quadraticCurveTo(0.6, -0.95, 0.95, 0.35) }, 0.24) }
const sprout = (c, p) => { line(c, p.c, 0.14, [0, 0.9, 0, -0.1]); oval(c, p.c, -0.4, -0.25, 0.44, 0.22, 0.5); oval(c, p.c, 0.4, -0.4, 0.46, 0.22, -0.5) }
const sun = (c, p) => { for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; line(c, p.a, 0.13, [Math.cos(t) * 0.75, Math.sin(t) * 0.75, Math.cos(t), Math.sin(t)]) } dot(c, p.a, 0, 0, 0.58) }
const fish = (k) => (c, p) => { oval(c, p[k], -0.12, 0, 0.72, 0.42); poly(c, p[k], [0.45, 0, 1, -0.42, 1, 0.42]); dot(c, p.hi, -0.45, -0.08, 0.13); dot(c, p.ink, -0.47, -0.08, 0.06); arc(c, p.hi, 0.06, -0.1, 0, 0.24, -1, 1) }
const hook = (c, p) => { line(c, p.hi, 0.14, [0.25, -1, 0.25, 0.3]); arc(c, p.hi, 0.14, -0.1, 0.35, 0.35, 0, Math.PI); poly(c, p.hi, [-0.45, 0, -0.62, 0.4, -0.25, 0.35]) }
const wave = (c, col, y, a = 2.4) => shape(c, col, (k) => { k.moveTo(-2, 64); for (let x = -2; x <= 102; x += 2) k.lineTo(x, y + Math.sin(x * 0.22 + y) * a); k.lineTo(102, 64) })

export default {
  'tower-defense': {
    bits: [tower, (c, p) => { dot(c, p.a, 0, 0, 0.75); dot(c, p.hi, -0.25, -0.1, 0.16); dot(c, p.hi, 0.25, -0.1, 0.16) }, tower],
    art(c, p) {
      field(c, p.bg); const path = (k) => { k.moveTo(-4, 14); k.bezierCurveTo(40, 8, 26, 34, 50, 34); k.bezierCurveTo(76, 34, 66, 54, 104, 50) }; shape(c, p.c, path, 11); shape(c, p.hi, path, 7)
      for (const [x, y] of [[6, 13.4], [18, 13], [31, 23]]) { dot(c, p.a, x, y, 4); dot(c, p.hi, x - 1.2, y - 0.8, 0.9); dot(c, p.hi, x + 1.4, y - 0.8, 0.9) } at(c, 62, 16, 15, 0, (k) => tower(k, p)); at(c, 28, 47, 13, 0, (k) => tower(k, { ...p, b: p.a })); line(c, p.a, 1.3, [55, 8, 38, 21]); star(c, p.a, 36, 22, 4, 7)
    },
  },
  'mini-rts': {
    bits: [banner('b'), sword, banner('a')],
    art(c, p) {
      field(c, p.bg); poly(c, p.c, [-2, 64, -2, 46, 24, 32, 44, 46, 66, 28, 102, 50, 102, 64]); at(c, 22, 25, 17, 0, (k) => banner('b')(k, p)); at(c, 78, 23, 17, 0, (k) => banner('a')(k, p)); at(c, 50, 30, 23, 0.75, (k) => sword(k, p)); at(c, 50, 30, 23, -0.75, (k) => sword(k, p))
      for (const x of [16, 27, 38, 62, 73, 84]) { dot(c, p.ink, x, 52, 2.6); box(c, p.ink, x - 3, 55, 6, 8, 2) }
    },
  },
  'city-builder': {
    bits: [house('a', 1.9), house('b', 1.3), house('a', 1.6)],
    art(c, p) {
      field(c, p.bg); dot(c, p.c, 78, 16, 10); [['b', 10, 1.3], ['a', 25, 1.9], ['c', 40, 1.1], ['b', 55, 2], ['a', 70, 1.4], ['b', 86, 1.7]].forEach(([k, x, h]) => at(c, x, 35, 18, 0, (q) => house(k, h)(q, p)))
      box(c, p.ink, 0, 53, 100, 10); for (let i = 0; i < 6; i++) box(c, p.c, 3 + i * 18, 57, 9, 1.3); line(c, p.ink, 1.3, [55, 17, 55, 6, 74, 6]); line(c, p.ink, 0.8, [71, 6, 71, 13]); box(c, p.a, 68.6, 13, 5, 4)
    },
  },
  'snake-ai': {
    bits: [apple, (c, p) => { line(c, p.c, 0.36, [-0.8, 0.5, -0.2, 0.5, -0.2, -0.4, 0.7, -0.4]); dot(c, p.hi, 0.7, -0.45, 0.1) }, apple],
    art(c, p) {
      field(c, p.bg); grid(10, 6, (i, j) => { if ((i + j) % 2) box(c, '#ffffff0d', i * 10.4, j * 10.4, 10.4, 10.4) }); const s = [10, 52, 10, 26, 31, 26, 31, 47, 52, 47, 52, 16, 66, 16]; line(c, p.c, 9, s); line(c, p.ink, 1, s)
      dot(c, p.c, 67, 16, 6.6); dot(c, p.hi, 68.5, 13.4, 1.9); dot(c, p.ink, 69, 13.4, 0.9); line(c, p.b, 1.2, [73, 17, 78, 17]); at(c, 85, 18, 8, 0, (k) => apple(k, p)); const n = [[70, 38], [70, 54], [82, 34], [82, 46], [82, 58], [94, 46]]; for (const a of [0, 1]) for (const b of [2, 3, 4]) line(c, p.a, 0.7, [...n[a], ...n[b]]); for (const b of [2, 3, 4]) line(c, p.a, 0.7, [...n[b], ...n[5]]); n.forEach(([x, y]) => dot(c, p.a, x, y, 2.6))
    },
  },
  sokoban: {
    bits: [crate, (c, p) => { arc(c, p.b, 0.2, 0, 0, 0.7); dot(c, p.b, 0, 0, 0.28) }, crate],
    art(c, p) {
      field(c, p.bg); grid(7, 4, (i, j) => { if (j === 0 || i === 6) { box(c, p.ink, 1 + i * 14.2, 1 + j * 15, 13.2, 14, 1.4) } }); for (const [x, y] of [[78, 38], [78, 53]]) { arc(c, p.b, 1.7, x, y, 4.6); dot(c, p.b, x, y, 1.6) }
      at(c, 50, 38, 9.4, 0, (k) => crate(k, p)); at(c, 22, 53, 7.6, 0, (k) => crate(k, p)); dot(c, p.b, 29, 28, 5.4); box(c, p.c, 23, 34, 12, 14, 4); line(c, p.c, 3, [33, 37, 40, 37]); line(c, p.ink, 2.6, [26, 48, 25, 53]); line(c, p.ink, 2.6, [32, 48, 33, 53]); line(c, p.a, 1.3, [61, 38, 68, 38])
    },
  },
  whack: {
    bits: [hammer, mole, hammer],
    art(c, p) {
      field(c, p.bg); for (const [x, y] of [[20, 50], [50, 53], [81, 49]]) oval(c, p.ink, x, y, 14, 5); c.save(); c.beginPath(); c.rect(0, 0, 100, 53); c.clip(); at(c, 50, 43, 14, 0, (k) => mole(k, p)); at(c, 20, 50, 11, 0, (k) => mole(k, p)); c.restore()
      at(c, 71, 20, 16, -0.65, (k) => hammer(k, p)); star(c, p.a, 49, 23, 6, 8, 0.4); for (const [x, y] of [[38, 16], [44, 10]]) line(c, p.hi, 1.2, [x, y, x + 3, y + 5])
    },
  },
  simon: {
    bits: [quarter('a', 0), quarter('b', 1), quarter('c', 2)],
    art(c, p) { field(c, p.bg); dot(c, p.ink, 50, 31, 31); at(c, 50, 31, 30, 0, (k) => [['a', 2], ['b', 3], ['c', 1], ['hi', 0]].forEach(([q, n]) => quarter(q, n)(k, p))); dot(c, p.hi, 50, 31, 7); for (let i = 1; i < 4; i++) arc(c, p.b, 1.2, 50, 31, 30 + i * 5, -1.2, -0.35); for (let i = 1; i < 4; i++) arc(c, p.c, 1.2, 50, 31, 30 + i * 5, 1.95, 2.8) },
  },
  reaction: {
    bits: [bolt('a'), (c, p) => { dot(c, p.c, 0, 0, 0.85); dot(c, p.hi, 0, 0, 0.5) }, bolt('b')],
    art(c, p) { field(c, p.bg); for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8; line(c, p.c, 1.4, [50 + Math.cos(t) * 32, 31 + Math.sin(t) * 32, 50 + Math.cos(t) * 60, 31 + Math.sin(t) * 60]) } dot(c, p.ink, 50, 31, 27); dot(c, p.c, 50, 31, 24); at(c, 50, 31, 20, 0.1, (k) => bolt('a')(k, p)); text(c, p.hi, '183 ms', 83, 54, 7) },
  },
  'rhythm-tap': {
    bits: [note('a'), (c, p) => box(c, p.b, -0.9, -0.3, 1.8, 0.6, 0.25), note('c')],
    art(c, p) {
      field(c, p.bg); const k = [p.a, p.b, p.c, p.hi]; for (let i = 0; i < 4; i++) { box(c, p.ink, 13 + i * 19, 0, 17.4, 62); box(c, k[i] + '33', 13 + i * 19, 30, 17.4, 32); arc(c, k[i], 1.5, 21.7 + i * 19, 53, 6) }
      [[0, 8], [0, 34], [1, 20], [2, 3], [2, 45], [3, 27]].forEach(([i, y]) => box(c, k[i], 14.4 + i * 19, y, 14.6, 6, 2.4)); dot(c, k[2], 59.7, 53, 4.6); star(c, p.hi, 59.7, 53, 3, 4, 0.35); at(c, 6, 20, 6, 0, (q) => note('b')(q, p)); at(c, 93, 42, 6, 0, (q) => note('a')(q, p))
    },
  },
  'bullet-hell': {
    bits: [(c, p) => { for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; oval(c, p.b, Math.cos(t) * 0.7, Math.sin(t) * 0.7, 0.26, 0.13, t) } dot(c, p.a, 0, 0, 0.3) }, (c, p) => dot(c, p.c, 0, 0, 0.4)],
    art(c, p) {
      field(c, p.bg); for (let r = 1; r < 6; r++) for (let i = 0; i < 14; i++) { const t = (i * Math.PI) / 7 + r * 0.22, d = r * 9.6; oval(c, [p.b, p.a, p.c][r % 3], 50 + Math.cos(t) * d, 21 + Math.sin(t) * d, 1.3 + r * 0.32, 0.9 + r * 0.16, t) }
      star(c, p.hi, 50, 21, 8, 8, 0.6); dot(c, p.b, 50, 21, 3.6); dot(c, p.bg, 50, 54, 8); poly(c, p.hi, [50, 47, 56, 60, 50, 57, 44, 60]); dot(c, p.b, 50, 55, 1.3)
    },
  },
  'game-of-life': {
    bits: [glider('a'), glider('b'), (c, p) => { for (const x of [-0.95, -0.3, 0.35]) box(c, p.c, x, -0.3, 0.58, 0.58, 0.1) }],
    art(c, p) {
      field(c, p.bg); const s = 7.6, on = (list, k) => list.forEach(([i, j]) => box(c, k, 0.6 + i * s, 0.4 + j * s, s - 0.8, s - 0.8, 1.2)); grid(13, 8, (i, j) => box(c, '#ffffff66', 0.6 + i * s, 0.4 + j * s, s - 0.8, s - 0.8, 1.2))
      on(GLIDER.map(([i, j]) => [i + 2, j + 1]), p.a); on(GLIDER.map(([i, j]) => [i + 5, j + 4]), p.b); on([[9, 1], [10, 1], [11, 1], [10, 6], [11, 6], [10, 7], [11, 7]], p.c); on([[1, 6], [2, 6], [1, 7], [2, 7]], p.ink)
    },
  },
  powder: {
    bits: [flame, (c, p) => { for (const [x, y] of [[-0.6, -0.5], [0.1, -0.7], [0.5, 0], [-0.3, 0.2], [0.1, 0.7]]) box(c, p.c, x, y, 0.3, 0.3) }, (c, p) => shape(c, p.b, (k) => { k.moveTo(0, -0.95); k.bezierCurveTo(0.9, 0.1, 0.7, 0.9, 0, 0.9); k.bezierCurveTo(-0.7, 0.9, -0.9, 0.1, 0, -0.95) })],
    art(c, p) {
      field(c, p.bg); poly(c, p.ink, [38, -2, 62, -2, 53, 11, 47, 11]); for (let i = 0; i < 26; i++) box(c, p.c, 47.5 + ((i * 7) % 5), 11 + i * 1.3, 1.5, 1.5); poly(c, p.c, [14, 64, 50, 36, 86, 64]); poly(c, '#ffffff44', [50, 36, 60, 44, 46, 64, 14, 64])
      wave(c, p.b, 54, 1.4); at(c, 15, 40, 12, 0, (k) => flame(k, p)); at(c, 85, 43, 9, 0, (k) => flame(k, p))
    },
  },
  'idle-miner': {
    bits: [gem('b'), pick, gem('a')],
    art(c, p) {
      field(c, p.bg); poly(c, p.ink, [-2, 64, -2, 40, 18, 28, 34, 44, 58, 38, 80, 26, 102, 42, 102, 64]); at(c, 30, 47, 11, -0.2, (k) => gem('b')(k, p)); at(c, 74, 46, 13, 0.2, (k) => gem('a')(k, p)); at(c, 52, 53, 7, 0, (k) => gem('c')(k, p)); at(c, 50, 22, 22, 0.15, (k) => pick(k, { ...p, b: p.a })); star(c, p.hi, 88, 14, 3, 4, 0.3); star(c, p.hi, 13, 16, 4, 4, 0.3)
    },
  },
  'farming-sim': {
    bits: [sprout, sun, sprout],
    art(c, p) {
      field(c, p.bg); at(c, 78, 17, 13, 0, (k) => sun(k, p)); box(c, p.b, 9, 13, 20, 18); poly(c, p.a, [6, 14, 19, 3, 32, 14]); box(c, p.hi, 15, 20, 8, 11); poly(c, p.ink, [-2, 32, 102, 28, 102, 64, -2, 64])
      for (const [a, b] of [[24, -14], [41, 22], [59, 60], [76, 104]]) poly(c, p.shell, [a, 30, a + 5, 30, b + 15, 64, b, 64]); for (const [x, y, s] of [[26, 41, 6], [47, 40, 6], [68, 39, 6], [19, 54, 9], [50, 54, 9], [82, 53, 9]]) at(c, x, y, s, 0, (k) => sprout(k, p))
    },
  },
  'fishing-sim': {
    bits: [fish('a'), fish('b'), hook],
    art(c, p) {
      field(c, p.a); wave(c, p.c, 21); wave(c, p.bg, 33); poly(c, p.b, [16, 14, 48, 14, 42, 23, 22, 23]); line(c, p.ink, 1.4, [32, 14, 32, 5, 60, 3]); line(c, p.hi, 0.8, [60, 3, 60, 34]); at(c, 58.6, 39, 6, 0, (k) => hook(k, p)); at(c, 78, 46, 14, 0, (k) => fish('b')(k, p)); at(c, 24, 48, 10, Math.PI, (k) => fish('a')(k, p)); for (const [x, y, r] of [[58, 53, 1.6], [62, 57, 1], [12, 38, 1.4]]) arc(c, p.hi, 0.7, x, y, r)
    },
  },
}
