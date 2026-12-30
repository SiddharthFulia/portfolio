// Hands without a camera. Two follow the mouse, the fingers on the glass or the
// arrow keys; the tests use the same ones.

// An open hand, the wrist at 0 0 and the middle knuckle at a distance of 1.
const OPEN = [
  [0, 0], [0.32, 0.22], [0.58, 0.48], [0.76, 0.72], [0.92, 0.94],
  [0.3, 0.95], [0.38, 1.35], [0.42, 1.6], [0.45, 1.83],
  [0.04, 1], [0.05, 1.45], [0.055, 1.73], [0.06, 1.98],
  [-0.2, 0.93], [-0.26, 1.33], [-0.29, 1.59], [-0.31, 1.82],
  [-0.42, 0.8], [-0.53, 1.08], [-0.59, 1.27], [-0.64, 1.46],
]
const MEET = [0.66, 1.36]           // where thumb and index tip meet in a pinch
const mix = (a, b, k) => a + (b - a) * k

/** One hand as the tracker describes it. x, y: its palm, as shares of the picture. turn: 1 or -1, which side the thumb is on. */
export function makeHand({ id, x, y, size = 0.2, wide = 16 / 9, side = 'right', turn = 1, angle = 0, pinch = 0, gesture = 'open' }) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const points = OPEN.map(([a, b], i) => {
    if (i === 3 || i === 4 || i === 7 || i === 8) { const k = pinch * (i === 4 || i === 8 ? 1 : 0.5); a = mix(a, MEET[0], k); b = mix(b, MEET[1], k) }
    const u = a * turn, v = b - 0.9
    return { x: x + ((u * c - v * s) * size) / wide, y: y - (u * s + v * c) * size, z: 0 }
  })
  return { id, side, points, size, pinch, pinching: pinch > 0.8, open: 1, fingers: [true, true, gesture !== 'point', gesture !== 'point', gesture !== 'point'], gesture, palm: { x, y }, speed: { x: 0, y: 0 }, sure: 1, age: 1000 }
}

// These hands have no picture, so they are drawn as light themselves: one fine
// vein from the wrist into every fingertip, ready like a beam.
const KNUCKLE = [2, 5, 9, 13, 17], BEND = [3, 6, 10, 14, 18], TIP = [4, 8, 12, 16, 20]
export function veinsOf(hand, at) {
  const p = hand.points.map(at), some = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) })
  return TIP.map((tip, f) => {
    const a = some(p[0], p[KNUCKLE[f]], 0.18), b = p[tip]
    return { finger: f, a, b, ca: some(p[0], p[KNUCKLE[f]], 0.9), cb: some(p[KNUCKLE[f]], p[BEND[f]], 0.9), long: Math.hypot(b.x - a.x, b.y - a.y), size: Math.hypot(p[9].x - p[0].x, p[9].y - p[0].y), power: 1 }
  })
}

// Two hands of light under one's control. One pointer leads the first, the
// second mirrors it; two fingers on the glass lead one each.
export function makePuppets() {
  const at = [{ x: 0.27, y: 0.52 }, { x: 0.73, y: 0.52 }], want = at.map((p) => ({ ...p }))
  const press = [0, 0], held = [0, 0], down = new Map()
  let before = null, idle = true

  const lead = (i, x, y, alone) => {
    idle = false
    want[i] = { x, y }
    if (alone) want[1 - i] = { x: 1 - x, y: want[1 - i].y + (y - want[1 - i].y) }
  }
  return {
    move(id, x, y) {
      const i = down.get(id) ?? (x < 0.5 ? 0 : 1)
      lead(i, x, y, down.size < 2)
    },
    press(id, x, y) {
      const taken = [...down.values()]
      down.set(id, taken.length ? 1 - taken[0] : x < 0.5 ? 0 : 1)
      lead(down.get(id), x, y, down.size < 2)
      for (const i of down.size > 1 ? down.values() : [0, 1]) press[i] = 1
    },
    lift(id) { down.delete(id); press.fill(0); for (const i of down.values()) press[i] = 1 },
    /** The keys: both a little closer, apart, up or down. */
    nudge(dx, dy) { idle = false; const x = Math.min(0.49, Math.max(0.05, want[0].x + dx)), y = Math.min(0.92, Math.max(0.1, want[0].y + dy)); want[0] = { x, y }; want[1] = { x: 1 - x, y } },
    pinch(on) { press.fill(on ? 1 : 0) },
    /** wide: the shape of the stage the shares belong to. */
    look(now, wide, moving = true) {
      const dt = before === null ? 0 : Math.min(0.1, (now - before) / 1000)
      before = now
      const t = now / 1000
      // Untouched they drift; on an upright stage they start further out, so that there is a gap to fill.
      if (idle) { const go = moving ? 1 : 0, x = wide < 1 ? 0.17 + 0.05 * go * Math.sin(t * 0.7) : 0.27 + 0.07 * go * Math.sin(t * 0.7); want[0] = { x, y: 0.52 + 0.05 * go * Math.sin(t * 0.9) }; want[1] = { x: 1 - x, y: 0.52 + 0.05 * go * Math.sin(t * 0.9 + 1.3) } }
      const k = 1 - Math.exp(-dt / 0.055)
      return at.map((p, i) => {
        p.x = mix(p.x, want[i].x, k); p.y = mix(p.y, want[i].y, k)
        held[i] = mix(held[i], press[i], 1 - Math.exp(-dt / 0.05))
        const o = at[1 - i], left = p.x < o.x || (p.x === o.x && !i)
        // The fingers point at the other hand, a little upwards.
        const lean = Math.atan2(p.y - o.y, (o.x - p.x) * wide || (left ? 1e-3 : -1e-3))
        return makeHand({ id: i + 1, x: p.x, y: p.y, size: Math.min(0.2, 0.15 * wide), wide, side: left ? 'left' : 'right', turn: left ? -1 : 1, angle: lean - Math.PI / 2 + (left ? 0.25 : -0.25), pinch: held[i] })
      })
    },
  }
}
