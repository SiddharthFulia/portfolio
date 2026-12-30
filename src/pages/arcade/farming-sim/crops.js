// What grows on the farm. One bed is 100 units wide at the front of the field.
//
//   drawRow(g, id, stage, n)   a row of plants over a bed, standing on 0, 0
//   ROWS_OF[id]                how many such rows stand in a bed
//   TALL[id]                   how high they get
//   drawFruit(g, id)           what one harvests, about 24 units large
import { seeded } from '../../../components/arcade/canvasArt'
import { across, oval, soft } from '../tower-defense/solid'

const TAU = Math.PI * 2
const GREENS = [['#a9d65c', '#5f9c3a', '#33692f'], ['#8fca58', '#4d8c3c', '#285a30'], ['#c1dd6a', '#7aa93f', '#466f2e']]

/* ── Leaves and stems ──────────────────────────────────── */
// From x, y in the direction `turn`; `bend` lets the tip hang. One half lies in
// the light, the other one in the shade.
const leaf = (g, x, y, long, wide, turn, bend = 0, [lit, mid, dark] = GREENS[0]) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = (a, b) => [x + c * a - s * b, y + s * a + c * b + bend * (a / long) ** 2 * long]
  const tip = at(long, 0), m = at(long * 0.5, 0), l = at(long * 0.38, -wide * 1.7), r = at(long * 0.38, wide * 1.7), up = l[1] < r[1]
  for (const [side, color] of [[up ? r : l, dark], [up ? l : r, mid]]) {
    g.fillStyle = color
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...side, ...tip); g.quadraticCurveTo(...m, x, y); g.fill()
  }
  g.strokeStyle = lit; g.lineWidth = Math.max(0.35, wide * 0.13); g.lineCap = 'round'
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...m, ...tip); g.stroke()
}
const stem = (g, x0, y0, x1, y1, w, color = '#5f8f38', bow = 0) => {
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + bow, (y0 + y1) / 2, x1, y1); g.stroke()
}
// A round leaf with five lobes on its stalk, seen from above at a slant.
const pad = (g, x, y, r, turn, [lit, mid, dark]) => {
  stem(g, x, y + r * 0.9, x, y, r * 0.16, mid)
  g.save(); g.translate(x, y); g.scale(1, 0.62); g.rotate(turn)
  const edge = (k) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, d = r * k * (0.9 + 0.13 * Math.cos(a * 5 + 1.57)); g.lineTo(Math.cos(a) * d, Math.sin(a) * d) } g.fill() }
  g.fillStyle = 'rgba(16,34,14,0.4)'; g.save(); g.translate(r * 0.1, r * 0.28); edge(1); g.restore()
  const l = g.createRadialGradient(-r * 0.4, -r * 0.5, 0, 0, 0, r * 1.05); l.addColorStop(0, lit); l.addColorStop(0.5, mid); l.addColorStop(1, dark)
  g.fillStyle = l; edge(1)
  g.strokeStyle = lit; g.lineWidth = r * 0.06
  g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.314; g.moveTo(0, r * 0.1); g.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78) } g.stroke()
  g.restore()
}
const ball = (g, x, y, r, [lit, mid, dark], gloss = 0.55, ry = r) => {
  const l = g.createRadialGradient(x - r * 0.38, y - ry * 0.45, r * 0.08, x, y, r * 1.12)
  l.addColorStop(0, lit); l.addColorStop(0.45, mid); l.addColorStop(1, dark)
  oval(g, x, y, r, ry, l)
  if (gloss) oval(g, x - r * 0.36, y - ry * 0.46, r * 0.26, ry * 0.17, `rgba(255,255,255,${gloss})`, -0.6)
}
const ground = (g, x, w) => soft(g, x + w * 0.16, 0.5, w, w * 0.3, '28,14,6', 0.6)

/* ── Fruit ─────────────────────────────────────────────── */
const TOMATO = ['#ffb08a', '#ea3b2b', '#8f1420'], UNRIPE = ['#dcec9a', '#9cc04c', '#55822f']
const tomato = (g, x, y, r, colors = TOMATO) => {
  ball(g, x, y, r, colors, 0.6, r * 0.92)
  for (let i = 0; i < 5; i++) leaf(g, x, y - r * 0.78, r * 0.78, r * 0.17, 0.3 + i * 0.64, 0.1, GREENS[1])
  stem(g, x, y - r * 0.78, x + r * 0.12, y - r * 1.25, r * 0.2)
}
const cob = (g, x, y, h, turn, bare = 1) => {
  g.save(); g.translate(x, y); g.rotate(turn)
  const w = h * 0.23
  oval(g, 0, -h * 0.5, w, h * 0.5, across(g, -w, 0, w, 0, '#ffe98a', '#f7be32', '#b9720f'))
  g.fillStyle = 'rgba(255,250,200,0.75)'
  for (let i = 0; i < 8; i++) for (const c of [-0.55, -0.1, 0.36]) { const ky = -h * (0.18 + i * 0.1), k = Math.sqrt(Math.max(0, 1 - ((ky + h * 0.5) / (h * 0.5)) ** 2)); g.beginPath(); g.ellipse(c * w * k, ky, w * 0.15, h * 0.03, 0, 0, 7); g.fill() }
  leaf(g, 0, 0, h * (1.02 - bare * 0.28), w * 1.15, -1.9, 0, GREENS[2]); leaf(g, 0, 0, h * (1.02 - bare * 0.28), w * 1.15, -1.2, 0, GREENS[0])
  g.restore()
}
const ear = (g, x, y, h, turn, ripe) => { // wheat
  g.save(); g.translate(x, y); g.rotate(turn)
  const [a, b, c] = ripe ? ['#fff0b0', '#f1bf4a', '#b67a1c'] : ['#e2ee9c', '#a5c958', '#648d38']
  g.strokeStyle = ripe ? 'rgba(255,226,140,0.85)' : 'rgba(200,224,130,0.7)'; g.lineWidth = h * 0.028
  g.beginPath(); for (let i = -2; i < 3; i++) { g.moveTo(i * h * 0.05, -h * 0.55); g.lineTo(i * h * 0.15, -h * 1.4) } g.stroke()
  for (let i = 0; i < 5; i++) for (const side of [1, -1]) oval(g, side * h * 0.1, -h * (0.12 + i * 0.18), h * 0.085, h * 0.15, side > 0 ? c : b, side * 0.42)
  for (let i = 0; i < 5; i++) oval(g, 0, -h * (0.17 + i * 0.18), h * 0.06, h * 0.13, i % 2 ? b : a)
  g.restore()
}
const pumpkin = (g, x, y, r, colors = ['#ffcf7a', '#f28a24', '#a8420c']) => {
  for (const [o, w] of [[-0.62, 0.42], [0.62, 0.42], [-0.32, 0.46], [0.32, 0.46], [0, 0.42]]) {
    const l = g.createRadialGradient(x + (o - 0.12) * r, y - r * 0.42, r * 0.05, x + o * r, y, r * 0.95)
    l.addColorStop(0, o > 0.4 ? colors[1] : colors[0]); l.addColorStop(0.5, colors[1]); l.addColorStop(1, colors[2])
    oval(g, x + o * r, y, w * r, r * 0.74, l)
  }
  stem(g, x, y - r * 0.62, x + r * 0.18, y - r * 1.04, r * 0.2, '#6d7c30', -r * 0.1)
  stem(g, x, y - r * 0.66, x + r * 0.13, y - r * 1.0, r * 0.07, '#b7bf62', -r * 0.1)
}
const berry = (g, x, y, r) => { ball(g, x, y, r, ['#c9d4ff', '#5a68c9', '#28266f'], 0.4); oval(g, x + r * 0.1, y - r * 0.28, r * 0.3, r * 0.2, '#25225f') }
const carrot = (g, x, y, h) => {
  const w = h * 0.24
  g.fillStyle = across(g, x - w, 0, x + w, 0, '#ffc07a', '#f47f22', '#b8480c')
  g.beginPath(); g.moveTo(x - w, y - h * 0.9); g.quadraticCurveTo(x, y - h * 1.1, x + w, y - h * 0.9); g.quadraticCurveTo(x + w * 0.8, y - h * 0.35, x, y); g.quadraticCurveTo(x - w * 0.8, y - h * 0.35, x - w, y - h * 0.9); g.fill()
  g.strokeStyle = 'rgba(140,50,4,0.55)'; g.lineWidth = h * 0.03
  for (const [a, b] of [[-0.7, 0.72], [0.15, 0.58], [-0.45, 0.42], [0.1, 0.28]]) { g.beginPath(); g.moveTo(x + a * w, y - h * b); g.lineTo(x + (a + 0.5) * w, y - h * b + h * 0.02); g.stroke() }
}
const flower = (g, x, y, r) => {
  for (const [ring, k, color] of [[0, 1, ['#ffd24a', '#f0a01c', '#c46f0c']], [0.2, 0.84, ['#fff3a6', '#ffcf3f', '#eda21e']]]) for (let i = 0; i < 15; i++) leaf(g, x, y, r * k, r * 0.17, ring + (i / 15) * TAU, 0, color)
  ball(g, x, y, r * 0.47, ['#b8783a', '#6d3b17', '#331606'], 0)
  g.fillStyle = '#e3a557'
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = r * 0.075 * Math.sqrt(i) * 1.1; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.026, 0, 7); g.fill() }
}

const FRUIT = {
  tomato: (g) => tomato(g, 0, 1.6, 9),
  corn: (g) => cob(g, -3, 10.6, 21, 0.32),
  wheat: (g) => { for (const [t, x] of [[-0.36, -1.5], [0.36, 1.5], [0, 0]]) { g.save(); g.translate(x, 11); g.rotate(t); stem(g, 0, 0, 0, -10, 1, '#c9952e'); ear(g, 0, -8.6, 9.5, 0, true); g.restore() } },
  pumpkin: (g) => { leaf(g, 1, -5, 9, 3.6, 0.1, 0.3, GREENS[1]); pumpkin(g, 0, 2, 10.4) },
  blueberry: (g) => { leaf(g, 0, -3, 11, 3.8, -0.7, 0.1); leaf(g, 0, -3, 11, 3.8, -2.45, 0.1, GREENS[1]); berry(g, -4.8, 1, 5.4); berry(g, 5, 0.6, 5.4); berry(g, 0.2, 6.2, 5.6) },
  carrot: (g) => { for (const t of [-2.2, -1.8, -1.35, -0.95]) leaf(g, 0, -4.4, 9, 1.8, t, 0.1, GREENS[1]); g.save(); g.rotate(0.14); carrot(g, 0, 12, 17); g.restore() },
  sunflower: (g) => flower(g, 0, 0, 11.6),
}
export const drawFruit = (g, id) => FRUIT[id](g)

/* ── A row of plants ───────────────────────────────────── */
export const ROWS_OF = { tomato: 2, corn: 2, wheat: 3, pumpkin: 1, blueberry: 2, carrot: 3, sunflower: 2 }
export const TALL = { tomato: 54, corn: 74, wheat: 50, pumpkin: 40, blueberry: 42, carrot: 30, sunflower: 72 }

// Small ones: a mound with a seed leaf, then a pair of leaves of their own.
const young = (g, stage, any, xs) => {
  for (const x0 of xs) {
    const x = x0 + (any() - 0.5) * 4, h = stage ? 9 + any() * 3 : 3 + any() * 1.6
    ground(g, x, stage ? 9 : 6)
    stem(g, x, 0, x, -h, stage ? 1.5 : 1.1, '#8fbf52')
    const t = (any() - 0.5) * 0.4, l = stage ? 10 : 5.6, w = stage ? 3.4 : 2.1, c = GREENS[Math.floor(any() * 3)]
    leaf(g, x, -h, l, w, -0.45 + t, 0.18, c); leaf(g, x, -h, l, w, -2.7 + t, 0.18, c)
    if (stage) { leaf(g, x, -h * 0.55, l * 0.8, w * 0.85, -0.2 - t, 0.2, c); leaf(g, x, -h * 0.55, l * 0.8, w * 0.85, -2.95 - t, 0.2, c); leaf(g, x, -h, l * 0.6, w * 0.6, -1.57 + t, 0, GREENS[0]) }
  }
}
const spread = (n, wide = 78) => Array.from({ length: n }, (_, i) => -wide / 2 + (wide * (i + 0.5)) / n)

const PLANT = {
  tomato(g, any, ripe, k) {
    for (const x of spread(3)) {
      ground(g, x, 15)
      stem(g, x + 1, 2, x + 1, -50 * k, 2, '#a97a48'); stem(g, x + 0.5, 2, x + 0.5, -50 * k, 0.7, '#dcb27c')
      const many = 22
      for (let i = 0; i < many; i++) { // from the shade inside to the light outside
        const u = i / many, y = -6 - any() * 40 * k, side = i % 2 ? 1 : -1, r = 10 * (1 - Math.abs(y + 22) / 60)
        leaf(g, x + side * any() * 4, y, 8 + r * 0.6 + any() * 3, 3.6, side > 0 ? -0.35 + any() * 0.5 : -2.8 - any() * 0.5, 0.45, u < 0.4 ? ['#5e8f3c', '#35692f', '#1f4727'] : GREENS[Math.floor(any() * 3)])
      }
      for (const [dx, y, r] of [[-6, -13, 5.2], [6.5, -20, 5], [-4.5, -30, 4.6], [5, -38, 4], [2, -9, 4.6]]) tomato(g, x + dx, y * k, ripe ? r : r * 0.62, ripe ? TOMATO : UNRIPE)
    }
  },
  corn(g, any, ripe, k) {
    for (const x of spread(4)) {
      const h = (66 + any() * 7) * k, lean = (any() - 0.5) * 3
      ground(g, x, 11)
      stem(g, x, 1, x + lean, -h, 3, '#6f9a3c'); stem(g, x - 0.7, 1, x + lean - 0.7, -h, 0.9, '#b5cf6c')
      for (let i = 0; i < 7; i++) { const u = 0.12 + i * 0.12, side = i % 2 ? 1 : -1; leaf(g, x + lean * u, -h * u, 21 - i * 1.4, 2.9, side > 0 ? -0.95 + any() * 0.25 : -2.2 - any() * 0.25, 0.62, GREENS[(i + Math.floor(any() * 2)) % 3]) }
      for (const t of [-2.1, -1.8, -1.5, -1.2, -0.95]) stem(g, x + lean, -h + 1, x + lean + Math.cos(t) * 9, -h + 1 + Math.sin(t) * 9, 1.1, ripe ? '#e4bd67' : '#cdd77f')
      if (ripe) { cob(g, x + 2.4, -h * 0.34, 19, 0.36, 1); if (any() > 0.45) cob(g, x - 2.4, -h * 0.5, 16, -0.4, 0.8) } else { cob(g, x + 2.2, -h * 0.4, 12, 0.3, 0); }
    }
  },
  wheat(g, any, ripe, k) {
    soft(g, 6, 0, 46, 9, '28,14,6', 0.5)
    const straw = ripe ? ['#b98328', '#d9a53d', '#f0cd72'] : ['#5f9238', '#83b14a', '#aed06c']
    for (let i = 0; i < 34; i++) {
      const x = -43 + (i * 86) / 33 + (any() - 0.5) * 3, h = (31 + any() * 9) * k, bow = (any() - 0.4) * 8, y = any() * 3
      stem(g, x, y, x + bow, y - h, 1, straw[Math.floor(any() * 3)], -bow * 0.3)
      if (i % 3 === 0) leaf(g, x, y - h * 0.4, 12, 1.2, any() > 0.5 ? -0.9 : -2.2, 0.5, ripe ? ['#f5d889', '#d9a53d', '#a97320'] : GREENS[2])
    }
    for (let i = 0; i < 26; i++) { const x = -43 + (i * 86) / 25 + (any() - 0.5) * 3; ear(g, x, -(27 + any() * 11) * k, 10.5 * k, (any() - 0.4) * 0.6, ripe) }
  },
  pumpkin(g, any, ripe, k) {
    soft(g, 6, 2, 50, 14, '28,14,6', 0.55)
    for (const [x, y, t] of [[-10, -6, -2.7], [12, -8, -0.4], [0, -10, -1.7], [-24, 2, 2.9], [26, 0, 0.2]]) stem(g, 0, -2, x * 1.4, y, 1.8, '#6d9a3e', t)
    const spots = Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * TAU + any() * 0.3, d = 0.7 + any() * 0.5; return [Math.cos(a) * d * 36, Math.sin(a) * d * 10 - 8 * k] }).sort((a, b) => a[1] - b[1])
    spots.forEach(([x, y], i) => pad(g, x, y, (8.6 + any() * 2.4) * k, (any() - 0.5) * 0.7, i < 5 ? ['#7fae4c', '#4d8038', '#2c5730'] : GREENS[Math.floor(any() * 3)]))
    if (ripe) { pumpkin(g, 22, -10, 13); pumpkin(g, -17, -13, 18.5) } else { pumpkin(g, 20, -8, 6.5, ['#dbe892', '#a7bb48', '#5f7f2d']); pumpkin(g, -16, -9, 8.5, ['#e6e88a', '#bfb441', '#6f7d2a']); for (const [x, y] of [[4, -16], [-34, -9]]) for (let i = 0; i < 5; i++) leaf(g, x, y, 6, 1.9, i * 1.256, 0, ['#fff2a0', '#ffc83a', '#e08f18']) }
  },
  blueberry(g, any, ripe, k) {
    for (const x of spread(3, 82)) {
      ground(g, x, 19)
      for (const t of [-2.2, -1.8, -1.4, -1]) stem(g, x, 0, x + Math.cos(t) * 13, Math.sin(t) * 20 * k, 1.4, '#80603c')
      for (let i = 0; i < 60; i++) {
        const u = i / 60, a = any() * TAU, d = Math.sqrt(any()), px = x + Math.cos(a) * d * 15.5 * k, py = -19 * k + Math.sin(a) * d * 16 * k, up = py < -19 * k
        leaf(g, px, py, 8, 2.7, a * 0.4 - 1.57 + (px > x ? 0.6 : -0.6), 0.1, u < 0.42 ? ['#54864a', '#2f6243', '#1c4236'] : up ? ['#c4e48a', '#6fae5c', '#3b7a4a'] : ['#8cc270', '#4d9255', '#2c6345'])
      }
      if (ripe) for (let i = 0; i < 4; i++) { const px = x + [-8, 6, -1, 8][i], py = [-15, -13, -27, -25][i] * k; berry(g, px, py, 3.1); berry(g, px + 4.4, py + 1.2, 3); berry(g, px + 1.8, py + 4.4, 3.1) } else for (let i = 0; i < 6; i++) ball(g, x - 10 + any() * 20, -8 - any() * 24 * k, 1.7, ['#f3f0ff', '#cfd6e8', '#8fa3b4'], 0)
    }
  },
  carrot(g, any, ripe, k) {
    for (const x of spread(5, 84)) {
      ground(g, x, 9)
      if (ripe) { g.save(); g.beginPath(); g.rect(x - 9, -9, 18, 9.4); g.clip(); ball(g, x, 1, 5.6, ['#ffc585', '#f58528', '#a9410a'], 0.35, 6.6); g.restore(); oval(g, x, 0.8, 7, 1.7, '#5a3318') }
      for (let i = 0; i < 9; i++) {
        const t = -1.57 + (i - 4) * 0.23 + (any() - 0.5) * 0.14, long = (19 + any() * 6) * k * (ripe ? 1 : 0.9), y = ripe ? -4 : 0, x1 = x + Math.cos(t) * long, y1 = y + Math.sin(t) * long
        stem(g, x, y, x1, y1, 0.9, '#7db24c')
        for (let j = 1; j < 5; j++) for (const side of [-1, 1]) leaf(g, x + (x1 - x) * (0.3 + j * 0.16), y + (y1 - y) * (0.3 + j * 0.16), 5.4 - j * 0.6, 0.9, t + side * 0.75, 0, GREENS[i % 3])
      }
    }
  },
  sunflower(g, any, ripe, k) {
    for (const [n, x] of spread(3, 86).entries()) {
      const h = [56, 63, 53][n] * k + any() * 3
      ground(g, x, 13)
      stem(g, x, 1, x, -h, 3.2, '#5f9038'); stem(g, x - 0.8, 1, x - 0.8, -h, 1, '#a9cd66')
      for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1; leaf(g, x, -h * (0.14 + i * 0.12), 17 - i, 5.4 - i * 0.4, side > 0 ? -0.5 : -2.64, 0.35, GREENS[i % 3]) }
      if (ripe) flower(g, x, -h, 14.5); else { ball(g, x, -h, 6.4, ['#d7ea92', '#8fb94d', '#4f7f35'], 0); for (let i = 0; i < 7; i++) leaf(g, x, -h + 3, 8.4, 1.8, -2.9 + i * 0.44, 0, i % 2 ? ['#ffe89a', '#f4c13a', '#c98f1e'] : GREENS[0]) }
    }
  },
}
export function drawRow(g, id, stage, n) {
  const any = seeded(41 + n * 97 + stage * 13)
  for (let i = 0; i < 4; i++) any()
  if (stage < 2) young(g, stage, any, spread({ wheat: 6, carrot: 5, pumpkin: 2, corn: 4 }[id] ?? 3, 82))
  else PLANT[id](g, any, stage === 3, stage === 3 ? 1 : 0.74)
}
