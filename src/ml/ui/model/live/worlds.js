// The worlds of models that learn by trying. They stand where other models have their data:
// a small drawing to choose from, and a data set without rows for the run.
const kept = new WeakMap()
export function dataOfWorld(world) {
  if (!kept.has(world)) kept.set(world, { id: world.id, title: world.title, X: new Float64Array(0), y: null, n: 0, d: 0, columns: [], classes: null, world })
  return kept.get(world)
}

// A drawn world in the address: 14x9.3f1w… is three free cells and a wall.
const LETTERS = { free: 'f', wall: 'w', start: 's', goal: 'g', cliff: 'c', hole: 'o', ice: 'i', wind: 'n', gale: 'a' }
const KINDS = Object.fromEntries(Object.entries(LETTERS).map(([kind, l]) => [l, kind]))
export const writeDrawn = ({ w, h, kinds }) => `${w}x${h}.${kinds.map((k) => LETTERS[k]).join('').replace(/(.)\1+/g, (run, l) => `${run.length}${l}`)}`
export function readDrawn(text) {
  const [, w, h, cells] = /^(\d{1,2})x(\d{1,2})\.((?:\d{0,3}[a-z]){1,432})$/.exec(text ?? '') ?? []
  if (!cells) return null
  const line = cells.replace(/(\d+)([a-z])/g, (_, n, l) => l.repeat(Math.min(432, +n))), kinds = [...line].map((l) => KINDS[l])
  return kinds.length === w * h && kinds.every(Boolean) ? { w: +w, h: +h, kinds } : null
}

const CELL = { free: ['ink1', 0.1], wall: ['ink2', 0.6], start: ['main', 1], goal: ['good', 1], cliff: ['bad', 0.7], hole: ['bad', 0.4], ice: ['cool', 0.34], wind: ['ink2', 0.28], gale: ['ink2', 0.42] }
const line = (g, points) => { g.beginPath(); points.forEach(([x, y]) => g.lineTo(x, y)); g.stroke() }
const curve = (w, h, f, n = 48) => Array.from({ length: n + 1 }, (_, i) => [8 + (i / n) * (w - 16), h / 2 - f(i / n) * (h / 2 - 9)])
const hill = (x) => Math.sin(3 * (-1.2 + 1.8 * x)) * 0.8

/** Draws a world into w × h of a canvas. */
export function sketchWorld(g, w, h, world, theme) {
  g.lineWidth = 1.6; g.lineJoin = g.lineCap = 'round'
  if (world.kind === 'grid') {
    const s = Math.min((w - 12) / world.w, (h - 10) / world.h), x0 = (w - s * world.w) / 2, y0 = (h - s * world.h) / 2, gap = s > 5 ? 1 : 0.5
    world.kinds.forEach((kind, i) => { g.fillStyle = theme.css(...CELL[kind]); g.fillRect(x0 + (i % world.w) * s, y0 + Math.floor(i / world.w) * s, s - gap, s - gap) })
  } else if (world.kind === 'arms') {
    const means = world.arms.map((a) => a.mean), top = Math.max(0, ...means), low = Math.min(0, ...means), s = (w - 18) / means.length, Y = (v) => 8 + ((top - v) / (top - low || 1)) * (h - 16)
    means.forEach((m, i) => { g.fillStyle = theme.css(m === top ? 'main' : 'a', m === top ? 1 : 0.8); g.fillRect(9 + i * s, Math.min(Y(m), Y(0)), Math.max(2, s - 3), Math.max(2, Math.abs(Y(m) - Y(0)))) })
  } else if (world.rules === 'pole') {
    const x = w / 2, y = h * 0.74
    g.strokeStyle = theme.css('ink2', 0.6); line(g, [[10, y + 6], [w - 10, y + 6]])
    g.fillStyle = theme.css('a'); g.fillRect(x - 11, y - 3, 22, 7)
    g.strokeStyle = theme.css('main'); g.lineWidth = 3; line(g, [[x, y - 4], [x + h * 0.16, h * 0.16]])
  } else if (world.rules === 'car') {
    const paid = world.paid === 'energy', road = curve(w, h, hill), at = road[paid ? 31 : 14]
    g.strokeStyle = theme.css('ink2', 0.7); line(g, road)
    if (paid) { g.fillStyle = theme.css('main', 0.55); for (let i = 17; i < 31; i += 4) { g.beginPath(); g.arc(road[i][0], road[i][1] - 5, 1.6, 0, 7); g.fill() } }
    g.fillStyle = theme.css('a'); g.beginPath(); g.arc(at[0], at[1] - 5, 4, 0, 7); g.fill()
    g.strokeStyle = theme.css('good'); line(g, [[w - 12, road[46][1] - 1], [w - 12, road[46][1] - 11], [w - 19, road[46][1] - 8]])
  } else if (world.kind === 'equation') {
    const wave = { heat: (x, a) => a * (Math.sin(Math.PI * x) * 0.35 + Math.sin(3 * Math.PI * x) * 0.6), swing: (x) => Math.exp(-2.6 * x) * Math.cos(16 * x), burgers: (x) => (x < 0.5 ? 1.7 * x : 1.7 * (x - 1)) }[world.id] ?? ((x) => Math.sin(6.3 * x) * 0.7)
    for (const [a, alpha] of world.id === 'heat' ? [[1, 1], [0.55, 0.6], [0.22, 0.35]] : [[1, 1]]) { g.strokeStyle = theme.css('a', alpha); line(g, curve(w, h, (x) => wave(x, a))) }
  } else {
    const text = { match: 'c → 7', sort: '1 2 3', reverse: 'abc|cba' }[world.id] ?? world.title.slice(0, 3)
    g.font = `600 ${Math.min(15, w / 5)}px ${theme.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = theme.css('ink1')
    g.fillText(text, w / 2, h / 2 + 1)
  }
}
