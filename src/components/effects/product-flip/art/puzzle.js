// Label art: Puzzle pack. bits = scenery pieces, art = the label.
// Each label shows the board as it looks in src/pages/arcade, large and in few pieces.
import { box, dot, oval, poly, line, arc, shape, text, at, star, grid, field, pair, put, petals, specks, frill } from './brush'
import { beacon, maple } from './shared'

const tile = (s, k = 'a', ink = 'ink') => (c, p) => { box(c, p[k], -0.85, -0.85, 1.7, 1.7, 0.3); text(c, p[ink], s, 0, 0, s.length > 2 ? 0.75 : 1.05) }

/* ── blocks of glass, fresh from the furnace ── */
const pane = (c, col, shine, x, y, s) => { box(c, col, x, y, s, s, s * 0.16); box(c, `${shine}4d`, x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6, s * 0.12); box(c, `${shine}b0`, x + s * 0.12, y + s * 0.1, s * 0.5, s * 0.11, s * 0.05) }
const piece = (k, cells) => (c, p) => cells.forEach(([x, y]) => pane(c, p[k], p.hi, x * 0.64 - 0.96, y * 0.64 - 0.64, 0.61))
const flames = (c, p) => {
  shape(c, p.b, (k) => { k.moveTo(-0.9, 0.9); k.quadraticCurveTo(-1, 0, -0.62, -0.42); k.quadraticCurveTo(-0.5, -0.1, -0.36, -0.1); k.quadraticCurveTo(-0.34, -0.7, 0.06, -1); k.quadraticCurveTo(0.1, -0.4, 0.4, -0.16); k.quadraticCurveTo(0.56, -0.3, 0.6, -0.6); k.quadraticCurveTo(1.04, 0.1, 0.9, 0.9) })
  shape(c, p.a, (k) => { k.moveTo(-0.6, 0.9); k.quadraticCurveTo(-0.66, 0.4, -0.4, 0.14); k.quadraticCurveTo(-0.2, 0.3, -0.14, 0.24); k.quadraticCurveTo(-0.14, -0.2, 0.1, -0.44); k.quadraticCurveTo(0.2, 0.1, 0.38, 0.2); k.quadraticCurveTo(0.7, 0.4, 0.6, 0.9) }); shape(c, p.hi, (k) => { k.moveTo(-0.26, 0.9); k.quadraticCurveTo(-0.24, 0.4, 0.06, 0.18); k.quadraticCurveTo(0.34, 0.5, 0.28, 0.9) })
}

/* ── tiles of wood in a green tray ── */
const plank = (c, col, ink, s, x, y, w, h) => {
  box(c, '#00000055', x, y + h * 0.07, w, h, h * 0.17); box(c, col, x, y, w, h, h * 0.17); c.save(); c.beginPath(); c.roundRect(x, y, w, h, h * 0.17); c.clip()
  for (let i = 0; i < 4; i++) arc(c, '#0000001c', h * 0.035, x + w * 0.9, y + h * 1.25, h * (0.45 + i * 0.26)); box(c, '#ffffff3d', x, y, w, h * 0.07); c.restore(); text(c, ink, s, x + w / 2, y + h / 2, h * (s.length > 2 ? 0.42 : 0.56))
}
const block = (s, k, ink = 'hi') => (c, p) => plank(c, p[k], p[ink], s, -0.85, -0.85, 1.7, 1.7)

/* ── slabs, gravel and maple ── */
const mine = (c, p) => { for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 4 + 0.2, x = Math.cos(t), y = Math.sin(t); line(c, p.ink, 0.2, [-x * 0.9, -y * 0.9, x * 0.9, y * 0.9]) } dot(c, p.ink, 0, 0, 0.66); oval(c, p.hi, -0.24, -0.28, 0.2, 0.12, -0.7) }
const flag = (c, p) => { line(c, p.ink, 0.15, [-0.35, -0.85, -0.35, 0.8]); poly(c, p.a, [-0.3, -0.9, 0.8, -0.4, -0.3, 0.1]); box(c, p.ink, -0.8, 0.72, 0.95, 0.2, 0.1) }

/* ── the board at the station ── */
const flap = (s, k) => (c, p) => { box(c, p.ink, -0.82, -1, 1.64, 2, 0.16); box(c, p[k], -0.72, -0.9, 1.44, 1.8, 0.12); box(c, '#ffffff24', -0.72, -0.9, 1.44, 0.88, 0.12); text(c, p.hi, s, 0, 0, 1.45); box(c, p.ink, -0.82, -0.045, 1.64, 0.09); pair((d) => box(c, p.ink, d * 0.76 - 0.06, -0.18, 0.12, 0.36, 0.04)) }
const clock = (c, p) => { dot(c, p.b, 0, 0, 0.98); dot(c, p.hi, 0, 0, 0.8); for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6; dot(c, p.ink, Math.cos(t) * 0.64, Math.sin(t) * 0.64, i % 3 ? 0.05 : 0.09) } line(c, p.ink, 0.11, [0, 0, -0.3, -0.2]); line(c, p.ink, 0.08, [0, 0, 0.34, -0.42]); dot(c, p.ink, 0, 0, 0.1) }

/* ── the meadow ── */
const sheep = (c, p) => {
  for (const x of [-0.4, -0.14, 0.26, 0.5]) box(c, p.ink, x - 0.06, 0.4, 0.13, 0.5, 0.05); c.save(); c.scale(1.12, 0.84); frill(c, p.hi, 0.08, -0.02, 0.76, 11, 0.16); c.restore()
  oval(c, p.ink, -0.72, -0.2, 0.23, 0.31, 0.2); pair((s) => oval(c, p.ink, -0.68 + s * 0.24, -0.4, 0.15, 0.08, s * 0.4)); frill(c, p.hi, -0.66, -0.48, 0.2, 8, 0.2); pair((s) => dot(c, p.hi, -0.74 + s * 0.09, -0.2, 0.05))
}
const flower = (c, p) => { petals(c, p.a, 0, 0, 0.95, 6, 0.3); dot(c, p.c, 0, 0, 0.3) }

/* ── one sea, and every island the right size ── */
const palm = (c, p) => { petals(c, p.a, 0, 0, 1, 7, 0.17); petals(c, `${p.d}66`, 0, 0, 0.6, 7, 0.14, 0.45); dot(c, p.c, 0, 0, 0.15) }
const parasol = (c, p) => { dot(c, p.hi, 0, 0, 0.85); for (let i = 0; i < 4; i++) shape(c, p.b, (k) => { k.moveTo(0, 0); k.arc(0, 0, 0.85, i * 1.571, i * 1.571 + 0.785) }); dot(c, p.hi, 0, 0, 0.12) }
const boat = (c, p) => { shape(c, p.b, (k) => { k.moveTo(0, -1); k.quadraticCurveTo(0.62, -0.1, 0.36, 0.86); k.lineTo(-0.36, 0.86); k.quadraticCurveTo(-0.62, -0.1, 0, -1) }); shape(c, p.hi, (k) => { k.moveTo(0, -0.62); k.quadraticCurveTo(0.36, 0, 0.2, 0.62); k.lineTo(-0.2, 0.62); k.quadraticCurveTo(-0.36, 0, 0, -0.62) }); box(c, p.b, -0.26, 0.04, 0.52, 0.16) }
function island(c, p, cells) {
  const [w, h] = [20, 20.6], has = (i, j) => cells.some(([a, b]) => a === i && b === j)
  for (const [col, d, r] of [[`${p.hi}55`, 0.2, 8], [p.c, 1.7, 7], [p.a, 5, 4.4]]) for (const [i, j] of cells) {
    const x = i * w, y = j * h; box(c, col, x + d, y + d, w - d * 2, h - d * 2, r)
    if (col.length > 7) continue
    if (has(i + 1, j)) box(c, col, x + w / 2, y + d, w, h - d * 2); if (has(i, j + 1)) box(c, col, x + d, y + h / 2, w - d * 2, h)
  }
}

/* ── pencil on paper ── */
const CAT = ['#.......#', '##.....##', '#########', '##.###.##', '#########', '####.####', '.#######.']
const scribble = (c, p, x, y, s) => { box(c, p.a, x, y, s, s, s * 0.14); for (const k of [0.3, 0.62, 0.94]) line(c, '#ffffff2b', s * 0.07, [x + s * 0.08, y + s * k, x + s * k, y + s * 0.08]) }
const pencil = (c, p) => { box(c, p.b, -0.16, -1, 0.32, 0.22, 0.08); box(c, p.hi, -0.16, -0.82, 0.32, 0.1); box(c, p.c, -0.16, -0.74, 0.32, 1.24); box(c, '#ffffff4d', -0.16, -0.74, 0.11, 1.24); poly(c, '#efcf9f', [-0.16, 0.5, 0.16, 0.5, 0, 1]); poly(c, p.ink, [-0.055, 0.83, 0.055, 0.83, 0, 1]) }

/* ── ivory and plum blossom ── */
const blossom = (c, p) => { petals(c, p.b, 0, 0, 0.95, 5, 0.38, -1.57); petals(c, p.hi, 0, 0, 0.84, 5, 0.3, -1.57); dot(c, p.b, 0, 0, 0.22); dot(c, p.c, 0, 0, 0.12) }

/* ── pearls on a chain of gold ── */
const pearl = (dark) => (c, p) => { dot(c, p.a, 0, 0, 0.96); dot(c, dark ? p.b : p.hi, 0, 0, 0.8); dot(c, dark ? '#ffffff2e' : '#c98f9e4d', 0.14, 0.18, 0.52); dot(c, dark ? p.b : p.hi, 0.02, 0.04, 0.5); oval(c, dark ? '#aebcf0' : '#ffffff', -0.28, -0.32, 0.2, 0.13, -0.7) }

/* ── the till ── */
const coins = (n) => (c, p) => { for (let i = 0; i < n; i++) { const y = 0.7 - i * 0.3; oval(c, p.b, 0, y + 0.13, 0.86, 0.32); oval(c, p.a, 0, y, 0.86, 0.32) } oval(c, p.hi, 0, 0.7 - (n - 1) * 0.3, 0.6, 0.2); oval(c, p.a, 0, 0.7 - (n - 1) * 0.3, 0.44, 0.13) }
const bell = (c, p) => { dot(c, p.b, 0, 0.62, 0.2); shape(c, p.a, (k) => { k.moveTo(-0.9, 0.5); k.quadraticCurveTo(-0.6, 0.3, -0.56, -0.1); k.quadraticCurveTo(-0.5, -0.76, 0, -0.76); k.quadraticCurveTo(0.5, -0.76, 0.56, -0.1); k.quadraticCurveTo(0.6, 0.3, 0.9, 0.5) }); dot(c, p.a, 0, -0.8, 0.16); arc(c, p.hi, 0.1, 0.05, 0, 0.42, 3.3, 4.2) }

/* ── the house across the street ── */
const pane2 = (lit, cat) => (c, p) => {
  box(c, p.hi, -0.72, -1, 1.44, 2, 0.1); box(c, lit ? p.a : p.ink, -0.56, -0.84, 1.12, 1.68)
  if (lit) pair((s) => shape(c, p.b, (k) => { k.moveTo(s * 0.56, -0.84); k.lineTo(s * 0.12, -0.84); k.quadraticCurveTo(s * 0.2, 0, s * 0.56, 0.24) })); if (cat) { oval(c, p.ink, 0.06, 0.56, 0.26, 0.34); dot(c, p.ink, -0.04, 0.16, 0.2); poly(c, p.ink, [-0.23, 0.14, -0.2, -0.16, -0.04, 0]); poly(c, p.ink, [0.15, 0.14, 0.12, -0.16, -0.04, 0]) }
  if (!cat) box(c, p.hi, -0.05, -0.84, 0.1, 1.68); box(c, p.hi, -0.56, -0.24, 1.12, 0.1); box(c, p.hi, -0.84, 0.9, 1.68, 0.16, 0.05)
}

/* ── lamps on a winter sea ── */
const lamp = (n) => (c, p) => { dot(c, `${p.a}4d`, 0, 0, 1.24); dot(c, p.c, 0, 0, 0.98); dot(c, p.a, 0, 0, 0.8); text(c, p.ink, n, 0, 0, 1.05) }

/* ── macarons ── */
const macaron = (k) => (c, p) => { frill(c, p[k], 0, 0.04, 0.98, 18, 0.07); dot(c, '#0000002b', 0, 0.06, 0.9); dot(c, p[k], 0, 0, 0.82); oval(c, '#ffffff8c', -0.26, -0.34, 0.3, 0.17, -0.6) }
const macaronSide = (c, p) => { shape(c, p.a, (k) => { k.moveTo(-0.9, -0.1); k.bezierCurveTo(-0.9, -0.86, 0.9, -0.86, 0.9, -0.1) }); box(c, p.hi, -0.8, -0.12, 1.6, 0.26, 0.1); shape(c, p.a, (k) => { k.moveTo(-0.9, 0.12); k.bezierCurveTo(-0.86, 0.72, 0.86, 0.72, 0.9, 0.12) }); for (let i = -3; i <= 3; i++) dot(c, p.a, i * 0.26, -0.12, 0.13) }

/* ── the top deck of the car park ── */
const car = (k, stripes) => (c, p) => {
  for (const x of [-0.6, 0.55]) for (const y of [-0.5, 0.5]) box(c, p.ink, x - 0.16, y - 0.09, 0.32, 0.18, 0.07); box(c, p[k], -1, -0.47, 2, 0.94, 0.28); if (stripes) pair((s) => box(c, p.hi, -1, s * 0.15 - 0.07, 2, 0.14))
  poly(c, p.ink, [0.22, -0.32, 0.46, -0.38, 0.46, 0.38, 0.22, 0.32]); poly(c, p.ink, [-0.62, -0.36, -0.42, -0.31, -0.42, 0.31, -0.62, 0.36]); box(c, p.ink, -0.34, -0.42, 0.48, 0.08); box(c, p.ink, -0.34, 0.34, 0.48, 0.08); pair((s) => box(c, p.hi, 0.88, s * 0.29 - 0.1, 0.13, 0.2, 0.05))
}
const van = (k) => (c, p) => { box(c, p[k], -1, -0.36, 1.94, 0.72, 0.12); box(c, p.ink, 0.6, -0.29, 0.16, 0.58, 0.05); for (const x of [-0.72, -0.3, 0.12]) box(c, '#ffffff4d', x, -0.24, 0.3, 0.48, 0.05); pair((s) => box(c, p.hi, 0.88, s * 0.22 - 0.07, 0.08, 0.14, 0.03)) }

export default {
  tetris: {
    bits: [piece('a', [[0, 0], [1, 0], [2, 0], [1, 1]]), piece('c', [[1, 0], [2, 0], [0, 1], [1, 1]]), flames],
    art(c, p) {
      field(c, p.bg); grid(7, 7, (i, j) => box(c, p.d, i * 17 - (j % 2) * 8.5 - 2, 1 + j * 9.4, 15.6, 8, 1))
      shape(c, '#a9502c', (k) => { k.arc(20, 27, 19.5, Math.PI, 0); k.lineTo(39.5, 64); k.lineTo(0.5, 64) }); for (let i = 1; i < 8; i++) { const t = Math.PI + (i * Math.PI) / 8; line(c, p.bg, 1, [20 + Math.cos(t) * 14, 27 + Math.sin(t) * 14, 20 + Math.cos(t) * 19.5, 27 + Math.sin(t) * 19.5]) }
      shape(c, p.ink, (k) => { k.arc(20, 27, 13, Math.PI, 0); k.lineTo(33, 57); k.lineTo(7, 57) }); put(c, p, flames, 20, 40, 16.5); box(c, '#8b8f98', 1, 56, 38, 4, 1.4)
      const s = 10.6, b = (col, i, j) => pane(c, col, p.hi, 44.5 + i * s, 61 - (j + 1) * s, s - 0.6); box(c, '#0000004d', 43, -2, 55.4, 68)
      ;[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => b(p.a, i, j)); [[2, 0], [3, 0], [4, 0], [4, 1]].forEach(([i, j]) => b(p.c, i, j)); b('#4fc26a', 0, 2); [[1, 4], [2, 4], [3, 4], [2, 3]].forEach(([i, j]) => b('#a46bea', i, j))
    },
  },
  twenty48: {
    bits: [block('2', 'hi', 'ink'), block('4', 'b'), block('8', 'hi', 'ink')],
    art(c, p) {
      field(c, '#8a5528'); box(c, '#6b3d19', 2, 1.4, 96, 60, 5); box(c, p.bg, 4.4, 3.6, 91.2, 55.4, 4); grid(3, 2, (i, j) => box(c, p.d, 7.4 + i * 29, 6.2 + j * 26, 27, 24, 4.4))
      ;[['2', p.hi, p.ink, 0, 0], ['16', '#cf6a3d', p.hi, 1, 0], ['128', '#6f3fb0', p.hi, 2, 0], ['8', p.a, p.ink, 0, 1], ['32', p.b, p.hi, 2, 1]].forEach(([s, col, ink, i, j]) => plank(c, col, ink, s, 7.4 + i * 29, 6.2 + j * 26, 27, 24))
    },
  },
  sudoku: {
    bits: [tile('9', 'a', 'hi'), tile('5', 'hi'), tile('3', 'c')],
    art(c, p) {
      field(c, p.bg); at(c, 50, 31, 1, -0.07, (k) => {
        box(k, p.ink, -46, -46, 92, 92, 3); const d = '53.6.86721.5.98342859.61'
        grid(6, 4, (i, j) => { const x = -44 + i * 15.2, y = -30 + j * 15.2, n = d[j * 6 + i]; box(k, (Math.floor(i / 3) + Math.floor((j + 1) / 3)) % 2 ? p.c : p.hi, x, y, 14, 14, 1.4); if (n !== '.') text(k, i === 4 && j === 2 ? p.b : p.ink, n, x + 7, y + 7, 10) })
        box(k, p.a, 1.6, -14.8, 14, 14, 1.4); text(k, p.hi, '1', 8.6, -7.8, 10.5)
      })
    },
  },
  minesweeper: {
    bits: [maple('a'), mine, flag],
    art(c, p) {
      field(c, p.bg); const open = { '1,0': '1', '1,1': '2', '2,1': '3', '3,1': '3', '1,2': '1', '2,2': '', '3,2': '1', '0,2': '' }
      grid(5, 3, (i, j) => { const x = i * 20, y = j * 20.6, n = open[`${i},${j}`]; if (n === undefined) { box(c, p.d, x + 0.8, y + 1.8, 18.4, 18.8, 2.6); box(c, (i + j) % 2 ? p.c : p.b, x + 0.8, y + 0.8, 18.4, 18, 2.6); box(c, '#ffffff2e', x + 2.4, y + 2, 15, 1.4, 0.7); return }
        box(c, p.hi, x - 0.3, y - 0.3, 20.6, 21.2); for (let k = 0; k < 4; k++) line(c, '#0000001a', 0.7, [x, y + 3 + k * 5, x + 20, y + 3 + k * 5]); if (n) text(c, ['#2a55c8', '#1d8a47', p.a][+n - 1], n, x + 10, y + 10.6, 14) })
      put(c, p, mine, 50, 51.5, 11); put(c, p, flag, 50.6, 9.6, 9.4); put(c, p, maple('a'), 88, 15, 17, 0.5); put(c, { ...p, a: '#ff8a3a' }, maple('a'), 95, 42, 9, -0.6)
    },
  },
  wordle: {
    bits: [flap('A', 'a'), clock, flap('E', 'c')],
    art(c, p) {
      field(c, p.bg); grid(8, 5, (i, j) => box(c, '#ffffff0d', i * 13.4 - (j % 2) * 6.7, j * 7, 12.4, 6)); dot(c, p.b, 50, 32, 33); dot(c, p.d, 50, 32, 31); dot(c, '#ffdca6', 50, 32, 21); for (let i = 1; i < 6; i++) { const t = Math.PI + (i * Math.PI) / 6; line(c, p.bg, 1.5, [50, 32, 50 + Math.cos(t) * 31, 32 + Math.sin(t) * 31]) }
      put(c, p, clock, 50, 14.5, 12.5); box(c, p.ink, 0, 29.6, 100, 34); [['T', 'a'], ['S', 'c'], ['A', 'b'], ['E', 'a']].forEach(([s, k], i) => put(c, p, flap(s, k), 14 + i * 24, 46, 14.2))
    },
  },
  slitherlink: {
    bits: [sheep, flower, (c, p) => { line(c, p.hi, 0.15, [-1, -0.2, 1, -0.2]); line(c, p.hi, 0.15, [-1, 0.24, 1, 0.24]); for (const x of [-0.72, 0, 0.72]) { box(c, p.hi, x - 0.14, -0.5, 0.28, 1.1); poly(c, p.hi, [x - 0.14, -0.48, x, -0.74, x + 0.14, -0.48]) } }],
    art(c, p) {
      field(c, p.bg); const X = (i) => 8 + i * 16.8, Y = (j) => 6.5 + j * 16.4, loop = [0, 0, 2, 0, 2, 1, 3, 1, 3, 0, 5, 0, 5, 2, 4, 2, 4, 3, 1, 3, 1, 2, 0, 2].map((v, i) => (i % 2 ? Y(v) : X(v)))
      grid(6, 4, (i, j) => { if ((i + j) % 2) box(c, '#ffffff12', X(i) - 16.8, Y(j) - 16.4, 16.8, 16.4) }); poly(c, p.d, loop); line(c, '#1b4a1a59', 3, loop.map((v, i) => v + (i % 2) * 1.6), true); line(c, p.hi, 1.7, loop, true)
      for (let i = 0; i < loop.length; i += 2) { const x = loop[i], y = loop[i + 1], u = loop[(i + 2) % loop.length], v = loop[(i + 3) % loop.length], n = Math.round(Math.hypot(u - x, v - y) / 5.5); for (let k = 0; k < n; k++) { const s = k ? 1.5 : 2.5; box(c, p.hi, x + ((u - x) * k) / n - s, y + ((v - y) * k) / n - s, s * 2, s * 2, 0.7) } }
      for (const [x, y, k] of [[30, 12, 'a'], [35, 47, 'c'], [84, 12, 'b'], [26, 33, 'b'], [67, 49, 'a'], [14, 34, 'a'], [63, 12, 'c']]) put(c, k === 'c' ? { ...p, a: p.hi } : k === 'b' ? { ...p, a: '#ff6a5a' } : p, flower, x, y, 2.6)
      ;[['2', 0, 0], ['3', 2, 0], ['2', 4, 1], ['2', 0, 2], ['2', 4, 2]].forEach(([n, i, j]) => text(c, p.hi, n, X(i) + 8.4, Y(j) + 8.2, 11)); put(c, p, sheep, 53, 36, 15.5)
    },
  },
  nurikabe: {
    bits: [palm, boat, parasol],
    art(c, p) {
      field(c, p.bg); for (const [x, y] of [[44, 9], [27, 28], [86, 30], [24, 52], [66, 29]]) arc(c, `${p.hi}8c`, 1, x, y, 3.4, 3.6, 5.8); island(c, p, [[0, 0], [0, 1], [0, 2], [1, 0]]); island(c, p, [[3, 0], [4, 0]]); island(c, p, [[2, 2], [3, 2], [4, 2]])
      const q = { ...p, a: '#a5dd62', d: '#1f7a3c' }; for (const [x, y, s, r] of [[10, 31, 8.6, 0.3], [10, 52, 7.6, 0.9], [90, 10, 8.6, 0.2], [70, 52, 8.4, 0.6]]) put(c, q, palm, x, y, s, r); put(c, p, parasol, 90, 52, 5.4)
      ;[['4', 27, 10.3], ['2', 69, 10.3], ['3', 50, 51.6]].forEach(([n, x, y]) => { dot(c, p.hi, x, y, 7); text(c, p.ink, n, x, y, 11) }); poly(c, `${p.hi}59`, [47, 31, 47, 35, 26, 41, 26, 25]); put(c, p, boat, 50, 31, 8.4, 1.57)
    },
  },
  nonogram: {
    bits: [(c, p) => CAT.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') box(c, p.b, -0.95 + i * 0.21, -0.75 + j * 0.21, 0.19, 0.19) })), pencil],
    art(c, p) {
      field(c, p.bg); for (const y of [12, 33, 51]) line(c, p.d, 1, [0, y, 100, y + 2])
      at(c, 46, 31, 1, -0.035, (k) => {
        box(k, '#0000003d', -42, -33, 86, 80, 2); box(k, p.hi, -43.4, -34, 86, 80, 2); const x0 = -25, y0 = -19, s = 7.3
        box(k, p.c, x0 + s * 8, -34, s, 80); grid(10, 1, (i) => line(k, '#47455640', 0.5, [x0 + i * s, y0, x0 + i * s, y0 + s * 7])); for (let j = 0; j < 8; j++) line(k, '#47455640', 0.5, [x0, y0 + j * s, x0 + s * 9, y0 + j * s])
        CAT.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#' && !(i === 8 && j > 3)) scribble(k, p, x0 + i * s + 0.3, y0 + j * s + 0.3, s - 0.6) }))
        ;['1 1', '2 2', '9', '2 3 2', '9', '4 4', '7'].forEach((n, j) => text(k, p.ink, n, x0 - 8.4, y0 + (j + 0.5) * s, 5.2)); [['6'], ['6'], ['1', '3'], ['5'], ['3', '1'], ['5'], ['1', '3'], ['6'], ['6']].forEach((n, i) => n.forEach((v, q) => text(k, p.ink, v, x0 + (i + 0.5) * s, y0 - 4 - (n.length - 1 - q) * 5.2, 5.2)))
      }); put(c, p, pencil, 90, 26, 26, 0.62)
    },
  },
  hitori: {
    bits: [blossom, tile('5', 'hi'), blossom],
    art(c, p) {
      field(c, p.bg); box(c, p.d, 2.4, 1.4, 95.2, 60, 4); const m = ['31*52', '*431*', '52*31'], X = (i) => 4.6 + i * 18.3, Y = (j) => 3.2 + j * 19.1
      grid(5, 3, (i, j) => { const n = m[j][i]; box(c, p.ink, X(i), Y(j) + 1.2, 17.4, 17.4, 3); box(c, n === '*' ? p.a : p.hi, X(i), Y(j), 17.4, 17.4, 3); if (n !== '*') text(c, p.ink, n, X(i) + 8.7, Y(j) + 8.9, 13) })
      line(c, p.c, 1.3, [X(0) + 8.7, Y(1) + 8.7, X(2) - 3, Y(1) - 4, X(2) + 8.7, Y(0) + 8.7]); line(c, p.c, 1.3, [X(2) + 8.7, Y(2) + 8.7, X(3) + 8, Y(1) + 22, X(4) + 8.7, Y(1) + 8.7]); grid(5, 3, (i, j) => { if (m[j][i] === '*') put(c, p, blossom, X(i) + 8.7, Y(j) + 8.9, 8.6) })
    },
  },
  masyu: {
    bits: [pearl(false), pearl(true), (c, p) => { for (const x of [-0.66, 0, 0.66]) { c.save(); c.translate(x, 0); c.scale(1, 0.62); arc(c, p.a, 0.16, 0, 0, 0.36); c.restore() } }],
    art(c, p) {
      field(c, p.d); const X = (i) => 9 + i * 16.4, Y = (j) => 11 + j * 20; grid(6, 3, (i, j) => { box(c, (i + j) % 2 ? p.bg : '#93305a', X(i) - 7.8, Y(j) - 9.6, 15.6, 19.2, 3); dot(c, '#00000033', X(i) - 8.2, Y(j) - 10, 1) })
      const loop = [0, 0, 2, 0, 2, 1, 3, 1, 3, 0, 5, 0, 5, 2, 1, 2, 1, 1, 0, 1].map((v, i) => (i % 2 ? Y(v) : X(v))); line(c, '#00000040', 4.6, loop.map((v, i) => v + (i % 2) * 1.2), true); line(c, '#b0741d', 4.4, loop, true); c.setLineDash([1.6, 3.4]); line(c, p.a, 3.4, loop, true); c.setLineDash([])
      ;[[0, 1, 0], [0, 4, 0], [1, 5, 0], [0, 2, 2], [1, 5, 2], [1, 0, 0]].forEach(([dark, i, j]) => { if (dark && !i) return; put(c, p, pearl(dark), X(i), Y(j), 8) }); star(c, '#ffffff', X(1) - 3.4, Y(0) - 3.6, 5, 4, 0.18)
    },
  },
  kakuro: {
    bits: [coins(3), (c, p) => { box(c, p.b, -0.8, -0.8, 1.6, 1.6, 0.2); line(c, p.hi, 0.1, [-0.8, -0.8, 0.8, 0.8]); text(c, p.hi, '16', 0.32, -0.35, 0.62); text(c, p.hi, '9', -0.35, 0.4, 0.62) }, bell],
    art(c, p) {
      field(c, p.bg); box(c, p.b, -2, -2, 67, 66, 4); box(c, p.d, -2, -2, 65, 64, 3); const m = [['*', '\\16', '\\6'], ['11\\', '9', '2'], ['11\\', '7', '4']]
      m.forEach((r, j) => r.forEach((v, i) => { const x = 1.6 + i * 20.4, y = 1.4 + j * 20, w = 18.6; if (v === '*') return petals(c, p.a, x + 9.3, y + 9.2, 6, 8, 0.12)
        if (v.length === 1) { box(c, p.b, x, y + 1.6, w, w, 3); box(c, p.a, x, y, w, w, 3); box(c, `${p.hi}8c`, x + 1.6, y + 1.4, w - 3.2, 1.6, 0.8); text(c, p.ink, v, x + 9.3, y + 9.8, 14); return }
        const [across, down] = v.split('\\'); box(c, p.bg, x, y, w, w, 2); poly(c, p.a, down ? [x, y, x, y + w, x + w, y + w] : [x, y, x + w, y, x + w, y + w]); text(c, p.hi, across || down, x + (down ? 12.4 : 6.4), y + (down ? 5.8 : 13.4), 7.6) }))
      put(c, p, bell, 82, 12, 11); put(c, p, coins(6), 74, 45, 9.4); put(c, p, coins(4), 91, 49, 9); put(c, { ...p, a: '#d8dee6', b: '#8e99a8' }, coins(2), 83, 55, 9)
    },
  },
  'lights-out': {
    bits: [pane2(true), pane2(false), pane2(true, true)],
    art(c, p) {
      field(c, p.bg); specks(c, p.hi, 14, 0.6, 30); dot(c, p.hi, 91, 9, 5); dot(c, p.bg, 88.6, 8, 4.6); for (const [x, y, w] of [[-2, 34, 11], [90, 28, 14]]) box(c, '#101a48', x, y, w, 34); for (const [x, y] of [[2, 39], [5.4, 46], [94, 34], [97, 42], [94, 50]]) box(c, p.a, x, y, 1.6, 2)
      for (const x of [20, 70]) { box(c, p.b, x, -1, 8, 9); box(c, p.hi, x - 1, -1, 10, 1.8) } poly(c, p.d, [8, 14, 15, 3, 85, 3, 92, 14]); box(c, p.c, 9, 14, 82, 50); box(c, p.hi, 6.4, 12.6, 87.2, 2.6, 0.8); box(c, '#2f6c69', 9, 37.4, 82, 1.6)
      const m = ['#.#c', '.#.#']; grid(4, 2, (i, j) => put(c, p, pane2(m[j][i] !== '.', m[j][i] === 'c'), 20.4 + i * 19.7, 26 + j * 23, 9.6))
    },
  },
  'bridges-hashi': {
    bits: [lamp('3'), (c, p) => { box(c, p.a, -1, -0.3, 2, 0.2, 0.08); box(c, p.a, -1, 0.14, 2, 0.2, 0.08); for (const x of [-0.7, -0.24, 0.22, 0.68]) box(c, p.c, x - 0.05, -0.36, 0.1, 0.76) }, beacon('b', 'a')],
    art(c, p) {
      field(c, p.bg); for (const [x, y, r, a] of [[33, 32, 4, 0.2], [72, 8, 3.4, 0.6], [40, 57, 3, 1], [4, 32, 2.4, 0.9]]) oval(c, `${p.hi}cc`, x, y, r, r * 0.55, a)
      const way = (x0, y0, x1, y1, d) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 4.2), flat = y0 === y1; line(c, `${p.a}33`, d ? 10 : 6, [x0, y0, x1, y1]); for (const o of d ? [-2, 2] : [0]) { const q = flat ? [x0, y0 + o, x1, y1 + o] : [x0 + o, y0, x1 + o, y1]; line(c, p.a, 2.4, q); for (let i = 1; i < n; i++) dot(c, p.c, q[0] + ((q[2] - q[0]) * i) / n, q[1] + ((q[3] - q[1]) * i) / n, 0.7) } }
      way(15, 14, 54, 14, true); way(15, 14, 15, 48); way(15, 48, 54, 48); [['3', 15, 14], ['2', 54, 14], ['2', 15, 48], ['1', 54, 48]].forEach(([n, x, y]) => put(c, p, lamp(n), x, y, 9.6))
      oval(c, `${p.hi}40`, 83, 54, 23, 11); oval(c, p.hi, 83, 53, 19, 8.4); poly(c, `${p.a}66`, [83, 24, 102, 14, 102, 32]); put(c, p, beacon('b', 'a'), 83, 35, 19); for (const x of [69, 90]) { box(c, p.b, x, 49, 7, 6); poly(c, p.hi, [x - 1.4, 49.6, x + 3.5, 44.6, x + 8.4, 49.6]); box(c, p.a, x + 2.4, 51, 2.2, 2.2) }
    },
  },
  'peg-solitaire': {
    bits: [macaron('a'), macaronSide, macaron('c')],
    art(c, p) {
      field(c, p.bg); for (const [x, y] of [[6, 8], [93, 12], [14, 3], [88, 4], [3, 20]]) oval(c, '#ff9fbd', x, y, 1.8, 1.1, x); dot(c, '#00000014', 50, 55, 52); dot(c, p.d, 50, 53, 51.4); dot(c, p.hi, 50, 53, 49.6); const m = ['bb.c.bb', 'ddbbacc']
      m.forEach((r, j) => [...r].forEach((k, i) => { const x = 50 + (i - 3) * 14, y = 35 + j * 18; if (k === '.') { dot(c, '#e9d9d2', x, y, 6.2); arc(c, '#cbb4ad', 0.9, x, y, 6.2, 3.3, 5.9) } else put(c, k === 'd' ? { ...p, d: '#7a4a35' } : p, macaron(k), x, y, 6.9) }))
      arc(c, p.a, 1.7, 50, 28, 17, 3.5, 5.6); poly(c, p.a, [67.2, 26, 58.6, 20.6, 67.4, 17]); put(c, p, macaron('a'), 50, 12.4, 10.6)
    },
  },
  'rush-hour': {
    bits: [car('a', true), van('c'), car('c')],
    art(c, p) {
      field(c, p.bg); grid(6, 4, (i, j) => { const x = 2 + i * 16.6, y = 1.6 + j * 20.4; line(c, '#ffffff4d', 0.9, [x - 2, y, x + 2, y]); line(c, '#ffffff4d', 0.9, [x, y - 2, x, y + 2]) }); box(c, p.d, 84, -2, 18, 17); box(c, p.d, 84, 42, 18, 24); for (const y of [15, 40.4]) for (let i = 0; i < 4; i++) box(c, i % 2 ? p.ink : p.b, 84 + i * 4.4, y - 1, 4.4, 2.6)
      poly(c, `${p.hi}38`, [66, 24, 104, 17, 104, 40, 66, 32]); put(c, p, car('a', true), 45, 28, 20); for (const x of [76, 84, 92]) line(c, p.b, 2.6, [x, 23, x + 4.6, 28, x, 33])
      put(c, p, van('c'), 11.4, 27, 24, 1.57); put(c, { ...p, c: '#ff8fc0' }, van('c'), 47, 54.6, 26); put(c, { ...p, c: '#ff9a3d' }, car('c'), 41, 7, 15.4, Math.PI); put(c, { ...p, c: '#9fd24a' }, car('c'), 71, 5, 15, 1.57)
    },
  },
}
