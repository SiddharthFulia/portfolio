// Label art: Board, Physics and Runner packs. bits = scenery pieces, art = the label.
// Each label shows the place and the hero of the game as it looks in src/pages/arcade.
import { box, dot, oval, poly, line, arc, shape, at, star, grid, field, pair, put, petals, specks } from './brush'
import { maple } from './shared'

const crown = (c, p) => poly(c, p.b, [-0.8, 0.6, -0.9, -0.5, -0.4, 0, 0, -0.8, 0.4, 0, 0.9, -0.5, 0.8, 0.6])
const marble = (k) => (c, p) => { dot(c, p[k], 0, 0, 0.85); dot(c, p.hi, -0.28, -0.3, 0.2) }
const pin = (c, p) => { line(c, p.ink, 0.12, [-0.3, -0.95, -0.3, 0.95]); poly(c, p.b, [-0.24, -0.95, 0.8, -0.55, -0.24, -0.15]) }
const golfball = (c, p) => { dot(c, p.hi, 0, 0, 0.7); for (const [x, y] of [[-0.2, -0.2], [0.15, -0.28], [0.05, 0.1], [-0.28, 0.2], [0.35, 0.12]]) dot(c, p.c, x, y, 0.07) }

/* ── the board on the pond ── */
const koi = (c, p) => {
  pair((s) => oval(c, p.hi, s * 0.36, -0.2, 0.26, 0.12, s * 0.7)); shape(c, p.b, (k) => { k.moveTo(-0.08, 0.5); k.quadraticCurveTo(-0.5, 0.9, -0.34, 1.16); k.quadraticCurveTo(0.02, 1, 0.1, 0.8); k.quadraticCurveTo(0.3, 1, 0.54, 0.98); k.quadraticCurveTo(0.44, 0.7, 0.16, 0.5) })
  const body = (k) => { k.moveTo(0, -1); k.bezierCurveTo(0.44, -0.9, 0.4, 0.1, 0.12, 0.7); k.lineTo(-0.08, 0.7); k.bezierCurveTo(-0.44, 0.1, -0.4, -0.9, 0, -1) }
  shape(c, p.hi, body); c.save(); c.beginPath(); body(c); c.clip(); oval(c, p.b, 0.06, -0.72, 0.26, 0.2, 0.3); oval(c, p.b, -0.16, -0.12, 0.3, 0.24, -0.4); oval(c, p.b, 0.12, 0.38, 0.2, 0.16); c.restore(); pair((s) => dot(c, p.ink, s * 0.2, -0.72, 0.06))
}
const pad = (c, p) => { shape(c, p.d, (k) => { k.moveTo(0, 0); k.arc(0, 0, 0.95, 0.35, 5.9) }); for (const t of [1.2, 2.2, 3.2, 4.2, 5.1]) line(c, `${p.ink}2b`, 0.05, [0, 0, Math.cos(t) * 0.8, Math.sin(t) * 0.8]) }

/* ── the table under the maple ── */
const draught = (k) => (c, p) => { oval(c, p.ink, 0, 0.26, 0.96, 0.62); oval(c, p[k], 0, 0, 0.96, 0.62); oval(c, `${p.hi}40`, 0, 0, 0.7, 0.43); oval(c, p[k], 0, 0.02, 0.6, 0.36) }

/* ── stones on the slab ── */
const agate = (c, p) => { dot(c, p.a, 0, 0, 0.9); for (const y of [-0.42, 0, 0.42]) shape(c, `${p.hi}b8`, (k) => { k.moveTo(-0.72 + Math.abs(y) * 0.5, y); k.bezierCurveTo(-0.3, y - 0.3, 0.1, y + 0.34, 0.74 - Math.abs(y) * 0.5, y - 0.06) }, 0.11); oval(c, p.hi, -0.34, -0.5, 0.18, 0.1, -0.6) }
const lapis = (c, p) => { dot(c, p.b, 0, 0, 0.9); for (const [x, y] of [[0.3, -0.36], [-0.44, 0.14], [0.12, 0.2], [0.46, 0.3], [-0.12, 0.56]]) dot(c, p.gold ?? p.hi, x, y, 0.09); oval(c, p.hi, -0.32, -0.46, 0.2, 0.12, -0.6) }
const lizard = (c, p) => { shape(c, p.c, (k) => { k.moveTo(0, 0.1); k.bezierCurveTo(0.1, 0.7, -0.5, 0.7, -0.3, 1.1) }, 0.16); pair((s) => { line(c, p.c, 0.12, [0, -0.36, s * 0.42, -0.42, s * 0.52, -0.68]); line(c, p.c, 0.12, [0, 0.14, s * 0.42, 0.2, s * 0.5, 0.46]) }); oval(c, p.c, 0, -0.1, 0.21, 0.44); oval(c, p.c, 0, -0.72, 0.21, 0.28); pair((s) => dot(c, p.ink, s * 0.13, -0.76, 0.06)); for (const y of [-0.34, -0.1, 0.14]) dot(c, `${p.ink}59`, 0, y, 0.07) }

/* ── the star among the stars ── */
const glass = (k) => (c, p) => { dot(c, p[k], 0, 0, 0.92); shape(c, `${p.hi}cc`, (q) => { q.moveTo(-0.6, 0.36); q.bezierCurveTo(-0.3, -0.5, 0.3, 0.5, 0.62, -0.32) }, 0.22); oval(c, p.hi, -0.34, -0.46, 0.2, 0.12, -0.6) }
const saturn = (c, p) => { dot(c, p.c, 0, 0, 0.56); c.save(); c.rotate(-0.4); c.scale(1, 0.32); arc(c, p.hi, 0.16, 0, 0, 0.92, -0.35, 3.5); c.restore() }

/* ── the table of the sun and the moon ── */
const flipper = (k) => (c, p) => { shape(c, p[k], (q) => { q.arc(-0.65, 0, 0.34, 1.7, 4.6); q.arc(0.8, 0.1, 0.18, 4.6, 1.7) }); line(c, p.hi, 0.18, [-0.6, 0, 0.7, 0.08]); dot(c, p.hi, -0.65, 0, 0.2); dot(c, p[k], -0.65, 0, 0.1) }
const dial = (c, p) => {
  for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8 + 0.2, x = Math.cos(t), y = Math.sin(t); poly(c, x < 0 ? p.a : p.hi, [x * 1.1, y * 1.1, x * 0.8 - y * 0.16, y * 0.8 + x * 0.16, x * 0.8 + y * 0.16, y * 0.8 - x * 0.16]) } dot(c, p.b, 0, 0, 0.86); dot(c, p.c, 0, 0, 0.76)
  shape(c, p.hi, (k) => { k.arc(0, 0, 0.76, -Math.PI / 2, Math.PI / 2); k.quadraticCurveTo(-0.62, 0, 0, -0.76) }); for (const [x, y, r] of [[0.2, -0.32, 0.12], [0.46, 0.06, 0.15], [0.08, 0.26, 0.1], [0.3, 0.48, 0.08]]) dot(c, `${p.d}80`, x, y, r)
}

/* ── the wood at night ── */
const jar = (c, p) => {
  dot(c, `${p.a}38`, 0, 0.1, 1.24); box(c, `${p.c}66`, -0.66, -0.56, 1.32, 1.46, 0.3); box(c, p.b, -0.5, -0.86, 1, 0.32, 0.08); for (const [x, y, r] of [[-0.26, -0.06, 0.17], [0.26, 0.2, 0.2], [-0.14, 0.52, 0.15], [0.3, -0.26, 0.11]]) { dot(c, `${p.a}59`, x, y, r * 1.9); dot(c, p.hi, x, y, r) } line(c, `${p.hi}b0`, 0.09, [-0.48, -0.3, -0.48, 0.44])
}
const twig = (c, p) => { // the branch with a temper
  poly(c, p.b, [-0.34, 1, -0.3, 0, -0.66, -0.62, -0.7, -0.94, -0.42, -0.96, -0.36, -0.66, 0, -0.26, 0.36, -0.66, 0.42, -0.96, 0.7, -0.94, 0.66, -0.62, 0.3, 0, 0.34, 1]); line(c, p.d, 0.13, [-0.56, -0.74, 0, -0.42, 0.56, -0.74])
  pair((s) => { line(c, p.ink, 0.08, [s * 0.22, 0.12, s * 0.06, 0.2]); dot(c, p.ink, s * 0.14, 0.32, 0.065) }); arc(c, p.ink, 0.07, 0, 0.7, 0.14, 3.6, 5.8); oval(c, p.d, -0.6, -1, 0.2, 0.09, -0.5)
}
const pine = (c, x, y, h, col) => { for (let i = 0; i < 3; i++) poly(c, col, [x - h * (0.2 + i * 0.06), y - h * (0.62 - i * 0.31), x, y - h * (1 - i * 0.24), x + h * (0.2 + i * 0.06), y - h * (0.62 - i * 0.31)]) }

/* ── the greenhouse ── */
const bulb = (c, p) => {
  shape(c, p.a, (k) => { k.moveTo(-0.13, -0.5); k.quadraticCurveTo(-0.3, -0.9, -0.12, -1.1); k.quadraticCurveTo(0.02, -0.9, 0.02, -0.7); k.quadraticCurveTo(0.1, -1, 0.3, -1.02); k.quadraticCurveTo(0.3, -0.7, 0.13, -0.5) }); for (const x of [-0.2, 0, 0.2]) line(c, p.hi, 0.06, [x, 0.7, x * 1.5, 0.98])
  shape(c, p.b, (k) => { k.moveTo(0, -0.66); k.bezierCurveTo(0.2, -0.3, 0.84, -0.24, 0.78, 0.26); k.bezierCurveTo(0.7, 0.82, -0.7, 0.82, -0.78, 0.26); k.bezierCurveTo(-0.84, -0.24, -0.2, -0.3, 0, -0.66) }); for (const s of [-1, 0, 1]) shape(c, `${p.hi}66`, (k) => { k.moveTo(0, -0.46); k.quadraticCurveTo(s * 0.6, 0.02, s * 0.3, 0.6) }, 0.07)
}
const pot = (c, p) => { poly(c, p.b, [-0.72, -0.3, 0.72, -0.3, 0.5, 0.9, -0.5, 0.9]); box(c, p.b, -0.88, -0.62, 1.76, 0.42, 0.08); box(c, `${p.ink}2e`, -0.72, -0.2, 1.44, 0.12) }
const freesia = (c, p) => { line(c, p.a, 0.1, [0, 0.95, 0, -0.1]); pair((s) => { line(c, p.a, 0.08, [0, 0.6, s * 0.44, 0.1]); oval(c, p.a, s * 0.4, 0.66, 0.42, 0.11, s * -0.7) }); for (const [x, y, r] of [[-0.5, 0, 0.36], [0.5, 0, 0.36], [0, -0.42, 0.5]]) { petals(c, p.c, x, y, r, 5, 0.36, -1.57); dot(c, p.hi, x, y, r * 0.24) } }

/* ── snow ── */
const rider = (c, p) => {
  shape(c, p.c, (k) => { k.moveTo(-0.9, 0.78); k.lineTo(0.66, 0.78); k.quadraticCurveTo(1.04, 0.78, 0.92, 0.4) }, 0.13); line(c, p.c, 0.08, [-0.5, 0.56, -0.5, 0.78]); line(c, p.c, 0.08, [0.36, 0.56, 0.36, 0.78]); box(c, p.c, -0.76, 0.44, 1.4, 0.15, 0.06); line(c, p.ink, 0.24, [-0.24, 0.3, 0.3, 0.3, 0.6, 0.34])
  box(c, p.a, -0.5, -0.34, 0.62, 0.8, 0.26); line(c, p.a, 0.2, [-0.12, -0.08, 0.38, 0.12]); dot(c, p.ink, 0.44, 0.13, 0.13); line(c, p.b, 0.18, [-0.14, -0.34, -0.8, -0.24]); dot(c, p.skin ?? p.hi, -0.12, -0.62, 0.31); shape(c, p.ink, (k) => k.arc(-0.12, -0.66, 0.33, Math.PI, 0)); box(c, p.hi, -0.48, -0.75, 0.72, 0.17, 0.08); dot(c, p.hi, -0.14, -1.03, 0.13); dot(c, p.ink, 0.06, -0.52, 0.045)
}

/* ── lanterns over the lake ── */
const kingfisher = (c, p) => {
  poly(c, p.ink, [0.5, -0.42, 1.36, -0.24, 0.5, -0.12]); poly(c, p.c, [-0.5, 0, -1.2, 0.12, -1.1, 0.42, -0.4, 0.36]); poly(c, p.c, [0, -0.66, -0.44, -1, -0.2, -0.56]); poly(c, p.c, [0.1, -0.62, -0.12, -1.08, 0.36, -0.7])
  oval(c, p.c, 0, 0, 0.74, 0.62); shape(c, p.b, (k) => { k.moveTo(0.7, 0); k.quadraticCurveTo(0.6, 0.66, -0.12, 0.6); k.quadraticCurveTo(0.2, 0.3, 0.2, 0) }); dot(c, p.c, 0.28, -0.3, 0.44); oval(c, p.hi, 0.3, 0.03, 0.2, 0.11, 0.3); dot(c, p.hi, 0.42, -0.34, 0.16); dot(c, p.ink, 0.46, -0.34, 0.09); shape(c, p.d, (k) => { k.moveTo(0.02, 0); k.quadraticCurveTo(-0.3, -0.3, -1, -0.62); k.quadraticCurveTo(-1, 0.1, -0.3, 0.34); k.quadraticCurveTo(0.04, 0.3, 0.02, 0) })
}
const lantern = (c, p) => { box(c, p.a, -0.5, -0.74, 1, 1.48, 0.1); for (const y of [-0.38, 0, 0.38]) line(c, p.b, 0.06, [-0.5, y, 0.5, y]); for (const y of [-0.94, 0.7]) box(c, p.b, -0.66, y, 1.32, 0.24, 0.06) }

/* ── up the beanstalk ── */
const radish = (c, p) => {
  pair((s) => { line(c, p.d, 0.13, [s * 0.24, 0.6, s * 0.3, 0.98, s * 0.46, 0.98]); line(c, p.b, 0.14, [s * 0.6, 0.1, s * 0.94, -0.16]) }); for (const t of [-0.8, 0.8, 0]) oval(c, p.a, Math.sin(t) * 0.42, -0.62 - Math.cos(t) * 0.3, 0.2, 0.44, t)
  shape(c, p.b, (k) => { k.moveTo(0, 0.86); k.bezierCurveTo(-0.5, 0.7, -0.76, 0.4, -0.72, -0.04); k.bezierCurveTo(-0.66, -0.72, 0.66, -0.72, 0.72, -0.04); k.bezierCurveTo(0.76, 0.4, 0.5, 0.7, 0, 0.86) }); shape(c, `${p.hi}8c`, (k) => { k.moveTo(0, 0.86); k.bezierCurveTo(-0.3, 0.76, -0.5, 0.62, -0.6, 0.44); k.quadraticCurveTo(0, 0.6, 0.6, 0.44); k.bezierCurveTo(0.5, 0.62, 0.3, 0.76, 0, 0.86) })
  pair((s) => { dot(c, p.hi, s * 0.24, -0.1, 0.21); dot(c, p.ink, s * 0.24 + 0.04, -0.16, 0.1) }); arc(c, p.ink, 0.06, 0, 0.18, 0.16, 0.4, 2.74)
}
const leafPad = (c, p) => { shape(c, p.a, (k) => { k.moveTo(-1, -0.08); k.quadraticCurveTo(0, -0.34, 1, -0.08); k.quadraticCurveTo(0, 0.62, -1, -0.08) }); line(c, p.d, 0.07, [-0.84, -0.03, 0.84, -0.03]) }
const cloud = (c, p) => { dot(c, p.hi, -0.45, 0.1, 0.4); dot(c, p.hi, 0.05, -0.15, 0.52); dot(c, p.hi, 0.55, 0.12, 0.36); box(c, p.hi, -0.6, 0.05, 1.25, 0.45, 0.2) }

/* ── the tower of ice ── */
const goat = (c, p) => {
  const leg = (...q) => { line(c, p.a, 0.18, q); dot(c, p.ink, q[q.length - 2], q[q.length - 1], 0.13) }
  leg(-0.44, 0.24, -0.72, 0.5, -1.02, 0.62); leg(-0.3, 0.3, -0.5, 0.66, -0.82, 0.88); leg(0.28, 0.16, 0.62, 0.32, 0.6, 0.58); leg(0.38, 0.06, 0.78, 0.1, 0.94, 0.32); oval(c, p.hi, -0.72, 0, 0.18, 0.1, 0.7)
  oval(c, p.a, -0.12, 0.1, 0.62, 0.36, -0.36); oval(c, p.hi, 0, 0.24, 0.4, 0.16, -0.36); for (const x of [0.2, 0.36]) shape(c, p.ink, (k) => { k.moveTo(x, -0.76); k.quadraticCurveTo(x - 0.06, -1.14, x - 0.46, -1.12) }, 0.12)
  oval(c, p.a, 0.02, -0.56, 0.22, 0.1, 0.5); oval(c, p.hi, 0.42, -0.5, 0.42, 0.32, 0.3); oval(c, p.a, 0.24, -0.62, 0.22, 0.17, 0.3); dot(c, p.ink, 0.4, -0.58, 0.075); dot(c, p.b, 0.78, -0.36, 0.07); line(c, p.b, 0.16, [0.02, -0.26, 0.4, -0.16]); dot(c, p.gold ?? p.hi, 0.28, -0.04, 0.12)
}
const icicles = (c, p) => { box(c, p.hi, -1, -0.5, 2, 0.4, 0.16); for (const x of [-0.72, -0.24, 0.24, 0.7]) poly(c, p.c, [x - 0.19, -0.14, x + 0.19, -0.14, x, x > 0 ? 0.5 : 0.8]) }
const ammonite = (k) => (c, p) => { shape(c, p[k], (q) => { for (let i = 0; i < 60; i++) { const t = i * 0.26, r = 0.1 + i * 0.0136; q.lineTo(Math.cos(t) * r, Math.sin(t) * r) } }, 0.14) }

/* ── two runners, seen from behind ── */
const fromBehind = (hair, coat, arms, legs, shoes, more) => (c) => {
  line(c, legs, 0.27, [0.13, 0.24, 0.2, 0.56, 0.12, 0.92]); line(c, shoes, 0.24, [0.12, 0.98, 0.2, 1]); line(c, legs, 0.27, [-0.13, 0.24, -0.26, 0.46]); line(c, shoes, 0.26, [-0.26, 0.56, -0.24, 0.72])
  line(c, arms, 0.2, [-0.28, -0.24, -0.62, 0, -0.5, 0.22]); line(c, arms, 0.2, [0.28, -0.24, 0.64, -0.12, 0.72, -0.42]); box(c, coat, -0.36, -0.42, 0.72, 0.76, 0.2); more?.(c); dot(c, hair, 0, -0.72, 0.38)
}
const ring = (k) => (c, p) => { arc(c, p[k], 0.42, 0, 0, 0.62); arc(c, `${p.hi}80`, 0.12, 0, 0, 0.7, 3.4, 5) }
const blaze = (c, p) => { shape(c, p.a, (k) => { k.moveTo(0, -1); k.bezierCurveTo(0.8, -0.2, 0.6, 0.3, 0, 0.3); k.bezierCurveTo(-0.6, 0.3, -0.66, -0.1, 0, -1) }); shape(c, p.hi, (k) => { k.moveTo(0, -0.46); k.bezierCurveTo(0.36, -0.06, 0.3, 0.24, 0, 0.24); k.bezierCurveTo(-0.3, 0.24, -0.32, 0, 0, -0.46) }); shape(c, p.ink, (k) => { k.moveTo(-0.72, 0.2); k.lineTo(0.72, 0.2); k.quadraticCurveTo(0.5, 0.74, 0, 0.74); k.quadraticCurveTo(-0.5, 0.74, -0.72, 0.2) }); box(c, p.d, -0.24, 0.72, 0.48, 0.5) }
const frond = (c, p) => { for (let i = 0; i < 6; i++) { const x = -0.7 + i * 0.28; oval(c, p.c, x, -0.3, 0.12, 0.44, 0.5); oval(c, p.c, x, 0.3, 0.12, 0.44, -0.5) } line(c, p.c, 0.1, [-0.95, 0, 0.95, 0]) }

export default {
  'connect-four': {
    bits: [marble('a'), marble('b'), marble('a')],
    art(c, p) {
      field(c, p.bg); at(c, 50, 9, 8, 0, (k) => marble('b')(k, p)); box(c, p.c, 6, 17, 88, 50, 5); const m = ['...b...', 'b.aab..', 'abbaaba']
      grid(7, 3, (i, j) => dot(c, { a: p.a, b: p.b }[m[j][i]] ?? p.ink, 14 + i * 12, 26 + j * 13.6, 5.2))
    },
  },
  reversi: {
    bits: [koi, pad, (c, p) => { dot(c, p.ink, 0.12, 0.12, 0.8); dot(c, p.hi, -0.08, -0.08, 0.8) }],
    art(c, p) {
      field(c, p.bg); for (const [x, y] of [[6, 8], [28, 34], [5, 40], [29, 4]]) arc(c, `${p.hi}59`, 1, x, y, 5, 3.6, 5.6); box(c, '#0000003d', 36, -4, 70, 72); box(c, p.a, 38, -4, 70, 72); line(c, p.c, 0.9, [40.4, -4, 40.4, 68])
      for (let i = 1; i < 4; i++) { line(c, `${p.c}a6`, 0.6, [40.4 + i * 15.4, -2, 40.4 + i * 15.4, 64]); line(c, `${p.c}a6`, 0.6, [40.4, i * 15.5, 102, i * 15.5]) }
      ;['.kk.', 'h.hk', 'khkh', '.kh.'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const x = 48.1 + i * 15.4, y = 7.7 + j * 15.5; dot(c, '#00000040', x + 0.8, y + 1.4, 6.4); dot(c, ch === 'h' ? p.hi : p.ink, x, y, 6.3); oval(c, ch === 'h' ? '#ffb8c84d' : '#ffffff26', x - 1.4, y - 1.8, 3, 2, -0.6) }))
      oval(c, p.ink, 65, 23.2, 2.9, 6.5); oval(c, p.hi, 63.6, 23.2, 2.7, 6.5); put(c, p, pad, 14, 53, 14, 0.8); petals(c, '#ff9fc0', 17, 50, 5.4, 8, 0.24); dot(c, p.c, 17, 50, 1.5); put(c, p, koi, 18, 21, 17.5, 0.5)
    },
  },
  checkers: {
    bits: [draught('a'), maple('c'), draught('hi')],
    art(c, p) {
      field(c, p.bg); at(c, 50, 31, 1, 0.12, (k) => { grid(9, 6, (i, j) => { if ((i + j) % 2) box(k, p.b, -63 + i * 14, -42 + j * 14, 14, 14) }) })
      const D = (x, y, red) => { oval(c, '#00000044', x, y + 4, 12.5, 8); oval(c, red ? '#8c1a19' : '#0d0605', x, y + 2.6, 12, 7.6); oval(c, red ? p.a : '#3a2826', x, y, 12, 7.6); oval(c, '#ffffff33', x, y, 8.6, 5.4); oval(c, red ? p.a : '#3a2826', x, y, 7.4, 4.5) }
      D(24, 44); D(24, 38); D(72, 15); D(60, 48, 1); D(60, 41.6, 1); D(60, 35.2, 1); at(c, 60, 27, 8.4, 0, (k) => crown(k, { ...p, b: '#ffc93e' })); D(26, 13, 1); put(c, p, maple('c'), 88, 45, 12, 0.6); put(c, { ...p, c: '#d9532a' }, maple('c'), 5, 27, 8, -0.7)
    },
  },
  'nine-mens-morris': {
    bits: [agate, lizard, lapis],
    art(c, p) {
      field(c, p.d); box(c, '#0000002b', 2, 0, 97, 63, 4); box(c, p.bg, 1, -2, 97, 63, 4); const L = (...q) => line(c, '#8a6a45', 1.7, q); for (const r of [25, 16.6, 8.4]) line(c, '#8a6a45', 1.7, [50 - r * 1.62, 30 - r, 50 + r * 1.62, 30 - r, 50 + r * 1.62, 30 + r, 50 - r * 1.62, 30 + r], true)
      L(9.5, 30, 36.4, 30); L(63.6, 30, 90.5, 30); L(50, 5, 50, 21.6); L(50, 38.4, 50, 55); line(c, '#7ea2ff', 3.6, [9.5, 5, 9.5, 55]); for (const [x, y] of [[90.5, 5], [76.9, 13.4], [23.1, 46.6], [36.4, 21.6], [63.6, 38.4], [90.5, 30], [50, 55]]) dot(c, '#e5b04a', x, y, 2.1)
      for (const [x, y] of [[9.5, 6], [9.5, 30], [9.5, 54], [76.9, 46.6]]) put(c, { ...p, gold: '#ffcf6a' }, lapis, x, y, 7.8); for (const [x, y] of [[50, 6], [23.1, 13.4], [63.6, 21.6], [36.4, 38.4], [76.9, 30]]) put(c, p, agate, x, y, 7.8); put(c, p, lizard, 92, 44, 13, -0.35)
    },
  },
  'chinese-checkers': {
    bits: [glass('a'), saturn, glass('b')],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 26, 0.7); arc(c, '#a9762b', 3.4, 50, 32, 43); arc(c, p.c, 1, 50, 32, 43); const R = 41; star(c, p.c, 50, 32, R + 4, 6, 0.577); star(c, p.d, 50, 32, R, 6, 0.577)
      const depth = (x, y, k) => Math.max(...[0, 1, 2].map((i) => { const t = k + (i * Math.PI * 2) / 3; return x * Math.cos(t) + y * Math.sin(t) })) // how far towards the nearest edge
      const red = ['0,-4', '-1,-3', '0,-3', '-1,-2', '1,-2', '0,-1', '2,0'], blue = ['0,4', '-1,3', '0,3', '0,2', '1,2', '-1,1', '-2,-1']
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * 9, y = j * 7.8; if (Math.min(depth(x, y, Math.PI / 2), depth(x, y, -Math.PI / 2)) > R / 2 - 3.4) continue; const spot = `${i},${j}`, k = red.includes(spot) ? 'b' : blue.includes(spot) ? 'a' : null; if (k) put(c, p, glass(k), 50 + x, 32 + y, 4.8); else { dot(c, p.c, 50 + x, 32 + y, 3.1); dot(c, '#7d521a', 50 + x, 32 + y + 0.3, 2.1) } }
      put(c, p, saturn, 91, 52, 9)
    },
  },
  pinball: {
    bits: [dial, flipper('a'), (c, p) => { dot(c, p.hi, 0, 0, 0.6); dot(c, `${p.ink}40`, 0.12, 0.14, 0.42); dot(c, p.hi, 0, 0, 0.36) }],
    art(c, p) {
      field(c, p.bg); box(c, p.b, 50, -1, 52, 66); for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8 + 0.1, u = t + 0.2, l = Math.cos(t + 0.1) < 0; c.save(); c.beginPath(); c.rect(l ? -1 : 50, -1, 51, 66); c.clip(); poly(c, l ? '#ffb765' : '#2f4a9c', [50, 25, 50 + Math.cos(t) * 80, 25 + Math.sin(t) * 80, 50 + Math.cos(u) * 80, 25 + Math.sin(u) * 80]); c.restore() }
      for (const [x, y, r] of [[80, 9, 2], [92, 25, 2.6], [70, 40, 1.8], [90, 44, 2]]) star(c, p.hi, x, y, r, 4, 0.35); for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6 + 0.26, x = 50 + Math.cos(t) * 24.4, y = 25 + Math.sin(t) * 24.4, on = i % 4 < 3; dot(c, x < 50 ? '#b4551f' : p.ink, x, y, 2.9); dot(c, x < 50 ? (on ? '#fff0a8' : '#d98a3c') : on ? '#cfe2ff' : p.d, x, y, 2.1) } put(c, p, dial, 50, 25, 18)
      poly(c, '#d9412b', [-1, 40, 24, 56, 24, 64, -1, 64]); poly(c, '#2c56c4', [101, 40, 76, 56, 76, 64, 101, 64]); line(c, p.hi, 1.6, [-1, 40, 24, 56]); line(c, p.hi, 1.6, [101, 40, 76, 56]); put(c, { ...p, a: '#d9412b' }, flipper('a'), 34, 57.4, 11.5, 0.2); c.save(); c.translate(66, 57.4); c.scale(-1, 1); put(c, { ...p, a: '#2c56c4' }, flipper('a'), 0, 0, 11.5, -0.3); c.restore(); dot(c, '#8f99b5', 12, 43, 4.4); dot(c, '#e9eefb', 11.4, 42.4, 3.3); dot(c, '#ffffff', 10.4, 41, 1.2)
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
    bits: [twig, jar, twig],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 12, 0.5, 30); dot(c, `${p.hi}26`, 27, 15, 17); dot(c, p.hi, 27, 15, 13); for (const [x, y, r] of [[22, 11, 2.6], [31, 18, 3.2], [29, 8, 1.6]]) dot(c, '#d9c88f', x, y, r)
      for (const [x, h] of [[2, 34], [14, 26], [38, 28], [49, 36], [60, 27], [98, 34]]) pine(c, x, 55, h, '#1d4a66'); for (const [x, h] of [[30, 20], [44, 19], [57, 18]]) pine(c, x, 56, h, p.d); box(c, p.ink, 0, 54, 100, 10)
      put(c, { ...p, d: '#d5452f' }, twig, 18, 39.5, 17); for (let i = 0; i < 5; i++) dot(c, `${p.hi}cc`, 27 + i * 5, 24 - Math.sin(i * 0.5 + 0.3) * 8, 0.9 + i * 0.12); poly(c, '#b9c4cc', [50, 14, 55, 11.4, 59, 14.6, 58, 19.6, 52.6, 20.4, 49.4, 17.6])
      box(c, p.b, 66, 40, 5.4, 15, 0.8); box(c, p.b, 89, 40, 5.4, 15, 0.8); box(c, '#c58a50', 62, 35, 36, 5.4, 0.8); put(c, p, jar, 80, 22.4, 14); put(c, p, jar, 80, 48, 7); for (const [x, y] of [[58, 30], [66, 8], [95, 9], [53, 41]]) { dot(c, `${p.a}4d`, x, y, 2.6); dot(c, p.hi, x, y, 1) }
    },
  },
  'rope-cutter': {
    bits: [bulb, freesia, pot],
    art(c, p) {
      field(c, p.bg); for (const [x, y, r] of [[8, 38, 11], [26, 40, 9], [78, 38, 11], [95, 40, 10]]) dot(c, p.d, x, y, r); box(c, '#b9dfc4', 0, 42, 100, 22); for (let i = 0; i < 10; i++) line(c, '#a3cfb1', 0.7, [i * 11 + 2, 44, i * 11 + 2, 64])
      for (const x of [14, 86]) line(c, p.hi, 2, [x, 0, x, 42]); arc(c, p.hi, 2, 50, 42, 36, Math.PI, 0); line(c, p.hi, 2.6, [0, 42, 100, 42]); line(c, p.hi, 1.4, [0, 20, 100, 20]); box(c, '#9a6238', 0, 57, 100, 8)
      line(c, '#c79a55', 1.7, [30, -2, 46.6, 15]); line(c, '#c79a55', 1.7, [70, -2, 62.6, 5.6]); line(c, '#c79a55', 1.7, [57, 11, 53, 15]); star(c, p.c, 60, 8.4, 4.6, 8, 0.4); put(c, { ...p, b: '#c9854f' }, bulb, 50, 25.6, 13.4)
      put(c, p, pot, 50, 50.6, 11.4); oval(c, '#5a3420', 50, 43.8, 9.2, 1.7); put(c, p, freesia, 17, 34.6, 11.4); put(c, p, pot, 17, 51.4, 7.4); put(c, { ...p, c: '#ff86ae' }, freesia, 83, 34.6, 11.4); put(c, p, pot, 83, 51.4, 7.4)
    },
  },
  'line-rider': {
    bits: [rider, (c, p) => star(c, p.b, 0, 0, 0.95, 5, 0.5), (c, p) => pine(c, 0, 0.9, 1.8, p.c)],
    art(c, p) {
      field(c, p.bg); dot(c, p.hi, 88, 9, 6); specks(c, p.hi, 14, 0.7, 40); poly(c, p.d, [-2, 58, -2, 40, 14, 24, 34, 52, 52, 22, 74, 48, 90, 28, 102, 40, 102, 58]); for (const [x, y, w] of [[14, 24, 7], [52, 22, 9], [90, 28, 8]]) poly(c, p.hi, [x, y, x - w, y + w * 1.1, x - w * 0.3, y + w * 1.5, x + w * 0.2, y + w, x + w * 0.9, y + w * 1.2])
      shape(c, p.hi, (k) => { k.moveTo(-2, 64); k.lineTo(-2, 50); k.quadraticCurveTo(40, 58, 102, 54); k.lineTo(102, 64) }); for (const [x, h] of [[8, 15], [90, 17], [80, 12]]) pine(c, x, 58, h, '#2f7f8f')
      const track = (k) => { k.moveTo(-3, 2); k.bezierCurveTo(12, 8, 26, 52, 56, 53); k.arc(56, 31, 22, Math.PI / 2, Math.PI / 2 - 6.27, true); k.quadraticCurveTo(80, 55, 103, 51) }; shape(c, p.ink, track, 4.6); shape(c, p.hi, track, 2.4)
      put(c, p, (k, q) => star(k, q.b, 0, 0, 1, 5, 0.5), 56, 18, 5.6, 0.1); put(c, p, (k, q) => star(k, q.b, 0, 0, 1, 5, 0.5), 69, 28, 4.6, 0.5); put(c, { ...p, skin: '#f6c9a0' }, rider, 56, 39.6, 14)
    },
  },
  flappy: {
    bits: [kingfisher, lantern, kingfisher],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 8, 0.6, 14); box(c, '#b4599a', 0, 22, 100, 42); box(c, '#e8768a', 0, 33, 100, 31); dot(c, '#ffc46a', 20, 44, 11); poly(c, p.d, [-2, 52, -2, 42, 12, 34, 26, 46, 42, 30, 58, 45, 76, 36, 102, 46, 102, 52]); box(c, '#3a2566', 0, 50, 100, 14); for (const [x, y, w] of [[12, 53, 18], [16, 56.6, 10], [66, 53, 16]]) box(c, '#ffc46a99', x, y, w, 1.3, 0.6)
      const tower = (y, n, edge) => { dot(c, `${p.a}38`, 76, edge, 17); for (let i = 0; i < n; i++) { box(c, p.a, 68, y + i * 9.4, 16, 9.4); box(c, '#fff1a8', 71, y + 1.6 + i * 9.4, 10, 6.2, 1.6); line(c, '#c9602c', 1, [68, y + i * 9.4, 84, y + i * 9.4]) } box(c, '#c9353c', 65.4, edge - 1.8, 21.2, 3.8, 1) }; tower(-4, 2, 15.6); tower(46, 2, 45)
      put(c, { ...p, d: '#1a8599' }, kingfisher, 34, 27, 19, -0.12)
    },
  },
  'doodle-jump': {
    bits: [radish, leafPad, cloud],
    art(c, p) {
      field(c, p.bg); put(c, p, cloud, 28, 12, 12); put(c, p, cloud, 72, 46, 13); put(c, p, cloud, 74, 8, 8)
      for (const [x, s] of [[9, 1], [91, -1]]) { for (const o of [0, 1]) shape(c, o ? p.a : p.d, (k) => { for (let y = -4; y <= 68; y += 2) k.lineTo(x + Math.sin(y * 0.19 + o * Math.PI) * 2.6, y) }, 4.4); for (const [y, d] of [[9, 1], [33, -1], [52, 1]]) oval(c, p.a, x + s * d * 8.6, y, 7.6, 4, s * d * -0.4) }
      put(c, p, leafPad, 50, 57, 17); put(c, p, leafPad, 76, 27, 11); for (const x of [40, 50, 60]) line(c, p.hi, 1.5, [x, 48.6, x, 52]); put(c, p, radish, 48, 27, 20, -0.08)
    },
  },
  'icy-tower': {
    bits: [goat, icicles, ammonite('b')],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 6; i++) shape(c, '#ffffff14', (k) => { k.moveTo(16, 6 + i * 9); k.bezierCurveTo(40, 2 + i * 9, 60, 12 + i * 9, 86, 5 + i * 9) }, 1.2); put(c, p, ammonite('d'), 35, 14, 9); box(c, p.c, 0, -1, 16, 66); box(c, p.c, 85, -1, 16, 66); box(c, '#ffffff4d', 13.6, -1, 2.4, 66); box(c, '#ffffff4d', 85, -1, 2.4, 66); put(c, { ...p, d: '#b56f82' }, ammonite('d'), 5, 38, 7); put(c, { ...p, d: '#b56f82' }, ammonite('d'), 95, 17, 7)
      put(c, { ...p, c: '#ffd5dc' }, icicles, 68, 13, 15); put(c, { ...p, c: '#ffd5dc' }, icicles, 31, 44, 14)
      const lava = (y, col) => shape(c, col, (k) => { k.moveTo(-2, 66); for (let x = -2; x <= 102; x += 2) k.lineTo(x, y + Math.sin(x * 0.2 + y) * 1.8); k.lineTo(102, 66) }); lava(53, p.b); lava(58, '#ffb43c'); put(c, { ...p, b: '#d92f3f', gold: '#ffcf4a' }, goat, 52, 31, 20, -0.12)
    },
  },
  'subway-runner': {
    bits: [ring('b'), (c, p) => { for (const r of [0.92, 0.6, 0.3]) arc(c, p.a, 0.12, 0, 0.5, r, Math.PI, 0); line(c, p.a, 0.1, [-0.98, 0.56, 0.98, 0.56]) }, ring('b')],
    art(c, p) {
      field(c, p.bg); shape(c, '#1c8fc4', (k) => { k.moveTo(18, 14); k.quadraticCurveTo(32, 2, 46, 12); k.quadraticCurveTo(36, 12, 33, 17); k.quadraticCurveTo(26, 13, 18, 14) }); for (const [x, y, r] of [[88, 14, 1.6], [92, 9, 1], [12, 24, 1.3]]) arc(c, `${p.hi}99`, 0.8, x, y, r)
      poly(c, '#7fa7b5', [44, 31, 56, 31, 108, 64, -8, 64]); poly(c, '#123a50', [46, 31, 54, 31, 88, 64, 12, 64]); for (let i = 0; i < 7; i++) { const y = 33 + i * i * 0.86, w = 3.4 + (y - 31) * 1.06; line(c, '#8a4f2e', 0.8 + i * 0.36, [50 - w, y, 50 + w, y]) } for (const x of [16, 38, 62, 84]) line(c, p.hi, 1.3, [50 + (x - 50) * 0.08, 31, x, 64])
      for (const [r, w] of [[8, 1.2], [14, 1.8], [23, 2.6], [36, 3.8], [55, 5.4]]) { arc(c, p.a, w, 50, 31, r, Math.PI - 0.05, 0.05); if (r > 20) pair((s) => box(c, p.ink, 50 + s * r - w, 28, w * 2, 7 + w)) }
      for (const [x, y, s] of [[45.4, 33, 1.9], [41, 37.4, 3.2], [34.4, 44.6, 5.2]]) put(c, p, ring('b'), x, y, s); put(c, p, fromBehind(p.ink, '#ffc933', '#ffdb66', '#2c62a8', p.hi, (k) => { line(k, p.hi, 0.2, [-0.34, 0.2, 0.36, -0.42]); line(k, '#e8473c', 0.2, [0.3, -0.37, 0.36, -0.42]) }), 62, 43.4, 17.5); put(c, p, (k) => { box(k, '#f0bd92', -0.14, 0.2, 0.28, 0.3); shape(k, p.ink, (q) => { q.moveTo(-0.52, 0.34); q.bezierCurveTo(-0.7, -0.5, -0.4, -0.72, 0, -0.72); q.bezierCurveTo(0.4, -0.72, 0.7, -0.5, 0.52, 0.34); q.quadraticCurveTo(0.26, 0.2, 0, 0.32); q.quadraticCurveTo(-0.26, 0.2, -0.52, 0.34) }); arc(k, '#3f6479', 0.08, 0, -0.06, 0.42, Math.PI + 0.35, Math.PI * 1.5) }, 62, 31.6, 11.4)
    },
  },
  'temple-runner': {
    bits: [blaze, frond, blaze],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 14, 0.6, 26); box(c, '#c77bb4', 0, 26, 100, 12); for (const x of [30, 42, 54, 66]) shape(c, '#7d3c80', (k) => { k.moveTo(x - 4, 38); k.lineTo(x - 4, 18); k.lineTo(x + 8, 18); k.lineTo(x + 8, 38); k.lineTo(x + 5.4, 38); k.lineTo(x + 5.4, 26); k.arc(x + 2, 26, 3.4, 0, Math.PI, true); k.lineTo(x - 1.4, 38) })
      box(c, '#143f36', 0, 37, 100, 28); poly(c, p.d, [43, 34, 57, 34, 92, 64, 8, 64]); for (let i = 0; i < 5; i++) { const y = 36.6 + i * i * 1.5, w = 7 + (y - 34) * 1.17; line(c, '#8a6a58', 0.8 + i * 0.2, [50 - w, y, 50 + w, y]) } for (const [x, a, b] of [[-0.35, 34, 38], [0.3, 38, 42.6], [-0.4, 42.6, 50], [0.45, 50, 64], [-0.1, 50, 64]]) { const at = (y) => 50 + x * (7 + (y - 34) * 1.17); line(c, '#8a6a58', 1.2, [at(a), a, at(b), b]) }
      pair((s) => { poly(c, '#3a2030', [50 + s * 40, -2, 50 + s * 50, -2, 50 + s * 52, 64, 50 + s * 41, 64]); for (const [x, y, r] of [[43, 4, 13], [31, 7, 8], [46, 18, 9]]) star(c, p.c, 50 + s * x, y, r, 9, 0.66, s) }); put(c, p, blaze, 23, 36, 9.6); put(c, p, blaze, 77, 36, 9.6)
      put(c, p, fromBehind('#c98f4e', '#6b4632', p.b, '#3a2736', '#d8402f', () => line(c, p.b, 0.15, [-0.3, -0.3, 0.3, -0.36])), 50, 40, 16.5); oval(c, '#e0ab64', 50, 28.6, 9.6, 3); oval(c, '#c98f4e', 50, 27, 5, 3.6)
    },
  },
}
