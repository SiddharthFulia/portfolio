// Label art: Arcade and Retro packs. bits = scenery pieces, art = the label.
// Each label shows the place and the hero of the game as it looks in src/pages/arcade.
import { box, dot, oval, poly, line, arc, shape, star, field, pair, put, petals, specks, frill } from './brush'

/* ── the hall with the bricks of glass ── */
const brick = (k) => (c, p) => { box(c, p[k], -1, -0.5, 2, 1, 0.14); box(c, `${p.hi}66`, -0.84, -0.36, 1.68, 0.2, 0.1) }
const shard = (c, p) => { poly(c, p.b, [-0.7, -0.3, 0.1, -0.8, 0.8, 0.1, -0.1, 0.8]); poly(c, p.hi, [-0.7, -0.3, 0.1, -0.8, 0, 0.1]) }

/* ── sunset over the mesas ── */
const saucer = (c, p) => {
  shape(c, p.hi, (k) => k.arc(0, -0.02, 0.44, Math.PI, 0)); oval(c, p.c, 0, 0.1, 1, 0.3); oval(c, p.b, 0, 0.2, 0.72, 0.15)
  for (const x of [-0.66, -0.23, 0.23, 0.66]) dot(c, p.hi, x, 0.06, 0.09)
}
const tank = (c, p) => {
  box(c, p.c, -0.13, -1, 0.26, 0.7, 0.06); box(c, p.c, -0.2, -1.06, 0.4, 0.24, 0.08); poly(c, p.c, [-0.4, -0.4, 0.4, -0.4, 0.86, 0.36, -0.86, 0.36])
  box(c, p.b, -0.26, -0.2, 0.52, 0.16, 0.08); box(c, p.ink, -0.96, 0.3, 1.92, 0.5, 0.25); for (const x of [-0.66, -0.22, 0.22, 0.66]) dot(c, p.a, x, 0.55, 0.15)
}
const mesa = (c, p) => poly(c, p.b, [-1, 0.7, -0.74, 0.2, -0.64, -0.6, -0.1, -0.6, 0, -0.2, 0.44, -0.2, 0.56, 0.3, 1, 0.7])

/* ── rocks in the low sun ── */
const rock = (c, p) => {
  poly(c, p.b, [-0.9, -0.2, -0.45, -0.85, 0.2, -0.7, 0.8, -0.75, 0.95, 0.1, 0.5, 0.8, -0.15, 0.65, -0.7, 0.75])
  poly(c, p.c, [-0.9, -0.2, -0.45, -0.85, 0.2, -0.7, 0.8, -0.75, 0.44, -0.1, 0.2, 0.3, -0.3, 0.3, -0.7, 0.75])
  oval(c, p.d, -0.3, -0.26, 0.25, 0.2, 0.4); oval(c, p.d, 0.34, -0.36, 0.13, 0.1); oval(c, p.d, 0.4, 0.36, 0.16, 0.12, -0.5)
}
const dart = (c, p) => {
  pair((s) => poly(c, p.a, [s * 0.18, 0, s * 0.8, 0.95, s * 0.2, 0.66])); poly(c, p.hi, [0, -1.1, 0.42, 0.7, 0, 0.5, -0.42, 0.7])
  poly(c, p.b, [0, -1.1, 0.42, 0.7, 0, 0.5]); oval(c, p.ink, 0, -0.12, 0.13, 0.27)
}

/* ── the bay at night ── */
const rocket = (c, p) => { poly(c, p.c, [-0.2, 0.6, 0.2, 0.6, 0, 1.2]); pair((s) => poly(c, p.a, [s * 0.2, 0.05, s * 0.56, 0.66, s * 0.16, 0.6])); shape(c, p.hi, (k) => { k.moveTo(0, -1); k.quadraticCurveTo(0.42, -0.4, 0.24, 0.62); k.lineTo(-0.24, 0.62); k.quadraticCurveTo(-0.42, -0.4, 0, -1) }); shape(c, p.a, (k) => { k.moveTo(0, -1); k.quadraticCurveTo(0.24, -0.7, 0.27, -0.42); k.lineTo(-0.27, -0.42); k.quadraticCurveTo(-0.24, -0.7, 0, -1) }) }
const beacon = (c, p) => { poly(c, p.hi, [-0.28, 1, -0.17, -0.5, 0.17, -0.5, 0.28, 1]); poly(c, p.a, [-0.2, -0.1, 0.2, -0.1, 0.225, 0.22, -0.225, 0.22]); poly(c, p.a, [-0.25, 0.56, 0.25, 0.56, 0.28, 0.9, -0.28, 0.9]); box(c, p.c, -0.14, -0.78, 0.28, 0.28); poly(c, p.a, [-0.24, -0.76, 0, -1, 0.24, -0.76]); box(c, p.ink, -0.25, -0.53, 0.5, 0.08) }
const wheel = (c, p) => { line(c, p.c, 0.1, [-0.42, 1, 0, 0, 0.42, 1]); arc(c, p.c, 0.11, 0, 0, 0.78); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4, x = Math.cos(t) * 0.78, y = Math.sin(t) * 0.78; line(c, p.c, 0.05, [0, 0, x, y]); dot(c, i % 2 ? p.a : p.hi, x, y, 0.16) } }

/* ── across the river, home to the lotus ── */
const lotus = (c, p) => { for (const t of [-1.15, 1.15, -0.6, 0.6, 0]) oval(c, t ? p.b : p.hi, Math.sin(t) * 0.5, 0.25 - Math.cos(t) * 0.5, 0.25, 0.62, t); oval(c, p.b, 0, 0.3, 0.2, 0.42) }
const frog = (c, p) => {
  pair((s) => { line(c, p.a, 0.26, [s * 0.5, 0.35, s * 0.95, 0.1, s * 0.85, 0.75]); line(c, p.a, 0.2, [s * 0.45, -0.1, s * 0.85, -0.45]) })
  oval(c, p.a, 0, 0.12, 0.68, 0.62); oval(c, p.hi, 0, 0.36, 0.44, 0.34)
  pair((s) => { dot(c, p.a, s * 0.36, -0.5, 0.28); dot(c, p.hi, s * 0.36, -0.52, 0.19); dot(c, p.ink, s * 0.36, -0.5, 0.1) })
  arc(c, p.ink, 0.07, 0, -0.16, 0.34, 0.5, 2.64)
}
const koi = (c, p) => {
  poly(c, p.c, [-0.6, 0, -1.06, -0.42, -0.94, 0, -1.06, 0.42]); poly(c, p.c, [-0.1, -0.3, 0.1, -0.56, 0.34, -0.28]); oval(c, p.hi, 0.08, 0, 0.84, 0.36)
  c.save(); c.beginPath(); c.ellipse(0.08, 0, 0.84, 0.36, 0, 0, 7); c.clip(); oval(c, p.c, -0.4, -0.12, 0.24, 0.3); oval(c, p.c, 0.18, 0.1, 0.24, 0.4); oval(c, p.c, 0.78, -0.16, 0.24, 0.26); c.restore()
  dot(c, p.ink, 0.66, -0.06, 0.065)
}

/* ── the carpet, the crumbs and the cleaners ── */
const bunny = (c, p) => {
  pair((s) => { oval(c, p.hi, s * 0.3, -0.72, 0.2, 0.5, s * 0.16); oval(c, p.b, s * 0.31, -0.72, 0.1, 0.34, s * 0.16) })
  frill(c, p.hi, 0, 0.24, 0.84, 13, 0.17); pair((s) => { oval(c, p.ink, s * 0.27, 0.14, 0.09, 0.14); oval(c, p.b, s * 0.46, 0.36, 0.13, 0.08) }); arc(c, p.ink, 0.06, 0, 0.28, 0.14, 0.5, 2.64)
}
const cleaner = (c, p) => {
  pair((s) => { for (const t of [-0.5, 0, 0.5]) line(c, p.hi, 0.08, [s * 0.74, 0.5 + t * 0.4, s * 1.04, 0.56 + t * 0.7]) }); dot(c, p.c, 0, 0, 0.88); dot(c, `${p.ink}2e`, 0, 0.1, 0.78); dot(c, p.c, 0, 0, 0.76)
  box(c, p.ink, -0.58, -0.32, 1.16, 0.62, 0.28); pair((s) => box(c, p.hi, s * 0.26 - 0.1, -0.18, 0.2, 0.34, 0.08)); line(c, p.c, 0.09, [0, -0.86, 0, -1.08]); dot(c, p.b, 0, -1.14, 0.12)
}
const biscuit = (c, p) => { frill(c, p.a, 0, 0, 0.86, 16, 0.08); for (const [x, y] of [[-0.34, -0.3], [0.3, -0.38], [0.1, 0.1], [-0.38, 0.34], [0.44, 0.36]]) dot(c, p.ink, x, y, 0.13) }

/* ── the floor of the wood ── */
const toadstool = (c, p) => { box(c, p.hi, -0.28, 0, 0.56, 0.85, 0.2); shape(c, p.b, (k) => { k.arc(0, 0.1, 0.95, Math.PI, 0) }); dot(c, p.hi, -0.4, -0.3, 0.16); dot(c, p.hi, 0.25, -0.5, 0.2); dot(c, p.hi, 0.62, -0.1, 0.12) }
const beetle = (c, p) => {
  pair((s) => { for (const [y, z] of [[-0.3, -0.62], [0.1, 0.12], [0.44, 0.84]]) line(c, p.c, 0.1, [s * 0.4, y, s * 0.84, z]) }); poly(c, p.a, [-0.16, -0.6, -0.08, -1.1, 0.08, -1.1, 0.16, -0.6])
  dot(c, p.c, 0, -0.44, 0.34); oval(c, p.c, 0, 0.22, 0.56, 0.68); line(c, p.ink, 0.07, [0, -0.24, 0, 0.88]); line(c, p.ink, 0.07, [-0.46, -0.16, 0.46, -0.16]); oval(c, p.hi, -0.26, 0.1, 0.08, 0.2, 0.2)
}

/* ── the tube of glass ── */
const RIM = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2 + 0.22, k = (v) => Math.sign(v) * Math.abs(v) ** 0.55; return [k(Math.cos(t)), k(Math.sin(t))] })
const tube = (c, col, w, x, y, rx, ry) => line(c, col, w, RIM.flatMap(([u, v]) => [x + u * rx, y + v * ry]), true)
const claw = (c, p) => { poly(c, p.a, [-1, -0.5, -0.5, 0.36, 0.5, 0.36, 1, -0.5, 0.62, -0.7, 0.3, -0.06, -0.3, -0.06, -0.62, -0.7]); line(c, p.hi, 0.07, [-0.8, -0.5, -0.4, 0.14, 0.4, 0.14, 0.8, -0.5]) }
const flipper = (c, p) => line(c, p.b, 0.2, [-0.9, -0.5, 0, 0, 0.9, -0.5, 0.6, 0, 0.9, 0.5, 0, 0, -0.9, 0.5, -0.6, 0], true)

/* ── the swarm above the planet ── */
const butterfly = (c, p) => {
  pair((s) => { oval(c, p.b, s * 0.56, -0.32, 0.5, 0.36, s * -0.5); oval(c, p.b, s * 0.42, 0.36, 0.34, 0.28, s * 0.6); dot(c, p.hi, s * 0.66, -0.36, 0.16); dot(c, p.ink, s * 0.66, -0.36, 0.08); line(c, p.a, 0.06, [s * 0.05, -0.6, s * 0.26, -0.95]) })
  oval(c, p.a, 0, 0.06, 0.17, 0.62); dot(c, p.a, 0, -0.56, 0.2)
}
const bee = (c, p) => {
  pair((s) => { oval(c, `${p.hi}cc`, s * 0.62, -0.2, 0.46, 0.2, s * -0.35); oval(c, `${p.hi}88`, s * 0.52, 0.2, 0.34, 0.15, s * 0.3) })
  oval(c, p.c, 0, 0.16, 0.34, 0.66); for (const y of [-0.06, 0.24, 0.54]) box(c, p.ink, -0.3, y, 0.6, 0.13, 0.05); dot(c, p.c, 0, -0.52, 0.27); pair((s) => dot(c, p.ink, s * 0.12, -0.54, 0.08))
}
const racer = (c, p) => {
  pair((s) => { poly(c, p.hi, [s * 0.2, 0.1, s * 0.74, 0.42, s * 0.74, 0.7, s * 0.2, 0.6]); box(c, p.a, s * 0.74 - 0.13, -0.3, 0.26, 1.06, 0.12); poly(c, p.c, [s * 0.2 - 0.14, 0.72, s * 0.2 + 0.14, 0.72, s * 0.2, 1.24]) })
  shape(c, p.hi, (k) => { k.moveTo(0, -1.06); k.quadraticCurveTo(0.42, -0.3, 0.3, 0.78); k.lineTo(-0.3, 0.78); k.quadraticCurveTo(-0.42, -0.3, 0, -1.06) }); poly(c, p.a, [0, -1.06, 0.2, -0.56, -0.2, -0.56]); oval(c, p.b, 0, -0.08, 0.15, 0.32)
}

/* ── under the northern lights ── */
const plane = (c, p) => {
  poly(c, p.b, [-0.62, -0.18, -0.96, -0.78, -0.5, -0.74, -0.08, -0.22]); poly(c, p.hi, [-0.92, -0.2, -1.5, 0.02, -0.92, 0.24]); box(c, p.d, -0.98, -0.26, 0.24, 0.52, 0.06)
  shape(c, p.a, (k) => { k.moveTo(-0.8, -0.3); k.quadraticCurveTo(0.4, -0.46, 1.06, 0.12); k.quadraticCurveTo(0.4, 0.44, -0.8, 0.34) }); oval(c, p.hi, 0.36, -0.1, 0.28, 0.13, 0.2); poly(c, p.b, [-0.4, 0.1, 0.14, 0.12, -0.5, 0.74, -0.76, 0.7])
}
const parka = (c, p) => { box(c, p.ink, -0.26, 0.5, 0.2, 0.45, 0.06); box(c, p.ink, 0.06, 0.5, 0.2, 0.45, 0.06); line(c, p.b, 0.22, [-0.3, 0, -0.66, -0.44]); line(c, p.b, 0.22, [0.3, 0, 0.66, -0.44]); box(c, p.b, -0.38, -0.16, 0.76, 0.76, 0.24); dot(c, p.b, 0, -0.44, 0.36); dot(c, p.hi, 0, -0.42, 0.22); box(c, p.hi, -0.38, 0.24, 0.76, 0.1) }
const flake = (c, p) => { for (let i = 0; i < 3; i++) { const t = (i * Math.PI) / 3 + 0.52, x = Math.cos(t), y = Math.sin(t); line(c, p.hi, 0.13, [-x * 0.9, -y * 0.9, x * 0.9, y * 0.9]) } dot(c, p.hi, 0, 0, 0.22) }

export default {
  breakout: {
    bits: [brick('a'), shard, brick('b')],
    art(c, p) {
      field(c, p.bg); for (const x of [16, 50, 84]) shape(c, p.d, (k) => { k.arc(x, 44, 14, Math.PI, 0); k.lineTo(x + 14, 64); k.lineTo(x - 14, 64) })
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if (!(j === 2 && i > 2) && !(j === 1 && i === 4)) put(c, p, brick(j % 2 ? 'b' : 'a'), 8.6 + i * 16.6, 7 + j * 9.6, 7.9)
      poly(c, `${p.hi}55`, [31, 53, 62, 27, 67.5, 32]); for (const [x, y, s, r] of [[76, 21, 3.4, 0.3], [85, 32, 2.6, 1.4], [55, 23, 2.5, 2], [73, 38, 2.8, 2.6]]) put(c, p, shard, x, y, s, r)
      star(c, p.b, 66, 27, 9, 8, 0.5); dot(c, p.hi, 65, 29, 5.2); box(c, p.b, 14, 53, 34, 5.4, 2.7); box(c, p.hi, 14, 53, 6, 5.4, 2.7); box(c, p.hi, 42, 53, 6, 5.4, 2.7)
    },
  },
  'space-invaders': {
    bits: [saucer, tank, mesa],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 9, 0.7, 18); box(c, p.b, 0, 22, 100, 42); box(c, p.a, 0, 35, 100, 30)
      poly(c, p.d, [-2, 64, -2, 34, 11, 34, 16, 48, 27, 48, 34, 58, 52, 58, 58, 45, 64, 45, 67, 28, 84, 28, 88, 42, 102, 42, 102, 64]); poly(c, `${p.hi}59`, [22, 18, 44, 18, 62, 62, 4, 62]); box(c, p.ink, 0, 57, 100, 6)
      put(c, { ...p, c: '#9fc4ff' }, saucer, 33, 14, 23); put(c, p, tank, 33, 50, 10.5)
      shape(c, p.c, (k) => { k.moveTo(64, 57); k.lineTo(64, 38); k.lineTo(69, 38); k.lineTo(69, 33); k.lineTo(90, 33); k.lineTo(90, 38); k.lineTo(95, 38); k.lineTo(95, 57); k.lineTo(87, 57); k.lineTo(87, 52); k.arc(79.5, 52, 7.5, 0, Math.PI, true); k.lineTo(72, 57) })
      for (const [x0, x1, y] of [[69, 90, 38], [65, 94, 43]]) line(c, p.d, 0.8, [x0, y, x1, y]); for (const [x, y] of [[76, 33.5], [84, 33.5], [70, 38.5], [80, 38.5], [89, 38.5], [68, 43.5], [91, 43.5]]) line(c, p.d, 0.8, [x, y, x, y + 4])
    },
  },
  asteroids: {
    bits: [rock, dart, rock],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 16, 0.6); star(c, '#a8762f', 10, 7, 36, 11, 0.22, 0.2); star(c, '#ffd98a', 10, 7, 20, 11, 0.34, 0.2); dot(c, p.hi, 10, 7, 7)
      dot(c, p.b, 88, 57, 33); dot(c, p.d, 90.5, 60, 32); for (const [x, y, r] of [[76, 44, 5], [90, 40, 6.4], [83, 57, 4]]) { dot(c, `${p.ink}8c`, x, y, r); arc(c, p.b, 1.1, x, y, r, 0.6, 3.4) }
      put(c, p, rock, 71, 14, 13, 0.3); put(c, p, rock, 12, 52, 8, 2.2)
      put(c, p, dart, 37, 41, 17, 0.78); for (const [x, y] of [[53, 26.5], [58.5, 21.5]]) line(c, '#5ff0b0', 2, [x, y, x + 2.6, y - 2.6])
    },
  },
  'missile-command': {
    bits: [rocket, wheel, rocket],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 12, 0.5, 40); poly(c, `${p.hi}30`, [21, 57, 34, -2, 60, -2]); poly(c, `${p.hi}30`, [73, 57, 22, -2, 50, -2])
      shape(c, p.b, (k) => { k.moveTo(-2, 64); k.lineTo(-2, 47); k.quadraticCurveTo(18, 38, 38, 47); k.quadraticCurveTo(64, 40, 102, 45); k.lineTo(102, 64) })
      for (const [x0, y0, x1, y1] of [[2, -4, 14, 16], [98, -4, 82, 15]]) { line(c, `${p.a}99`, 2.4, [x0, y0, x1, y1]); put(c, { ...p, hi: p.a }, rocket, x1, y1, 7, Math.atan2(y1 - y0, x1 - x0) + 1.57) }
      star(c, p.a, 50, 14, 13, 11, 0.62); star(c, p.c, 50, 14, 9, 11, 0.6); dot(c, p.hi, 50, 14, 3.4); line(c, `${p.hi}aa`, 1.8, [47, 50, 48.6, 40]); put(c, p, rocket, 49.4, 33, 7.4, 0.08)
      for (const [x, y, w] of [[24, 45, 7], [31, 39, 7], [58, 42, 7], [65, 46, 6]]) { box(c, p.d, x, y, w, 14); for (const v of [3, 7]) box(c, p.c, x + 1.6, y + v, 1.4, 1.6) } shape(c, p.d, (k) => k.arc(47, 56, 7, Math.PI, 0))
      put(c, p, beacon, 13, 41, 17); put(c, p, wheel, 84, 42, 14.5); box(c, p.ink, 0, 56, 100, 8); for (const [x, col] of [[13, p.a], [32, p.c], [62, p.c], [84, p.c]]) box(c, `${col}99`, x - 4, 58, 8, 1.2, 0.6)
    },
  },
  frogger: {
    bits: [frog, lotus, koi],
    art(c, p) {
      field(c, p.bg); for (const [x, y, w] of [[4, 8, 20], [70, 34, 26], [6, 32, 14], [38, 5, 18]]) line(c, p.d, 1.8, [x, y, x + w, y]); box(c, p.d, 0, 55, 100, 10)
      put(c, p, koi, 52, 48, 37); c.save(); c.translate(88, 20); c.scale(-1, 1); put(c, p, koi, 0, 0, 14); c.restore(); put(c, p, lotus, 13, 22, 11); put(c, p, frog, 47, 27, 20); put(c, p, lotus, 47, 9, 7)
    },
  },
  pacman: {
    bits: [bunny, cleaner, biscuit],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 14; i++) for (const y of [20, 32, 44]) dot(c, '#ffffff10', 4 + i * 8 - (y === 32 ? 4 : 0), y, 1.2)
      const cushion = (x, y, w, h) => { box(c, p.ink, x, y + 2.4, w, h, 4); box(c, p.d, x, y, w, h, 4); c.setLineDash([2.4, 2]); line(c, p.b, 0.8, [x + 2.6, y + 2.6, x + w - 2.6, y + 2.6, x + w - 2.6, y + h - 2.6, x + 2.6, y + h - 2.6], true); c.setLineDash([]) }
      cushion(-8, -8, 52, 18); cushion(58, -8, 52, 18); cushion(-8, 53, 74, 18); cushion(79, 53, 30, 18)
      for (const x of [49, 57]) dot(c, p.a, x, 34, 1.8); put(c, p, biscuit, 66, 33.6, 4.2); put(c, p, bunny, 25, 32, 19, 0.06); put(c, p, cleaner, 85, 33, 13); dot(c, p.a, 51, 6, 1.8); dot(c, p.a, 72.5, 57, 1.8)
    },
  },
  centipede: {
    bits: [toadstool, beetle, toadstool],
    art(c, p) {
      field(c, p.bg); for (const [x, y, r] of [[30, 50, 16], [66, 12, 13], [8, 8, 10]]) dot(c, p.d, x, y, r); box(c, p.hi, 88, -1, 13, 66); for (const [x, y, w] of [[88, 9, 6], [95, 22, 6], [88, 37, 5], [94, 50, 7]]) box(c, p.ink, x, y, w, 2.2, 1.1)
      put(c, p, toadstool, 11, 50, 9); put(c, p, toadstool, 77, 50, 10); put(c, p, toadstool, 31, 9, 6)
      for (let i = 9; i >= 0; i--) {
        const x = 61 - i * 7.6, y = 27 + Math.sin(i * 0.8) * 9
        line(c, p.b, 1.7, [x - 3, y - 12, x, y, x - 3, y + 12]); dot(c, p.ink, x, y, 8.2); dot(c, i % 2 ? '#ff9b2e' : p.a, x, y, 7)
      }
      pair((s) => line(c, p.b, 1.4, [64, 27 + s * 4, 71, 27 + s * 7, 74, 27 + s * 12])); dot(c, p.ink, 62, 27, 9.4); dot(c, p.a, 62, 27, 8.2); pair((s) => { dot(c, p.hi, 65, 27 + s * 3.7, 3); dot(c, p.ink, 66, 27 + s * 3.5, 1.5) })
      put(c, p, beetle, 44, 53.5, 8)
    },
  },
  tempest: {
    bits: [claw, (c, p) => { tube(c, p.c, 0.1, 0, 0, 0.95, 0.75); tube(c, p.a, 0.08, 0, 0, 0.42, 0.33) }, flipper],
    art(c, p) {
      field(c, p.bg); const X = (i, k) => 50 + RIM[i % 14][0] * 38 * k, Y = (i, k) => 29 + RIM[i % 14][1] * 24 * k, lane = (i, col) => poly(c, col, [X(i, 1), Y(i, 1), X(i + 1, 1), Y(i + 1, 1), X(i + 1, 0.1), Y(i + 1, 0.1), X(i, 0.1), Y(i, 0.1)])
      for (let i = 0; i < 14; i++) lane(i, i % 2 ? p.d : '#3d2280'); lane(4, `${p.a}88`); for (let i = 0; i < 14; i++) line(c, p.c, 0.9, [X(i, 1), Y(i, 1), X(i, 0.1), Y(i, 0.1)])
      tube(c, p.c, 1, 50, 29, 20, 12.6); tube(c, '#7d45e0', 4.4, 50, 29, 38, 24); tube(c, p.hi, 1.8, 50, 29, 38, 24)
      star(c, p.a, 50, 29, 15, 14, 0.4); dot(c, p.hi, 50, 29, 5); put(c, p, flipper, 70, 17, 7, 0.5); put(c, p, claw, (X(4, 1) + X(5, 1)) / 2 - 2.4, (Y(4, 1) + Y(5, 1)) / 2 + 2.2, 12.5, 0.72); dot(c, p.hi, 38, 40, 2.2); dot(c, p.hi, 43, 35.4, 1.6)
    },
  },
  galaga: {
    bits: [racer, butterfly, bee],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 20, 0.6, 50); oval(c, '#3f86e6', 50, 84, 78, 34); oval(c, p.d, 50, 86, 78, 34)
      put(c, p, butterfly, 20, 17, 14, 0.12); put(c, p, bee, 50, 12, 10.5); put(c, p, butterfly, 80, 17, 14, -0.12); put(c, p, bee, 74, 40, 8, 0.7)
      line(c, '#7fe3ff', 2.4, [45, 27, 45, 32]); put(c, p, racer, 45, 47, 13.5)
    },
  },
  defender: {
    bits: [plane, flake, parka],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 14, 0.5, 30)
      const veil = (col, y, h) => shape(c, col, (k) => { k.moveTo(-2, y); k.bezierCurveTo(24, y - 14, 44, y + 12, 102, y - 12); k.lineTo(102, y - 12 + h); k.bezierCurveTo(44, y + 12 + h, 24, y - 14 + h, -2, y + h) }); veil('#7a55e066', 4, 14); veil(`${p.c}55`, 13, 15); veil(`${p.c}cc`, 14, 4)
      poly(c, p.d, [-2, 58, -2, 44, 10, 32, 24, 50, 46, 26, 66, 50, 82, 30, 102, 48, 102, 58]); poly(c, p.hi, [10, 32, 4, 38, 9, 40, 12, 38, 15, 39]); poly(c, p.hi, [46, 26, 37, 36, 43, 39, 47, 36, 54, 38]); poly(c, p.hi, [82, 30, 75, 37, 81, 40, 84, 37, 91, 39])
      shape(c, p.hi, (k) => { k.moveTo(-2, 64); k.lineTo(-2, 53); k.quadraticCurveTo(50, 47, 102, 54); k.lineTo(102, 64) }); oval(c, '#7fd8c8', 34, 59, 26, 3.6)
      for (const [x, y] of [[64, 15], [74, 19]]) line(c, '#ffe08a', 1.8, [x, y, x + 12, y]); put(c, p, plane, 39, 18, 19, -0.06); put(c, p, parka, 78, 48, 11)
    },
  },
}
