// The four towers in three stages. Each has a part that stands still and,
// if it aims, a part that turns; both around 0,0 where the tower stands.
//
//   TOWER_ART[type].body(g, tier)      top[tier] is how high its upper end is
//   TOWER_ART[type].head(g, tier, a, drawn)   arrow and cannon only, from the top
import { across, drum, egg, FLAT, oval, shape, soft, spot, TALL } from './solid.js'
import { seeded } from '../../../components/arcade/canvasArt.js'

const TAU = Math.PI * 2
const line = (g, points, w, color) => {
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'
  g.beginPath(); points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke()
}
const moss = (g, list) => { for (const [x, y, r] of list) { oval(g, x, y + 0.5, r, r * 0.62, '#2f5427'); oval(g, x - r * 0.15, y - r * 0.12, r * 0.8, r * 0.46, '#7aa544'); oval(g, x - r * 0.3, y - r * 0.24, r * 0.36, r * 0.2, '#b7d06a') } }

/* ── Arrow: a crossbow on a tree stump ─────────────────── */
const STUMP = [18, 24, 31]
const stump = (g, tier) => {
  const h = STUMP[tier], any = seeded(5 + tier)
  for (const [x, y, w] of [[-13, 3, 7], [11, 4.5, 8], [-3, 8.5, 7], [6, 8, 5]]) {
    shape(g, [[x - w * 0.9, y + 1.5], [x - w * 0.1, y - 9], [x + w * 0.5, y - 8], [x + w * 0.9, y + 1.5]], across(g, x - w, 0, x + w, 0, '#a37248', '#4b2c18'))
  }
  drum(g, 0, 0, 12.5, h, ['#c08a58', '#8d5d38', '#5a3820', '#321c10'], null, 0.88)
  g.save()
  g.beginPath(); g.rect(-13, -h - 1, 26, h + 9); g.clip()
  for (let i = 0; i < 13; i++) {
    const t = -1 + (i + 0.5) / 6.5, x = t * 12, sag = Math.sqrt(1 - t * t) * 7, top = -h + sag * 0.9
    g.strokeStyle = i % 3 ? 'rgba(30,14,6,0.42)' : 'rgba(236,186,130,0.28)'; g.lineWidth = i % 3 ? 1 : 0.8
    g.beginPath(); g.moveTo(x * 0.88, top); g.quadraticCurveTo(x + any() * 3 - 1.5, -h / 2, x, sag + 1); g.stroke()
  }
  oval(g, 3.4, -h * 0.36, 2.3, 3.1, '#26130a'); oval(g, 3, -h * 0.4, 1.4, 2, '#0f0704')
  g.restore()
  const band = (y, color, dark) => { for (const [w, c, d] of [[3.2, dark, 0.8], [2, color, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, y + d, 12, 7.2, 0, 0.12, Math.PI - 0.12); g.stroke() } }
  if (tier) band(-h * 0.62, tier > 1 ? '#f2c14e' : '#d6c7a2', 'rgba(26,12,6,0.7)')
  if (tier > 1) band(-h * 0.24, '#f2c14e', 'rgba(26,12,6,0.7)')
  oval(g, 0, -h, 11.6, 7, '#4b2c18')
  oval(g, 0, -h - 0.6, 10.6, 6.2, across(g, -9, -h - 5, 9, -h + 5, '#f0c78c', '#c18d54'))
  g.strokeStyle = 'rgba(120,72,34,0.55)'; g.lineWidth = 0.7
  for (const r of [0.34, 0.6, 0.84]) { g.beginPath(); g.ellipse(-0.6, -h - 0.7, 10.6 * r, 6.2 * r, 0.1, 0, TAU); g.stroke() }
  moss(g, [[-10.5, -h * 0.12, 3.6], [-7.4, 2.6, 3], [8.5, 5, 2.6], [-11, -h * 0.5, 2]])
  // Pales round the rim, the far ones first; the near ones are short, so the bow stays in sight.
  if (tier) for (let i = 0; i < 12; i++) {
    const a = -Math.PI * 0.98 + (i / 11) * Math.PI * 0.96, x = Math.cos(a) * 11.4, y = -h + Math.sin(a) * 6.8, tall = 7 + tier * 1.5
    shape(g, [[x - 1.5, y], [x - 1.5, y - tall], [x, y - tall - 2.6], [x + 1.5, y - tall], [x + 1.5, y]], across(g, x - 1.5, 0, x + 1.5, 0, '#dba36a', '#774a28'))
  }
}
const BOW = (g, tier, a, drawn) => {
  const big = 1 + tier * 0.1, at = (f, s, u = 0) => spot(a, f * big, s * big, u + 7)
  oval(g, 0, -4.4, 3.4, 2.1, '#2c170b'); line(g, [[0, -4], [0, -5.6]], 3.6, '#6f4526')
  const arms = [at(1.5, -12, 0.6), at(8.6, 0, 1), at(1.5, 12, 0.6)]
  const bow = (w, c, up = 0) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(arms[0][0], arms[0][1] - up); g.quadraticCurveTo(arms[1][0] * 1.35, arms[1][1] * 1.0 - up + (arms[1][1] + 6) * 0.35, arms[2][0], arms[2][1] - up); g.stroke() }
  line(g, [at(-10, 0, -1), at(9.5, 0, -1)], 6, '#2c170b')
  bow(4.8, '#2c170b')
  line(g, [at(-9.6, 0, 0), at(9, 0, 0)], 4, '#8a5730'); line(g, [at(-9.4, 0, 1), at(8.6, 0, 1)], 1.5, '#e0ab70')
  bow(3, tier ? '#c98a2b' : '#a56b38'); bow(1, tier ? '#ffe39a' : '#eec28c', 0.9)
  const nock = drawn ? -5.5 : 3.5
  line(g, [arms[0], at(nock, 0, 1.4), arms[2]], 0.9, '#fff8e6')
  if (drawn) for (const s of tier === 2 ? [-1.9, 1.9] : [0]) {
    line(g, [at(-5.5, s, 2), at(12.5, s, 2)], 1.7, '#f7ecd2')
    const tip = at(17, s, 2), l = at(11.6, s - 2.3, 2), r = at(11.6, s + 2.3, 2)
    shape(g, [tip, l, r], '#e9f1f7'); shape(g, [tip, at(11.6, s, 2), r], '#8ea0b0')
    line(g, [at(-7, s - 1.5, 2), at(-4.6, s, 2), at(-7, s + 1.5, 2)], 1.1, '#e4543c')
  }
}

/* ── Cannon: a bronze barrel on a round wall of fieldstone ─ */
const WALL = [12, 16, 20]
const wall = (g, tier) => {
  const h = WALL[tier], r = 13.6 + tier * 0.5, any = seeded(11 + tier), rows = 3 + tier
  drum(g, 0, 0, r, h, ['#c9c3b4', '#918c84', '#5c5a5c', '#36363e'], null, 0.95)
  for (let j = 0; j < rows; j++) for (let i = 0; i < 7; i++) {
    const t = Math.PI * (0.04 + ((i + (j % 2) / 2) / 7) * 0.96), x = Math.cos(t) * r * 0.97, w = Math.max(1.4, Math.sin(t) * 5.4), y = -((j + 0.5) / rows) * h + Math.sin(t) * r * FLAT * 0.98
    if (t > Math.PI * 0.98) continue
    const shade = (1 - (x / r + 1) / 2) * 0.62 + any() * 0.2, c = (v) => Math.round(62 + (v ?? shade) * 168)
    g.fillStyle = `rgb(${c()},${c() - 5},${c() - 14})`
    g.beginPath(); g.roundRect(x - w / 2, y - h / rows / 2 + 0.5, w - 0.8, h / rows - 1, 1.3); g.fill()
    g.fillStyle = 'rgba(255,250,236,0.25)'; g.fillRect(x - w / 2 + 0.7, y - h / rows / 2 + 0.8, w - 2.2, 0.8)
  }
  oval(g, 0, -h, r * 0.98, r * 0.98 * FLAT, '#6b675f')
  oval(g, 0, -h - 0.4, r * 0.78, r * 0.78 * FLAT, across(g, -8, -h - 5, 8, -h + 6, '#3c3530', '#6d5f4e'))
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (TAU / 10), x = Math.cos(a) * r * 0.9, y = -h + Math.sin(a) * r * 0.9 * FLAT, w = 5.2, tall = y > -h + 2 ? 3.4 : 5.6
    g.fillStyle = across(g, x - w / 2, 0, x + w / 2, 0, '#ddd7c8', '#8b867d', '#5a5759')
    g.beginPath(); g.roundRect(x - w / 2, y - tall, w, tall + 1.6, 1); g.fill()
    g.fillStyle = '#eee9da'; g.beginPath(); g.ellipse(x, y - tall, w / 2, 1.5, 0, 0, TAU); g.fill()
  }
  if (tier) { g.strokeStyle = tier > 1 ? '#f2b53c' : '#c96b2a'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -h * 0.5, r * 0.98, r * 0.98 * FLAT, 0, 0.1, Math.PI - 0.1); g.stroke() }
  moss(g, [[-11, 1, 3], [-6.4, 6, 2.6], [9.6, 4.6, 2.8]])
}
const BARREL = (g, tier, a) => {
  const long = 15 + tier * 1.8, half = 4.5 + tier * 0.55, u = 9
  const fore = Math.sin(a) >= 0
  for (const s of [-1, 1]) line(g, [spot(a, -6, s * (half + 1), 3.5), spot(a, 4, s * (half + 1), 4.5)], 3.2, s * Math.cos(a) > 0 ? '#5a351c' : '#8d5a33')
  const from = spot(a, -7, 0, u - 1.5), to = spot(a, long, 0, u + 1), len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  let nx = -(to[1] - from[1]) / len, ny = (to[0] - from[0]) / len
  if (nx * -0.55 + ny * -0.8 < 0) { nx = -nx; ny = -ny } // n points to the light
  const tube = (p, q, w, stops) => {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
    g.strokeStyle = across(g, mx + nx * w, my + ny * w, mx - nx * w, my - ny * w, ...stops); g.lineWidth = w * 2; g.lineCap = 'butt'
    g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke()
  }
  const metal = tier > 1 ? ['#fff0bd', '#e8a53a', '#8a4d12', '#3d1d08'] : ['#ffdcae', '#c77d42', '#6e3a1c', '#2c140a']
  const muzzle = () => {
    egg(g, a, [long, 0, u + 1], [0.8, half * 1.12, half * 1.12], [metal[0], metal[1], metal[3]])
    if (fore) egg(g, a, [long + 0.7, 0, u + 1], [0.4, half * 0.7, half * 0.7], ['#2a120a', '#140805', '#080302'])
  }
  const breech = () => egg(g, a, [-6, 0, u - 1.4], [half * 1.15, half * 1.2, half * 1.2], [metal[0], metal[1], metal[3]], 0.35)
  if (!fore) muzzle(); else breech()
  if (len > 3) tube(from, to, half, metal)
  for (const f of [0.18, 0.62].slice(0, tier + 1)) { const p = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f], q = [p[0] + (to[0] - from[0]) / len * 2.4, p[1] + (to[1] - from[1]) / len * 2.4]; tube(p, q, half + 0.7, ['#fff3cf', '#f0b03e', '#7a4310']) }
  if (fore) muzzle(); else breech()
}

/* ── Frost: ice that grows out of a ring of slate ────────── */
const ICE = [27, 34, 42]
const shard = (g, x, y, w, h, lean) => {
  const tip = [x + lean, y - h], l = [x - w, y - h * 0.24], r = [x + w, y - h * 0.24], m = [x + w * 0.18, y - h * 0.16]
  shape(g, [tip, l, [x - w * 0.6, y], [x + w * 0.1, y + 1], m], across(g, x - w, y - h, x, y, '#f4feff', '#9fe6f8', '#4fb0dc'))
  shape(g, [tip, m, [x + w * 0.1, y + 1], [x + w * 0.65, y], r], across(g, x, y - h, x + w, y, '#8bd8f2', '#3a86c8', '#1d4c93'))
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.7
  g.beginPath(); g.moveTo(...tip); g.lineTo(...m); g.stroke()
}
const ice = (g, tier) => {
  const any = seeded(23)
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 9) * TAU, x = Math.cos(a) * 12, y = Math.sin(a) * 7.4, r = 3.6 + any() * 1.2
    if (y > 2) continue
    egg(g, 0, [x, y / FLAT, 1.6], [r, r * 0.8, r * 0.8], ['#8b96ad', '#4c566c', '#222838'])
  }
  oval(g, 0, 0.5, 12, 7.4, across(g, -8, -6, 9, 7, '#ffffff', '#c9ecfb', '#7fb9e0'))
  const h = ICE[tier]
  const list = [[-7.5, 0, 3, h * 0.44, -4], [7.4, 0.6, 3.2, h * 0.5, 4.4], [0, 0.5, 5.4, h, 0.6], [-4, 3.6, 2.8, h * 0.36, -2], [4.6, 4, 2.6, h * 0.3, 2.2]]
  if (tier) list.splice(1, 0, [-3.6, -2.4, 3.2, h * 0.76, -5], [4.2, -2, 3, h * 0.7, 5.4])
  if (tier > 1) list.splice(2, 0, [-9, -1, 2.6, h * 0.62, -7], [9.2, -0.6, 2.6, h * 0.6, 7.4])
  soft(g, 0, -h * 0.4, 20, h * 0.8, '150,235,255', 0.34)
  for (const s of list) shard(g, ...s)
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.02 + (i / 6) * 0.96), x = Math.cos(a) * 12, y = Math.sin(a) * 7.6, r = 3.4 + any() * 1.3
    egg(g, 0, [x, y / FLAT, 1.4], [r, r * 0.8, r * 0.8], ['#9aa6bd', '#525d74', '#232a3b'])
    if (i % 2) oval(g, x - 0.6, y - r * 0.72, r * 0.72, r * 0.32, '#eefaff')
  }
  if (tier > 1) { g.strokeStyle = 'rgba(180,245,255,0.8)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, -h * 0.52, 13, 5, 0, 0.25, Math.PI - 0.25); g.stroke() }
}

/* ── Lightning: a copper coil with a ball of glass on top ── */
const COIL = [27, 33, 40]
const coil = (g, tier) => {
  const h = COIL[tier]
  drum(g, 0, 1, 13, 5, ['#8a6d94', '#54406a', '#2b1f40', '#171026'], ['#6f5a85', '#3b2c55'])
  g.strokeStyle = '#f0b754'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, -3.6, 12.6, 12.6 * FLAT, 0, 0, TAU); g.stroke()
  drum(g, 0, -4, 8.6, 4, ['#fff6e4', '#d9cbb8', '#8f7f7a'], ['#fffaf0', '#cdbfae'])
  const turns = 4 + tier * 2, y0 = -9, y1 = -h + 4
  drum(g, 0, y0 + 1, 3.6, y0 - y1 + 2, ['#cbb6ff', '#6a4bb0', '#2a1757'], null, 0.7)
  for (let i = 0; i < turns; i++) {
    const t = i / (turns - 1), y = y0 + (y1 - y0) * t, r = 8.4 - t * 3.6
    for (const [w, c, d] of [[3.4, '#3a1708', 0.6], [2.5, across(g, -r, 0, r, 0, '#ffd2a0', '#e08a48', '#8a3f1a'), 0], [0.8, 'rgba(255,240,214,0.85)', -0.7]]) {
      g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, y + d, r, r * FLAT * 0.8, 0, d < 0 ? 2.2 : 0, d < 0 ? 3.4 : TAU); g.stroke()
    }
  }
  if (tier) for (const s of [-1, 1]) {
    for (const [w, c] of [[3.4, '#3a1708'], [2, tier > 1 ? '#f2b53c' : '#d07a3c']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 9.6, -4); g.bezierCurveTo(s * 15, -12, s * 14, -h * 0.72, s * 8.4, -h * 0.86); g.stroke() }
    egg(g, 0, [s * 8.2, 0, h * 0.86 / TALL], [1.9, 1.9, 1.9], ['#fff4d6', '#f0b03e', '#7a4310'])
  }
  const r = 5.4 + tier * 0.8
  soft(g, 0, -h - 1, r * 3, r * 3, '196,150,255', 0.7)
  egg(g, 0, [0, 0, (h + 1) / TALL], [r, r, r], ['#ffffff', '#c39bff', '#5a24b8'], 0.9)
}

export const TOWER_ART = {
  arrow: { body: stump, head: BOW, top: STUMP },
  cannon: { body: wall, head: BARREL, top: WALL },
  frost: { body: ice, top: ICE },
  lightning: { body: coil, top: COIL },
}

// A whole tower as the list of towers shows it.
export const towerPicture = (type, tier = 0) => (g) => {
  const { body, head, top } = TOWER_ART[type]
  g.translate(0, 11 + tier * 5)
  body(g, tier)
  if (head) { g.translate(0, -top[tier]); head(g, tier, -0.45, true) }
}
