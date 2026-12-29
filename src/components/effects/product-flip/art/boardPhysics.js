// Label art: Board, Physics and Runner packs.
import { box, dot, oval, poly, line, arc, shape, at, star, grid, field } from './brush'

const disc = (k, rim = 'ink') => (c, p) => { dot(c, p[k], 0, 0, 0.9); arc(c, p[rim], 0.1, 0, 0, 0.58) }
const crown = (c, p) => poly(c, p.b, [-0.8, 0.6, -0.9, -0.5, -0.4, 0, 0, -0.8, 0.4, 0, 0.9, -0.5, 0.8, 0.6])
const marble = (k) => (c, p) => { dot(c, p[k], 0, 0, 0.85); dot(c, p.hi, -0.28, -0.3, 0.2) }
const flipper = (c, p) => { shape(c, p.a, (k) => { k.arc(-0.65, 0, 0.32, 1.7, 4.6); k.arc(0.8, 0.1, 0.16, 4.6, 1.7) }); dot(c, p.hi, -0.65, 0, 0.14) }
const bumper = (c, p) => { dot(c, p.b, 0, 0, 0.92); dot(c, p.hi, 0, 0, 0.66); star(c, p.a, 0, 0, 0.5) }
const pin = (c, p) => { line(c, p.ink, 0.12, [-0.3, -0.95, -0.3, 0.95]); poly(c, p.b, [-0.24, -0.95, 0.8, -0.55, -0.24, -0.15]) }
const golfball = (c, p) => { dot(c, p.hi, 0, 0, 0.7); for (const [x, y] of [[-0.2, -0.2], [0.15, -0.28], [0.05, 0.1], [-0.28, 0.2], [0.35, 0.12]]) dot(c, p.c, x, y, 0.07) }
const sling = (c, p) => { line(c, p.ink, 0.3, [0, 1, 0, 0.2, -0.55, -0.75]); line(c, p.ink, 0.3, [0, 0.2, 0.55, -0.75]); line(c, p.b, 0.14, [-0.55, -0.65, 0, -0.2, 0.55, -0.65]) }
const candy = (c, p) => { poly(c, p.a, [-0.45, 0, -1, -0.45, -1, 0.45]); poly(c, p.a, [0.45, 0, 1, -0.45, 1, 0.45]); dot(c, p.b, 0, 0, 0.58); arc(c, p.hi, 0.12, 0, 0, 0.3, 3.4, 6) }
const scissors = (c, p) => { line(c, p.hi, 0.2, [-0.2, 0.15, 0.95, -0.55]); line(c, p.hi, 0.2, [-0.2, -0.15, 0.95, 0.55]); arc(c, p.c, 0.18, -0.6, -0.4, 0.27); arc(c, p.c, 0.18, -0.6, 0.4, 0.27); dot(c, p.ink, 0.1, 0, 0.09) }
const sled = (c, p) => { line(c, p.a, 0.14, [-0.9, 0.55, 0.7, 0.55, 0.95, 0.25]); box(c, p.b, -0.7, 0.2, 1.3, 0.2, 0.08); box(c, p.c, -0.35, -0.4, 0.55, 0.65, 0.2); dot(c, p.hi, 0, -0.65, 0.28); line(c, p.b, 0.16, [-0.15, -0.38, -0.85, -0.55]) }
const bird = (c, p) => { oval(c, p.c, 0, 0, 0.85, 0.7); oval(c, p.hi, -0.35, 0.08, 0.4, 0.26, -0.3); dot(c, p.hi, 0.38, -0.25, 0.26); dot(c, p.ink, 0.46, -0.24, 0.12); poly(c, p.b, [0.62, -0.02, 1.15, 0.14, 0.6, 0.34]) }
const cloud = (c, p) => { dot(c, p.hi, -0.45, 0.1, 0.4); dot(c, p.hi, 0.05, -0.15, 0.52); dot(c, p.hi, 0.55, 0.12, 0.36); box(c, p.hi, -0.6, 0.05, 1.25, 0.45, 0.2) }
const hopper = (c, p) => { box(c, p.b, -0.55, -0.75, 1.1, 1.2, 0.5); for (const s of [-0.25, 0.25]) { dot(c, p.hi, s, -0.3, 0.2); dot(c, p.ink, s + 0.04, -0.3, 0.1) } line(c, p.ink, 0.13, [-0.3, 0.45, -0.38, 0.9]); line(c, p.ink, 0.13, [0.3, 0.45, 0.38, 0.9]); line(c, p.ink, 0.09, [-0.15, 0.05, 0.15, 0.05]) }
const ledge = (k) => (c, p) => { box(c, p[k], -1, -0.2, 2, 0.4, 0.2) }
const icicles = (c, p) => { box(c, p.hi, -1, -0.5, 2, 0.4, 0.12); for (const x of [-0.7, -0.2, 0.3, 0.75]) poly(c, p.c, [x - 0.2, -0.1, x + 0.2, -0.1, x, x > 0 ? 0.6 : 0.85]) }
const train = (c, p) => { box(c, p.a, -0.75, -0.9, 1.5, 1.7, 0.35); box(c, p.ink, -0.52, -0.62, 1.04, 0.6, 0.14); dot(c, p.c, -0.42, 0.35, 0.16); dot(c, p.c, 0.42, 0.35, 0.16); box(c, p.hi, -0.16, 0.2, 0.32, 0.3, 0.06) }
const temple = (c, p) => { poly(c, p.a, [-1, -0.35, 0, -0.95, 1, -0.35]); for (const x of [-0.75, -0.25, 0.25, 0.75]) box(c, p.hi, x - 0.12, -0.28, 0.24, 0.9); box(c, p.a, -1, 0.62, 2, 0.25) }
const runner = (c, p, k = 'ink') => { dot(c, p[k], 0.12, -0.75, 0.2); line(c, p[k], 0.24, [0.05, -0.4, -0.08, 0.1]); line(c, p[k], 0.17, [-0.08, 0.12, 0.38, 0.35, 0.25, 0.85]); line(c, p[k], 0.17, [-0.08, 0.12, -0.35, 0.5, -0.85, 0.5]); line(c, p[k], 0.14, [0.02, -0.35, 0.45, -0.1, 0.7, -0.35]); line(c, p[k], 0.14, [0.02, -0.35, -0.45, -0.25, -0.5, 0.1]) }

export default {
  'connect-four': {
    bits: [marble('a'), marble('b'), marble('a')],
    art(c, p) {
      field(c, p.bg); at(c, 50, 9, 8, 0, (k) => marble('b')(k, p)); box(c, p.c, 6, 17, 88, 50, 5); const m = ['...b...', 'b.aab..', 'abbaaba']
      grid(7, 3, (i, j) => dot(c, { a: p.a, b: p.b }[m[j][i]] ?? p.ink, 14 + i * 12, 26 + j * 13.6, 5.2))
    },
  },
  reversi: {
    bits: [(c, p) => dot(c, p.hi, 0, 0, 0.85), (c, p) => dot(c, p.ink, 0, 0, 0.85), (c, p) => oval(c, p.a, 0, 0, 0.85, 0.35, 0.4)],
    art(c, p) {
      field(c, p.bg); grid(7, 4, (i, j) => box(c, p.c, 1.4 + i * 14, 2.4 + j * 14.6, 13, 13.6, 1)); const m = '..hk...hhkkh...kkhh....hk..'
      grid(7, 4, (i, j) => { const ch = m[j * 7 + i], x = 7.9 + i * 14, y = 9.2 + j * 14.6; if (ch === 'h' || ch === 'k') { dot(c, '#00000033', x, y + 1, 5.6); dot(c, ch === 'h' ? p.hi : p.ink, x, y, 5.5) } })
      oval(c, p.ink, 65, 40, 12, 5.4, -0.45); oval(c, p.hi, 64.2, 38, 12, 5.4, -0.45); line(c, p.a, 1.4, [78, 24, 82, 30, 80, 38])
    },
  },
  checkers: {
    bits: [disc('a'), disc('hi'), crown],
    art(c, p) {
      field(c, p.bg); at(c, 50, 31, 1, 0.12, (k) => { grid(9, 6, (i, j) => { if ((i + j) % 2) box(k, p.ink, -63 + i * 14, -42 + j * 14, 14, 14) }) })
      const D = (x, y, col) => { oval(c, '#00000044', x, y + 4, 12.5, 8); oval(c, p.ink, x, y + 2.6, 12, 7.6); oval(c, col, x, y, 12, 7.6); oval(c, '#00000022', x, y, 7.6, 4.6) }
      D(24, 44, p.hi); D(24, 38, p.hi); D(74, 18, p.hi); D(62, 47, p.a); D(62, 40.6, p.a); D(62, 34, p.a); at(c, 62, 26, 8, 0, (k) => crown(k, p)); D(24, 14, p.c)
    },
  },
  'nine-mens-morris': {
    bits: [disc('a', 'hi'), (c, p) => { line(c, p.b, 0.14, [-0.85, -0.85, 0.85, -0.85, 0.85, 0.85, -0.85, 0.85], true); line(c, p.b, 0.14, [-0.42, -0.42, 0.42, -0.42, 0.42, 0.42, -0.42, 0.42], true) }, disc('b', 'hi')],
    art(c, p) {
      field(c, p.bg); for (const r of [27, 18, 9]) line(c, p.ink, 1.6, [50 - r * 1.5, 31 - r, 50 + r * 1.5, 31 - r, 50 + r * 1.5, 31 + r, 50 - r * 1.5, 31 + r], true)
      line(c, p.ink, 1.6, [9.5, 31, 36.5, 31]); line(c, p.ink, 1.6, [63.5, 31, 90.5, 31]); line(c, p.ink, 1.6, [50, 4, 50, 22]); line(c, p.ink, 1.6, [50, 40, 50, 58])
      ;[['a', 9.5, 4], ['a', 50, 4], ['a', 90.5, 4], ['b', 23, 31], ['b', 63.5, 40], ['b', 77, 13], ['a', 36.5, 22], ['b', 50, 58], ['c', 9.5, 58]].forEach(([k, x, y]) => at(c, x, y, 6.4, 0, (q) => disc(k, 'hi')(q, p)))
    },
  },
  'chinese-checkers': {
    bits: [marble('a'), (c, p) => star(c, p.c, 0, 0, 1, 6, 0.58), marble('b')],
    art(c, p) {
      field(c, p.bg); star(c, p.ink, 50, 31, 44, 6, 0.58); star(c, p.c, 50, 31, 41, 6, 0.58)
      for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const x = 50 + (i + (j % 2 ? 0.5 : 0)) * 8.2, y = 31 + j * 7.4; if (Math.abs(x - 50) > 37 - Math.abs(j) * 4.4) continue; const col = x < 26 ? p.b : x > 74 ? p.a : (i * 3 + j * 5) % 7 === 0 ? p.a : (i + j * 2) % 6 === 0 ? p.b : null; dot(c, col ?? p.bg, x, y, col ? 3.4 : 1.7); if (col) dot(c, p.hi, x - 1, y - 1.1, 0.8) }
    },
  },
  pinball: {
    bits: [bumper, flipper, (c, p) => dot(c, p.hi, 0, 0, 0.6)],
    art(c, p) {
      field(c, p.bg); poly(c, p.c, [0, 30, 26, 56, 26, 62, 0, 62]); poly(c, p.c, [100, 30, 74, 56, 74, 62, 100, 62])
      at(c, 26, 17, 12, 0, (k) => bumper(k, p)); at(c, 72, 15, 12, 0.3, (k) => bumper(k, { ...p, b: p.a, a: p.b })); at(c, 50, 31, 9, 0, (k) => bumper(k, p))
      at(c, 36, 52, 12, 0.35, (k) => flipper(k, p)); c.save(); c.translate(64, 52); c.scale(-1, 1); at(c, 0, 0, 12, -0.45, (k) => flipper(k, p)); c.restore()
      dot(c, p.hi, 49, 44, 3.6); line(c, p.hi, 0.9, [51.5, 48.5, 54, 53])
    },
  },
  golf: {
    bits: [pin, golfball, pin],
    art(c, p) {
      field(c, p.bg); dot(c, p.c, 82, 12, 8); oval(c, p.a, 54, 60, 72, 26); oval(c, '#ffffff2b', 58, 56, 48, 14); oval(c, p.ink, 69, 47, 6, 2.2)
      line(c, p.ink, 1.5, [69, 47, 69, 9]); poly(c, p.b, [69.6, 9, 89, 15, 69.6, 21]); at(c, 25, 50, 7, 0, (k) => golfball(k, { ...p, c: p.ink })); for (let i = 0; i < 6; i++) dot(c, p.hi, 35 + i * 5.2, 48 - Math.sin(i * 0.55) * 5, 0.9)
    },
  },
  'angry-slings': {
    bits: [sling, (c, p) => { dot(c, p.b, 0, 0, 0.7); dot(c, p.hi, -0.2, -0.2, 0.16) }, (c, p) => box(c, p.c, -0.7, -0.7, 1.4, 1.4, 0.1)],
    art(c, p) {
      field(c, p.bg); box(c, p.a, 0, 54, 100, 10); at(c, 19, 40, 15, 0, (k) => sling(k, p))
      for (let i = 0; i < 6; i++) dot(c, p.hi, 28 + i * 5.6, 26 - Math.sin(i * 0.52 + 0.3) * 13, 1 + i * 0.12); dot(c, p.b, 60, 21, 5); dot(c, p.hi, 58.6, 19.4, 1.2)
      box(c, p.c, 69, 40, 6, 14, 0.8); box(c, p.c, 87, 40, 6, 14, 0.8); box(c, p.ink, 66, 36, 30, 4.4, 0.8); box(c, p.c, 74, 22, 5, 14, 0.8); at(c, 87, 23, 1, 0.35, (k) => box(k, p.c, -2.5, -7, 5, 14, 0.8)); at(c, 80, 17, 1, 0.14, (k) => box(k, p.ink, -11, -2, 22, 4, 0.8)); star(c, p.hi, 68, 22, 5, 8, 0.45)
    },
  },
  'rope-cutter': {
    bits: [candy, scissors, candy],
    art(c, p) {
      field(c, p.bg); for (const x of [20, 80]) dot(c, p.hi, x, 7, 3); line(c, p.c, 1.8, [20, 7, 48, 34]); line(c, p.c, 1.8, [80, 7, 69, 18]); line(c, p.c, 1.8, [63, 24, 52, 34]); at(c, 78, 25, 14, 2.6, (k) => scissors(k, p)); at(c, 50, 39, 13, 0.12, (k) => candy(k, p))
      shape(c, p.a, (k) => k.arc(50, 69, 18, Math.PI, 0)); shape(c, p.ink, (k) => k.ellipse(50, 62, 8, 5, 0, Math.PI, 0)); for (const s of [-1, 1]) dot(c, p.hi, 50 + s * 9.5, 57.6, 1.8)
    },
  },
  'line-rider': {
    bits: [sled, (c, p) => shape(c, p.a, (k) => { k.moveTo(-1, -0.6); k.bezierCurveTo(-0.3, -0.6, -0.3, 0.6, 0.2, 0.5); k.bezierCurveTo(0.6, 0.4, 0.6, -0.1, 1, -0.2) }, 0.14)],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 14; i++) dot(c, p.hi, (i * 31 + 7) % 100, (i * 19) % 40, 0.8)
      const hill = (k) => { k.moveTo(-2, 14); k.bezierCurveTo(24, 16, 26, 52, 46, 52); k.bezierCurveTo(62, 52, 62, 30, 74, 30); k.bezierCurveTo(86, 30, 88, 44, 102, 46) }
      c.save(); shape(c, p.c, (k) => { hill(k); k.lineTo(102, 64); k.lineTo(-2, 64) }); c.restore(); shape(c, p.ink, hill, 2.2); at(c, 27, 29, 12, 0.95, (k) => sled(k, { ...p, c: p.hi })); arc(c, p.a, 1.2, 74, 30, 14, 4, 5.4)
    },
  },
  flappy: {
    bits: [bird, cloud, bird],
    art(c, p) {
      field(c, p.bg); at(c, 82, 13, 11, 0, (k) => cloud(k, p)); at(c, 16, 47, 10, 0, (k) => cloud(k, p))
      const pipe = (x, y, h) => { box(c, p.a, x, y, 15, h); box(c, p.hi, x + 2.4, y, 2.4, h) }; pipe(62, -2, 14); box(c, p.a, 59.5, 10, 20, 6, 1.2); pipe(62, 48, 20); box(c, p.a, 59.5, 44, 20, 6, 1.2)
      at(c, 37, 30, 15, -0.25, (k) => bird(k, p)); for (let i = 0; i < 3; i++) line(c, p.hi, 1.4, [6 + i * 2, 27 + i * 6, 15, 27 + i * 6])
    },
  },
  'doodle-jump': {
    bits: [hopper, ledge('c'), ledge('a')],
    art(c, p) {
      field(c, p.bg); for (let i = 1; i < 7; i++) line(c, '#ffffff66', 0.6, [0, i * 9, 100, i * 9]); [['c', 22, 52], ['a', 66, 44], ['c', 84, 23], ['c', 17, 20]].forEach(([k, x, y]) => at(c, x, y, 13, 0, (q) => ledge(k)(q, p)))
      at(c, 46, 26, 17, -0.08, (k) => hopper(k, p)); for (const s of [38, 46, 54]) line(c, p.ink, 1, [s, 47, s, 53])
    },
  },
  'icy-tower': {
    bits: [icicles, ledge('hi'), icicles],
    art(c, p) {
      field(c, p.ink); box(c, p.bg, 12, 0, 76, 62); grid(5, 5, (i, j) => box(c, '#ffffff0f', 13 + i * 16 - (j % 2) * 6, 1 + j * 13, 14.6, 11.6, 1))
      at(c, 32, 54, 18, 0, (k) => icicles(k, p)); at(c, 68, 36, 17, 0, (k) => icicles(k, p)); at(c, 33, 18, 15, 0, (k) => icicles(k, p)); at(c, 66, 17, 13, -0.1, (k) => runner(k, p, 'a')); line(c, p.b, 1.4, [48, 44, 52, 34]); line(c, p.b, 1.4, [54, 42, 57, 34])
    },
  },
  'subway-runner': {
    bits: [train, (c, p) => { dot(c, p.c, 0, 0, 0.6); arc(c, p.a, 0.1, 0, 0, 0.36) }, train],
    art(c, p) {
      field(c, p.bg); dot(c, p.c, 50, 18, 15); poly(c, p.ink, [44, 20, 56, 20, 112, 64, -12, 64])
      for (const [a, b] of [[46, 6], [48.6, 36], [51.4, 64], [54, 94]]) line(c, p.hi, 1.2, [a, 20, b, 64]); for (let i = 0; i < 5; i++) { const y = 23 + i * i * 2.3; line(c, '#ffffff55', 0.6 + i * 0.2, [44 - (y - 20) * 1.27, y, 56 + (y - 20) * 1.27, y]) }
      at(c, 24, 37, 14, 0, (k) => train(k, p)); at(c, 68, 25, 7, 0, (k) => train(k, { ...p, a: p.b })); at(c, 56, 46, 12, 0.05, (k) => runner(k, p, 'c'))
    },
  },
  'temple-runner': {
    bits: [temple, (c, p) => { oval(c, p.c, 0, 0, 0.35, 0.95, 0.5); line(c, p.ink, 0.06, [-0.4, 0.75, 0.4, -0.75]) }, temple],
    art(c, p) {
      field(c, p.bg); dot(c, p.b, 74, 17, 12); at(c, 38, 23, 25, 0, (k) => temple(k, p)); poly(c, p.c, [0, 45, 46, 45, 40, 64, 0, 64]); poly(c, p.c, [62, 45, 100, 45, 100, 64, 68, 64])
      at(c, 55, 36, 11, 0.15, (k) => runner(k, p, 'hi')); for (const x of [84, 92, 7]) line(c, p.c, 1.6, [x, 0, x + 2, 12, x - 1, 22]); for (const [x, y] of [[85, 12], [93, 18], [7, 14]]) oval(c, p.c, x + 3, y, 3.4, 1.6, 0.5)
    },
  },
}
