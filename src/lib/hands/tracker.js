// Turns what the model finds in single pictures into hands that last: the same
// hand keeps its id, a short gap is bridged, and the points stop trembling.
import { PINCH_OFF, PINCH_ON, gestureOf, pinchOf, sizeOf, straightness } from './reading.js'

const SHOWN = 160      // ms a hand that is not found is still shown where it was
const KEPT = 700       // ms its id waits for it
const SURE = 2         // pictures a new hand has to be found in; a mistake lasts one
const weight = (sure) => (sure > 0.8 ? 1 : 0.5)      // a doubtful find counts half
const PALM = [0, 5, 9, 13, 17]

const palmOf = (p) => ({ x: PALM.reduce((s, i) => s + p[i].x, 0) / 5, y: PALM.reduce((s, i) => s + p[i].y, 0) / 5 })

const apart = (a, b, wide) => Math.hypot((a.palm.x - b.palm.x) * wide, a.palm.y - b.palm.y)

// Do nearly all of these points lie where that hand is?
function inside(points, { points: q, size }, wide) {
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), my = size * 0.15, mx = my / wide
  const x0 = Math.min(...xs) - mx, x1 = Math.max(...xs) + mx, y0 = Math.min(...ys) - my, y1 = Math.max(...ys) + my
  return points.filter((p) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1).length >= 18
}

// Two finds of different size on one hand. The small one is wrong, unless the large
// one is a doubtful copy that reaches down the arm.
const within = (a, b, wide) => apart(a, b, wide) < 0.5 * b.size || inside(a.points, b, wide)
const spread = (large, small) => large.side === small.side && small.sure > large.sure + 0.1

// One Euro filter (Casiez, Roussel, Vogel 2012): slow points are smoothed hard,
// fast ones hardly at all. Lengths are counted in hand sizes.
const STILL = 1, QUICK = 8, OF_SPEED = 4
const share = (hz, dt) => { const r = 2 * Math.PI * hz * dt; return r / (r + 1) }

function smooth(was, now, dt, size, wide) {
  const kv = share(OF_SPEED, dt)
  return now.map((q, i) => {
    const p = was[i]
    const vx = p.vx + kv * (((q.x - p.rx) * wide) / size / dt - p.vx)
    const vy = p.vy + kv * ((q.y - p.ry) / size / dt - p.vy)
    const k = share(STILL + QUICK * Math.hypot(vx, vy), dt)
    return { x: p.x + k * (q.x - p.x), y: p.y + k * (q.y - p.y), z: p.z + k * (q.z - p.z), rx: q.x, ry: q.y, vx, vy }
  })
}
const fresh = (now) => now.map((q) => ({ x: q.x, y: q.y, z: q.z, rx: q.x, ry: q.y, vx: 0, vy: 0 }))

// Which of the known hands is which of the found ones: the cheapest way to pair
// them all, at most 4 with 4.
function pairUp(cost) {
  let best = { sum: Infinity, pairs: [] }
  const go = (i, sum, pairs, used) => {
    if (sum >= best.sum) return
    if (i === cost.length) { best = { sum, pairs }; return }
    cost[i].forEach((c, j) => { if (c < Infinity && !used.has(j)) go(i + 1, sum + c, [...pairs, [i, j]], new Set(used).add(j)) })
    go(i + 1, sum + 20, pairs, used)      // or this one is not in the picture
  }
  go(0, 0, [], new Set())
  return best.pairs
}

/** track(found, t, wide) → hands. found: [{ side, sure, points }], t in ms. */
export function makeTracker() {
  let known = [], next = 1

  return function track(found, t, wide) {
    known = known.filter((h) => t - h.seen <= KEPT)
    const news = found.map((f) => ({ ...f, palm: palmOf(f.points), size: sizeOf(f.points, wide) || 1e-3 }))
      // The model now and then finds one hand twice, also in turns: the hand in one
      // picture, only the wrong one in the next.
      .filter((a, i, all) => !all.some((b, j) => i !== j && (a.size < b.size * 0.8 ? within(a, b, wide) && !spread(b, a)
        : b.size < a.size * 0.8 ? within(b, a, wide) && spread(a, b)
          : apart(a, b, wide) < 0.3 * b.size && (b.sure > a.sure || (b.sure === a.sure && j < i)))))
      .filter((a) => !known.some((h) => h.times >= SURE && t - h.seen < 100 && (a.side === 'left') !== h.lean > 0 && a.size < h.last * 0.8 && apart(a, h, wide) < 0.5 * h.last))

    const cost = known.map((h) => {
      const dt = Math.min(0.2, (t - h.seen) / 1000)
      const px = h.palm.x + (h.speed.x * h.size * dt) / wide, py = h.palm.y + h.speed.y * h.size * dt
      return news.map((n) => {
        const size = Math.max(h.size, n.size)
        const d = Math.min(Math.hypot((n.palm.x - px) * wide, n.palm.y - py), Math.hypot((n.palm.x - h.palm.x) * wide, n.palm.y - h.palm.y)) / size
        const other = (n.side === 'left' ? 1 : -1) * n.sure * h.lean < 0 ? 1.6 * Math.min(1, Math.abs(h.lean)) * n.sure : 0
        return d > 2.5 + dt * 25 ? Infinity : d + other
      })
    })
    const pairs = pairUp(cost), taken = new Set(pairs.map(([, j]) => j))

    for (const [i, j] of pairs) {
      const h = known[i], n = news[j], dt = Math.max(0.004, (t - h.seen) / 1000)
      const was = h.palm
      h.lean += 0.25 * ((n.side === 'left' ? n.sure : -n.sure) - h.lean)
      h.at = t - h.seen > SHOWN ? fresh(n.points) : smooth(h.at, n.points, dt, n.size, wide)
      h.palm = palmOf(h.at); h.size += share(4, dt) * (n.size - h.size)
      const ks = share(5, dt)
      h.speed = {
        x: h.speed.x + ks * (((h.palm.x - was.x) * wide) / h.size / dt - h.speed.x),
        y: h.speed.y + ks * ((h.palm.y - was.y) / h.size / dt - h.speed.y),
      }
      h.sure = n.sure; h.last = n.size; h.seen = t; h.times += weight(n.sure)
    }
    news.forEach((n, j) => {
      if (taken.has(j)) return
      known.push({ id: next++, since: t, seen: t, times: weight(n.sure), at: fresh(n.points), palm: n.palm, size: n.size, last: n.size, sure: n.sure, speed: { x: 0, y: 0 }, lean: n.side === 'left' ? n.sure : -n.sure, out: [], pinching: false })
    })

    return known.filter((h) => h.times >= SURE && t - h.seen <= SHOWN).map((h) => {
      const points = h.at.map(({ x, y, z }) => ({ x, y, z }))
      const pinch = pinchOf(points, wide), straight = straightness(points, wide)
      h.pinching = pinch > (h.pinching ? PINCH_OFF : PINCH_ON)
      h.out = straight.map((s, i) => s > (h.out[i] ? 0.35 : 0.55))
      return {
        id: h.id, side: h.lean > 0 ? 'left' : 'right', points, palm: h.palm, size: h.size,
        pinch, pinching: h.pinching, open: (straight[1] + straight[2] + straight[3] + straight[4]) / 4,
        fingers: h.out, gesture: gestureOf(h.out), speed: h.speed,
        sure: h.sure * (1 - (t - h.seen) / (2 * SHOWN)), age: t - h.since,
      }
    }).sort((a, b) => a.id - b.id)
  }
}
