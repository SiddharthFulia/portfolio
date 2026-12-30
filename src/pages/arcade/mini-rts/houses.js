// What the two peoples build: clay with domes on one side, dark stone with points on
// the other. The middle of the plot is (0, 0); the sun stands on the left.
//
//   drawHouse(g, type, side)       drawRuin(g, half)       LAMPS[type]: where it shines at night
import { TEAM } from './folk'
import { seeded } from '../../../components/arcade/canvasArt'

const STONE = { player: { lit: '#f0d3a4', mid: '#dcb27c', dark: '#a97752', line: '#8b5b40', door: '#5a3428' }, enemy: { lit: '#8d7680', mid: '#6a5462', dark: '#43313f', line: '#2d1f2b', door: '#1c1119' } }
export const LAMPS = { townhall: [[0, 18, 26], [-19, 2, 14], [19, 2, 14]], farm: [[-10, 9, 14]], barracks: [[0, 11, 18]], tower: [[0, -15, 18]] }
const poly = (g, pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const box = (g, x, y, w, h, color, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const across = (g, x0, x1, ...stops) => { const l = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }

const shadow = (g, x, y, w, long) => { g.fillStyle = 'rgba(62,22,40,0.3)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + long, y - long * 0.34); g.lineTo(x + long * 0.9, y - long * 0.5); g.closePath(); g.fill() }
const wall = (g, s, x, y, w, h) => { // y is its foot
  g.fillStyle = across(g, x, x + w, s.lit, s.mid, s.dark); g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(80,30,40,0.16)'; g.fillRect(x, y - 3, w, 3)
  g.strokeStyle = s.line; g.globalAlpha = 0.35; g.lineWidth = 0.6; g.beginPath(); for (let r = 1; r * 5 < h; r++) for (let i = 0; i * 9 < w; i++) if ((i * 7 + r * 5) % 4 === 0) { const px = x + i * 9 + (r % 2) * 4; if (px + 5 < x + w) { g.moveTo(px, y - r * 5); g.lineTo(px + 5, y - r * 5) } } g.stroke(); g.globalAlpha = 1
}
const crown = (g, s, side, x, y, w) => { // the rim of a wall: steps, or teeth
  const n = Math.max(3, Math.round(w / 6.5)), d = w / n
  box(g, x - 1.2, y - 2.4, w + 2.4, 3.2, s.lit); for (let i = 0; i < n; i++) if (side === 'player') { if (i % 2 === 0) box(g, x + i * d + 0.4, y - 5.6, d - 0.8, 4, i < n / 2 ? s.lit : s.mid) } else poly(g, [[x + i * d, y - 1.8], [x + (i + 0.5) * d, y - 8], [x + (i + 1) * d, y - 1.8]], i < n / 2 ? s.lit : s.mid)
}
const roof = (g, side, x, y, r, h) => { // a dome, or a point; (x, y) the middle of its foot
  const t = TEAM[side]
  if (side === 'player') { g.fillStyle = across(g, x - r, x + r, t.light, t.cloth, t.dark); g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.15, y - h * 0.62, x - r * 0.4, y - h * 0.8, x, y - h); g.bezierCurveTo(x + r * 0.4, y - h * 0.8, x + r * 1.15, y - h * 0.62, x + r, y); g.fill(); g.strokeStyle = 'rgba(240,255,250,0.7)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - r * 0.72, y - h * 0.2); g.quadraticCurveTo(x - r * 0.72, y - h * 0.56, x - r * 0.3, y - h * 0.74); g.stroke(); box(g, x - 0.7, y - h - 5, 1.4, 6, '#f2c14e'); g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(x, y - h - 5.4, 1.7, 0, 7); g.fill() } else { poly(g, [[x - r - 1.6, y], [x - r * 0.3, y - h * 0.5], [x, y - h * 1.2], [x + r * 0.3, y - h * 0.5], [x + r + 1.6, y]], t.cloth); poly(g, [[x + r * 0.1, y], [x, y - h * 1.2], [x + r * 0.3, y - h * 0.5], [x + r + 1.6, y]], t.dark); g.strokeStyle = t.light; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - r - 1, y - 0.6); g.lineTo(x - r * 0.3, y - h * 0.5); g.lineTo(x, y - h * 1.18); g.stroke() }
}
const opening = (g, s, side, x, y, w, h, fill = s.door) => { g.fillStyle = s.line; const path = (o) => { g.beginPath(); g.moveTo(x - w / 2 - o, y); g.lineTo(x - w / 2 - o, y - h * 0.55); if (side === 'player') g.quadraticCurveTo(x - w / 2 - o, y - h - o, x, y - h - o); else { g.lineTo(x, y - h - o * 1.6) } if (side === 'player') g.quadraticCurveTo(x + w / 2 + o, y - h - o, x + w / 2 + o, y - h * 0.55); else g.lineTo(x + w / 2 + o, y - h * 0.55); g.lineTo(x + w / 2 + o, y); g.closePath(); g.fill() }; path(1.2); g.fillStyle = fill; path(0) }

const HOUSE = {
  townhall(g, side, s, t) {
    shadow(g, -31, 30, 62, 34); wall(g, s, -31, 30, 62, 27); crown(g, s, side, -31, 3, 62)
    for (const x of [-26, 26]) { wall(g, s, x - 7, 30, 14, 42); crown(g, s, side, x - 7.6, -12, 15.2); roof(g, side, x, -15, 7, 13); opening(g, s, side, x, 4, 3.6, 8, '#ffd489') }
    wall(g, s, -13, 6, 26, 28); crown(g, s, side, -13.6, -22, 27.2); roof(g, side, 0, -25, 12.5, 21); for (const x of [-6, 6]) opening(g, s, side, x, -6, 3.8, 9, '#ffd489')
    opening(g, s, side, 0, 30, 13, 19); box(g, -5.4, 19, 10.8, 11, '#7d4a30'); for (const x of [-3.4, 0, 3.4]) box(g, x - 0.4, 14.6, 0.8, 15.4, s.line)
    for (const x of [-15.5, 15.5]) { box(g, x - 3.4, 6, 6.8, 13, t.cloth); poly(g, [[x - 3.4, 19], [x, 15.6], [x + 3.4, 19], [x + 3.4, 22], [x, 18.6], [x - 3.4, 22]], t.dark); if (side === 'player') { g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(x, 11.4, 1.9, 0, 7); g.fill() } else poly(g, [[x, 8], [x + 2.2, 13], [x - 2.2, 13]], '#f0d9c4') }
  },
  farm(g, side, s, t) {
    shadow(g, -20, 19, 24, 16)
    for (let r = 0; r < 4; r++) { box(g, 5, -9 + r * 7.4, 15.4, 4.6, r % 2 ? '#8b5a3c' : '#9c6844', 1); for (let i = 0; i < 4; i++) { const x = 7 + i * 3.9, y = -7.6 + r * 7.4; g.strokeStyle = r % 2 ? '#8fae4c' : '#d9b545'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x - 1.4, y - 2.2); g.moveTo(x, y + 2); g.lineTo(x + 1.4, y - 2.4); g.stroke() } }
    wall(g, s, -20, 19, 22, 18); crown(g, s, side, -20, 1, 22); wall(g, s, -15, 2, 12, 10); roof(g, side, -9, -8, 6.4, 11); opening(g, s, side, -10, 19, 6.4, 11); opening(g, s, side, -2.4, 11, 3, 5.4, '#ffd489')
    poly(g, [[-21, 7.4], [-15.4, 7.4], [-14.4, 12.4], [-22, 12.4]], t.cloth); for (const x of [-20, -17.6]) poly(g, [[x, 7.4], [x + 1.2, 7.4], [x + 1, 12.4], [x - 0.6, 12.4]], t.trim)
  },
  barracks(g, side, s, t) {
    shadow(g, -21, 20, 42, 20); wall(g, s, -21, 20, 42, 21); crown(g, s, side, -21, -1, 42)
    for (const x of [-16.5, 16.5]) { wall(g, s, x - 5, 20, 10, 31); crown(g, s, side, x - 5.4, -11, 10.8) } opening(g, s, side, 0, 20, 11, 15.6)
    for (const a of [-0.72, 0.72]) { g.save(); g.translate(0, -1.6); g.rotate(a); box(g, -0.8, -11, 1.6, 15, '#e9eef7', 0.6); box(g, -2.6, 2, 5.2, 1.6, '#d9a441', 0.6); g.restore() }
    if (side === 'player') { g.fillStyle = t.trim; g.beginPath(); g.arc(0, -4, 4.6, 0, 7); g.fill(); g.fillStyle = t.cloth; g.beginPath(); g.arc(0, -4, 3.5, 0, 7); g.fill() } else { poly(g, [[-4.6, -8.6], [4.6, -8.6], [4, -2], [0, 2], [-4, -2]], t.trim); poly(g, [[-3.4, -7.5], [3.4, -7.5], [2.9, -2.4], [0, 0.4], [-2.9, -2.4]], t.cloth) }
    for (const x of [-9.6, 9.6]) { box(g, x - 0.5, 6, 1, 12, '#8a5d38'); poly(g, [[x - 1.6, 7], [x, 2.6], [x + 1.6, 7]], '#e9eef7') }
  },
  tower(g, side, s, t) {
    shadow(g, -11, 20, 22, 30); poly(g, [[-14, 20], [-10.6, 6], [10.6, 6], [14, 20]], s.mid); poly(g, [[3, 20], [2.6, 6], [10.6, 6], [14, 20]], s.dark); wall(g, s, -10, 9, 20, 34); poly(g, [[-10, -21], [-14, -27], [14, -27], [10, -21]], s.dark); box(g, -14, -36, 28, 10, across(g, -14, 14, s.lit, s.mid, s.dark)); crown(g, s, side, -14, -36, 28)
    roof(g, side, 0, -39, 9, 15); for (const x of [-7, 0, 7]) box(g, x - 1.2, -34, 2.4, 6, x ? s.door : '#ffd489', 1); opening(g, s, side, 0, 20, 6, 10); box(g, -2.6, -14, 5.2, 13, t.cloth); poly(g, [[-2.6, -1], [0, -4], [2.6, -1], [2.6, 1.6], [0, -1.6], [-2.6, 1.6]], t.dark)
  },
}
export function drawHouse(g, type, side) { g.lineCap = g.lineJoin = 'round'; HOUSE[type](g, side, STONE[side], TEAM[side]) }
// The pole of its flag, and how high the picture is.
export const FLAGS = { townhall: [0, -50], farm: null, barracks: [-16.5, -14], tower: [0, -58] }
export function drawRuin(g, half) {
  const any = seeded(11); g.fillStyle = 'rgba(50,22,34,0.5)'; g.beginPath(); g.ellipse(0, half * 0.4, half * 1.05, half * 0.62, 0, 0, 7); g.fill()
  for (let i = 0; i < 26; i++) { const x = (any() * 2 - 1) * half * 0.9, y = half * (0.1 + any() * 0.7), r = 2 + any() * 5; poly(g, [[x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.7, y - r * 0.6], [x + r, y + r * 0.3], [x, y + r * 0.6]], ['#a97752', '#7d5344', '#5a3a3c', '#c79a6c'][i % 4]) }
  for (const [x, a] of [[-half * 0.4, -0.4], [half * 0.3, 0.6]]) { g.save(); g.translate(x, half * 0.4); g.rotate(a); box(g, -1.2, -half * 0.9, 2.4, half, '#3a2229', 1); g.restore() }
}
export function drawFlag(g, side, t) { // its pole stands at (0, 0)
  g.strokeStyle = '#5a3428'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -15); g.stroke()
  g.fillStyle = TEAM[side].cloth; g.beginPath(); g.moveTo(0, -15); for (let i = 1; i <= 5; i++) g.lineTo(i * 2.6, -15 + i * 0.35 + Math.sin(t * 5 - i * 0.9) * i * 0.3); for (let i = 5; i >= 0; i--) g.lineTo(i * 2.6, -8 - i * 0.45 + Math.sin(t * 5 - i * 0.9) * i * 0.3); g.closePath(); g.fill()
}
export function drawFire(g, t, s) {
  for (const [k, w, h, c] of [[0, 4.6, 13, '#e2571e'], [1, 3, 9, '#ff9d2e'], [2, 1.6, 5, '#ffe58a']]) { const top = h * s * (0.86 + Math.sin(t * 11 + k * 2) * 0.14), lean = Math.sin(t * 7 + k) * 1.6 * s; g.fillStyle = c; g.beginPath(); g.moveTo(-w * s, 0); g.quadraticCurveTo(-w * s, -top * 0.5, lean, -top); g.quadraticCurveTo(w * s, -top * 0.5, w * s, 0); g.quadraticCurveTo(0, 2 * s, -w * s, 0); g.fill() }
}
