// Label art: Strategy, Reflex and Sim packs. bits = scenery pieces, art = the label.
// Each label shows the place and the hero of the game as it looks in src/pages/arcade.
import { box, dot, oval, poly, line, arc, shape, at, star, grid, field, pair, put, petals, specks, frill } from './brush'

/* ── the castle of toadstools ── */
const cap = (c, p, x, y, r) => { shape(c, p.a, (k) => { k.moveTo(x - r, y); k.quadraticCurveTo(x - r * 0.8, y - r * 1.2, x, y - r * 1.24); k.quadraticCurveTo(x + r * 0.8, y - r * 1.2, x + r, y); k.quadraticCurveTo(x, y + r * 0.34, x - r, y) }); for (const [u, v, s] of [[-0.42, -0.36, 0.19], [0.16, -0.76, 0.2], [0.52, -0.24, 0.16]]) dot(c, p.hi, x + u * r, y + v * r, s * r) }
const castle = (c, p) => {
  pair((s) => { box(c, p.hi, s * 0.66 - 0.22, -0.04, 0.44, 0.98, 0.06); box(c, p.c, s * 0.66 - 0.07, 0.26, 0.14, 0.24, 0.07); cap(c, p, s * 0.66, 0, 0.42) }); box(c, p.hi, -0.36, -0.36, 0.72, 1.3, 0.06); box(c, '#00000014', -0.36, 0.1, 0.72, 0.08)
  box(c, p.c, -0.08, -0.2, 0.16, 0.26, 0.08); shape(c, p.ink, (k) => { k.arc(0, 0.58, 0.24, Math.PI, 0); k.lineTo(0.24, 0.94); k.lineTo(-0.24, 0.94) }); cap(c, p, 0, -0.34, 0.58); line(c, p.hi, 0.05, [0, -1.02, 0, -1.4]); poly(c, p.c, [0.02, -1.4, 0.36, -1.28, 0.02, -1.16])
}
const ladybird = (c, p) => { for (const x of [-0.4, 0, 0.4]) line(c, p.ink, 0.12, [x - 0.1, -0.84, x, 0, x - 0.1, 0.84]); dot(c, p.ink, 0.62, 0, 0.38); pair((s) => dot(c, p.hi, 0.76, s * 0.18, 0.11)); oval(c, p.a, -0.1, 0, 0.78, 0.66); line(c, p.ink, 0.08, [-0.86, 0, 0.66, 0]); for (const [x, y] of [[-0.42, 0.3], [0.12, 0.34], [-0.42, -0.3], [0.12, -0.34]]) dot(c, p.ink, x, y, 0.13) }
const spire = (c, p) => { poly(c, '#d8d2c4', [-0.5, 1, -0.34, -0.1, 0.34, -0.1, 0.5, 1]); for (const y of [0.18, 0.56]) box(c, '#8e6fd6', -0.42, y, 0.84, 0.2, 0.06); box(c, '#8a8478', -0.48, -0.22, 0.96, 0.22, 0.06); poly(c, '#c79bff', [0, -1, 0.28, -0.56, 0, -0.2, -0.28, -0.56]); poly(c, p.hi, [0, -1, 0, -0.2, -0.28, -0.56]) }

/* ── two castles in the sand ── */
const palace = (roof, wall, dome) => (c, p) => {
  const top = (x, y, r) => (dome ? shape(c, p[roof], (k) => { k.arc(x, y, r, Math.PI, 0) }) : poly(c, p[roof], [x - r * 1.1, y, x, y - r * 1.9, x + r * 1.1, y])), W = p[wall] ?? wall
  pair((s) => { box(c, W, s * 0.68 - 0.22, -0.16, 0.44, 1.1); top(s * 0.68, -0.14, 0.27); box(c, p.ink, s * 0.68 - 0.06, 0.1, 0.12, 0.26, 0.06) }); box(c, W, -0.44, -0.42, 0.88, 1.36); top(0, -0.4, 0.48); line(c, p[roof], 0.07, [0, -0.7, 0, -1.4]); poly(c, p[roof], [0.02, -1.42, 0.46, -1.26, 0.02, -1.08])
  shape(c, p.ink, (k) => { k.arc(0, 0.54, 0.2, Math.PI, 0); k.lineTo(0.2, 0.94); k.lineTo(-0.2, 0.94) }); for (const x of [-0.2, 0.2]) box(c, p.ink, x - 0.06, -0.18, 0.12, 0.28, 0.06)
}
const cactus = (c, p) => { line(c, p.a, 0.36, [0, 0.85, 0, -0.75]); line(c, p.a, 0.24, [0, 0.3, -0.56, 0.3, -0.56, -0.2]); line(c, p.a, 0.24, [0, 0.02, 0.56, 0.02, 0.56, -0.46]) }

/* ── the town on the river ── */
const house = (wall, roof = 'a') => (c, p) => {
  box(c, p[wall] ?? wall, -0.62, -0.2, 1.24, 1.15); poly(c, p[roof], [-0.76, -0.14, -0.3, -0.92, 0.3, -0.92, 0.76, -0.14]); box(c, p[roof], 0.26, -1.04, 0.16, 0.4); for (const y of [0, 0.42]) for (const x of [-0.42, -0.1, 0.22]) if (!(y > 0.3 && x === -0.1)) box(c, p.ink, x, y, 0.2, 0.26, 0.03); box(c, p.ink, -0.11, 0.48, 0.22, 0.47, 0.03)
}
const turbine = (c, p) => { poly(c, p.hi, [-0.07, 1, -0.04, -0.3, 0.04, -0.3, 0.07, 1]); for (const t of [0.3, 2.4, 4.5]) oval(c, p.hi, Math.sin(t) * 0.36, -0.36 - Math.cos(t) * 0.36, 0.08, 0.38, t); dot(c, p.hi, 0, -0.36, 0.11) }
const sail = (c, p) => { poly(c, p.hi, [0, -1, 0, 0.3, -0.7, 0.3]); poly(c, p.a, [0.1, -0.7, 0.1, 0.3, 0.62, 0.3]); shape(c, p.ink, (k) => { k.moveTo(-0.9, 0.44); k.lineTo(0.9, 0.44); k.quadraticCurveTo(0.6, 0.9, 0, 0.9); k.quadraticCurveTo(-0.6, 0.9, -0.9, 0.44) }) }

/* ── the snake that teaches itself ── */
const apple = (c, p) => { dot(c, p.b, -0.22, 0.12, 0.6); dot(c, p.b, 0.22, 0.12, 0.6); oval(c, `${p.hi}80`, -0.42, -0.12, 0.1, 0.2, 0.5); line(c, p.ink, 0.13, [0, -0.3, 0.1, -0.8]); oval(c, p.d, 0.42, -0.68, 0.32, 0.16, -0.4) }
const snakeHead = (c, p) => { line(c, p.b, 0.12, [0.7, 0, 1.2, 0]); line(c, p.b, 0.1, [1.42, -0.2, 1.2, 0, 1.42, 0.2]); shape(c, p.a, (k) => { k.moveTo(-0.9, -0.5); k.bezierCurveTo(-0.2, -0.86, 0.9, -0.6, 0.94, 0); k.bezierCurveTo(0.9, 0.6, -0.2, 0.86, -0.9, 0.5) }); pair((s) => { dot(c, p.hi, 0.26, s * 0.34, 0.2); oval(c, p.ink, 0.3, s * 0.34, 0.07, 0.15) }); oval(c, p.c, -0.44, 0, 0.16, 0.3) }

/* ── the quay ── */
const chest = (c, p) => {
  box(c, '#00000033', -0.92, -0.8, 1.92, 1.9, 0.16); box(c, p.a, -0.94, -0.94, 1.88, 1.88, 0.16); for (const y of [-0.34, 0.28]) box(c, '#0000002b', -0.94, y, 1.88, 0.07); pair((s) => box(c, p.rope ?? p.hi, s * 0.66 - 0.09, -0.94, 0.18, 1.88))
  arc(c, p.hi, 0.12, 0, -0.42, 0.13); line(c, p.hi, 0.15, [0, -0.26, 0, 0.52]); line(c, p.hi, 0.13, [-0.24, -0.1, 0.24, -0.1]); arc(c, p.hi, 0.15, 0, 0.1, 0.43, 0.25, 2.89)
}
const docker = (c, p) => {
  line(c, p.leg ?? p.d, 0.3, [-0.14, 0.2, 0.06, 0.56, -0.12, 0.9]); line(c, p.leg ?? p.d, 0.3, [-0.22, 0.2, -0.56, 0.52, -0.84, 0.86]); poly(c, p.b, [-0.5, 0.3, -0.34, -0.42, 0.24, -0.4, 0.2, 0.34]); line(c, p.b, 0.24, [0.04, -0.24, 0.5, -0.06, 0.94, -0.14]); poly(c, p.hi, [-0.44, 0.1, -0.4, -0.08, 0.2, -0.04, 0.2, 0.14])
  dot(c, p.skin ?? p.hi, 0.16, -0.66, 0.29); shape(c, p.c, (k) => { k.arc(0.14, -0.72, 0.35, Math.PI, 0) }); box(c, p.c, -0.26, -0.78, 0.92, 0.12, 0.06); dot(c, p.skin ?? p.hi, 0.98, -0.14, 0.12)
}
const goal = (c, p) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(c, p.c, 0.17, [x * 0.86, y * 0.4, x * 0.86, y * 0.86, x * 0.4, y * 0.86]); arc(c, p.c, 0.13, 0, 0, 0.36); dot(c, p.c, 0, 0, 0.13) }

/* ── below the deck ── */
const octopus = (c, p) => {
  shape(c, p.a, (k) => { k.moveTo(-0.5, 0.56); k.bezierCurveTo(-0.58, 0.2, -0.44, 0, -0.52, -0.16); k.bezierCurveTo(-0.76, -0.5, -0.56, -1.1, 0, -1.1); k.bezierCurveTo(0.56, -1.1, 0.76, -0.5, 0.52, -0.16); k.bezierCurveTo(0.44, 0, 0.58, 0.2, 0.5, 0.56) })
  pair((s) => { shape(c, p.a, (k) => { k.moveTo(s * 0.34, 0.24); k.bezierCurveTo(s * 0.7, 0.1, s * 0.96, 0.2, s * 1.02, 0.62) }, 0.26); shape(c, p.a, (k) => { k.moveTo(s * 0.2, 0.3); k.bezierCurveTo(s * 0.3, 0.4, s * 0.4, 0.5, s * 0.36, 0.74) }, 0.26); dot(c, p.hi, s * 0.25, -0.24, 0.23); dot(c, p.ink, s * 0.23, -0.22, 0.13); dot(c, p.hi, s * 0.23 + 0.05, -0.28, 0.045) })
  for (const [x, y, r] of [[-0.26, -0.8, 0.11], [0.12, -0.9, 0.08], [0.34, -0.68, 0.1]]) dot(c, `${p.ink}2b`, x, y, r); arc(c, p.ink, 0.07, 0, 0.04, 0.14, 0.4, 2.74)
}
const hatch = (c, p) => { oval(c, p.c, 0, 0, 1, 0.42); oval(c, p.ink, 0, 0, 0.8, 0.3); oval(c, p.b, 0, 0.07, 0.74, 0.22); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4 + 0.39; dot(c, p.hi, Math.cos(t) * 0.9, Math.sin(t) * 0.36, 0.045) } }
const mallet = (c, p) => { line(c, p.wood ?? p.b, 0.22, [0, 0, 0, 1.1]); line(c, p.a, 0.24, [0, 0.8, 0, 1.12]); box(c, p.wood ?? p.b, -0.8, -0.66, 1.6, 0.86, 0.12); pair((s) => box(c, p.c, s * 0.56 - 0.09, -0.7, 0.18, 0.94, 0.05)); box(c, `${p.hi}59`, -0.4, -0.56, 0.8, 0.13, 0.06) }

/* ── the bar: every glass has its note ── */
const wet = (c, p, col, bowl, foot) => { shape(c, `${p.hi}2e`, bowl); c.save(); c.beginPath(); bowl(c); c.clip(); box(c, col, -1, -0.5, 2, 1.6); box(c, `${p.hi}73`, -1, -0.5, 2, 0.09); c.restore(); shape(c, p.hi, bowl, 0.07); if (foot) { line(c, p.hi, 0.08, [0, foot, 0, 0.9]); line(c, p.hi, 0.11, [-0.4, 0.94, 0.4, 0.94]) } }
const martini = (col) => (c, p) => { wet(c, p, p[col] ?? col, (k) => { k.moveTo(-0.84, -0.84); k.lineTo(0.84, -0.84); k.lineTo(0, 0.24); k.closePath() }, 0.24); line(c, p.hi, 0.05, [-0.1, -0.2, 0.56, -1.1]); dot(c, p.c, 0.16, -0.56, 0.13) }
const wine = (col) => (c, p) => wet(c, p, p[col] ?? col, (k) => { k.moveTo(-0.44, -0.98); k.bezierCurveTo(-0.76, -0.1, -0.5, 0.3, 0, 0.32); k.bezierCurveTo(0.5, 0.3, 0.76, -0.1, 0.44, -0.98); k.closePath() }, 0.32)
const flute = (col) => (c, p) => { wet(c, p, p[col] ?? col, (k) => { k.moveTo(-0.3, -1); k.lineTo(0.3, -1); k.bezierCurveTo(0.36, 0, 0.24, 0.42, 0, 0.46); k.bezierCurveTo(-0.24, 0.42, -0.36, 0, -0.3, -1); k.closePath() }, 0.46); for (const [x, y] of [[-0.1, 0.1], [0.08, -0.08], [-0.02, -0.3]]) dot(c, p.hi, x, y, 0.05) }
const tumbler = (col) => (c, p) => { wet(c, p, p[col] ?? col, (k) => { k.moveTo(-0.6, -0.62); k.lineTo(0.6, -0.62); k.lineTo(0.5, 0.96); k.lineTo(-0.5, 0.96); k.closePath() }); for (const [x, y, r] of [[-0.18, -0.3, 0.3], [0.2, -0.12, -0.25]]) put(c, p, (k, q) => box(k, `${q.hi}8c`, -0.22, -0.22, 0.44, 0.44, 0.08), x, y, 1, r) }

/* ── the studio: a balloon and a needle ── */
const balloon = (c, p) => { line(c, p.hi, 0.05, [0, -1.6, 0, -0.9]); poly(c, p.b, [-0.13, -1.06, 0.13, -1.06, 0, -0.84]); shape(c, p.b, (k) => { k.moveTo(0, -0.94); k.bezierCurveTo(0.4, -0.8, 0.8, -0.3, 0.78, 0.18); k.bezierCurveTo(0.74, 1.1, -0.74, 1.1, -0.78, 0.18); k.bezierCurveTo(-0.8, -0.3, -0.4, -0.8, 0, -0.94) }); oval(c, `${p.hi}99`, -0.36, -0.08, 0.13, 0.32, 0.4) }
const splash = (c, p) => { frill(c, p.a, 0, 0.1, 0.6, 7, 0.5); for (const [x, y, r] of [[-0.8, -0.5, 0.14], [0.76, -0.62, 0.18], [0.2, -0.9, 0.12], [-0.9, 0.44, 0.1]]) dot(c, p.a, x, y, r) }

/* ── drums under the spotlights ── */
const drum = (col) => (c, p) => { const k = p[col] ?? col; oval(c, k, 0, 0.62, 0.92, 0.3); box(c, k, -0.92, -0.42, 1.84, 1.04); box(c, '#00000026', 0.3, -0.42, 0.62, 1.2); oval(c, p.hi, 0, -0.42, 1, 0.36); oval(c, `${p.ink}2e`, 0, -0.42, 0.84, 0.28); oval(c, p.hi, 0, -0.44, 0.76, 0.24); shape(c, p.hi, (q) => q.ellipse(0, 0.6, 0.94, 0.32, 0, 0.05, 3.09), 0.13); for (const x of [-0.62, 0, 0.62]) line(c, p.hi, 0.09, [x, 0.06, x, 0.7]) }
const disc = (col) => (c, p) => { oval(c, `${p[col] ?? col}59`, 0, 0, 1.12, 0.46); oval(c, p[col] ?? col, 0, 0, 0.9, 0.32); oval(c, p.hi, 0, -0.03, 0.6, 0.16) }

/* ── ink on paper ── */
const plane = (c, p) => { poly(c, p.ink, [0, -1.12, 0.86, 0.86, 0, 0.5, -0.86, 0.86]); poly(c, p.hi, [0, -0.86, 0.66, 0.66, 0.08, 0.36, -0.08, 0.36, -0.66, 0.66]); poly(c, p.a, [0, -0.86, 0.2, 0.42, 0, 0.62, -0.2, 0.42]); dot(c, p.c, 0, 0.12, 0.15) }
const papilio = (c, p) => {
  pair((s) => { poly(c, p.b, [0, 0, s * 0.34, -0.9, s * 0.94, -1, s, -0.4, s * 0.62, 0.12]); poly(c, `${p.hi}4d`, [0, 0, s * 0.94, -1, s, -0.4]); poly(c, p.b, [0, 0, s * 0.7, 0.1, s * 0.66, 0.6, s * 0.22, 0.84]); poly(c, `${p.ink}40`, [0, 0, s * 0.66, 0.6, s * 0.22, 0.84]); dot(c, p.hi, s * 0.66, -0.52, 0.17); dot(c, p.ink, s * 0.66, -0.52, 0.09); line(c, p.ink, 0.05, [s * 0.04, 0.7, s * 0.3, 1.08]) }); poly(c, p.ink, [0, -0.5, 0.14, 0, 0.1, 0.72, 0, 0.86, -0.1, 0.72, -0.14, 0])
}

/* ── lichen on a stone ── */
const lichen = (k) => (c, p) => { frill(c, p[k], 0, 0, 0.96, 7, 0.3); dot(c, `${p.ink}26`, 0, 0, 0.42); for (let i = 0; i < 5; i++) { const t = i * 1.257 + 0.3; dot(c, `${p.hi}a6`, Math.cos(t) * 0.42, Math.sin(t) * 0.42, 0.12) } }
const GLIDER = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]
const glider = (k) => (c, p) => GLIDER.forEach(([i, j]) => put(c, p, lichen(k), (i - 1) * 0.66, (j - 1) * 0.66, 0.34))

/* ── fire, water, sand ── */
const flame = (c, p) => { shape(c, p.a, (k) => { k.moveTo(0, -1); k.bezierCurveTo(0.9, -0.1, 0.8, 0.9, 0, 0.9); k.bezierCurveTo(-0.8, 0.9, -0.8, 0.1, 0, -1) }); shape(c, p.c, (k) => { k.moveTo(0, -0.1); k.bezierCurveTo(0.5, 0.3, 0.4, 0.8, 0, 0.8); k.bezierCurveTo(-0.4, 0.8, -0.4, 0.4, 0, -0.1) }) }
const drop = (c, p) => { shape(c, p.b, (k) => { k.moveTo(0, -0.95); k.bezierCurveTo(0.9, 0.1, 0.7, 0.9, 0, 0.9); k.bezierCurveTo(-0.7, 0.9, -0.9, 0.1, 0, -0.95) }); arc(c, p.hi, 0.1, 0, 0.26, 0.38, 1.9, 3.1) }
const heap = (c, p) => { poly(c, p.c, [-1, 0.7, -0.2, -0.3, 0, -0.46, 0.2, -0.3, 1, 0.7]); for (const [x, y] of [[-0.4, 0.4], [0, 0.1], [0.3, 0.46], [-0.06, 0.5], [0, -0.7], [0.03, -0.95]]) box(c, y < -0.5 ? p.c : `${p.ink}2e`, x - 0.07, y - 0.07, 0.14, 0.14) }

/* ── the mine ── */
const nugget = (c, p) => { poly(c, p.a, [-0.86, 0.1, -0.5, -0.66, 0.24, -0.8, 0.86, -0.2, 0.62, 0.62, -0.36, 0.76]); poly(c, p.hi, [-0.5, -0.66, 0.24, -0.8, 0, -0.16, -0.5, 0]); poly(c, `${p.ink}26`, [0, -0.16, 0.86, -0.2, 0.62, 0.62, -0.36, 0.76]) }
const cart = (c, p) => {
  for (const [x, y, s, r] of [[-0.56, -0.5, 0.3, 0], [0.54, -0.5, 0.32, 1], [0, -0.62, 0.4, 0.5], [-0.28, -0.88, 0.26, 2], [0.28, -0.9, 0.24, 3]]) put(c, p, nugget, x, y, s, r); poly(c, p.b, [-1, -0.42, 1, -0.42, 0.72, 0.52, -0.72, 0.52]); box(c, p.b, -1.08, -0.52, 2.16, 0.2, 0.08); box(c, `${p.hi}80`, -1.02, -0.5, 2.04, 0.06, 0.03)
  for (const x of [-0.36, 0.36]) line(c, `${p.ink}40`, 0.07, [x * 1.2, -0.26, x, 0.44]); pair((s) => { dot(c, p.ink, s * 0.46, 0.66, 0.27); dot(c, p.b, s * 0.46, 0.66, 0.12) })
}
const pick = (c, p) => { line(c, p.wood ?? p.b, 0.17, [-0.6, 0.85, 0.42, -0.5]); shape(c, p.c, (k) => { k.moveTo(-0.55, -0.9); k.quadraticCurveTo(0.62, -0.98, 0.98, 0.35); k.quadraticCurveTo(0.44, -0.56, -0.55, -0.9) }); shape(c, p.c, (k) => { k.moveTo(-0.5, -0.88); k.quadraticCurveTo(0.56, -0.84, 0.94, 0.3) }, 0.1) }

/* ── the farm at night ── */
const sunflower = (c, p) => { line(c, p.c, 0.13, [0, 0.4, 0, 1.6]); pair((s) => oval(c, p.c, s * 0.36, 1.1, 0.38, 0.16, s * -0.5)); petals(c, p.a, 0, 0, 1, 14, 0.15); petals(c, p.a, 0, 0, 0.86, 14, 0.15, 0.22); dot(c, p.d, 0, 0, 0.45); for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 0.05 + i * 0.036; dot(c, `${p.a}8c`, Math.cos(t) * r, Math.sin(t) * r, 0.04) } }
const barn = (c, p) => { poly(c, p.b, [-0.8, 0.9, -0.8, -0.16, -0.5, -0.66, 0, -0.94, 0.5, -0.66, 0.8, -0.16, 0.8, 0.9]); line(c, p.hi, 0.12, [-0.88, -0.12, -0.54, -0.68, 0, -0.98, 0.54, -0.68, 0.88, -0.12]); box(c, p.hi, -0.4, 0.14, 0.8, 0.76); box(c, p.b, -0.32, 0.22, 0.64, 0.68); line(c, p.hi, 0.08, [-0.32, 0.24, 0.32, 0.88]); line(c, p.hi, 0.08, [0.32, 0.24, -0.32, 0.88]); box(c, p.lit ?? p.hi, -0.16, -0.5, 0.32, 0.3, 0.03) }
const mill = (c, p) => { poly(c, p.hi, [-0.3, 1, -0.19, -0.2, 0.19, -0.2, 0.3, 1]); shape(c, p.b, (k) => k.arc(0, -0.18, 0.22, Math.PI, 0)); for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.5, x = Math.cos(t), y = Math.sin(t); line(c, p.hi, 0.06, [0, -0.24, x * 0.86, -0.24 + y * 0.86]); poly(c, p.hi, [x * 0.24, -0.24 + y * 0.24, x * 0.86, -0.24 + y * 0.86, x * 0.86 - y * 0.2, -0.24 + y * 0.86 + x * 0.2, x * 0.24 - y * 0.2, -0.24 + y * 0.24 + x * 0.2]) } dot(c, p.b, 0, -0.24, 0.09) }

/* ── the lake with the boat ── */
const fish = (k) => (c, p) => { oval(c, p[k], -0.12, 0, 0.72, 0.42); poly(c, p[k], [0.45, 0, 1, -0.42, 1, 0.42]); dot(c, p.hi, -0.45, -0.08, 0.13); dot(c, p.ink, -0.47, -0.08, 0.06); arc(c, p.hi, 0.06, -0.1, 0, 0.24, -1, 1) }
const hook = (c, p) => { line(c, p.hi, 0.14, [0.25, -1, 0.25, 0.3]); arc(c, p.hi, 0.14, -0.1, 0.35, 0.35, 0, Math.PI); poly(c, p.hi, [-0.45, 0, -0.62, 0.4, -0.25, 0.35]) }
const wave = (c, col, y, a = 2.4) => shape(c, col, (k) => { k.moveTo(-2, 64); for (let x = -2; x <= 102; x += 2) k.lineTo(x, y + Math.sin(x * 0.22 + y) * a); k.lineTo(102, 64) })

export default {
  'tower-defense': {
    bits: [castle, ladybird, castle],
    art(c, p) {
      field(c, p.bg); for (const [x, y] of [[8, 52], [30, 6], [55, 40], [36, 54], [14, 8], [95, 6]]) { line(c, p.d, 1.3, [x, y, x - 1.6, y - 3.4]); line(c, p.d, 1.3, [x, y, x + 1.6, y - 3.4]) } const road = (k) => { k.moveTo(-4, 24); k.lineTo(20, 24); k.quadraticCurveTo(27, 24, 27, 32); k.lineTo(27, 39); k.quadraticCurveTo(27, 47, 35, 47); k.lineTo(78, 47) }
      shape(c, '#8c6236', road, 14); shape(c, p.b, road, 11); put(c, p, castle, 78, 31, 23); put(c, p, ladybird, 10, 24, 6.4); put(c, p, ladybird, 27, 34, 6.4, 1.57); put(c, p, ladybird, 47, 47, 6.4)
      line(c, '#e3c4ff', 1.8, [44, 13, 38, 20, 42, 24, 32, 31]); put(c, p, spire, 44.6, 21, 11.5)
    },
  },
  'mini-rts': {
    bits: [palace('a', 'hi', true), cactus, palace('b', 'c')],
    art(c, p) {
      field(c, p.bg); poly(c, p.d, [-2, 40, 20, 33, 50, 39, 78, 32, 102, 40, 102, 64, -2, 64]); poly(c, '#e0a864', [-2, 52, 30, 46, 70, 52, 102, 46, 102, 64, -2, 64])
      for (const [x, y, r] of [[96, 0, 15], [80, -4, 13], [104, 14, 13], [64, -8, 12]]) dot(c, `${p.c}e6`, x, y, r); put(c, p, palace('a', '#fbe3b4', true), 24, 34, 23); put(c, p, palace('b', '#4a3344'), 78, 37, 20)
      put(c, { ...p, a: '#3d8f4e' }, cactus, 50.6, 42, 7); for (const [x, y] of [[46, 55], [51, 53.4], [55.6, 55.6]]) poly(c, '#ffd049', [x - 3, y + 2, x - 1.4, y - 2, x + 1.6, y - 2, x + 3, y + 2])
    },
  },
  'city-builder': {
    bits: [house('hi'), turbine, sail],
    art(c, p) {
      field(c, p.bg); shape(c, '#e9d59a', (k) => { k.moveTo(64, -4); k.bezierCurveTo(92, 14, 62, 34, 84, 66) }, 23); shape(c, p.b, (k) => { k.moveTo(64, -4); k.bezierCurveTo(92, 14, 62, 34, 84, 66) }, 18); box(c, p.d, -2, 45, 104, 11); for (let i = 0; i < 8; i++) box(c, p.hi, 2 + i * 13.4, 49.8, 7, 1.4); for (const x of [62, 88]) box(c, p.hi, x, 43.6, 2.4, 13.8, 0.8)
      put(c, p, house('#ffd9a0'), 13, 31, 15.4); put(c, p, house('hi'), 32.4, 31, 15.4); put(c, p, house('#f7b9a4'), 51.6, 31, 15.4); put(c, p, house('#bfe3e6'), 95, 31, 15.4); for (const [x, y, r] of [[4, 11, 3.6], [23, 9, 3], [59, 60, 4], [6, 61, 4]]) dot(c, '#5e9a3c', x, y, r); put(c, p, sail, 75, 21, 9); put(c, p, turbine, 41, 9, 11)
    },
  },
  'snake-ai': {
    bits: [apple, snakeHead, apple],
    art(c, p) {
      field(c, p.bg); grid(10, 6, (i, j) => { if ((i + j) % 2) box(c, p.d, i * 10.4, j * 10.4, 10.4, 10.4) }); const s = [10, 56, 10, 32, 10, 15, 31, 15, 31, 47, 52, 47, 52, 18, 60, 18]; line(c, '#00000033', 11, s.map((v, i) => v + (i % 2) * 1.6)); line(c, p.a, 10.4, s)
      for (const [x, y, v] of [[10, 52, 1], [10, 43, 1], [10, 34, 1], [10, 25, 1], [20, 15, 0], [31, 24, 1], [31, 33, 1], [31, 41, 1], [41, 47, 0], [52, 40, 1], [52, 31, 1]]) oval(c, p.c, x, y, v ? 3.6 : 2, v ? 2 : 3.6); put(c, p, snakeHead, 63, 18, 9.4); put(c, p, apple, 88, 18, 8.6)
      const n = [[68, 40], [68, 55], [81, 36], [81, 47.5], [81, 59], [94, 47.5]]; for (const a of [0, 1]) for (const b of [2, 3, 4]) line(c, a === 0 && b === 3 ? p.a : `${p.hi}80`, a === 0 && b === 3 ? 1.6 : 0.8, [...n[a], ...n[b]]); for (const b of [2, 3, 4]) line(c, b === 3 ? p.a : `${p.hi}80`, b === 3 ? 1.6 : 0.8, [...n[b], ...n[5]]); n.forEach(([x, y], i) => dot(c, i === 0 || i === 3 || i === 5 ? p.a : p.hi, x, y, 3))
    },
  },
  sokoban: {
    bits: [chest, goal, chest],
    art(c, p) {
      field(c, p.d); grid(8, 5, (i, j) => box(c, (i * 3 + j) % 4 ? p.bg : '#9d90b3', i * 15 - (j % 2) * 7.5, j * 13, 14, 12, 2.4)); box(c, '#5c5475', 0, 55, 100, 9); for (const x of [24, 78]) { box(c, p.ink, x - 4, 51, 8, 12, 2); oval(c, '#3b3550', x, 51, 6.4, 2.6) }
      put(c, p, goal, 85, 26, 13.4); put(c, { ...p, rope: '#e6c58c' }, chest, 54, 26, 14.6); put(c, { ...p, skin: '#e9b089', leg: '#2f5fae' }, docker, 23.4, 27.6, 17.4); for (const y of [20, 26, 32]) line(c, `${p.hi}a6`, 1.4, [2, y, 7 + (y === 26 ? 2 : 0), y])
    },
  },
  whack: {
    bits: [octopus, hatch, mallet],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 5; i++) { line(c, p.d, 1.2, [0, 9 + i * 12, 100, 9 + i * 12]); for (const x of [6, 9]) dot(c, p.d, x + ((i * 43) % 88), 3.4 + i * 12, 0.8) } put(c, p, hatch, 14, 27, 13); put(c, p, hatch, 90, 47, 13); put(c, p, hatch, 45, 52, 24)
      c.save(); c.beginPath(); c.rect(0, 0, 100, 54.4); c.clip(); put(c, p, octopus, 45, 37, 21); c.restore(); shape(c, p.c, (k) => k.ellipse(45, 52, 21.6, 8.6, 0, 0.5, Math.PI - 0.5), 4.4); pair((s) => shape(c, p.a, (k) => { k.moveTo(45 + s * 14, 43); k.bezierCurveTo(45 + s * 22, 40, 45 + s * 26, 48, 45 + s * 24, 57) }, 5))
      star(c, '#ffd45a', 64, 13, 7, 8, 0.42); put(c, { ...p, wood: '#a8672f', c: '#6d3d1a' }, mallet, 78, 16, 17, -0.72)
    },
  },
  simon: {
    bits: [martini('b'), wine('a'), tumbler('c')],
    art(c, p) {
      field(c, p.bg); for (const [x, h, col] of [[6, 24, '#2f6b4f'], [17, 28, '#8a2f2c'], [29, 22, '#b97b2c'], [41, 27, '#2d5570'], [59, 24, '#2f6b4f'], [71, 28, '#b97b2c'], [83, 22, '#2d5570'], [95, 27, '#8a2f2c']]) { box(c, `${col}99`, x - 4, 34 - h * 0.7, 8, h * 0.7, 2); box(c, `${col}99`, x - 1.4, 34 - h, 2.8, h * 0.4) } box(c, p.d, 0, 33, 100, 3); box(c, '#8a4a24', 0, 54, 100, 10); box(c, '#b8693a', 0, 54, 100, 1.8)
      dot(c, `${p.c}26`, 63, 33, 25); dot(c, `${p.c}40`, 63, 33, 18); for (const [f, x, col] of [[martini, 17, 'b'], [wine, 42, 'a'], [flute, 63, 'c'], [tumbler, 85.4, '#3d74f0']]) put(c, p, f(col), x, f === tumbler ? 34.6 : 35, f === martini || f === tumbler ? 17.6 : 19); for (const t of [-2.2, -1.57, -0.94]) line(c, p.c, 1.8, [63 + Math.cos(t) * 25, 33 + Math.sin(t) * 24, 63 + Math.cos(t) * 30, 33 + Math.sin(t) * 29])
    },
  },
  reaction: {
    bits: [balloon, splash, balloon],
    art(c, p) {
      field(c, p.bg); for (let i = 0; i < 9; i++) box(c, '#ffffff0a', i * 12.4, 0, 5, 64); dot(c, p.d, 47, 31, 35); dot(c, p.a, 47, 31, 32.4); dot(c, '#e2fff3', 41, 24, 15); box(c, p.ink, 0, 58, 100, 6); poly(c, p.hi, [-2, 10, 9, 14, 9, 42, -2, 46]); poly(c, p.d, [9, 14, 11, 14, 11, 42, 9, 42])
      put(c, { ...p, hi: '#ffd9d4' }, balloon, 45, 31, 19.6); line(c, '#8c98a0', 3.4, [92, 29, 92, 60]); line(c, '#b9c4cc', 2.8, [92, 31, 76, 31]); poly(c, '#e8eef2', [76, 29.6, 76, 32.4, 61.6, 31]); star(c, p.c, 61.4, 31, 6.4, 8, 0.36); dot(c, '#5f6b74', 92, 30, 3)
    },
  },
  'rhythm-tap': {
    bits: [drum('a'), disc('b'), drum('c')],
    art(c, p) {
      field(c, p.bg); for (const r of [14, 24, 34, 44]) arc(c, p.d, 2, 50, 46, r, Math.PI, 0); box(c, '#5d1f74', 0, 46, 100, 18); const COL = [p.a, p.b, p.c, '#4d8bff']
      COL.forEach((col, i) => { const x = 13 + i * 24.8; poly(c, `${col}38`, [x - 4, 2, x + 4, 2, x + 11, 46, x - 11, 46]); box(c, p.ink, x - 5, -2, 10, 5, 1); box(c, col, x - 4, 3, 8, 1.4, 0.7) }); [[0, 34], [1, 18], [2, 27], [3, 12]].forEach(([i, y]) => put(c, p, disc(COL[i]), 13 + i * 24.8, y, 9.4)); COL.forEach((col, i) => put(c, p, drum(col), 13 + i * 24.8, 50.6, 11.4))
      star(c, p.hi, 13, 43, 4, 4, 0.3)
    },
  },
  'bullet-hell': {
    bits: [papilio, plane, (c, p) => { dot(c, p.hi, 0, 0, 0.62); dot(c, p.b, 0, 0, 0.44) }],
    art(c, p) {
      field(c, p.d); for (const x of [3, 95]) line(c, '#00000026', 1, [x, 0, x + 1, 64]); box(c, '#00000040', 11, 0, 80, 64); box(c, '#3f5a6b', 10, 0, 80, 64); box(c, p.bg, 14, 0, 72, 64); for (const x of [24, 74]) { for (let y = -6; y < 64; y += 17) box(c, '#c3d2bd', x - 2, y, 4, 16, 1); for (const [y, s] of [[14, 1], [42, -1]]) for (const t of [0.2, 0.7, 1.2]) oval(c, '#c3d2bd', x + s * (3 + Math.cos(t) * 5), y + Math.sin(t) * 5, 5, 1.2, s > 0 ? t : -t) } box(c, '#8c5a3a', 5, -2, 90, 5, 2)
      for (const [r, n, o] of [[22, 6, 0.9], [31, 6, 0.75], [40, 7, 0.95]]) for (let i = 0; i < n; i++) { const t = o + (i * 1.7) / (n - 1), x = 63 + Math.cos(t) * r, y = 19 + Math.sin(t) * r; if (x < 17 || x > 83 || Math.hypot(x - 30, y - 33) < 17) continue; dot(c, p.hi, x, y, 2.6); dot(c, p.b, x, y, 1.9) }
      put(c, p, papilio, 64, 20, 15.5); put(c, p, (k, q) => { plane(k, q); for (const x of [-0.2, 0.2]) line(k, q.a, 0.13, [x, -1.3, x, -1.56]) }, 30, 32, 12, 0.8)
    },
  },
  'game-of-life': {
    bits: [lichen('a'), glider('b'), lichen('a')],
    art(c, p) {
      field(c, p.bg); for (const [x, y, r] of [[18, 48, 17], [80, 12, 15], [60, 56, 12]]) dot(c, p.d, x, y, r); const s = 12.5; for (let i = 1; i < 8; i++) { line(c, '#0000001f', 0.6, [i * s, 0, i * s, 64]); line(c, '#0000001f', 0.6, [0, i * s, 100, i * s]) }; line(c, p.d, 1.6, [38, -2, 44, 12, 40, 26, 52, 38, 48, 50, 56, 66]); line(c, p.d, 1.2, [52, 38, 70, 42, 78, 52, 100, 50])
      const grow = (list, k) => list.forEach(([i, j]) => put(c, p, lichen(k), (i + 0.5) * s, (j + 0.5) * s, 6.6, i + j)); grow(GLIDER.map(([i, j]) => [i + 1, j]), 'a'); grow([[6, 0], [6, 1], [6, 2], [0, 4], [1, 4]], 'a'); grow([[4, 3], [5, 3], [4, 4], [5, 4]], 'b')
    },
  },
  powder: {
    bits: [flame, heap, drop],
    art(c, p) {
      field(c, p.bg); dot(c, '#c2571f40', 24, 26, 24); dot(c, '#c2571f40', 24, 28, 16); for (const [x, y, r] of [[52, 10, 4], [88, 40, 5], [58, 30, 3]]) dot(c, '#ffffff12', x, y, r); shape(c, p.b, (k) => { k.moveTo(5, 36); for (let x = 5; x <= 44; x += 2) k.lineTo(x, 37 + Math.sin(x * 0.5)); k.lineTo(44, 64); k.lineTo(5, 64) }); for (const [x, y] of [[13, 45], [32, 52]]) line(c, `${p.hi}73`, 1.4, [x, y, x + 6, y])
      for (const x of [1, 43]) for (let i = 0; i < 5; i++) box(c, i % 2 ? '#858d80' : p.d, x, 30 + i * 7, 6, 6.4, 1); box(c, '#8a5128', 7, 33, 36, 4.4, 1); put(c, p, flame, 25, 20, 14.5); put(c, p, flame, 13, 26, 8, -0.2); put(c, p, flame, 36, 26.4, 7.6, 0.2)
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(c, p, (k, q) => box(k, i % 2 ? '#858d80' : q.d, -0.95, -0.6, 1.9, 1.2, 0.2), 74 + s * (5.6 + i * 4.2), 21 - i * 4.4, 3, s * -0.8); poly(c, p.c, [58, 4, 90, 4, 77, 18, 71, 18]); box(c, p.c, 72.4, 17, 3.2, 26); poly(c, p.c, [52, 60, 70, 42, 74, 39, 78, 42, 96, 60]); poly(c, '#ffffff33', [74, 39, 70, 42, 52, 60, 66, 60]); for (const [x, y] of [[70, 50], [80, 54], [76, 47], [86, 57]]) box(c, '#a8793099', x, y, 1.6, 1.6); box(c, p.ink, 0, 59.4, 100, 5); box(c, '#b06a34', 0, 60.6, 100, 4)
    },
  },
  'idle-miner': {
    bits: [cart, nugget, pick],
    art(c, p) {
      field(c, p.d); shape(c, '#7a5a86', (k) => { k.moveTo(-2, 54); k.lineTo(-2, 16); k.quadraticCurveTo(26, 0, 58, 6); k.lineTo(70, 54) }); shape(c, '#95709a', (k) => { k.moveTo(4, 54); k.lineTo(4, 26); k.quadraticCurveTo(24, 8, 48, 14); k.lineTo(56, 54) }); poly(c, p.bg, [102, 2, 80, 6, 68, 16, 72, 30, 62, 42, 66, 56, 102, 56])
      line(c, p.a, 2, [102, 16, 88, 20, 80, 16, 70, 18]); line(c, p.a, 2, [102, 38, 90, 34, 80, 40, 68, 36]); for (const [x, y, s] of [[86, 19, 6], [76, 38, 5], [94, 36, 5.6]]) put(c, p, nugget, x, y, s, x); line(c, p.ink, 1.6, [4, 54, 4, 14, 11, 14]); poly(c, p.ink, [7, 14, 16, 14, 14, 19, 9, 19]); dot(c, `${p.a}40`, 11.5, 22, 9); dot(c, p.hi, 11.5, 20.6, 2.8)
      box(c, p.ink, 0, 54, 100, 10); box(c, p.b, 0, 56, 100, 1.6); put(c, { ...p, wood: '#c27a3e' }, pick, 58, 20, 15.5, 0.15); put(c, p, cart, 38, 40.4, 19)
    },
  },
  'farming-sim': {
    bits: [sunflower, barn, mill],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 14, 0.6, 24); dot(c, p.hi, 45, 9, 5.4); dot(c, p.bg, 42.6, 7.8, 5); for (const [x, r] of [[2, 6], [38, 5], [50, 6], [90, 7], [99, 6]]) dot(c, '#2a6a45', x, 28, r); box(c, '#3f8a4a', 0, 29, 100, 35); poly(c, p.d, [12, 36, 72, 36, 96, 64, -18, 64])
      for (const [a, b] of [[24, 6], [37, 28], [50, 51], [62, 74]]) line(c, '#3a2415', 1.6, [a, 36, b, 64]); for (const [i, y, s] of [[0, 41, 2.2], [1, 48, 3], [2, 57.4, 4]]) for (let k = 0; k < 5; k++) { const x = 18 + k * 12 + (k - 2.4) * i * 4.4 - i * 1.4; pair((d) => oval(c, p.c, x + d * s * 0.8, y - s * 0.4, s, s * 0.5, d * -0.6)) }
      put(c, { ...p, lit: p.a }, barn, 18, 21, 14); put(c, p, mill, 60, 20.6, 11); put(c, p, sunflower, 82, 27, 18)
    },
  },
  'fishing-sim': {
    bits: [fish('a'), fish('b'), hook],
    art(c, p) {
      field(c, p.a); wave(c, p.c, 21); wave(c, p.bg, 33); poly(c, p.b, [16, 14, 48, 14, 42, 23, 22, 23]); line(c, p.ink, 1.4, [32, 14, 32, 5, 60, 3]); line(c, p.hi, 0.8, [60, 3, 60, 34]); at(c, 58.6, 39, 6, 0, (k) => hook(k, p)); at(c, 78, 46, 14, 0, (k) => fish('b')(k, p)); at(c, 24, 48, 10, Math.PI, (k) => fish('a')(k, p)); for (const [x, y, r] of [[58, 53, 1.6], [62, 57, 1], [12, 38, 1.4]]) arc(c, p.hi, 0.7, x, y, r)
    },
  },
}
