// What stands and flies in Missile Command. Every city has a face of its own;
// each figure is painted once (sprite.js).
//
//   const art = makeArt(k)       k: the scale of the canvas
//   art.city[i], art.ruin[i], art.mirror(sprite)     0,0 is on the quay
//   art.silo, art.gone, art.tube                     tube points up
//   art.plain, art.splits, art.smart, art.shot       nose to the right
import { glow } from '../../../components/arcade/canvasArt'
import { speck, sprite } from '../../../components/arcade/sprite'

const CITY_W = 84, CITY_H = 200
const LIGHT = ['#ffdb9a', '#ffe9c2', '#ffc874', '#c6fff4']
const down = (g, y, h, ...colors) => { const l = g.createLinearGradient(0, y, 0, y + h); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }
const shape = (g, points) => { g.beginPath(); for (const p of points) g.lineTo(...p); g.closePath() }

const house = (g, seed, x, w, h, { roof = 'flat', dim = 0 } = {}) => {
  const top = -h, body = () => { if (roof === 'gable') shape(g, [[x, 0], [x, top + w * 0.5], [x + w / 2, top], [x + w, top + w * 0.5], [x + w, 0]]); else if (roof === 'slant') shape(g, [[x, 0], [x, top + w * 0.7], [x + w, top], [x + w, 0]]); else if (roof === 'step') shape(g, [[x, 0], [x, top + 9], [x + w * 0.2, top + 9], [x + w * 0.2, top], [x + w * 0.8, top], [x + w * 0.8, top + 9], [x + w, top + 9], [x + w, 0]]); else shape(g, [[x, 0], [x, top], [x + w, top], [x + w, 0]]) }
  g.fillStyle = down(g, top, h, dim ? '#184a54' : '#2b7480', dim ? '#0f343d' : '#194b57', '#0c2a33'); body(); g.fill()
  const side = g.createLinearGradient(x, 0, x + w, 0); side.addColorStop(0, 'rgba(190,255,244,0.34)'); side.addColorStop(0.2, 'rgba(190,255,244,0)'); side.addColorStop(1, 'rgba(0,10,16,0.45)'); g.fillStyle = side; g.fill()
  g.strokeStyle = 'rgba(176,255,242,0.55)'; g.lineWidth = 0.8; g.stroke()
  const first = roof === 'gable' ? w * 0.5 + 3 : roof === 'slant' ? w * 0.7 + 2 : roof === 'step' ? 12 : 4
  for (let y = top + first, r = 0; y < -4; y += 4.6, r++) for (let wx = x + 2, c = 0; wx < x + w - 2.6; wx += 3.7, c++) { const on = speck(seed + c, r, x) > (dim ? 0.62 : 0.3); g.fillStyle = on ? LIGHT[Math.floor(speck(seed, c, r) * 4)] : 'rgba(4,22,28,0.7)'; g.fillRect(wx, y, 2.1, 2.7) }
}
const mast = (g, x, y, h) => { g.strokeStyle = '#8fd8d0'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); glow(g, x, y - h, 7, '#ff4030', 0.9); g.fillStyle = '#ffb0a4'; g.beginPath(); g.arc(x, y - h, 1.3, 0, 7); g.fill() }

const FACES = [
  (g) => { // the old harbour with its lighthouse
    house(g, 1, 0, 13, 27, { roof: 'gable' }); house(g, 2, 12, 12, 35, { roof: 'gable' }); house(g, 3, 23, 11, 24, { roof: 'gable' }); house(g, 4, -32, 12, 21, { roof: 'gable' })
    g.fillStyle = down(g, -62, 62, '#f2fffb', '#8fb8b6'); shape(g, [[-17, 0], [-13.4, -56], [-6.6, -56], [-3, 0]]); g.fill()
    g.fillStyle = '#d8402f'; for (const y of [-14, -30, -46]) { const a = 7 + y * 0.064; shape(g, [[-10 - a, y], [-10 + a, y], [-10 + a - 0.5, y - 8], [-10 - a + 0.5, y - 8]]); g.fill() }
    g.fillStyle = '#0f343d'; g.fillRect(-15, -58, 10, 2); g.fillStyle = '#ffeebc'; g.fillRect(-13, -65, 6, 7); shape(g, [[-14.5, -65], [-5.5, -65], [-10, -71]]); g.fillStyle = '#d8402f'; g.fill(); glow(g, -10, -61, 25, '#fff0b8', 0.95)
  },
  (g) => { house(g, 11, -30, 13, 41, { dim: 1 }); house(g, 12, 16, 14, 47, { dim: 1 }); house(g, 13, -20, 14, 58, { roof: 'step' }); house(g, 14, 3, 14, 50, { roof: 'slant' }); house(g, 15, -7, 13, 74); mast(g, -0.5, -74, 19) },
  (g) => { // the opera under its dome
    house(g, 21, -32, 12, 36, { dim: 1 }); house(g, 22, 20, 11, 44, { roof: 'slant' })
    glow(g, 0, -32, 42, '#7ff0dc', 0.5); g.fillStyle = down(g, -52, 30, '#c9fff2', '#4fa8a0', '#1d5b62'); g.beginPath(); g.ellipse(-1, -23, 20, 27, 0, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(4,40,46,0.6)'; g.lineWidth = 0.9; for (const r of [5, 12.5]) { g.beginPath(); g.ellipse(-1, -23, r, 27, 0, Math.PI, 0); g.stroke() }
    g.fillStyle = '#e4fff8'; g.fillRect(-2, -58, 2, 9); g.fillStyle = down(g, -23, 23, '#2b7480', '#123a44'); g.fillRect(-23, -23, 44, 23); for (let x = -21; x < 20; x += 5.4) { g.fillStyle = '#ffe2a6'; g.beginPath(); g.roundRect(x, -18, 3, 18, [1.5, 1.5, 0, 0]); g.fill() }
  },
  (g) => { // the fair with its wheel
    house(g, 31, 13, 13, 57, { roof: 'step' }); house(g, 32, 24, 9, 33, { dim: 1 }); house(g, 33, -33, 9, 19, { dim: 1 })
    g.strokeStyle = '#a8f4e8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-20, 0); g.lineTo(-9, -31); g.lineTo(2, 0); g.stroke()
    glow(g, -9, -32, 38, '#6fe8d8', 0.45); g.lineWidth = 1.7; g.beginPath(); g.arc(-9, -32, 23, 0, 7); g.stroke(); g.lineWidth = 0.6; g.globalAlpha = 0.7; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(-9, -32); g.lineTo(-9 + Math.cos(a) * 23, -32 + Math.sin(a) * 23); g.stroke() } g.globalAlpha = 1
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillStyle = i % 2 ? '#ffd684' : '#ff8a6a'; g.beginPath(); g.arc(-9 + Math.cos(a) * 23, -32 + Math.sin(a) * 23, 2.4, 0, 7); g.fill() }
  },
  (g) => { house(g, 41, -31, 11, 32, { dim: 1 }); house(g, 42, 20, 11, 28, { dim: 1 }); house(g, 43, -20, 14, 66, { roof: 'slant' }); house(g, 44, 6, 14, 66, { roof: 'slant' }); g.fillStyle = down(g, -45, 7, '#8fe8dc', '#2b7480'); g.fillRect(-7, -45, 14, 6); g.fillStyle = '#ffe2a6'; g.fillRect(-6, -43, 12, 2); mast(g, 19, -64, 10) },
  (g) => { // the docks
    house(g, 51, 15, 15, 30); g.fillStyle = down(g, -56, 56, '#c8584a', '#5a2a2c'); shape(g, [[-31, 0], [-29.4, -56], [-24.6, -56], [-23, 0]]); g.fill(); g.fillStyle = '#ffe9df'; g.fillRect(-29.3, -51, 4.7, 5); glow(g, -27, -57, 9, '#ff4030', 0.8)
    const box = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 10.4, 6.4); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 2; i < 10; i += 2.4) g.fillRect(x + i, y + 0.8, 0.8, 4.8) }
    for (const [x, y, c] of [[-19, -7, '#d8643e'], [-8, -7, '#2f9a90'], [3, -7, '#d8a23e'], [-14, -14, '#3f8fa0'], [-3, -14, '#c8483a']]) box(x, y, c)
    g.strokeStyle = '#ffce6e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -48); g.moveTo(5, 0); g.lineTo(5, -48); g.moveTo(-22, -48); g.lineTo(32, -48); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(-14, -48); g.lineTo(-4.5, -65); g.lineTo(5, -48); g.moveTo(-4.5, -65); g.lineTo(31, -48); g.moveTo(18, -48); g.lineTo(18, -36); g.stroke(); box(12.8, -36, '#e8e2d2'); mast(g, -4.5, -65, 4)
  },
]
const ruin = (seed) => (g) => {
  for (let i = 0; i < 5; i++) { // walls that still stand, broken off
    const x = -29 + i * 12 + speck(seed, i) * 4, w = 8 + speck(seed, i, 2) * 4, h = 6 + speck(seed, i, 3) * 21
    g.fillStyle = down(g, -h, h, '#1c3b41', '#0a1d23'); shape(g, [[x, 0], [x, -h], [x + w * 0.3, -h + 5], [x + w * 0.5, -h * 0.7], [x + w * 0.8, -h * 0.84], [x + w, -h * 0.35], [x + w, 0]]); g.fill(); g.strokeStyle = 'rgba(255,120,70,0.5)'; g.lineWidth = 0.7; g.stroke()
    g.fillStyle = '#02080b'; for (let y = -h + 8; y < -4; y += 5) g.fillRect(x + 2, y, 2.4, 2.6)
  }
  g.fillStyle = '#0b2127'; g.beginPath(); g.moveTo(-34, 0); for (let x = -32; x <= 32; x += 4) g.lineTo(x, -3 - speck(seed, x) * 6); g.lineTo(34, 0); g.fill()
  for (let i = 0; i < 16; i++) { g.fillStyle = speck(i, seed) > 0.5 ? '#ff7a3a' : '#ffb45a'; g.globalAlpha = 0.5 + speck(i, seed, 2) * 0.5; g.fillRect(-28 + speck(i, seed, 3) * 56, -1 - speck(i, seed, 4) * 7, 1.4, 1.1) } g.globalAlpha = 1
}

const bunker = (g) => {
  glow(g, 0, -8, 42, '#5ff0dc', 0.3)
  g.fillStyle = down(g, -25, 25, '#b9d6d2', '#5e8a8c', '#23464e'); shape(g, [[-33, 0], [-24, -17], [-13, -22], [13, -22], [24, -17], [33, 0]]); g.fill()
  g.strokeStyle = 'rgba(232,255,250,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-24, -17); g.lineTo(-13, -22); g.lineTo(13, -22); g.lineTo(24, -17); g.stroke()
  g.fillStyle = '#0a2027'; g.beginPath(); g.roundRect(-20, -14.5, 40, 11.5, 2); g.fill()
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { g.fillStyle = i % 2 ? '#1a2c30' : '#ffc14a'; g.fillRect(side * (22.6 + i * 1.9) - 0.95, -3.4, 1.9, 3.4) }
}
const brokenBunker = (g) => { g.fillStyle = down(g, -15, 15, '#2e4b50', '#0c2228'); shape(g, [[-33, 0], [-25, -13], [-17, -9], [-11, -15], [-3, -5], [6, -9], [12, -4], [20, -14], [26, -8], [33, 0]]); g.fill(); g.strokeStyle = 'rgba(255,120,70,0.5)'; g.lineWidth = 0.8; g.stroke() }
const tubes = (g) => { for (const x of [-7, 0, 7]) { g.fillStyle = '#17363d'; g.beginPath(); g.roundRect(x - 3, -19, 6, 23, 1.4); g.fill(); const l = g.createLinearGradient(x - 3, 0, x + 3, 0); l.addColorStop(0, '#d8f2ee'); l.addColorStop(0.5, '#7fa9a9'); l.addColorStop(1, '#2c5158'); g.fillStyle = l; g.fillRect(x - 2.4, -18, 4.8, 20); g.fillStyle = '#04141a'; g.fillRect(x - 2.4, -19, 4.8, 2.2) } g.fillStyle = '#3f6a70'; g.beginPath(); g.arc(0, 3, 8, 0, 7); g.fill() }

const dart = (long, fat, body, fin, light) => (g) => {
  glow(g, 0, 0, long * 1.7, light, 0.75)
  g.fillStyle = fin; shape(g, [[-long * 0.45, 0], [-long * 0.95, -fat * 2], [-long * 0.62, -fat * 0.5], [-long * 0.62, fat * 0.5], [-long * 0.95, fat * 2]]); g.fill()
  g.fillStyle = down(g, -fat, fat * 2, '#ffffff', body, fin); g.beginPath(); g.moveTo(long, 0); g.quadraticCurveTo(long * 0.4, -fat * 1.3, -long * 0.7, -fat * 0.8); g.lineTo(-long * 0.7, fat * 0.8); g.quadraticCurveTo(long * 0.4, fat * 1.3, long, 0); g.fill()
}

export default function makeArt(k) {
  const stand = (paint) => sprite(k, CITY_W, CITY_H, paint)
  return {
    city: FACES.map((face) => stand((g) => { glow(g, 0, -22, 40, '#ffc678', 0.3); face(g) })), ruin: FACES.map((_, i) => stand(ruin(i * 7 + 3))),
    silo: sprite(k, 90, 90, bunker), gone: sprite(k, 90, 60, brokenBunker), tube: sprite(k, 60, 60, tubes),
    plain: sprite(k, 56, 56, dart(11, 3.6, '#ffc4b4', '#ff4030', '#ff3a24')),
    splits: sprite(k, 76, 76, (g) => { dart(15, 6, '#ffe6a0', '#e8860e', '#ffb02a')(g); g.strokeStyle = '#7a3c00'; g.lineWidth = 1.5; for (const x of [-4, 3]) { g.beginPath(); g.moveTo(x, -5.6); g.lineTo(x, 5.6); g.stroke() } }),
    smart: sprite(k, 64, 64, (g) => { glow(g, 0, 0, 24, '#ff6adf', 0.8); g.fillStyle = '#ffd4f6'; shape(g, [[13, 0], [0, -7], [-11, 0], [0, 7]]); g.fill(); g.fillStyle = '#d62ba8'; shape(g, [[7, 0], [0, -4], [-6, 0], [0, 4]]); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(1, 0, 1.8, 0, 7); g.fill() }),
    shot: sprite(k, 50, 50, dart(9, 2.8, '#d2fff8', '#2fc0b0', '#5ff0dc')),
    // The picture of something in the water, broken into strips by the waves.
    mirror: (of, dim = 0.5) => sprite(k, CITY_W + 8, CITY_H, (g) => { for (let y = 0; y < 64; y += 1.6) { g.globalAlpha = dim * (1 - y / 64); const sy = of.img.height * (0.5 - y / CITY_H), h = Math.max(1, (of.img.height / CITY_H) * 1.6); g.drawImage(of.img, 0, Math.max(0, sy - h), of.img.width, h, -CITY_W / 2 + Math.sin(y * 0.9) * (0.5 + y * 0.045), y, CITY_W, 1.7) } }),
  }
}
