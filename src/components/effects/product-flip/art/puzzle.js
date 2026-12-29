// Label art: Puzzle pack.
import { box, dot, poly, line, arc, text, at, star, grid, field } from './brush'

const cell = (c, col, x, y, r = 0.22) => box(c, col, x, y, 0.62, 0.62, r * 0.6)
const T = (c, p) => { cell(c, p.a, -0.96, -0.3); cell(c, p.a, -0.31, -0.3); cell(c, p.a, 0.34, -0.3); cell(c, p.a, -0.31, 0.35) }
const S = (c, p) => { cell(c, p.b, -0.31, -0.3); cell(c, p.b, 0.34, -0.3); cell(c, p.b, -0.96, 0.35); cell(c, p.b, -0.31, 0.35) }
const Lp = (c, p) => { cell(c, p.c, -0.6, -0.96); cell(c, p.c, -0.6, -0.31); cell(c, p.c, -0.6, 0.34); cell(c, p.c, 0.05, 0.34) }
const tile = (s, k = 'a', ink = 'ink') => (c, p) => { box(c, p[k], -0.85, -0.85, 1.7, 1.7, 0.3); text(c, p[ink], s, 0, 0, s.length > 2 ? 0.75 : 1.05) }
const mine = (c, p) => { for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 4, x = Math.cos(t), y = Math.sin(t); line(c, p.ink, 0.17, [-x * 0.9, -y * 0.9, x * 0.9, y * 0.9]) } dot(c, p.ink, 0, 0, 0.64); dot(c, p.hi, -0.22, -0.24, 0.17) }
const flag = (c, p) => { line(c, p.ink, 0.15, [-0.35, -0.85, -0.35, 0.8]); poly(c, p.a, [-0.3, -0.9, 0.8, -0.4, -0.3, 0.1]); box(c, p.ink, -0.8, 0.72, 0.95, 0.2, 0.1) }
const isle = (n) => (c, p) => { dot(c, p.hi, 0, 0, 0.9); arc(c, p.ink, 0.12, 0, 0, 0.82); text(c, p.ink, n, 0, 0, 1) }
const pearl = (k) => (c, p) => { dot(c, p[k], 0, 0, 0.75); arc(c, p.ink, 0.13, 0, 0, 0.75) }
const bulb = (c, p) => { box(c, p.a, -0.85, -0.85, 1.7, 1.7, 0.4); box(c, p.hi, -0.5, -0.5, 1, 1, 0.3) }
const car = (k) => (c, p) => { box(c, p[k], -1, -0.5, 2, 1, 0.3); box(c, p.ink, -0.45, -0.38, 0.35, 0.76, 0.1); box(c, p.ink, 0.3, -0.38, 0.25, 0.76, 0.1); box(c, p.hi, 0.88, -0.38, 0.12, 0.2); box(c, p.hi, 0.88, 0.18, 0.12, 0.2) }
const HEART = ['.###.###.', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....']

export default {
  tetris: {
    bits: [T, S, Lp],
    art(c, p) {
      field(c, p.bg); const s = 10, b = (col, i, j) => { box(c, col, 5 + i * s, 62 - (j + 1) * s, s - 0.7, s - 0.7, 1.4); box(c, '#ffffff33', 6.4 + i * s, 63.2 - (j + 1) * s, s - 3.6, 1.8, 0.9) }
      ;[[0, 0], [1, 0], [2, 0], [2, 1]].forEach(([i, j]) => b(p.b, i, j)); [[3, 0], [4, 0], [3, 1], [4, 1]].forEach(([i, j]) => b(p.a, i, j)); [[6, 0], [7, 0], [8, 0], [8, 1]].forEach(([i, j]) => b(p.c, i, j)); [[0, 1], [0, 2], [0, 3], [1, 1]].forEach(([i, j]) => b(p.hi, i, j))
      ;[[5, 3.6], [6, 3.6], [7, 3.6], [6, 2.6]].forEach(([i, j]) => b(p.b, i, j)); for (const x of [57, 77]) line(c, p.c, 0.9, [x + 3, 4, x + 3, 12]); line(c, p.c, 0.9, [70, 2, 70, 13])
    },
  },
  twenty48: {
    bits: [tile('2', 'a', 'hi'), tile('4', 'b', 'hi'), tile('8', 'c', 'hi')],
    art(c, p) {
      field(c, p.bg); at(c, 27, 17, 15, -0.08, (k) => tile('2', 'hi')(k, p)); at(c, 58, 16, 15, 0.06, (k) => tile('0', 'b', 'hi')(k, p))
      at(c, 40, 45, 17, 0.05, (k) => tile('4', 'c', 'hi')(k, p)); at(c, 75, 43, 19, -0.1, (k) => tile('8', 'a', 'hi')(k, p)); line(c, p.ink, 1.6, [6, 46, 17, 46]); line(c, p.ink, 1.6, [13, 42, 17, 46, 13, 50])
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
    bits: [mine, flag, tile('3', 'b', 'hi')],
    art(c, p) {
      field(c, p.bg); const marks = { 1: '1', 4: '2', 6: '1', 9: '3', 10: '2', 12: '1' }
      grid(7, 4, (i, j) => { const n = j * 7 + i, x = 2 + i * 14, y = 3 + j * 14.5; box(c, n in marks || n % 5 === 3 ? p.hi : p.c, x, y, 12.6, 12.8, 2); if (marks[n]) text(c, [p.b, p.a, p.ink][+marks[n] - 1], marks[n], x + 6.3, y + 6.6, 9) })
      at(c, 36.5, 45, 15, 0, (k) => mine(k, p)); at(c, 80, 20, 14, 0, (k) => flag(k, p))
    },
  },
  wordle: {
    bits: [tile('W', 'a'), tile('O', 'c'), tile('R', 'b')],
    art(c, p) {
      field(c, p.bg); const rows = [['GAMES', '02011'], ['CODED', '33330'], ['CODEX', '33333']], cols = [p.ink, p.a, p.a, p.c]
      rows.forEach(([w, m], j) => [...w].forEach((ch, i) => { const col = cols[m[i]]; box(c, col, 6 + i * 17.9, 4 + j * 18.6, 16.4, 17, 2.4); text(c, m[i] === '0' ? p.hi : p.ink, ch, 14.2 + i * 17.9, 12.6 + j * 18.6, 11.5) }))
    },
  },
  slitherlink: {
    bits: [(c, p) => { line(c, p.a, 0.24, [-0.7, -0.7, 0.7, -0.7, 0.7, 0, 0, 0, 0, 0.7, -0.7, 0.7], true) }, (c, p) => text(c, p.b, '3', 0, 0, 1.9), (c, p) => dot(c, p.hi, 0, 0, 0.35)],
    art(c, p) {
      field(c, p.bg); const X = (i) => 10 + i * 16, Y = (j) => 7 + j * 16
      const pts = [0, 0, 2, 0, 2, 1, 3, 1, 3, 0, 5, 0, 5, 2, 4, 2, 4, 3, 1, 3, 1, 2, 0, 2]; line(c, p.a, 3.4, pts.map((v, i) => (i % 2 ? Y(v) : X(v))), true)
      grid(6, 4, (i, j) => dot(c, p.hi, X(i), Y(j), 1.7)); [['3', 0, 0], ['2', 2, 0], ['1', 3, 1], ['0', 2, 1], ['3', 4, 1], ['2', 1, 2]].forEach(([n, i, j]) => text(c, p.b, n, X(i) + 8, Y(j) + 8, 9.5))
    },
  },
  nurikabe: {
    bits: [isle('4'), (c, p) => { cell(c, p.c, -0.65, -0.65, 0); cell(c, p.c, 0, -0.65, 0); cell(c, p.c, 0, 0, 0) }, isle('2')],
    art(c, p) {
      field(c, p.bg); const m = ['ssssssss', 's4iss2is', 'siisssss', 'ssss3iis', 'sssssiss']
      m.forEach((r, j) => [...r].forEach((ch, i) => { const x = 1.5 + i * 12.3, y = 0.8 + j * 12.3; if (ch === 's') { box(c, p.c, x, y, 11.6, 11.6, 1.4); if ((i + j) % 3 === 0) arc(c, p.bg, 0.9, x + 5.8, y + 7.4, 3, 3.6, 5.8) } else { box(c, p.hi, x, y, 11.6, 11.6, 1.4); if (ch !== 'i') text(c, p.b, ch, x + 5.8, y + 5.8, 9) } }))
    },
  },
  nonogram: {
    bits: [(c, p) => HEART.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') box(c, p.a, -0.95 + i * 0.21, -0.75 + j * 0.21, 0.19, 0.19) })), (c, p) => { cell(c, p.b, -0.65, -0.65, 0); cell(c, p.b, 0, 0, 0) }],
    art(c, p) {
      field(c, p.bg); box(c, p.hi, 27, 12, 66, 52, 1.5); grid(9, 7, (i, j) => box(c, HEART[j][i] === '#' ? (i < 3 && j < 2 ? p.b : p.a) : p.bg, 28 + i * 7.2, 13 + j * 7.2, 6.4, 6.4, 0.8))
      ;['3 3', '9', '9', '7', '5', '3', '1'].forEach((n, j) => text(c, p.ink, n, 16, 16.6 + j * 7.2, 5.4)); ['2', '4', '5', '6', '6', '6', '5', '4', '2'].forEach((n, i) => text(c, p.ink, n, 31.3 + i * 7.2, 6.4, 5.4))
    },
  },
  hitori: {
    bits: [tile('4', 'hi'), (c, p) => box(c, p.b, -0.8, -0.8, 1.6, 1.6, 0.25), tile('7', 'a')],
    art(c, p) {
      field(c, p.bg); const n = '41384265313728465137248613572846', dark = [2, 9, 15, 20, 26]
      grid(7, 4, (i, j) => { const k = j * 7 + i, x = 2 + i * 14, y = 2.5 + j * 14.6, d = dark.includes(k); box(c, d ? p.b : k === 11 ? p.a : p.hi, x, y, 12.6, 13, 2); if (!d) text(c, p.ink, n[k], x + 6.3, y + 6.6, 9); else { line(c, p.bg, 1.6, [x + 4, y + 4.2, x + 8.6, y + 8.8]); line(c, p.bg, 1.6, [x + 8.6, y + 4.2, x + 4, y + 8.8]) } })
    },
  },
  masyu: {
    bits: [pearl('hi'), pearl('ink'), pearl('b')],
    art(c, p) {
      field(c, p.bg); grid(7, 4, (i, j) => box(c, p.hi, 2.5 + i * 13.8, 3.6 + j * 14, 12.8, 13, 1.2))
      const X = (i) => 8.9 + i * 13.8, Y = (j) => 10.1 + j * 14; line(c, p.a, 3.6, [0, 0, 3, 0, 3, 1, 6, 1, 6, 3, 4, 3, 4, 2, 1, 2, 1, 3, 0, 3].map((v, i) => (i % 2 ? Y(v) : X(v))), true)
      ;[['ink', 3, 0], ['hi', 5, 1], ['ink', 6, 3], ['hi', 0, 1], ['hi', 2, 2], ['ink', 4, 2]].forEach(([k, i, j]) => at(c, X(i), Y(j), 6.6, 0, (q) => pearl(k)(q, p)))
    },
  },
  kakuro: {
    bits: [(c, p) => { box(c, p.b, -0.8, -0.8, 1.6, 1.6, 0.2); line(c, p.ink, 0.1, [-0.8, -0.8, 0.8, 0.8]); text(c, p.ink, '17', 0.32, -0.35, 0.62); text(c, p.ink, '9', -0.35, 0.4, 0.62) }, tile('8', 'a')],
    art(c, p) {
      field(c, p.bg); const m = ['#A#B#C#', 'D948##F', '#7G2561', 'H31#89#'], clue = { A: ['16', ''], B: ['12', ''], C: ['7', ''], D: ['', '21'], F: ['4', ''], G: ['', '14'], H: ['', '4'] }
      m.forEach((r, j) => [...r].forEach((ch, i) => { const x = 2 + i * 14, y = 2.5 + j * 14.6; if (/\d/.test(ch)) { box(c, p.hi, x, y, 12.6, 13, 1.6); text(c, p.ink, ch, x + 6.3, y + 6.6, 9.5) } else { box(c, clue[ch] ? p.a : p.c, x, y, 12.6, 13, 1.6); if (clue[ch]) { line(c, p.ink, 0.7, [x + 1, y + 1, x + 11.6, y + 12]); text(c, p.ink, clue[ch][0], x + 8.8, y + 3.8, 4.6); text(c, p.ink, clue[ch][1], x + 4, y + 9.6, 4.6) } } }))
    },
  },
  'lights-out': {
    bits: [bulb, (c, p) => box(c, p.b, -0.8, -0.8, 1.6, 1.6, 0.4), bulb],
    art(c, p) {
      field(c, p.bg); const on = [3, 9, 10, 11, 17, 21, 27, 6]
      grid(7, 4, (i, j) => { const lit = on.includes(j * 7 + i), x = 2.4 + i * 13.8, y = 3 + j * 14.4; if (lit) box(c, '#ffffff2e', x - 1.4, y - 1.4, 15, 15.4, 4.6); box(c, lit ? p.a : p.ink, x, y, 12.2, 12.6, 3.4); if (lit) box(c, p.hi, x + 3, y + 3, 6.2, 6.6, 2.2); else box(c, p.c + '55', x + 4, y + 4, 4.2, 4.6, 1.6) })
    },
  },
  'bridges-hashi': {
    bits: [isle('3'), (c, p) => { box(c, p.a, -1, -0.35, 2, 0.24, 0.12); box(c, p.a, -1, 0.12, 2, 0.24, 0.12) }, isle('5')],
    art(c, p) {
      field(c, p.bg); const L = (a) => line(c, p.a, 2, a); L([16, 13, 52, 13]); L([16, 13, 16, 47]); L([20, 13, 20, 47]); L([52, 11, 86, 11]); L([52, 16, 86, 16]); L([86, 13, 86, 47]); L([18, 45, 54, 45]); L([18, 50, 54, 50]); L([54, 47, 86, 47]); L([53, 13, 53, 47])
      ;[['3', 17, 13], ['4', 53, 13], ['3', 86, 13], ['4', 18, 47], ['5', 54, 47], ['2', 86, 47]].forEach(([n, x, y], i) => at(c, x, y, 10, 0, (k) => isle(n)(k, i === 4 ? { ...p, hi: p.c } : p)))
    },
  },
  'peg-solitaire': {
    bits: [(c, p) => { dot(c, p.ink, 0, 0.1, 0.85); dot(c, p.a, 0, 0, 0.75); dot(c, p.hi, -0.22, -0.25, 0.18) }, (c, p) => dot(c, p.c, 0, 0, 0.5)],
    art(c, p) {
      field(c, p.bg); dot(c, p.b, 50, 40, 46); dot(c, p.ink, 50, 40, 41); const gone = ['3,2', '2,1', '4,3']
      grid(7, 5, (i, j) => { if ((i < 2 || i > 4) && j < 2) return; const x = 23 + i * 9, y = 8 + j * 11.2; if (gone.includes(`${i},${j}`)) return dot(c, p.bg, x, y, 2.4); dot(c, (i + j) % 4 ? p.a : p.c, x, y, 3.9); dot(c, p.hi, x - 1.1, y - 1.2, 0.9) })
      arc(c, p.hi, 1.3, 50, 30, 9.6, 3.5, 5.9); poly(c, p.hi, [61.5, 28.5, 57, 27, 60.5, 23.6])
    },
  },
  'rush-hour': {
    bits: [car('b'), car('a'), car('c')],
    art(c, p) {
      field(c, p.a); box(c, p.ink, 5, 0, 82, 66, 3); grid(5, 4, (i, j) => box(c, '#ffffff14', 7.5 + i * 15.6, 1.5 + j * 15.6, 14, 14, 2)); box(c, p.ink, 80, 17, 24, 15)
      const V = (col, x, y, s, r) => at(c, x, y, s, r, (k) => car('b')(k, { ...p, b: col })); V(p.b, 30, 24.5, 14, 0); V(p.c, 62, 17, 14.5, Math.PI / 2); V(p.hi, 24, 56, 13, 0); V(p.a, 77, 47, 13, Math.PI / 2); V(p.bg, 45, 9, 12, 0)
      line(c, p.c, 2, [88, 24.5, 96, 24.5]); line(c, p.c, 2, [92, 20.5, 96, 24.5, 92, 28.5]); star(c, p.c, 48, 47, 3.4)
    },
  },
}
