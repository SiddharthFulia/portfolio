// The twines, the bulb and the pot, without a picture and without React, so
// that scripts/test-ropes.mjs can play it. Lengths are units of the world
// (600 x 500), a step is 1/60 second.
//
// A twine is a chain of points held at a distance from each other. A point has
// no speed of its own: it goes on by as much as it moved in the last step
// (Verlet), and six rounds a step put the distances right again. All twines of
// a level end in the bulb. Hooks do not move.
export const W = 600, H = 500
export const BULB_R = 14, DROP_R = 12
const GRAVITY = 0.35, DAMPING = 0.99, AIR = 0.995, ROUNDS = 6
const GROWS = 110 // steps from the catch to the next level: the flower comes up

export const DIFFICULTIES = {
  Easy:   { ropeSegMul: 1.4, candyWeight: 0.8, mouthWidth: 45 },
  Medium: { ropeSegMul: 1.0, candyWeight: 1.0, mouthWidth: 30 },
  Hard:   { ropeSegMul: 0.7, candyWeight: 1.4, mouthWidth: 22 },
}
// The names of the settings are those under which they are saved.
export const CUSTOM_SCHEMA = {
  ropeSegMul:  { label: 'Length of the twines', min: 0.5, max: 2,  step: 0.1, default: 1.0 },
  candyWeight: { label: 'Weight of the bulb',   min: 0.5, max: 2,  step: 0.1, default: 1.0 },
  mouthWidth:  { label: 'Width of the pot',     min: 15,  max: 60, step: 1,   default: 30 },
}

// Hooks, drops and bubbles hang at places drawn once and for all. The pot
// stands where the bulb can reach it from there.
const POT_X = [300, 240, 300, 170, 300, 300, 410, 340, 275, 300, 210, 345, 175, 300, 330]
const NAMES = ['Snowdrop', 'Crocus', 'Squill', 'Daffodil', 'Hyacinth', 'Tulip', 'Fritillary', 'Bluebell', 'Iris', 'Allium', 'Freesia', 'Lily', 'Gladiolus', 'Dahlia', 'Canna']
export const LEVELS = NAMES.map((name, i) => {
  const drawn = (n) => (Math.sin(i * 7 + 3 + n) + 1) / 2
  const many = (n, make) => Array.from({ length: n }, (_, k) => make(k))
  return {
    name,
    twines: many(1 + (i % 3), (k) => ({ hook: [100 + drawn(k) * (W - 200), 40 + drawn(k + 10) * 100], length: 6 + Math.floor(drawn(k + 20) * 6) })),
    pot: [POT_X[i], H - 60],
    drops: many(3, (k) => [100 + drawn(k + 100) * (W - 200), 160 + drawn(k + 200) * (H - 260)]),
    bubbles: many(i < 3 ? 0 : Math.min(3, Math.floor(i / 3)), (k) => [100 + drawn(k + 300) * (W - 200), 100 + drawn(k + 400) * (H - 200), 30]),
  }
})
const LINK = 15 // from point to point

const point = (x, y, inv = 1) => ({ x, y, px: x, py: y, inv })

export function newLevel(i, cfg) {
  const level = LEVELS[i], bulb = point(W / 2, H / 2, 1 / (cfg.candyWeight || 1))
  const points = [bulb], links = []
  const twines = level.twines.map(({ hook, length }, r) => {
    const n = Math.max(3, Math.round(length * (cfg.ropeSegMul || 1))), chain = [point(...hook, 0)]
    for (let k = 1; k <= n; k++) chain.push(point(hook[0] + (bulb.x - hook[0]) * (k / n), hook[1] + (bulb.y - hook[1]) * (k / n)))
    points.push(...chain)
    chain.push(bulb)
    for (let k = 1; k < chain.length; k++) links.push({ a: chain[k - 1], b: chain[k], twine: r, k, cut: false })
    return chain
  })
  return {
    i, cfg, bulb, points, links, twines, pot: level.pot,
    drops: level.drops.map(([x, y]) => ({ x, y, taken: false })),
    bubbles: level.bubbles.map(([x, y, r]) => ({ x, y, r, whole: true, holds: false })),
    got: 0, score: 0, caught: false, wait: 0, over: null, // 'grown' or 'lost'
  }
}
// A twine still holds while none of its links is cut.
export const holds = (s, r) => !s.links.some((l) => l.twine === r && l.cut)

const cross = (ax, ay, bx, by, cx, cy, dx, dy) => {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
  if (Math.abs(d) < 0.0001) return false
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d
  return t >= 0 && t <= 1 && u >= 0 && u <= 1
}
// `tell(what, …)` says what happened, for the picture and the sound.
export function snip(l, tell) { if (!l.cut) { l.cut = true; tell('cut', l) } }
// A stroke from one spot to the next cuts everything it crosses, and also a
// twine that swung across the hand since the last spot.
export function cut(s, x0, y0, x1, y1, tell) {
  for (const l of s.links) {
    const { a, b } = l, dx = (a.x - a.px + b.x - b.px) / 2, dy = (a.y - a.py + b.y - b.py) / 2
    if (cross(x0, y0, x1, y1, a.x, a.y, b.x, b.y) || cross(x0 + dx, y0 + dy, x1, y1, a.x, a.y, b.x, b.y)) snip(l, tell)
  }
}
export function pop(s, x, y, tell) {
  for (const b of s.bubbles) if (b.whole && Math.hypot(b.x - x, b.y - y) < b.r) { b.whole = b.holds = false; tell('pop', b) }
}

export function step(s, tell) {
  if (s.over) return
  const { bulb } = s
  if (s.wait > 0 && --s.wait === 0) { s.over = 'grown'; tell('over', s.over); return }
  for (const p of s.points) {
    if (!p.inv) continue
    const vx = (p.x - p.px) * DAMPING * AIR, vy = (p.y - p.py) * DAMPING * AIR
    p.px = p.x; p.py = p.y
    p.x += vx
    p.y += vy + GRAVITY
  }
  // A bubble that the bulb touches carries it up, one at a time.
  for (const b of s.bubbles) {
    if (!b.whole || s.caught) continue
    if (Math.hypot(bulb.x - b.x, bulb.y - b.y) < b.r && !s.bubbles.some((o) => o.holds)) { b.holds = true; tell('held', b) }
    if (!b.holds) continue
    b.y -= 0.8
    bulb.px = bulb.x; bulb.py = bulb.y
    bulb.x = b.x; bulb.y = b.y
    if (b.y < 30) { b.whole = b.holds = false; tell('pop', b) }
  }
  for (let round = 0; round < ROUNDS; round++) for (const { a, b, cut: gone } of s.links) {
    if (gone) continue
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, off = (d - LINK) / d, both = a.inv + b.inv
    if (!both) continue
    const kx = dx * 0.5 * off, ky = dy * 0.5 * off
    a.x += kx * (a.inv / both) * 2; a.y += ky * (a.inv / both) * 2
    b.x -= kx * (b.inv / both) * 2; b.y -= ky * (b.inv / both) * 2
  }
  for (const p of s.points) {
    if (!p.inv) continue
    if (p.x < 0) { p.x = 0; p.px = 1 }
    if (p.x > W) { p.x = W; p.px = W - 1 }
  }
  if (s.caught) return // the bulb lies in the pot
  for (const d of s.drops) if (!d.taken && Math.hypot(bulb.x - d.x, bulb.y - d.y) < BULB_R + DROP_R) { d.taken = true; s.got++; s.score += 500; tell('drop', d) }
  if (Math.hypot(bulb.x - s.pot[0], bulb.y - s.pot[1]) < (s.cfg.mouthWidth || 30)) {
    s.caught = true
    s.score += 1000 + s.got * 500
    s.wait = GROWS
    tell('caught', s.got)
    Object.assign(bulb, { x: s.pot[0], y: s.pot[1], px: s.pot[0], py: s.pot[1], inv: 0 })
    for (const b of s.bubbles) b.holds = false
    return
  }
  if (bulb.y > H + 60) { s.over = 'lost'; tell('over', s.over) }
}
