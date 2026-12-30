// From a hand to a line: a drawn stroke gets even points, loses the tremble of
// the hand and catches the ends it nearly touches. No browser in here, the test
// (scripts/test-line-rider.mjs) draws its solutions through the same code.
//
// A stroke is { kind, pts: [[x, y], …] } in the units of the world.

const STEP = 12 // units between two saved points
const far = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)
const round = (v) => Math.round(v * 10) / 10

export const lengthOf = (pts) => { let n = 0; for (let i = 1; i < pts.length; i++) n += far(pts[i - 1], pts[i]); return n }

// The same line with a point every `step` units, both ends kept.
export function even(pts, step) {
  const total = lengthOf(pts), n = Math.max(1, Math.round(total / step)), gap = total / n
  const out = [pts[0]]
  let i = 1, done = 0
  for (let k = 1; k < n; k++) {
    const want = k * gap
    while (i < pts.length - 1 && done + far(pts[i - 1], pts[i]) < want) { done += far(pts[i - 1], pts[i]); i++ }
    const a = pts[i - 1], b = pts[i], t = (want - done) / (far(a, b) || 1)
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  out.push(pts[pts.length - 1])
  return out
}

function calm(pts, times) {
  let now = pts
  for (; times > 0; times--) now = now.map((p, i) => (i === 0 || i === now.length - 1 ? p : [(now[i - 1][0] + 2 * p[0] + now[i + 1][0]) / 4, (now[i - 1][1] + 2 * p[1] + now[i + 1][1]) / 4]))
  return now
}

// Bends one end of a line onto `to`; the bend fades out along the line.
function pull(pts, to, atStart) {
  const from = atStart ? pts[0] : pts[pts.length - 1], dx = to[0] - from[0], dy = to[1] - from[1]
  const list = atStart ? pts : [...pts].reverse()
  let along = 0
  const out = list.map((p, i) => {
    if (i) along += far(list[i - 1], p)
    const k = Math.max(0, 1 - along / 44), soft = k * k * (3 - 2 * k)
    return [p[0] + dx * soft, p[1] + dy * soft]
  })
  return atStart ? out : out.reverse()
}

const nearest = (p, ends, reach) => {
  let best = null, least = reach
  for (const e of ends) { const d = far(p, e); if (d < least) { least = d; best = e } }
  return best
}

// `ends`: the places a line may catch on, `reach`: from how far.
export function tidy(raw, ends = [], reach = 18) {
  const pts = raw.filter((p, i) => !i || far(p, raw[i - 1]) > 0.01)
  if (pts.length < 2 || lengthOf(pts) < 8) return null
  let line = calm(even(pts, 4), 5)
  const a = nearest(line[0], ends, reach), z = nearest(line[line.length - 1], ends.filter((e) => e !== a), reach)
  if (a) line = pull(line, a, true)
  if (z) line = pull(line, z, false)
  return even(line, STEP).map(([x, y]) => [round(x), round(y)])
}

// The line itself: a smooth curve through the saved points, a point every 4 units or so.
export function curve(pts, each = 3) {
  if (pts.length < 3) return even(pts, 5)
  const out = [pts[0]]
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]], b = pts[i], c = pts[i + 1]
    const d = pts[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]]
    for (let k = 1; k <= each; k++) {
      const t = k / each, t2 = t * t, t3 = t2 * t
      const mix = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3)
      out.push(k === each ? c : [mix(0), mix(1)])
    }
  }
  return out
}

const inRect = (p, [x, y, w, h]) => p[0] > x && p[0] < x + w && p[1] > y && p[1] < y + h
export function inside(p, poly) {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if ((ay > p[1]) !== (by > p[1]) && p[0] < ((bx - ax) * (p[1] - ay)) / (by - ay) + ax) odd = !odd
  }
  return odd
}

// The nearest point of an outline, `up` units outside of it.
function surface(p, poly, up) {
  let best = null, least = Infinity
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy)
    if (l < 0.02) continue
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l / l)), x = ax + dx * t, y = ay + dy * t, d = far(p, [x, y])
    if (d < least) { least = d; best = [x + (dy / l) * up, y - (dx / l) * up] }
  }
  return { at: best, away: least }
}

// What is left of a drawn line outside the places where none can be: `warm`
// rectangles melt it, `solids` are rock. Just under the surface it comes to lie on it.
export function cut(raw, warm = [], solids = []) {
  const parts = []
  let now = [], melted = false
  const stop = () => { if (now.length > 1) parts.push(now); now = [] }
  for (let p of even(raw, 3)) {
    if (warm.some((r) => inRect(p, r))) { melted = true; stop(); continue }
    const rock = solids.find((s) => inside(p, s))
    if (rock) {
      const { at, away } = surface(p, rock, 0.5)
      if (away > 14) { stop(); continue }
      p = at
    }
    now.push(p)
  }
  stop()
  return { parts, melted }
}

// Rubbing out: takes the piece within `r` of a point out of every stroke.
export function rub(strokes, [x, y], r) {
  let hit = false
  const out = strokes.flatMap((s) => {
    const line = curve(s.pts)
    if (!line.some((p) => far(p, [x, y]) < r)) return [s]
    hit = true
    const parts = []
    let now = []
    for (const p of line) { if (far(p, [x, y]) < r) { if (now.length > 1) parts.push(now); now = [] } else now.push(p) }
    if (now.length > 1) parts.push(now)
    return parts.filter((p) => lengthOf(p) > 10).map((p) => ({ ...s, pts: even(p, STEP).map(([a, b]) => [round(a), round(b)]) }))
  })
  return hit ? out : strokes
}

// Puts what the hand has drawn into the picture: melted where it is warm, caught
// at the ends, and no longer than the pencil lasts. `left`: units of line that are left.
export function lay(raw, { kind = 'snow', ends = [], reach = 18, warm = [], solids = [], left = Infinity } = {}) {
  const { parts, melted } = cut(raw, warm, solids)
  const out = []
  let rest = left, empty = false
  for (const part of parts) {
    let pts = tidy(part, [...ends, ...out.flatMap((s) => [s.pts[0], s.pts[s.pts.length - 1]])], reach)
    if (!pts) continue
    const long = lengthOf(curve(pts))
    if (long > rest) {
      empty = true
      if (rest < 12) break
      const line = curve(pts), kept = [line[0]]
      for (let i = 1, n = 0; i < line.length && (n += far(line[i - 1], line[i])) <= rest; i++) kept.push(line[i])
      if (kept.length < 2) break
      pts = even(kept, STEP).map(([x, y]) => [round(x), round(y)])
      rest = 0
    } else rest -= long
    out.push({ kind, pts })
  }
  return { strokes: out, melted, empty }
}

export const inkOf = (strokes, kind) => strokes.reduce((n, s) => n + ((s.kind || 'snow') === kind ? lengthOf(curve(s.pts)) : 0), 0)

// A hand that goes through a few given points: how the levels note their solutions.
export function through(pts) {
  if (pts.length < 3) return pts
  const out = [pts[0]]
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] ?? c
    const la = far(a, b) || 1, lb = far(b, c) || 1, lc = far(c, d) || 1
    for (let k = 1; k <= 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((n) => {
        const m0 = lb * ((b[n] - a[n]) / la + (c[n] - b[n]) / lb) / 2, m1 = lb * ((c[n] - b[n]) / lb + (d[n] - c[n]) / lc) / 2
        return (2 * t3 - 3 * t2 + 1) * b[n] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[n] + (t3 - t2) * m1
      }))
    }
  }
  return out
}
