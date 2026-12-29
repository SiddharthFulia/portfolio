// Label art: Arcade and Retro packs. bits = scenery pieces, art = the label.
import { box, dot, oval, poly, line, arc, shape, at, pixels, star, grid, field } from './brush'

const rock = (c, p) => { poly(c, p.c, [-0.9, -0.2, -0.45, -0.85, 0.2, -0.7, 0.8, -0.75, 0.95, 0.1, 0.5, 0.8, -0.15, 0.65, -0.7, 0.75]); dot(c, p.b, -0.25, -0.15, 0.2); dot(c, p.b, 0.4, 0.25, 0.13) }
const ship = (c, p) => { poly(c, p.hi, [0, -1, 0.75, 0.85, 0, 0.45, -0.75, 0.85]); poly(c, p.b, [-0.25, 0.65, 0.25, 0.65, 0, 1.2]) }
const CREATURE = ['...#####...', '..#######..', '.###ooo###.', '.##ooooo##.', '.###ooo###.', '..#######..', '.#.#.#.#.#.', '#..#.#.#..#']
const creature = (col, alt) => (c) => pixels(c, CREATURE, -0.99, -0.72, 0.18, col, alt)
const missile = (c, p) => { box(c, p.hi, -0.25, -0.6, 0.5, 1.1, 0.12); poly(c, p.b, [-0.25, -0.5, 0, -1, 0.25, -0.5]); poly(c, p.a, [-0.25, 0.2, -0.6, 0.65, 0.6, 0.65, 0.25, 0.2]); poly(c, p.c, [-0.18, 0.65, 0.18, 0.65, 0, 1.1]) }
const frog = (c, p) => {
  for (const s of [-1, 1]) { line(c, p.a, 0.26, [s * 0.5, 0.35, s * 0.95, 0.1, s * 0.85, 0.75]); line(c, p.a, 0.2, [s * 0.45, -0.1, s * 0.85, -0.45]) }
  oval(c, p.a, 0, 0.12, 0.68, 0.62)
  for (const s of [-1, 1]) { dot(c, p.a, s * 0.36, -0.5, 0.28); dot(c, p.hi, s * 0.36, -0.52, 0.18); dot(c, p.ink, s * 0.36, -0.5, 0.09) }
  arc(c, p.ink, 0.07, 0, 0.02, 0.34, 0.4, 2.74)
}
const pad = (c, p) => { shape(c, p.a, (k) => { k.moveTo(0, 0); k.arc(0, 0, 0.95, 0.35, 5.9) }); dot(c, p.b, -0.1, 0.1, 0.2) }
const chomper = (c, p) => { shape(c, p.c, (k) => { k.moveTo(0, 0); k.arc(0, 0, 0.98, 0.6, 5.68) }); dot(c, p.ink, 0.1, -0.5, 0.13) }
const ghost = (col) => (c, p) => {
  shape(c, col ?? p.b, (k) => { k.arc(0, -0.15, 0.78, Math.PI, 0); k.lineTo(0.78, 0.9); k.lineTo(0.4, 0.6); k.lineTo(0, 0.9); k.lineTo(-0.4, 0.6); k.lineTo(-0.78, 0.9) })
  for (const s of [-0.32, 0.32]) { oval(c, p.hi, s, -0.15, 0.2, 0.26); dot(c, p.ink, s - 0.07, -0.1, 0.1) }
}
const mushroom = (c, p) => { box(c, p.hi, -0.28, 0, 0.56, 0.85, 0.2); shape(c, p.b, (k) => { k.arc(0, 0.1, 0.95, Math.PI, 0) }); dot(c, p.hi, -0.4, -0.3, 0.16); dot(c, p.hi, 0.25, -0.5, 0.2) }
const fighter = (c, p) => { poly(c, p.hi, [0, -1, 0.28, -0.1, 0.95, 0.55, 0.3, 0.5, 0, 0.9, -0.3, 0.5, -0.95, 0.55, -0.28, -0.1]); box(c, p.a, -0.12, -0.35, 0.24, 0.6, 0.1); box(c, p.b, -0.95, 0.1, 0.14, 0.5); box(c, p.b, 0.81, 0.1, 0.14, 0.5) }
const moth = (c, p) => { for (const s of [-1, 1]) { poly(c, p.b, [s * 0.15, -0.1, s * 0.95, -0.75, s * 0.85, 0.2]); poly(c, p.c, [s * 0.15, 0.1, s * 0.75, 0.3, s * 0.45, 0.85]) } oval(c, p.a, 0, 0, 0.26, 0.6); dot(c, p.hi, 0, -0.5, 0.18) }
const saucer = (c, p) => { shape(c, p.c, (k) => { k.arc(0, -0.05, 0.5, Math.PI, 0) }); oval(c, p.hi, 0, 0.08, 1, 0.3); for (const x of [-0.6, 0, 0.6]) dot(c, p.b, x, 0.1, 0.11) }
const ring = (n, r, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const t = rot + (Math.floor(i / 2) / n) * Math.PI * 2; return (i % 2 ? Math.sin(t) : Math.cos(t)) * r })

export default {
  breakout: {
    bits: [(c, p) => box(c, p.a, -1, -0.45, 2, 0.9, 0.16), (c, p) => dot(c, p.hi, 0, 0, 0.7), (c, p) => box(c, p.b, -1, -0.4, 2, 0.8, 0.16)],
    art(c, p) {
      field(c, p.bg)
      grid(7, 4, (i, j) => { if ((j === 3 && i > 2 && i < 5) || (j === 2 && i === 4)) return; box(c, [p.a, p.b, p.hi, p.c][j], -6 + i * 17 + (j % 2) * -6, 3 + j * 8.4, 15.6, 7, 1.2) })
      line(c, p.hi, 1, [30, 56, 58, 34]); for (let i = 0; i < 3; i++) dot(c, p.hi, 52 - i * 7, 39 + i * 6, 1.8 - i * 0.4)
      dot(c, p.ink, 60, 32, 4.4); box(c, p.ink, 16, 53, 28, 5, 2.5); box(c, p.a, 16, 53, 7, 5, 2.5); box(c, p.a, 37, 53, 7, 5, 2.5)
    },
  },
  'space-invaders': {
    bits: [(c, p) => creature(p.a, p.b)(c), (c, p) => creature(p.c, p.b)(c), (c, p) => star(c, p.hi, 0, 0, 0.7, 4, 0.3)],
    art(c, p) {
      field(c, p.bg)
      for (const [x, y] of [[8, 8], [93, 30], [48, 4], [4, 40], [70, 44]]) star(c, p.hi, x, y, 1.6, 4, 0.3)
      grid(3, 2, (i, j) => at(c, 22 + i * 28, 13 + j * 17, 10, 0, creature([p.b, p.a][j], p.bg)))
      box(c, p.hi, 49, 41, 2, 9, 1); poly(c, p.a, [38, 58, 40, 52, 47, 52, 48.5, 47.5, 51.5, 47.5, 53, 52, 60, 52, 62, 58])
      box(c, p.c, 0, 59.5, 100, 3)
    },
  },
  asteroids: {
    bits: [rock, ship, rock],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 18; i++) dot(c, p.hi, (i * 37) % 100, (i * 23) % 62, 0.5)
      at(c, 80, 17, 19, 0.3, (k) => rock(k, p)); at(c, 14, 12, 9, 1.2, (k) => rock(k, { ...p, c: p.b, b: p.ink })); at(c, 88, 54, 9, 2, (k) => rock(k, { ...p, c: p.a, b: p.ink }))
      at(c, 32, 43, 14, 0.95, (k) => ship(k, p)); for (let i = 0; i < 3; i++) dot(c, p.a, 48 + i * 7, 33 - i * 5, 1.3)
    },
  },
  'missile-command': {
    bits: [missile, (c, p) => star(c, p.a, 0, 0, 1, 9, 0.6), missile],
    art(c, p) {
      field(c, p.bg)
      for (const [x0, x1, y1] of [[12, 34, 26], [58, 48, 20], [94, 74, 33]]) { line(c, p.b, 1.4, [x0, 0, x1, y1]); dot(c, p.hi, x1, y1, 1.6) }
      star(c, p.a, 70, 30, 15, 11, 0.62); star(c, p.hi, 70, 30, 9, 11, 0.6); star(c, p.a, 27, 24, 8, 9, 0.6)
      box(c, p.ink, 0, 54, 100, 9)
      ;[[4, 9, 11], [15, 8, 7], [25, 10, 13], [64, 9, 9], [75, 8, 14], [86, 11, 8]].forEach(([x, w, h], i) => { box(c, i % 2 ? p.c : p.hi, x, 55 - h, w, h); box(c, p.ink, x + 2, 58 - h, 2, 2); box(c, p.ink, x + 5, 58 - h, 2, 2) })
      poly(c, p.a, [40, 55, 46, 45, 54, 45, 60, 55])
    },
  },
  frogger: {
    bits: [frog, pad, frog],
    art(c, p) {
      field(c, p.a); box(c, p.bg, 0, 0, 100, 13); box(c, p.ink, 0, 40, 100, 22)
      at(c, 14, 22, 9, 0.6, (k) => pad(k, { ...p, a: p.bg })); at(c, 87, 31, 9, 2.4, (k) => pad(k, { ...p, a: p.bg }))
      box(c, p.b, 56, 16, 30, 7, 3.5); box(c, p.b, 4, 31, 26, 7, 3.5)
      for (let i = 0; i < 6; i++) box(c, p.hi, 2 + i * 18, 50, 9, 1.4)
      box(c, p.c, 70, 44, 22, 9, 2.4); box(c, p.hi, 75, 45.5, 6, 6, 1); at(c, 47, 33, 17, 0, (k) => frog(k, { ...p, a: p.c }))
    },
  },
  pacman: {
    bits: [chomper, (c, p) => ghost()(c, p), (c, p) => dot(c, p.hi, 0, 0, 0.45)],
    art(c, p) {
      field(c, p.bg)
      line(c, p.a, 1.6, [-4, 8, 40, 8, 40, 18, 60, 18, 60, 8, 104, 8]); line(c, p.a, 1.6, [-4, 54, 40, 54, 40, 50, 60, 50, 60, 54, 104, 54])
      at(c, 28, 33, 15, 0, (k) => chomper(k, p)); for (let i = 0; i < 3; i++) dot(c, p.hi, 49 + i * 8, 33, i === 2 ? 3 : 1.6)
      at(c, 83, 33, 12, 0, (k) => ghost()(k, p))
    },
  },
  centipede: {
    bits: [mushroom, (c, p) => { dot(c, p.a, 0, 0, 0.9); dot(c, p.hi, -0.3, -0.2, 0.22); dot(c, p.hi, 0.3, -0.2, 0.22) }, mushroom],
    art(c, p) {
      field(c, p.bg); at(c, 84, 46, 12, 0, (k) => mushroom(k, p)); at(c, 12, 48, 8, 0, (k) => mushroom(k, p)); at(c, 74, 12, 6, 0, (k) => mushroom(k, p))
      for (let i = 9; i >= 0; i--) {
        const x = 60 - i * 7.4, y = 26 + Math.sin(i * 0.9) * 9
        line(c, p.ink, 1.2, [x - 3, y + 11, x, y, x + 3, y + 11]); dot(c, i % 2 ? p.c : p.a, x, y, 7 - i * 0.18)
      }
      for (const s of [-1, 1]) { dot(c, p.hi, 60 + s * 2.8, 27.5 - 3, 2.3); dot(c, p.ink, 60 + s * 2.8, 25, 1.1); line(c, p.ink, 0.9, [60 + s * 2, 20, 60 + s * 6, 13]) }
    },
  },
  tempest: {
    bits: [(c, p) => { line(c, p.b, 0.12, ring(6, 0.9), true); line(c, p.a, 0.1, ring(6, 0.45), true) }, (c, p) => poly(c, p.a, [-0.8, 0.5, 0, -0.7, 0.8, 0.5, 0, 0.1])],
    art(c, p) {
      field(c, p.bg); c.save(); c.translate(50, 30)
      const o = ring(8, 50, 0.39), n = ring(8, 7, 0.39)
      for (let i = 0; i < 8; i++) { const j = ((i + 1) % 8) * 2, k = i * 2; if (i % 2) poly(c, p.ink, [o[k], o[k + 1], o[j], o[j + 1], n[j], n[j + 1], n[k], n[k + 1]]) }
      for (const [r, col] of [[36, p.c], [23, p.b], [14, p.a], [7, p.hi]]) line(c, col, 1.3, ring(8, r, 0.39), true)
      for (let i = 0; i < 8; i++) line(c, p.c, 0.8, [n[i * 2], n[i * 2 + 1], o[i * 2], o[i * 2 + 1]])
      c.restore(); poly(c, p.a, [35, 54, 50, 45, 65, 54, 58, 60, 50, 53, 42, 60]); poly(c, p.b, [29, 20, 37, 17, 34, 25])
    },
  },
  galaga: {
    bits: [fighter, moth, fighter],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 16; i++) box(c, p.b, (i * 41) % 100, (i * 17) % 62, 0.7, 3.4, 0.3)
      grid(4, 1, (i) => at(c, 17 + i * 22, 12 + (i % 2) * 4, 8, 0, (k) => moth(k, p)))
      at(c, 30, 32, 7, 0.7, (k) => moth(k, { ...p, b: p.a, a: p.b })); at(c, 50, 47, 13, 0, (k) => fighter(k, p)); box(c, p.hi, 49.2, 25, 1.6, 6, 0.8)
    },
  },
  defender: {
    bits: [saucer, (c, p) => poly(c, p.b, [-1, 0.7, -0.4, -0.5, 0, 0.1, 0.4, -0.7, 1, 0.7]), saucer],
    art(c, p) {
      field(c, p.bg); dot(c, p.a, 80, 15, 8)
      poly(c, p.c, [0, 62, 0, 47, 12, 38, 24, 50, 38, 40, 52, 53, 68, 41, 84, 52, 100, 42, 100, 62]); poly(c, p.ink, [0, 62, 0, 55, 18, 49, 34, 58, 56, 52, 74, 59, 100, 53, 100, 62])
      poly(c, p.a, [22, 24, 38, 24, 46, 48, 14, 48]); at(c, 30, 20, 15, 0, (k) => saucer(k, p)); dot(c, p.ink, 30, 36, 2.2); line(c, p.ink, 2, [30, 39, 30, 43]); line(c, p.ink, 1.2, [26, 37, 30, 40, 34, 37])
      poly(c, p.hi, [92, 32, 68, 27, 72, 33, 66, 36, 88, 37]); box(c, p.b, 47, 31.5, 17, 1.8, 0.9)
    },
  },
}
