// The place: a room seen from above, at night, with a maze of furniture on its
// carpet. Every level it is another room.
//
//   const room = makeRoom(view)
//   room.X(x), room.Y(y)            where a tile is in the picture
//   room.ground(ctx, i)             everything that stands still, room i
//   room.crumbs(ctx, i, s)          the crumbs that are left
//   room.battery(ctx, x, y, u)      the big thing to pick up · room.treat(ctx, n, x, y, u)
//   room.over(ctx, i, now)          light, dust and bubbles above everything
//   room.wipe(x, y)                 one crumb less · room.prepare(ctx, i, next)  the next room, ahead of time
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { wrap } from '../../../components/arcade/scenery'
import { COLS, MAZE, ROWS } from './rules.js'

export const T = 16, W = COLS * T, H = ROWS * T // units of a tile, and of the maze
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#241a33'

// look: what the furniture is made of. top, side and seam are its colours, edge
// that of the carpet's rim; carpet: ground and pattern.
export const ROOMS = [
  { name: 'the living room', look: 'cloth', floor: ['#8a5636', '#744429', '#a06a45'], carpet: ['#38202a', '#472a35'], edge: '#e9a93f', top: '#efe0c4', side: '#b08f6c', seam: '#d8507a', crumb: '#ffd98a', light: '#ffb45e', shade: '20,8,16', things: ['cushions', 'book', 'tea', 'wool'] },
  { name: 'the kitchen', look: 'wood', tiles: true, floor: ['#c9d3cf', '#aebbb8', '#dfe7e3'], carpet: ['#1d3a4a', '#25485a'], edge: '#f6f1e2', top: '#e6b272', side: '#9c6638', seam: '#c98d4c', crumb: '#fff0c0', light: '#ffe2a0', shade: '6,18,28', things: ['pie', 'board', 'plate', 'pan'] },
  { name: 'the children\'s room', look: 'bricks', floor: ['#b98f66', '#a37a53', '#cba37a'], carpet: ['#2a2458', '#352d6b'], edge: '#7ee0ff', top: '#ff7a59', side: '#7a3148', seam: '#ffffff', crumb: '#ffe58a', light: '#ffd0f0', shade: '12,8,40', bricks: ['#ff6b5e', '#ffc53a', '#39b7ff', '#4fcf7a'], things: ['ball', 'train', 'letters', 'drum'] },
  { name: 'the attic', look: 'card', floor: ['#4b4650', '#3e3943', '#5a5460'], carpet: ['#242230', '#2d2a3b'], edge: '#8c7a5c', top: '#c9996a', side: '#7a5637', seam: '#e8cf9a', crumb: '#ffe7b0', light: '#9fc2ff', shade: '6,8,24', things: ['tape', 'case', 'tape2', 'lampion'] },
  { name: 'the bathroom', look: 'enamel', tiles: true, floor: ['#7fb9bd', '#6ba6ab', '#97cbce'], carpet: ['#0f3f4d', '#144f5e'], edge: '#ffffff', top: '#f2f8f8', side: '#93b5bd', seam: '#ff9fb8', crumb: '#ffeaa6', light: '#c8fbff', shade: '4,26,34', things: ['duck', 'towel', 'soap', 'foam'] },
]
export const placeOf = (level) => (level - 1) % ROOMS.length

// The solid pieces of the left half of the maze, in tiles. [x, y, w, h]
const PIECES = [[2, 2, 4, 3], [7, 2, 5, 3], [2, 6, 4, 2], [7, 21, 5, 2]]
const MIDDLE = [[10, 6, 8, 2], [10, 18, 8, 2], [10, 24, 8, 2]]

const disc = (g, color, x, y, rx, ry = rx, a = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill() }
const box = (g, color, x, y, w, h, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const line = (g, color, wide, ...p) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }

/* ── What lies on the furniture: around 0,0, about 50 x 30 ─ */
const THINGS = {
  cushions(g) { for (const [x, a, c, d] of [[-11, -0.2, '#d8507a', '#a93359'], [11, 0.16, '#2f9d8f', '#1f6f66']]) { g.save(); g.translate(x, 0); g.rotate(a); box(g, d, -9.6, -8, 19.2, 18, 5); box(g, c, -9.6, -9.4, 19.2, 17.4, 5); disc(g, d, 0, -0.8, 1.7); line(g, 'rgba(255,255,255,0.35)', 1.2, -6.6, -6, 5, -6.8); g.restore() } },
  book(g) { g.save(); g.rotate(-0.06); box(g, '#7a3148', -19, -10.6, 38, 22, 2.4); box(g, '#fff6e2', -17.4, -10.6, 17, 19.6, 1.6); box(g, '#fff6e2', 0.4, -10.6, 17, 19.6, 1.6); line(g, '#c9b99a', 1.6, 0, -10, 0, 9); for (let i = 0; i < 5; i++) { line(g, '#b9ab92', 1.1, -14.6, -7 + i * 3.4, -3.4, -7 + i * 3.4); if (i > 1) line(g, '#b9ab92', 1.1, 3.4, -7 + i * 3.4, 14.6, -7 + i * 3.4) } disc(g, '#d8507a', 9, -5, 3.4); g.restore() },
  tea(g) { disc(g, '#b5793f', 0, 0.8, 23, 9.6); disc(g, '#d99a58', 0, -0.4, 23, 9.2); disc(g, '#ffffff', -7.6, -0.6, 7, 6); disc(g, '#8a4a24', -7.6, -0.8, 5, 4.2); disc(g, '#c98a4a', -8.8, -1.8, 1.6, 0.9); g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.beginPath(); g.arc(-14.6, -0.4, 2.6, 1, 5.4); g.stroke(); for (const [x, y] of [[7, 0.6], [12.6, -1.6]]) { disc(g, '#a8652f', x, y + 0.8, 4.4, 3.6); disc(g, '#e2a557', x, y, 4.2, 3.3); for (const d of [-1.4, 1.2]) disc(g, '#7a3f1c', x + d, y - d * 0.4, 0.8) } },
  wool(g) { for (const [x, y, r, c, d] of [[-13, 0, 7.6, '#d8507a', '#a93359'], [4, 1, 6.2, '#e9a93f', '#b67a20'], [16, -2, 5, '#2f9d8f', '#1f6f66']]) { disc(g, d, x, y + 1.2, r); disc(g, c, x, y, r); g.strokeStyle = d; g.lineWidth = 1.1; for (const a of [-0.7, 0, 0.7]) { g.beginPath(); g.ellipse(x, y, r * 0.9, r * 0.42, a + 0.5, 0.2, 2.9); g.stroke() } } line(g, '#c9c2d6', 1.8, -24, -8, -4, 6); line(g, '#c9c2d6', 1.8, -4, -9, -21, 7) },
  pie(g) { disc(g, '#b8c4c6', 0, 1.6, 18, 12); disc(g, '#e6eeee', 0, 0, 18, 12); disc(g, '#b5702f', 0, -0.6, 15, 9.8); disc(g, '#eaa957', 0, -1.6, 14.4, 9.2); g.save(); g.beginPath(); g.ellipse(0, -1.6, 12, 7.4, 0, 0, 7); g.clip(); g.fillStyle = '#c33a55'; g.fillRect(-14, -12, 28, 24); for (let i = -3; i < 4; i++) { line(g, '#f1bb6b', 2.4, i * 6 - 6, -12, i * 6 + 6, 10); line(g, '#f1bb6b', 2.4, i * 6 + 6, -12, i * 6 - 6, 10) } g.restore() },
  board(g) { box(g, '#7d4c26', -21, -10, 42, 22, 4); box(g, '#c48647', -21, -11.6, 42, 21.6, 4); for (const y of [-6, 0, 5]) line(g, 'rgba(120,70,30,0.35)', 1, -18, y, 17, y + 1); for (let i = 0; i < 5; i++) { disc(g, '#cf6a14', -11 + i * 4.6, 2.8, 3.4); disc(g, '#ff9a35', -11 + i * 4.6, 2, 3.2) } g.save(); g.translate(4, -6); g.rotate(0.12); box(g, '#dfe8ec', -14, -1.8, 19, 4, 1.8); box(g, '#3a2f3a', 5, -1.6, 10, 3.6, 1.6); g.restore(); for (const [x, a] of [[14, 0.3], [17, -0.3]]) { g.save(); g.translate(x, 3); g.rotate(a); disc(g, '#4fae5a', 0, 0, 2, 4.4); g.restore() } },
  plate(g) { box(g, '#d8556a', -24, -9, 48, 19, 1.5); for (let x = -24; x < 24; x += 8) for (let y = -9; y < 10; y += 6.4) if (((x + 24) / 8 + (y + 9) / 6.4) % 2 < 1) box(g, 'rgba(255,255,255,0.42)', x, y, 8, 6.4); disc(g, '#b9c9cc', 0, 1.4, 10.4, 8); disc(g, '#ffffff', 0, 0, 10.4, 8); disc(g, '#e9f0f0', 0, 0, 7, 5.2); disc(g, '#ffffff', -0.6, 0, 5, 3.8); disc(g, '#ffbf2e', 0, -0.4, 2.4, 1.9); line(g, '#eef4f6', 1.7, -15, -6, -15, 6); line(g, '#eef4f6', 1.7, 15, -6, 15, 6) },
  pan(g) { line(g, '#241c26', 4, 11, -1, 27, -5); disc(g, '#241c26', -4, 1.4, 16, 10); disc(g, '#4a4350', -4, -0.4, 16, 10); disc(g, '#2f2936', -4, -0.2, 13, 7.8); for (const [x, y] of [[-10, -1.4], [-2, 2.4], [2, -3]]) { disc(g, '#b5702f', x, y + 0.7, 4.4, 2.9); disc(g, '#f3c069', x, y, 4.4, 2.7) } },
  ball(g) { disc(g, 'rgba(30,14,50,0.3)', 2, 6, 13, 6); disc(g, '#ffffff', 0, -1, 12.4); g.save(); g.beginPath(); g.arc(0, -1, 12.4, 0, 7); g.clip(); for (const [i, c] of ['#ff5a45', '#39b7ff', '#ffc53a'].entries()) { g.fillStyle = c; g.beginPath(); g.moveTo(-2, -4); g.arc(-2, -4, 20, i * 2.094, i * 2.094 + 1.05); g.fill() } g.restore(); disc(g, '#ffffff', -2, -4, 2.6); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -1, 12.4, 0, 7); g.stroke() },
  train(g) { for (const [x, w, c] of [[-26, 12, '#39b7ff'], [-11, 12, '#4fcf7a']]) { box(g, INK, x - 1, -5, w + 2, 13, 2.4); box(g, c, x, -4, w, 9, 1.6); disc(g, '#ffc53a', x + 4, -5, 2.6); disc(g, '#ff5a45', x + 8, -5.4, 2.6); for (const d of [3, 9]) { disc(g, INK, x + d, 7.4, 2.8); disc(g, '#ffe58a', x + d, 7.4, 1.4) } } box(g, INK, 4, -10, 22, 18, 3); box(g, '#ff5a45', 5, -9, 9, 15, 1.6); box(g, '#ffc53a', 14, -3, 11, 9, 3); box(g, '#bfeaff', 7, -7, 5, 5, 1); box(g, INK, 19, -11, 5, 8, 1); for (const d of [8, 21]) { disc(g, INK, d, 7.4, 3.6); disc(g, '#ffe58a', d, 7.4, 1.8) } },
  letters(g) { for (const [i, [ch, c]] of [['A', '#ffc53a'], ['B', '#39b7ff'], ['C', '#4fcf7a']].entries()) { g.save(); g.translate(-16 + i * 16, 0); g.rotate((i - 1) * 0.12); box(g, INK, -7.6, -7.6, 15.2, 16.4, 2.6); box(g, '#fff4dc', -6.4, -6.4, 12.8, 12.8, 1.8); box(g, c, -5, -5, 10, 10, 1.2); g.fillStyle = '#ffffff'; g.font = '800 9px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, 0.7); g.restore() } },
  drum(g) { disc(g, INK, 0, 2.4, 15.6, 9.4); disc(g, '#ff5a45', 0, 1.4, 14.4, 8.4); disc(g, '#ffc53a', 0, -1.6, 14.4, 7.4); disc(g, '#fff8ea', 0, -2, 12.2, 6); line(g, INK, 4, -20, 6, 4, -5); line(g, '#ffd98a', 2.2, -20, 6, 4, -5); line(g, INK, 4, 20, 7, -1, -3); line(g, '#ffd98a', 2.2, 20, 7, -1, -3); disc(g, '#ffd98a', 4, -5, 2.4); disc(g, '#ffd98a', -1, -3, 2.4) },
  tape(g) { box(g, '#e8cf9a', -30, -3.6, 60, 7); line(g, 'rgba(120,80,40,0.4)', 1, -30, 0, 30, 0); g.save(); g.translate(13, 0); g.rotate(-0.1); box(g, '#ffffff', -8, -7.6, 16, 11, 1); line(g, '#7a6a5a', 1.2, -5.6, -4.6, 5, -4.6); line(g, '#7a6a5a', 1.2, -5.6, -1.8, 2, -1.8); g.restore(); for (const x of [-20, -14]) line(g, '#7a5637', 1.7, x, 13, x, 7, x - 2, 9.4, x, 7, x + 2, 9.4) },
  tape2(g) { box(g, '#e8cf9a', -4, -13, 7, 26); disc(g, '#5c4a3a', 14, 1.2, 7.4); disc(g, '#e8b765', 14, 0, 7.2); disc(g, '#7a5637', 14, 0, 3.4); line(g, 'rgba(255,255,255,0.5)', 1, 9.4, -3, 12, -5.4); box(g, '#b0402f', -22, -6, 13, 11, 1); line(g, '#ffe9c4', 1.2, -19.6, -2.4, -12, -2.4); line(g, '#ffe9c4', 1.2, -19.6, 1, -13.6, 1) },
  case(g) { box(g, '#4b2a1e', -21, -10.4, 42, 22, 4); box(g, '#9c4b2f', -21, -12, 42, 21.6, 4); for (const x of [-12, 9]) { box(g, '#e0b368', x - 2.2, -12, 4.4, 21.6); box(g, '#fff0c0', x - 2.2, -2.6, 4.4, 3.6, 0.8) } g.strokeStyle = '#e0b368'; g.lineWidth = 2.2; g.beginPath(); g.arc(-1.4, -11.4, 4, Math.PI, 0); g.stroke(); disc(g, '#39b7ff', -1.6, 1.4, 4); disc(g, '#ffffff', -1.6, 1.4, 2) },
  lampion(g) { disc(g, '#8f2f3a', 0, 1, 14, 10.4); disc(g, '#d8505a', 0, -0.4, 14, 10); for (const x of [-8.6, -3, 3, 8.6]) { g.strokeStyle = '#ffc9a0'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -0.4, Math.abs(x), 10, 0, x < 0 ? 1.57 : -1.57, x < 0 ? 4.71 : 1.57); g.stroke() } box(g, '#ffc53a', -4, -12, 8, 3, 1); box(g, '#ffc53a', -4, 8.4, 8, 3, 1) },
  duck(g) { disc(g, 'rgba(20,60,80,0.28)', 1, 7, 13, 4.6); g.lineJoin = 'round'; g.fillStyle = '#ffd23f'; g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-13, -3); g.quadraticCurveTo(-13, 8, 0, 8); g.quadraticCurveTo(12, 8, 11, -1); g.quadraticCurveTo(4, -2, 2, -1); g.quadraticCurveTo(-6, 0, -13, -3); g.fill(); g.stroke(); g.beginPath(); g.arc(6, -6, 6, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff8a2b'; g.beginPath(); g.moveTo(11, -7); g.lineTo(17.6, -4.8); g.lineTo(11, -3); g.fill(); g.stroke(); disc(g, INK, 7.6, -7.4, 1.2); disc(g, '#ffe88a', -3, 2.4, 4.6, 2.6) },
  towel(g) { box(g, '#c7617e', -19, -9, 38, 20, 3); box(g, '#ff9fb8', -19, -10.6, 38, 19.6, 3); for (const y of [-6.6, 4]) { box(g, '#ffffff', -19, y, 38, 1.9) } for (let x = -17; x < 19; x += 4) line(g, '#ffd3de', 1.4, x, 9, x, 11.6); for (const [x, y] of [[-8, -1], [2, -1.6], [11, -0.6]]) { disc(g, '#ffe3ea', x, y, 2.2) } },
  soap(g) { box(g, '#4f97a6', -12, -5.4, 24, 14, 6); box(g, '#8fd0dc', -12, -7, 24, 13.6, 6); box(g, '#ffd8ea', -8, -5.4, 16, 9, 4.4); line(g, '#ffffff', 1.4, -4, -3, 4, -3); for (const [x, y, r] of [[-17, -5, 3.4], [-20, 2, 2.2], [15, -6, 2.6], [18.6, -1, 3.6]]) bubble(g, x, y, r) },
  foam(g) { for (const [x, y, r] of [[-14, 2, 7], [-5, -3, 8.6], [6, 1, 8], [15, 3, 6], [0, 5, 7]]) { disc(g, '#bfe0e8', x, y + 1.6, r) } for (const [x, y, r] of [[-14, 1, 6.8], [-5, -4, 8.4], [6, 0, 7.8], [15, 2, 5.8], [0, 4, 6.8]]) disc(g, '#ffffff', x, y, r); for (const [x, y, r] of [[-9, -10, 2.4], [12, -8, 3.2]]) bubble(g, x, y, r) },
}
function bubble(g, x, y, r) { disc(g, 'rgba(255,255,255,0.35)', x, y, r); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); disc(g, '#ffffff', x - r * 0.35, y - r * 0.4, r * 0.2) }

const wallAt = (x, y) => MAZE[y]?.[x] === '#'

export default function makeRoom(view) {
  const fit = {}
  const size = () => { fit.sx = Math.max(1, Math.min(1.24, view.w / (W + 8))); fit.sy = Math.max(1, Math.min(1.12, view.h / (H + 4))) }
  const X = (x) => W / 2 + ((x + 0.5) * T - W / 2) * fit.sx, Y = (y) => H / 2 + ((y + 0.5) * T - H / 2) * fit.sy
  size()
  const sheets = new Map()
  let canvas = null, stage = ''
  const scale = () => canvas.width / view.w
  const sheet = (key, w, h, paint) => {
    if (stage !== (stage = `${canvas.width}x${canvas.height}`)) sheets.clear()
    const k = scale()
    let c = sheets.get(key)
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
      const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = g.lineCap = 'round'
      paint(g); sheets.set(key, c)
    }
    return c
  }
  // All furniture as one shape, `thick` units wide around the middle of its tiles.
  const furniture = (g, thick, only = wallAt) => {
    const a = thick / 2, tx = T * fit.sx, ty = T * fit.sy
    g.beginPath()
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!only(x, y)) continue
      const cx = X(x), cy = Y(y)
      g.moveTo(cx + a, cy); g.arc(cx, cy, a, 0, 7)
      if (only(x + 1, y)) g.rect(cx, cy - a, tx, thick)
      if (only(x, y + 1)) g.rect(cx - a, cy, thick, ty)
      if (only(x + 1, y) && only(x, y + 1) && only(x + 1, y + 1)) g.rect(cx, cy, tx, ty)
    }
  }
  // The top of the furniture. Its upper edge catches the light.
  const top = (g, color, only) => {
    g.save(); g.translate(0, -0.8); furniture(g, 10, only); g.clip()
    g.fillStyle = '#ffffff'; g.fill()
    g.fillStyle = color; g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1
    g.translate(0, 1.4); furniture(g, 10, only); g.fill(); g.restore()
  }
  const paintGround = (g, r) => {
    g.translate(-view.left, -view.top)
    const L = view.left, R = view.right, B = view.bottom, any = seeded(17), x0 = X(-0.5) - 5, x1 = X(COLS - 0.5) + 5, y0 = Y(-0.5) - 4, y1 = Y(ROWS - 0.5) + 4
    // The floor around the carpet: boards, or tiles where it is wet.
    g.fillStyle = r.floor[0]; g.fillRect(L, view.top, view.w, view.h)
    if (r.tiles) {
      const d = 30
      for (let y = view.top - wrap(view.top, d), j = 0; y < B; y += d, j++) for (let x = L - wrap(L, d), i = 0; x < R; x += d, i++) { if ((i + j) % 2) { g.fillStyle = r.floor[1]; g.fillRect(x, y, d, d) } g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1, y + 1, d - 2, 2) }
    } else for (let y = view.top - wrap(view.top, 22), j = 0; y < B; y += 22, j++) { for (let x = L - any() * 110; x < R; x += 90 + any() * 90) { g.fillStyle = r.floor[1 + Math.floor(any() * 2)]; g.globalAlpha = 0.25 + any() * 0.4; g.fillRect(x, y, 60 + any() * 80, 21) } g.globalAlpha = 1; g.fillStyle = 'rgba(20,8,10,0.35)'; g.fillRect(L, y + 20.6, view.w, 1.4); for (let i = 0; i < 4; i++) g.fillRect(L + any() * view.w, y, 1.3, 21) }
    // The carpet with its fringe.
    box(g, `rgba(${r.shade},0.5)`, x0 + 3, y0 + 6, x1 - x0, y1 - y0, 5)
    g.fillStyle = r.edge; for (let y = y0 + 3; y < y1 - 2; y += 5) { g.fillRect(x0 - 6, y, 7, 2.2); g.fillRect(x1 - 1, y, 7, 2.2) }
    box(g, r.edge, x0, y0, x1 - x0, y1 - y0, 4); box(g, r.carpet[0], x0 + 2.2, y0 + 2.2, x1 - x0 - 4.4, y1 - y0 - 4.4, 3)
    g.save(); g.beginPath(); g.rect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4); g.clip(); g.fillStyle = g.strokeStyle = r.carpet[1]
    const d = 26
    for (let y = y0, j = 0; y < y1; y += d * 0.5, j++) for (let x = x0 + (j % 2) * d * 0.5; x < x1; x += d) {
      if (r.bricks) { g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628 - 1.57, q = i % 2 ? 1.8 : 4.2; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.fill(); g.restore() }
      else if (r.tiles) g.fillRect(x + 1, y + 1, d * 0.5 - 2, d * 0.5 - 2)
      else { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5); g.lineTo(x - 5, y); g.fill() }
    }
    glow(g, W / 2, Y(14), 220, r.light, 0.13)
    g.restore()
    paintPlug(g, r)
    // The furniture: shade on the carpet, its front, its top.
    const seat = (move, thick, color, only) => { g.save(); g.translate(0, move); g.fillStyle = color; furniture(g, thick, only); g.fill(); g.restore() }
    seat(7, 11.4, `rgba(${r.shade},0.5)`); seat(2.6, 12.4, INK); seat(0, 12.4, INK); seat(2.6, 10, r.side); top(g, r.top)
    if (r.bricks) paintBricks(g, r)
    else {
      g.save(); g.translate(0, -0.8); furniture(g, 10); g.clip()
      if (r.look === 'cloth') { g.strokeStyle = r.seam; g.lineWidth = 1.1; g.globalAlpha = 0.75; furniture(g, 6.4); g.save(); g.setLineDash([2.6, 2.2]); g.stroke(); g.restore(); g.globalAlpha = 1; g.fillStyle = r.top; furniture(g, 5.4); g.fill() }
      else if (r.look === 'wood') { g.strokeStyle = r.seam; g.lineWidth = 1; g.globalAlpha = 0.55; for (let y = y0; y < y1; y += 5) { g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(W / 3, y + any() * 5 - 2, W * 0.66, y + any() * 5 - 2, x1, y); g.stroke() } g.globalAlpha = 1 }
      else if (r.look === 'card') { g.globalAlpha = 0.2; g.fillStyle = r.side; for (let x = x0; x < x1; x += 5) g.fillRect(x, y0, 1.4, y1 - y0); g.globalAlpha = 1 }
      else { g.fillStyle = 'rgba(147,181,189,0.28)'; furniture(g, 5); g.fill() }
      g.restore()
    }
    // Things lie on the larger pieces.
    const lay = (name, [x, y, w, h], flip) => {
      const wide = (w - 1) * T * fit.sx + 10, high = (h - 1) * T * fit.sy + 10, u = Math.min(1.3, (wide - 6) / 52, (high - 4) / 25)
      g.save(); g.translate((X(x) + X(x + w - 1)) / 2, (Y(y) + Y(y + h - 1)) / 2 - 1.4); if (flip) g.rotate(Math.PI * 0.03); g.scale(u, u)
      g.fillStyle = `rgba(${r.shade},0.22)`; g.beginPath(); g.ellipse(1, 5, 22, 9, 0, 0, 7); g.fill()
      THINGS[name](g); g.restore()
    }
    const [a, b, c, e] = r.things
    PIECES.forEach((p, i) => { const mirror = [COLS - p[0] - p[2], p[1], p[2], p[3]]; lay([a, b, c, e][i], p, false); lay([b === 'board' ? 'pie' : a, b, e, c][i], mirror, true) })
    MIDDLE.forEach((p, i) => lay([c, e, b][i], p, false))
    paintSides(g, r, x0, x1, any)
    // Lamp light from one side, and the corners in the dark.
    glow(g, X(3), Y(2), 250, r.light, 0.3); glow(g, X(25), Y(24), 210, r.light, 0.14)
    const dim = g.createRadialGradient(W / 2, H * 0.44, H * 0.34, W / 2, H * 0.5, Math.max(view.w, view.h) * 0.62)
    dim.addColorStop(0, `rgba(${r.shade},0)`); dim.addColorStop(1, `rgba(${r.shade},0.62)`); g.fillStyle = dim; g.fillRect(L, view.top, view.w, view.h)
    g.translate(view.left, view.top)
  }
  const paintBricks = (g, r) => { // toy bricks: every piece another colour, with studs
    const seen = new Set()
    let n = 0
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!wallAt(x, y) || seen.has(`${x},${y}`)) continue
      const own = new Set(), list = [[x, y]]
      while (list.length) { const [a, b] = list.pop(), id = `${a},${b}`; if (own.has(id) || !wallAt(a, b)) continue; own.add(id); seen.add(id); list.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]) }
      const color = r.bricks[(n++ * 3 + (x > 13 ? 1 : 0)) % 4], only = (a, b) => own.has(`${a},${b}`)
      g.save(); g.translate(0, 2.6); g.fillStyle = color; furniture(g, 10, only); g.fill(); g.fillStyle = 'rgba(20,8,40,0.4)'; g.fill(); g.restore()
      top(g, color, only)
      for (const id of own) { const [a, b] = id.split(',').map(Number); disc(g, 'rgba(20,8,40,0.28)', X(a), Y(b) + 0.4, 3.5); disc(g, color, X(a), Y(b) - 1.2, 3.3); disc(g, 'rgba(255,255,255,0.4)', X(a) - 0.7, Y(b) - 1.9, 1.7, 1.1) }
    }
  }
  const paintPlug = (g, r) => { // where the cleaners charge
    const ax = X(10.6), bx = X(16.4), ay = Y(12.6), by = Y(15.4)
    box(g, '#1a2338', ax, ay, bx - ax, by - ay, 4)
    for (const x of [11.5, 13.5, 15.5]) { box(g, '#2c3b5e', X(x) - 11 * fit.sx, Y(14) - 11, 22 * fit.sx, 23, 5); g.fillStyle = '#7ee0ff'; g.globalAlpha = 0.9; g.beginPath(); const px = X(x), py = Y(14); g.moveTo(px + 1.6, py - 6.4); g.lineTo(px - 4, py + 1.2); g.lineTo(px - 0.2, py + 1.2); g.lineTo(px - 1.6, py + 6.8); g.lineTo(px + 4, py - 1.2); g.lineTo(px + 0.4, py - 1.2); g.fill(); g.globalAlpha = 1 }
    glow(g, W / 2, Y(14), 60, '#7ee0ff', 0.3)
    const dx = X(12.5), dw = X(14.5) - dx, dy = Y(12) // the door: a curtain of bristles
    box(g, INK, dx, dy - 4, dw, 7.4, 2); g.strokeStyle = r.seam; g.lineWidth = 1.7; g.beginPath(); for (let x = dx + 2; x < dx + dw - 1; x += 3) { g.moveTo(x, dy - 2.4); g.lineTo(x, dy + 1.8) } g.stroke()
  }
  const paintSides = (g, r, x0, x1, any) => {
    for (const [edge, d] of [[x0, -1], [x1, 1]]) {
      const y = Y(14) // the way under the furniture: in here, out over there
      disc(g, INK, edge + d * 2, y, 8.4, 13); disc(g, r.edge, edge + d * 1.4, y, 6.8, 11.4); disc(g, '#120a18', edge + d * 1.4, y, 4.6, 8.8)
      const room = d < 0 ? x0 - view.left : view.right - x1
      if (room < 60) continue
      const mx = edge + d * Math.max(62, room * 0.56), s = Math.min(1.7, room / 88)
      for (const [name, yy, u, a] of [[r.things[d < 0 ? 0 : 2], Y(3), 1.7, -0.12], [r.things[d < 0 ? 3 : 1], Y(27), 1.7, 0.14]]) { g.save(); g.translate(mx, yy); g.rotate(a * d); g.scale(s * u * 0.72, s * u * 0.72); g.fillStyle = `rgba(${r.shade},0.35)`; g.beginPath(); g.ellipse(2, 7, 25, 11, 0, 0, 7); g.fill(); THINGS[name](g); g.restore() }
      stool(g, r, mx, Y(15), 30 * s, any)
    }
  }
  const stool = (g, r, x, y, q) => { disc(g, `rgba(${r.shade},0.45)`, x + 4, y + 9, q, q * 0.94); disc(g, INK, x, y, q + 1.6); disc(g, r.side, x, y + 1.5, q); disc(g, r.top, x, y - 2, q * 0.98, q * 0.94); g.strokeStyle = r.seam; g.lineWidth = 1.8; g.setLineDash([4, 3.4]); g.beginPath(); g.ellipse(x, y - 2, q * 0.78, q * 0.74, 0, 0, 7); g.stroke(); g.setLineDash([]); disc(g, r.seam, x, y - 2, q * 0.1) }
  const crumb = (g, r, seed) => { // a broken bit of biscuit
    g.translate(5, 5); g.rotate(seed * 1.7)
    g.fillStyle = 'rgba(10,4,16,0.55)'; g.beginPath(); g.arc(0.3, 1, 2.7, 0, 7); g.fill()
    g.fillStyle = r.crumb; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047, q = 2.2 + ((seed * 7 + i * 5) % 4) * 0.22; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.closePath(); g.fill()
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.beginPath(); g.arc(-0.7, -0.8, 0.8, 0, 7); g.fill()
  }
  // The crumbs lie on a sheet of their own: painted once, then wiped off one by one.
  let laid = null
  const room = {
    X, Y, fit, size,
    ground(ctx, i) { canvas = ctx.canvas; ctx.drawImage(sheet(`ground${i}`, view.w, view.h, (g) => paintGround(g, ROOMS[i])), view.left, view.top, view.w, view.h) },
    crumbs(ctx, i, s) {
      canvas = ctx.canvas
      const q = scale(), at = `${canvas.width}x${canvas.height}`
      if (laid?.grid !== s.grid || laid.at !== at || laid.i !== i) {
        const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
        const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, -view.left * q, -view.top * q)
        s.grid.forEach((row, y) => row.forEach((what, x) => { if (what === '.') g.drawImage(sheet(`crumb${i}.${(x * 5 + y * 3) % 4}`, 10, 10, (h) => crumb(h, ROOMS[i], (x * 5 + y * 3) % 4)), X(x) - 5, Y(y) - 5, 10, 10) }))
        laid = { c, g, at, i, grid: s.grid }
      }
      ctx.drawImage(laid.c, view.left, view.top, view.w, view.h)
    },
    wipe(x, y) { laid?.g.clearRect(X(x) - 6, Y(y) - 6, 12, 12) },
    battery(ctx, x, y, u) {
      canvas = ctx.canvas
      ctx.drawImage(sheet('battery', 26, 26, (g) => { g.translate(13, 13); g.rotate(-0.24); box(g, INK, -8.2, -5, 16.6, 14, 3); box(g, '#2f3b63', -6.6, -3.6, 13.4, 11.2, 1.8); box(g, '#ffc53a', -6.6, -3.6, 13.4, 4.2, 1.8); box(g, INK, -5.6, -8, 4.6, 4.4, 1); box(g, INK, 1.2, -8, 4.6, 4.4, 1); box(g, '#e9eef6', -4.6, -7, 2.8, 3.4, 0.6); box(g, '#e9eef6', 2.2, -7, 2.8, 3.4, 0.6); g.fillStyle = '#8fe4ff'; g.beginPath(); g.moveTo(1.4, 0.2); g.lineTo(-3, 4.2); g.lineTo(-0.2, 4.2); g.lineTo(-1.2, 7.4); g.lineTo(3.4, 3.2); g.lineTo(0.6, 3.2); g.fill() }), x - 13 * u, y - 13 * u, 26 * u, 26 * u)
    },
    treat(ctx, n, x, y, u) {
      canvas = ctx.canvas
      ctx.drawImage(sheet(`treat${n % 5}`, 32, 32, (g) => { g.translate(16, 16); TREATS[n % 5](g) }), x - 16 * u, y - 16 * u, 32 * u, 32 * u)
    },
    over(ctx, i, now) {
      const t = calm.matches ? 0 : now, { look, light } = ROOMS[i], bath = look === 'enamel'
      if (look === 'card') { // moonlight through the skylight
        ctx.globalAlpha = 0.09; ctx.fillStyle = '#cfe0ff'; ctx.beginPath(); ctx.moveTo(X(4), view.top); ctx.lineTo(X(11), view.top); ctx.lineTo(X(24), view.bottom); ctx.lineTo(X(12), view.bottom); ctx.fill(); ctx.globalAlpha = 1
      }
      for (let j = 0; j < (bath ? 9 : 14); j++) { // dust in the light, or bubbles
        const x = view.left + wrap(j * 137.5 + Math.sin(t / 130 + j) * 20 + t * 0.05, view.w), y = view.top + wrap(j * 91.7 - t * (bath ? 0.32 : 0.09), view.h)
        if (bath) bubble(ctx, x, y, 3 + j % 4 * 1.3); else { ctx.globalAlpha = 0.2 + 0.3 * Math.abs(Math.sin(t / 70 + j * 2)); disc(ctx, light, x, y, 0.8 + j % 3 * 0.4); ctx.globalAlpha = 1 }
      }
    },
    // The room that comes, painted while nobody runs; the others are given back.
    prepare(ctx, i, next) { for (const key of sheets.keys()) if (key.startsWith('ground') && key !== `ground${i}`) sheets.delete(key); room.ground(ctx, next) },
  }
  return room
}

const TREATS = [ // one for each room: a biscuit, a cherry tart, a lolly, a toffee, a doughnut
  (g) => { disc(g, INK, 0, 0.6, 11.2); disc(g, '#a8652f', 0, 0.8, 9.8); disc(g, '#e6a95a', 0, -0.4, 9.6); for (const [x, y] of [[-4, -3], [3, -5], [5, 2], [-2, 3], [-6, 2], [1, -1]]) { disc(g, '#5c2f1a', x, y, 1.7); disc(g, '#9a5a38', x - 0.5, y - 0.6, 0.6) } },
  (g) => { g.fillStyle = INK; g.beginPath(); g.moveTo(-11.4, -1); g.lineTo(11.4, -1); g.lineTo(8, 9.6); g.lineTo(-8, 9.6); g.fill(); g.fillStyle = '#e6a95a'; g.beginPath(); g.moveTo(-9.6, 0); g.lineTo(9.6, 0); g.lineTo(7, 8.2); g.lineTo(-7, 8.2); g.fill(); for (const x of [-5, 0, 5]) line(g, '#b5702f', 1.4, x, 1.4, x * 0.8, 7.4); disc(g, INK, 0, -2, 11, 5.6); disc(g, '#fff4e6', 0, -2.4, 9.6, 4.4); for (const x of [-5, 5, 0]) { disc(g, INK, x, -5, 4.4); disc(g, '#e2304f', x, -5, 3.2); disc(g, '#ffb3c0', x - 1, -6, 0.9) } },
  (g) => { line(g, INK, 4.4, 1, 4, 5, 13); line(g, '#ffffff', 2.2, 1, 4, 5, 13); disc(g, INK, -1, -2.6, 9.8); disc(g, '#ff6fa8', -1, -2.6, 8.4); g.strokeStyle = '#ffffff'; g.lineWidth = 2.2; g.beginPath(); for (let a = 0; a < 15; a += 0.3) g.lineTo(-1 + Math.cos(a) * a * 0.52, -2.6 + Math.sin(a) * a * 0.52); g.stroke() },
  (g) => { for (const d of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.moveTo(d * 5, 0); g.lineTo(d * 14, -6.4); g.lineTo(d * 14, 6.4); g.fill(); g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(d * 6, 0); g.lineTo(d * 12.4, -4); g.lineTo(d * 12.4, 4); g.fill() } box(g, INK, -8.4, -6.8, 16.8, 13.6, 5); box(g, '#ff8a2b', -7, -5.4, 14, 10.8, 4); for (const x of [-3.4, 1, 5]) line(g, '#fff0c0', 1.7, x, -5, x - 2, 5) },
  (g) => { disc(g, INK, 0, 0.4, 11.4, 10.4); disc(g, '#d9954c', 0, 0.8, 10, 9); disc(g, '#ff8fc0', 0, -0.8, 9.4, 8); disc(g, INK, 0, -0.6, 3.6, 3); disc(g, '#6b3f2a', 0, -0.2, 2.6, 2); for (const [x, y, c] of [[-6, -2, '#ffffff'], [-3, 4, '#ffe58a'], [5, 3, '#8fe4ff'], [6, -3, '#ffffff'], [1, -6, '#ffe58a'], [-3.6, -6, '#8fe4ff']]) line(g, c, 1.4, x, y, x + 1.6, y + 1) },
]
