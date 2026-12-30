// What one sees through the windows of the house: eighteen rooms, drawn in a
// space of 100 x 120, each with its own wallpaper and curtains. A room that comes
// twice is mirrored and has other colours.
//
//   paintRoom(g, i, w, h)    room number i in a window of w x h
//   paintDark(g, i, w, h)    the same window with the light off
import { seeded } from '../../../components/arcade/canvasArt'

const WALLS = [['#ffd98c', '#e8963f'], ['#ffe2a6', '#d98a4a'], ['#ffcf87', '#cf7238'], ['#f9e3a4', '#c99a45'], ['#ffd3a0', '#d6714f'], ['#ffe7b4', '#dba24f'], ['#fbd08a', '#b9733a']]
const CLOTH = ['#b8432f', '#f4e6c8', '#2f7a6b', '#e09a2c', '#7a4a86', '#f1d9b0', '#3f6f9c', '#c96a4a', '#8aa04a']
const D = '#3b1f12', M = '#7a4322', L = '#b56c34' // three tones of wood and shade

const at = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill() }
const oval = (g, x, y, rx, ry, c, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }
const line = (g, c, t, ...p) => { g.strokeStyle = c; g.lineWidth = t; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
const shape = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill() }
const shine = (g, x, y, r, c = '255,246,206', a = 0.95) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${c},${a})`); l.addColorStop(0.4, `rgba(${c},${a * 0.4})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2) }
const leaf = (g, x, y, l, turn, c) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.36, -l * 0.5, 0, -l); g.quadraticCurveTo(-l * 0.36, -l * 0.5, 0, 0); g.fill(); g.restore() }
const pot = (g, x, y, w, c) => { shape(g, c, [x - w / 2, y], [x + w / 2, y], [x + w * 0.36, y + w * 0.8], [x - w * 0.36, y + w * 0.8]); at(g, x - w * 0.56, y - w * 0.1, w * 1.12, w * 0.22, c) }
const pendant = (g, x, y, c = '#a5341f') => { line(g, D, 1.4, [x, 0], [x, y - 10]); shine(g, x, y + 4, 44); shape(g, c, [x - 5, y - 10], [x + 5, y - 10], [x + 15, y + 3], [x - 15, y + 3]); oval(g, x, y + 4, 7, 3.4, '#fffbe6') }
const picture = (g, x, y, w, h, c) => { at(g, x, y, w, h, D); at(g, x + 2, y + 2, w - 4, h - 4, '#ffeec4'); shape(g, c, [x + 2, y + h - 2], [x + w * 0.4, y + h * 0.4], [x + w * 0.62, y + h * 0.66], [x + w * 0.76, y + h * 0.5], [x + w - 2, y + h - 2]) }
const books = (g, x, y, w, high, next) => { for (let b = x; b < x + w - 3;) { const t = 3 + next() * 3.4, tall = high * (0.68 + next() * 0.3); at(g, b, y - tall, Math.min(t, x + w - b), tall, ['#9c3a26', '#2e6b60', '#d99a3a', '#6a3f77', '#c96b45', '#f0dcae', '#35648c'][Math.floor(next() * 7)]); b += t + 0.7 } }

const ROOMS = [
  (g) => { // a laid table
    pendant(g, 50, 34); picture(g, 12, 34, 18, 22, '#5d8f7a')
    at(g, 16, 92, 68, 5, D); at(g, 22, 96, 4, 30, D); at(g, 74, 96, 4, 30, D)
    for (const x of [6, 80]) { at(g, x, 72, 14, 4, M, 2); at(g, x + 1, 72, 3, 48, M); at(g, x + 10, 72, 3, 48, M); at(g, x + 2, 84, 10, 3, M) }
    pot(g, 50, 84, 9, '#2f6f86'); for (const [a, c] of [[-0.6, '#e2553a'], [0, '#ffb23c'], [0.6, '#e2553a']]) { line(g, '#4c6b32', 1.3, [50, 84], [50 + Math.sin(a) * 17, 84 - Math.cos(a) * 17]); oval(g, 50 + Math.sin(a) * 18, 84 - Math.cos(a) * 18, 4, 4, c) }
  },
  (g, next) => { // books and an armchair
    at(g, 8, 18, 50, 104, M); for (const y of [40, 62, 84, 106]) { at(g, 11, y - 19, 44, 19, D); books(g, 12, y, 42, 18, next); at(g, 8, y, 50, 3, L) }
    shine(g, 78, 48, 36); line(g, D, 2, [78, 56], [78, 120]); shape(g, '#ffe9b0', [70, 38], [86, 38], [91, 56], [65, 56])
    g.fillStyle = '#7d2a20'; g.beginPath(); g.roundRect(56, 78, 40, 46, [14, 14, 4, 4]); g.fill(); at(g, 50, 94, 12, 30, '#94372a', 5); at(g, 90, 94, 12, 30, '#94372a', 5)
  },
  (g) => { // a jungle in one pot
    shine(g, 76, 20, 44); picture(g, 66, 30, 22, 28, '#c4743c')
    for (let i = 0; i < 13; i++) { const a = -1.5 + i * 0.25, l = 40 + (i % 3) * 12; line(g, '#4a6a34', 1.4, [42, 92], [42 + Math.sin(a) * l * 0.6, 92 - Math.cos(a) * l * 0.75]); leaf(g, 42 + Math.sin(a) * l * 0.45, 92 - Math.cos(a) * l * 0.55, 30, a * 1.15, i % 2 ? '#2f6a3d' : '#4a8a47') }
    pot(g, 42, 92, 26, '#c9643a'); at(g, 24, 112, 36, 10, D)
  },
  (g) => { // the cat on the sill
    pendant(g, 66, 24, '#2f6f6a'); at(g, 62, 76, 40, 50, M); at(g, 62, 74, 40, 4, D)
    g.fillStyle = '#23130e'; g.beginPath(); g.moveTo(20, 121); g.bezierCurveTo(12, 96, 24, 84, 27, 74); g.bezierCurveTo(20, 66, 21, 58, 23, 50); g.lineTo(30, 57); g.lineTo(37, 57); g.lineTo(44, 50); g.bezierCurveTo(47, 58, 47, 66, 41, 74); g.bezierCurveTo(46, 84, 56, 98, 50, 121); g.fill()
    g.strokeStyle = '#23130e'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(49, 117); g.bezierCurveTo(70, 119, 72, 104, 62, 101); g.stroke()
    oval(g, 29, 65, 1.9, 2.3, '#ffd65a'); oval(g, 38, 65, 1.9, 2.3, '#ffd65a')
  },
  (g, next) => { // an aquarium
    at(g, 12, 98, 76, 26, M); at(g, 12, 96, 76, 4, D); shine(g, 50, 72, 56, '150,240,230', 0.5)
    const water = g.createLinearGradient(0, 52, 0, 96); water.addColorStop(0, '#aef4e4'); water.addColorStop(1, '#2b93a0'); at(g, 18, 52, 64, 44, water, 3); at(g, 18, 90, 64, 6, '#d9b56c'); at(g, 16, 48, 68, 5, D)
    for (const x of [26, 32, 70]) for (let k = 0; k < 4; k++) leaf(g, x + (k % 2 ? 2 : -2), 91 - k * 7, 11, k % 2 ? 0.5 : -0.5, '#2c7a4c')
    for (const [x, y, d, c] of [[42, 66, 1, '#ff8a2e'], [60, 76, -1, '#ffd23c'], [54, 60, -1, '#f2553c']]) { oval(g, x, y, 6, 3.2, c); shape(g, c, [x - d * 5, y], [x - d * 10, y - 4], [x - d * 10, y + 4]) }
    for (let k = 0; k < 6; k++) oval(g, 72 + next() * 5, 86 - k * 6, 1, 1, '#f3fffb')
  },
  (g) => { // a gallery and a lamp
    shine(g, 24, 52, 48); line(g, D, 2.2, [24, 60], [24, 122]); shape(g, '#fff0bf', [14, 38], [34, 38], [40, 61], [8, 61])
    picture(g, 48, 22, 26, 20, '#3f7f86'); picture(g, 78, 28, 16, 22, '#b8563a'); picture(g, 50, 48, 18, 24, '#7a9a48'); picture(g, 72, 56, 22, 16, '#8a5a90')
    at(g, 44, 92, 58, 32, '#2f6a6a', 8); at(g, 44, 84, 58, 18, '#3c8080', 8); at(g, 54, 86, 14, 13, '#f0a63a', 3)
  },
  (g) => { // a piano
    pendant(g, 24, 28, '#355f8a'); at(g, 26, 60, 78, 64, '#2a1510'); at(g, 24, 56, 82, 6, '#472317'); at(g, 24, 86, 80, 8, '#fdf3dc')
    for (let x = 28; x < 104; x += 5) at(g, x, 86, x % 3 ? 2.2 : 0.6, 5, '#1d0f0b')
    shape(g, '#fff3d2', [50, 70], [66, 67], [66, 84], [50, 84]); shape(g, '#f3dfb2', [66, 67], [82, 70], [82, 84], [66, 84]); shape(g, '#a3542a', [88, 56], [94, 38], [98, 38], [104, 56])
    at(g, 34, 106, 26, 5, '#8a2f24', 2); at(g, 38, 110, 3, 14, D); at(g, 53, 110, 3, 14, D)
  },
  (g) => { // somebody waits for the stars
    shine(g, 14, 22, 42); picture(g, 60, 26, 28, 34, '#27456e'); for (const [x, y] of [[68, 36], [76, 32], [80, 44]]) oval(g, x, y, 1.3, 1.3, '#fff')
    line(g, D, 3, [48, 84], [34, 122]); line(g, D, 3, [48, 84], [62, 122]); line(g, D, 3, [48, 84], [49, 122])
    g.save(); g.translate(48, 80); g.rotate(-0.62); at(g, -30, -6, 50, 12, '#c98a34', 2); at(g, 18, -8, 18, 16, '#8a5a20', 2); at(g, -38, -4, 9, 8, D, 1); g.restore()
  },
  (g) => { // a clothes rail
    pendant(g, 80, 24, '#8a3b72'); line(g, D, 2.6, [12, 46], [88, 46]); line(g, D, 2.6, [16, 46], [16, 122]); line(g, D, 2.6, [84, 46], [84, 122])
    ;['#c4402c', '#f2e3c0', '#2f7d6d', '#e39b30', '#4a6fa0'].forEach((c, i) => { const x = 25 + i * 12.6; line(g, D, 1, [x, 46], [x, 50]); shape(g, c, [x - 8, 55], [x, 50], [x + 8, 55], [x + 7, 86 + (i % 3) * 8], [x - 7, 86 + (i % 3) * 8]) })
    at(g, 24, 112, 14, 6, D, 2); at(g, 42, 112, 14, 6, M, 2); at(g, 62, 108, 18, 14, L, 2)
  },
  (g) => { // the kitchen
    shine(g, 50, 26, 56); at(g, 6, 38, 88, 4, D); for (const [x, c, h] of [[14, '#c94e35', 13], [28, '#f3e6c6', 10], [40, '#3d8078', 15], [54, '#eab03f', 11]]) at(g, x, 38 - h, 10, h, c, 2)
    for (const [x, r] of [[22, 7], [42, 9], [64, 6.5], [82, 8]]) { line(g, D, 1.3, [x, 42], [x, 50]); oval(g, x, 50 + r, r, r, '#5b2f1c'); oval(g, x - r * 0.3, 50 + r * 0.7, r * 0.35, r * 0.35, '#c98a52') }
    at(g, 0, 92, 100, 32, M); at(g, 0, 90, 100, 5, '#f0dcb0'); oval(g, 68, 82, 11, 9, '#d3432f'); line(g, D, 2, [60, 74], [68, 66], [76, 74]); line(g, '#d3432f', 3, [78, 80], [87, 72])
    for (const x of [86, 90]) line(g, 'rgba(255,255,255,0.6)', 2, [x, 66], [x + 3, 60], [x, 54])
  },
  (g) => { // a parrot
    picture(g, 10, 30, 24, 30, '#c9843c'); shine(g, 30, 20, 38); line(g, D, 1.6, [64, 0], [64, 26])
    g.strokeStyle = D; g.lineWidth = 1.5; for (const s of [1, 0.6, 0.2]) { g.beginPath(); g.ellipse(64, 52, 21 * s, 27, 0, 0, 7); g.stroke() }
    line(g, D, 3, [44, 74], [84, 74]); line(g, D, 1.8, [50, 62], [78, 62])
    oval(g, 63, 51, 6.5, 11, '#2f9a58', 0.2); oval(g, 65, 39, 5.6, 5.6, '#e23d2c'); shape(g, '#ffce4a', [70, 37], [75, 41], [69, 43]); leaf(g, 60, 58, -15, 0.2, '#2b6fa3'); oval(g, 67, 38, 1, 1, '#160c08')
    at(g, 8, 96, 46, 28, M); at(g, 6, 94, 50, 4, D); pot(g, 20, 84, 10, '#3a7a86'); for (const a of [-0.5, 0, 0.5]) leaf(g, 20, 84, 20, a, '#4a8a47')
  },
  (g) => { // a ship and a globe
    shine(g, 50, 16, 56); at(g, 6, 70, 88, 4, D); shape(g, '#7a2f1f', [14, 58], [58, 58], [50, 69], [22, 69]); line(g, D, 1.6, [28, 58], [28, 24]); line(g, D, 1.6, [43, 58], [43, 30])
    for (const [x, y, s] of [[28, 26, 1], [28, 41, 1.2], [43, 32, 0.9], [43, 45, 1]]) shape(g, '#fff4d8', [x, y], [x + 11 * s, y + 6], [x, y + 13])
    line(g, D, 1.8, [76, 69], [76, 64]); oval(g, 76, 52, 12, 12, '#2f7f9c'); oval(g, 72, 48, 5, 4, '#7fae5a'); oval(g, 80, 56, 4, 5, '#7fae5a'); g.strokeStyle = '#b87a2c'; g.lineWidth = 1.8; g.beginPath(); g.arc(76, 52, 14.5, -1.2, 1.9); g.stroke()
    at(g, 14, 88, 72, 36, '#4d2716'); for (const y of [92, 107]) for (const x of [18, 52]) { at(g, x, y, 30, 12, L, 1); oval(g, x + 15, y + 6, 1.8, 1.8, '#ffdf96') }
  },
  (g) => { // records and a guitar
    shine(g, 76, 28, 46); g.save(); g.translate(30, 66); g.rotate(-0.16); at(g, -2.6, -44, 5.2, 40, D); at(g, -4.4, -50, 8.8, 9, D, 2); oval(g, 0, -1, 11, 11, '#c9742e'); oval(g, 0, 16, 15, 14, '#c9742e'); oval(g, 0, 3, 5, 5, '#3a1b0e'); at(g, -6, 19, 12, 2.4, D); line(g, '#ffe9bd', 0.7, [0, -44], [0, 19]); g.restore()
    at(g, 52, 88, 50, 36, M); at(g, 50, 86, 54, 4, D); at(g, 58, 78, 34, 8, '#7d2a20', 2); oval(g, 73, 77, 13, 3.2, '#140b09'); oval(g, 73, 77, 4, 1.2, '#f0a63a'); line(g, '#ffe6b0', 1.6, [90, 70], [80, 76])
    for (let i = 0; i < 9; i++) at(g, 56 + i * 5, 95, 3.6, 22, ['#c4402c', '#f2e3c0', '#2f7d6d'][i % 3])
  },
  (g) => { // cactuses behind a blind
    for (let y = 0; y < 44; y += 6.4) { at(g, 0, y, 100, 5.2, '#f7dfae'); at(g, 0, y + 4.2, 100, 1.3, '#b97c40') } line(g, D, 1, [84, 44], [84, 62]); oval(g, 84, 64, 2.4, 3, D)
    for (const [x, h, c] of [[22, 34, '#3f7f4c'], [50, 20, '#5a9452'], [76, 27, '#2f6e4a']]) { at(g, x - 7, 106 - h, 14, h, c, 7); for (const s of [-3, 0, 3]) line(g, 'rgba(255,240,190,0.5)', 0.8, [x + s, 110 - h], [x + s, 104]); pot(g, x, 106, 17, x === 50 ? '#f0dcb0' : '#c4603a') }
    at(g, 8, 76, 9, 16, '#3f7f4c', 4); at(g, 10, 86, 10, 6, '#3f7f4c', 3); oval(g, 50, 85, 4, 3, '#f0567a')
  },
  (g) => { // a painter
    pendant(g, 22, 22, '#d08a2a'); line(g, D, 3, [54, 26], [32, 122]); line(g, D, 3, [58, 26], [80, 122]); line(g, D, 3, [56, 30], [58, 122])
    at(g, 32, 38, 50, 44, '#fff6df'); at(g, 32, 38, 50, 22, '#7fc0c9'); shape(g, '#e08a3a', [32, 70], [48, 52], [60, 64], [70, 56], [82, 68], [82, 82], [32, 82]); oval(g, 70, 46, 4.6, 4.6, '#ffe07a'); at(g, 28, 83, 58, 4, M)
    at(g, 6, 100, 18, 22, M); for (const [x, c] of [[9, '#c4402c'], [14, '#2f7d6d'], [19, '#eab03f']]) { line(g, D, 1.4, [x, 100], [x - 2, 86]); oval(g, x - 2, 85, 1.8, 3, c) }
  },
  (g) => { // a birthday
    shine(g, 50, 24, 60); line(g, D, 1, [0, 22], [26, 32], [52, 34], [78, 31], [100, 20]); ['#d9432f', '#f3b63c', '#2f8a78', '#5a78b4', '#d9432f', '#f3b63c'].forEach((c, i) => { const x = 8 + i * 16, y = 25 + Math.sin(((i + 0.5) / 6) * Math.PI) * 8; shape(g, c, [x - 5, y], [x + 5, y], [x, y + 11]) })
    for (const [x, y, c] of [[20, 58, '#e2503a'], [33, 50, '#f3b63c'], [80, 54, '#3b8a96']]) { line(g, 'rgba(60,30,18,0.7)', 0.9, [x, y + 11], [x + 3, 94]); oval(g, x, y, 8.4, 10.4, c); oval(g, x - 3, y - 4, 2, 3, 'rgba(255,255,255,0.6)') }
    at(g, 12, 96, 76, 28, '#f6ead0'); at(g, 34, 78, 32, 18, '#f7d9c4', 3); at(g, 34, 78, 32, 6, '#c4402c', 3); for (const x of [42, 50, 58]) { at(g, x - 0.9, 68, 1.8, 10, '#fff'); oval(g, x, 66, 1.8, 3, '#ffb32e') }
  },
  (g) => { // a tall clock
    shine(g, 82, 26, 44); at(g, 18, 24, 28, 100, '#5a2c18'); shape(g, '#472112', [14, 26], [32, 12], [50, 26]); oval(g, 32, 40, 10, 10, '#fff3d0'); line(g, D, 1.6, [32, 40], [32, 33]); line(g, D, 1.6, [32, 40], [37, 42]); at(g, 24, 56, 16, 46, '#2a130b'); line(g, '#e0a94a', 1.4, [32, 56], [35, 86]); oval(g, 35.4, 88, 4.6, 4.6, '#f0bd55')
    picture(g, 60, 40, 30, 24, '#6a8f5a'); at(g, 56, 92, 46, 32, M, 3); at(g, 52, 84, 54, 12, '#a34a30', 5)
  },
  (g) => { // a bicycle on the wall
    pendant(g, 50, 18, '#2f6f86'); for (const x of [26, 74]) { g.strokeStyle = D; g.lineWidth = 2.6; g.beginPath(); g.arc(x, 66, 17, 0, 7); g.stroke(); g.lineWidth = 0.7; for (let a = 0; a < 3; a++) line(g, D, 0.6, [x + Math.cos(a * 1.05) * 16, 66 + Math.sin(a * 1.05) * 16], [x - Math.cos(a * 1.05) * 16, 66 - Math.sin(a * 1.05) * 16]) }
    line(g, '#d0402c', 3.4, [26, 66], [40, 44], [66, 44], [48, 66], [26, 66]); line(g, '#d0402c', 3.4, [40, 44], [48, 66]); line(g, '#d0402c', 3.4, [74, 66], [64, 37]); line(g, D, 2.8, [58, 36], [70, 36]); line(g, D, 3.4, [34, 39], [45, 39]); line(g, D, 2, [40, 44], [39, 39])
    at(g, 10, 98, 80, 26, M); at(g, 8, 95, 84, 5, D); at(g, 20, 85, 14, 10, '#3a7a86', 2); at(g, 60, 80, 20, 15, '#e0a03a', 2)
  },
]

export function paintRoom(g, i, w, h) {
  const next = seeded(i * 97 + 13), [light, deep] = WALLS[(i * 3 + Math.floor(i / 7)) % WALLS.length], cloth = CLOTH[(i * 5 + Math.floor(i / 9)) % CLOTH.length], kind = (i * 7 + Math.floor(i / 18) * 5) % ROOMS.length
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(w / 100, h / 120)
  const wall = g.createRadialGradient(50, 24, 6, 50, 40, 110); wall.addColorStop(0, light); wall.addColorStop(1, deep); g.fillStyle = wall; g.fillRect(0, 0, 100, 120)
  if (i % 3 === 0) for (let x = 5; x < 100; x += 11) at(g, x, 0, 4, 120, 'rgba(255,255,255,0.12)')
  if (i % 3 === 1) for (let y = 6; y < 120; y += 13) for (let x = (y % 2) * 7 + 6; x < 100; x += 14) oval(g, x, y, 1.6, 1.6, 'rgba(140,60,20,0.2)')
  g.save(); if (i % 2) { g.translate(100, 0); g.scale(-1, 1) } ROOMS[kind](g, next); g.restore()
  // The curtains, drawn aside, with the light behind them.
  const far = [15, 21, 12, 25][i % 4]
  for (const side of [0, 1]) {
    g.save(); if (side) { g.translate(100, 0); g.scale(-1, 1) }
    g.globalAlpha = 0.93; g.fillStyle = cloth; g.beginPath(); g.moveTo(0, 0); g.lineTo(far + 13, 0); g.bezierCurveTo(far + 9, 42, far - 5, 66, far - 9, 84); g.bezierCurveTo(far - 6, 98, far - 4, 108, far - 2, 120); g.lineTo(0, 120); g.fill(); g.clip(); g.globalAlpha = 1
    for (let k = 0; k < 5; k++) { const x = 2 + k * (far + 8) / 4.6; g.strokeStyle = k % 2 ? 'rgba(255,240,200,0.34)' : 'rgba(50,16,6,0.24)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x - 1, 46, x * 0.55, 70, x * 0.42, 84); g.bezierCurveTo(x * 0.5, 100, x * 0.6, 110, x * 0.62, 120); g.stroke() }
    at(g, 0, 81, 40, 4.4, 'rgba(60,20,8,0.5)')
    g.restore()
  }
  const warm = g.createLinearGradient(0, 0, 0, 120); warm.addColorStop(0, 'rgba(255,238,180,0.3)'); warm.addColorStop(0.5, 'rgba(255,220,140,0)'); warm.addColorStop(1, 'rgba(120,40,8,0.2)'); g.fillStyle = warm; g.fillRect(0, 0, 100, 120)
  g.restore()
}

export function paintDark(g, i, w, h) {
  const far = [15, 21, 12, 25][i % 4], next = seeded(i * 31 + 5)
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(w / 100, h / 120)
  const glass = g.createLinearGradient(0, 0, 60, 120); glass.addColorStop(0, '#2a4262'); glass.addColorStop(0.45, '#182a44'); glass.addColorStop(1, '#0d1829'); g.fillStyle = glass; g.fillRect(0, 0, 100, 120)
  for (const side of [0, 1]) { g.save(); if (side) { g.translate(100, 0); g.scale(-1, 1) } g.fillStyle = 'rgba(120,150,190,0.17)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(far + 13, 0); g.bezierCurveTo(far + 9, 42, far - 5, 66, far - 9, 84); g.bezierCurveTo(far - 6, 98, far - 4, 108, far - 2, 120); g.lineTo(0, 120); g.fill(); g.restore() }
  const x = 24 + next() * 26
  shape(g, 'rgba(190,215,250,0.13)', [x, 0], [x + 22, 0], [x - 30, 120], [x - 52, 120]); shape(g, 'rgba(190,215,250,0.08)', [x + 30, 0], [x + 38, 0], [x - 14, 120], [x - 22, 120])
  g.restore()
}
