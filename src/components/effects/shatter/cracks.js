// Where the glass breaks: cracks run from the point of impact to the edges and
// an uneven ring joins them, as in a real pane.
const rand = (a, b) => a + Math.random() * (b - a)
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])

export function centre(poly) {
  return poly.reduce((c, p) => [c[0] + p[0] / poly.length, c[1] + p[1] / poly.length], [0, 0])
}

const area = (poly) => Math.abs(poly.reduce((sum, p, i) => { const q = poly[(i + 1) % poly.length]; return sum + p[0] * q[1] - q[0] * p[1] }, 0) / 2)

/** The pieces of a pane of w by h, hit at [x, y]: as polygons. */
export function crackPane(w, h, hit) {
  const spokes = w < 700 ? 6 : 8
  const most = w < 700 ? 14 : 18
  const round = 2 * (w + h)
  const reach = Math.hypot(w, h)
  // A place on the edge, by the way along it from the top left corner.
  const onEdge = (way) => {
    const s = ((way % round) + round) % round
    if (s < w) return [s, 0]
    if (s < w + h) return [w, s - w]
    if (s < 2 * w + h) return [2 * w + h - s, h]
    return [0, round - s]
  }
  // No crack is quite straight: a kink on its way out.
  const kink = (p, q) => {
    const d = gap(p, q) || 1, off = rand(-0.05, 0.05) * d, m = mix(p, q, rand(0.35, 0.65))
    return [m[0] - ((q[1] - p[1]) / d) * off, m[1] + ((q[0] - p[0]) / d) * off]
  }

  const start = rand(0, round)
  const cracks = Array.from({ length: spokes }, (_, i) => {
    const way = start + ((i + rand(-0.26, 0.26)) * round) / spokes
    const end = onEdge(way)
    const d = gap(hit, end)
    const ring = mix(hit, end, Math.min(0.6, (reach * rand(0.13, 0.22)) / d))
    return { way, end, ring, kink: kink(ring, end) }
  })

  const corners = [0, w, w + h, 2 * w + h].flatMap((c) => [c, c + round, c + 2 * round])
  const between = (a, b) => corners.filter((c) => c > a.way && c < b.way).sort((x, y) => x - y).map(onEdge)
  const near = ([a, b]) => [a.ring, a.kink, b.kink, b.ring]
  const far = ([a, b]) => [a.kink, a.end, ...between(a, b), b.end, b.kink]
  const outer = ([a, b]) => [a.ring, a.kink, a.end, ...between(a, b), b.end, b.kink, b.ring]

  const pairs = cracks.map((a, i) => { const b = cracks[(i + 1) % spokes]; return [a, i === spokes - 1 ? { ...b, way: b.way + round } : b] })
  const done = pairs.map(([a, b]) => [hit, a.ring, b.ring])

  // The largest pieces break once more: long ones across, wide ones from the ring to the edge.
  while (pairs.length + done.length < most) {
    const i = pairs.reduce((big, p, n) => (area(outer(p)) > area(outer(pairs[big])) ? n : big), 0)
    const [a, b] = pairs[i]
    if (gap(a.ring, a.end) + gap(b.ring, b.end) > 2.2 * gap(a.end, b.end)) {
      done.push(near(pairs[i]), far(pairs[i]))
      pairs.splice(i, 1)
      continue
    }
    const way = a.way + (b.way - a.way) * rand(0.4, 0.6)
    const ring = mix(a.ring, b.ring, rand(0.35, 0.65)), end = onEdge(way)
    const m = { way, ring, end, kink: kink(ring, end) }
    pairs.splice(i, 1, [a, m], [m, b])
  }
  return [...done, ...pairs.map(outer)]
}

const inside = ([x, y], poly) => poly.reduce((is, p, i) => {
  const q = poly[(i + 1) % poly.length]
  return (p[1] > y) !== (q[1] > y) && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !is : is
}, false)

// Does the line from p to q meet the box? (Cut the line down to the box, side by side.)
function crosses(p, q, b) {
  let t0 = 0, t1 = 1
  for (const [d, lo, hi] of [[q[0] - p[0], b.l - p[0], b.r - p[0]], [q[1] - p[1], b.t - p[1], b.b - p[1]]]) {
    if (d === 0) { if (lo > 0 || hi < 0) return false; continue }
    t0 = Math.max(t0, Math.min(lo / d, hi / d)); t1 = Math.min(t1, Math.max(lo / d, hi / d))
    if (t0 > t1) return false
  }
  return true
}

/** Does a box { l, t, r, b } lie on this piece, if only partly? */
export const touches = (box, poly) =>
  poly.some((p, i) => crosses(p, poly[(i + 1) % poly.length], box)) || inside([box.l, box.t], poly)
