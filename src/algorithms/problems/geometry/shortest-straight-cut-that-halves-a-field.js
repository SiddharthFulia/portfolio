const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const one = (v) => Math.round(v * 10) / 10 + 0
const two = (v) => Math.round(v * 100) / 100 + 0
const name = (p) => `(${p.map(one).join(', ')})`.replaceAll('-', '−')
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
const less = (a, b) => [a[0] - b[0], a[1] - b[1]]
const long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
// The field against the clock, and for each corner where the cut from there ends: side and place
function ends(corners) {
  const n = corners.length, twice = corners.reduce((s, p, i) => s + cross(p, corners[(i + 1) % n]), 0), field = twice < 0 ? [...corners].reverse() : corners, out = []
  for (let i = 0; i <= n; i++) {
    const p = field[i % n]
    let j = i + 1, area = 0, more
    for (; ; j++) { more = cross(less(field[j % n], p), less(field[(j + 1) % n], p)); if (2 * (area + more) >= Math.abs(twice)) break; area += more }
    const a = field[j % n], b = field[(j + 1) % n], k = (Math.abs(twice) / 2 - area) / more
    out.push({ side: j, at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] })
  }
  return { field, half: Math.abs(twice) / 4, out }
}
// All pairs of sides with their first and their last cut, and the shortest cut between the two
function pairs(corners) {
  const { field, out } = ends(corners), n = field.length, list = []
  for (let i = 0; i <= out[0].side; i++) {
    let p = field[i], q = out[i].at
    for (let j = out[i].side; j <= out[i + 1].side; j++) {
      const inside = j < out[i + 1].side, r = inside ? out[(j + 1) % n].at : field[(i + 1) % n], s = inside ? field[(j + 1) % n] : out[i + 1].at
      const at = (t) => { const P = [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t], top = cross(less(P, p), less(q, p)), m = top === 0 ? 0 : top / cross(less(q, P), less(s, q)); return [P, [q[0] + (s[0] - q[0]) * m, q[1] + (s[1] - q[1]) * m]] }
      let low = 0, high = 1
      for (let k = 0; k < 60; k++) { const a = low + (high - low) / 3, b = high - (high - low) / 3; if (long(...at(a)) < long(...at(b))) high = b; else low = a }
      const mid = at(low), all = [[p, q], [r, s], mid], best = all.reduce((a, b) => (long(...b) < long(...a) - 1e-9 ? b : a))
      if (long(p, r) + long(q, s) > 1e-9) list.push({ i, j, best, between: best === mid, size: long(...best) })
      p = r; q = s
    }
  }
  return list
}
// The field, some cuts as [from, to, tone], and the part on the right of one of them in colour
function plan(corners, cuts = [], { part, sides = [] } = {}) {
  const { field } = ends(corners), n = field.length, points = [...field], lines = range(0, n).map((i) => [i, (i + 1) % n, sides.includes(i) ? 'pair' : 'kept']), tone = { kept: range(0, n) }
  const put = (p) => { const q = p.map(one), k = points.findIndex((v) => long(v, q) < 0.05); return k < 0 ? points.push(q) - 1 : k }
  for (const [p, q, look] of cuts) { const a = put(p), b = put(q); lines.push([a, b, look]); tone[look] = [...new Set([...(tone[look] ?? []), a, b])]; tone.kept = tone.kept.filter((v) => v !== a && v !== b) }
  if (!part) return { points, lines, tone }
  const [i, j, p, q] = part, of = [put(p), ...range(i + 1, j + 1).map((k) => k % n), put(q)].filter((v, k, all) => all.indexOf(v) === k)
  return { points, lines, tone, shape: { of, tone: 'good' } }
}
const scale = (corners, list, now) => { const top = Math.ceil(Math.max(...ends(corners).out.map((e, i) => long(ends(corners).field[i % corners.length], e.at)))) + 1, points = [...new Set(list.map(two))], best = Math.min(...points); return { from: 0, to: top, points, at: points.length ? { best } : {}, tone: { good: points.length ? [best] : [], now: now === undefined || two(now) === best ? [] : [two(now)] } } }
const FIELD = { type: 'plane', label: 'the field' }
const LENGTHS = { type: 'line', label: 'lengths of the cuts' }
// Both ways show the same: first the cut from each corner, then pair after pair of sides
function* cutting(corners, marks) {
  const { field, half, out } = ends(corners), n = field.length, list = pairs(corners), seen = []
  yield { at: marks.begin, say: `The whole field has an area of ${one(2 * half)}. So each sister gets ${one(half)}.`, vars: {}, field: plan(corners), sizes: scale(corners, []) }
  for (let i = 0; i < n; i++) {
    const size = long(field[i], out[i].at)
    seen.push(size)
    yield { at: marks.corner, say: `From the corner ${name(field[i])}, half of the area is cut off at ${name(out[i].at)}. This cut is ${two(size)} long.`, vars: { i }, field: plan(corners, [[field[i], out[i].at, 'now']], { part: [i, out[i].side, field[i], out[i].at] }), sizes: scale(corners, seen, size) }
  }
  for (const { i, j, best, between, size } of list) {
    seen.push(size)
    yield { at: between ? marks.between : marks.border, say: `One end is on the side from ${name(field[i])}, the other on the side from ${name(field[j % n])}. ${between ? `In between, the cut gets shorter than at both borders: ${two(size)}.` : `Here the shortest one still goes through a corner: ${two(size)}.`}`, vars: { i, j }, field: plan(corners, [[...best, 'now']], { sides: [i, j % n] }), sizes: scale(corners, seen, size) }
  }
  const win = list.reduce((a, b) => (b.size < a.size - 1e-9 ? b : a))
  yield { at: 'done', say: `After half a turn the two ends have changed places, and nothing new comes. The shortest cut is ${two(win.size)} long.`, vars: {}, field: plan(corners, [[...win.best, 'good']], { part: [win.i, win.j, ...win.best] }), sizes: scale(corners, seen) }
  return win.size
}

// Against the clock: n corners on whole numbers, as round as they allow
function roundField(n, far) {
  const s = Math.ceil(Math.sqrt(n / 1.8)) + 2, steps = [], common = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
  for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) if ((y > 0 || x > 0) && common(x, y) === 1) steps.push([x, y])
  const half = steps.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[0] - b[0]).slice(0, Math.ceil(n / 2)), all = [...half, ...half.map(([x, y]) => [-x, -y])].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  let x = 0, y = 0
  const way = all.map(([u, v]) => [(x += u), (y += v)]), low = [0, 1].map((k) => way.reduce((m, p) => Math.min(m, p[k]), 1e9)), high = [0, 1].map((k) => way.reduce((m, p) => Math.max(m, p[k]), -1e9)), grow = [0, 1].map((k) => Math.max(1, Math.floor((2 * far) / (high[k] - low[k]))))
  return way.map((p) => p.map((v, k) => (v - low[k]) * grow[k] - Math.floor(((high[k] - low[k]) * grow[k]) / 2))).slice(0, Math.max(3, n))
}
function hull(points) {
  const order = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && cross(less(o.at(-1), o.at(-2)), less(p, o.at(-2))) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return [...half(order), ...half(order.reverse())]
}
const turned = (r, field) => { const k = r.int(0, field.length - 1), out = [...field.slice(k), ...field.slice(0, k)]; return r.chance(0.5) ? out.reverse() : out }

export default {
  rank: 30033,
  title: 'Shortest straight cut that halves a field',
  known: ['rotating calipers'],
  also: ['shortest area bisector of a convex polygon', 'shortest halving chord', 'area bisecting chord', 'fence that halves a field'],
  level: 'very hard',
  sections: ['two-pointers', 'binary-search'],
  parts: { geometry: 'turning-and-sweeping' },
  tags: ['geometry', 'two pointers', 'ternary search', 'maths'],
  topics: [],
  about: 'Two sisters share a field without dents. Find the shortest straight hedge that gives each of them half of the area.',

  task: [
    'Two sisters inherit a field. It has no dents, and its corners `[x, y]` are given in `corners`, in order around the field, in either direction. A corner may also lie flat on a side.',
    'They want to plant one straight hedge across the field, so that both get exactly the same area. Return the length of the shortest hedge that does this.',
    'An answer counts as right if it is off by at most 0.000001, or by at most one millionth of itself if it is larger than 1.',
  ],
  call: {
    name: 'shortestHedge',
    takes: { corners: { type: 'int[][]', label: 'Corners of the field', min: -10000000, max: 10000000, least: 3, upTo: 100000, wide: 2, most: 7 } },
    gives: 'double',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Every corner needs exactly two numbers, x and y.'
      const n = corners.length
      let left = false, right = false, swings = 0, last = 0, start = 0
      for (let i = 0; i < n; i++) {
        const a = corners[i], b = corners[(i + 1) % n], c = corners[(i + 2) % n], p = less(b, a), q = less(c, b), t = cross(p, q), way = Math.sign(p[0])
        if (t > 0) left = true; else if (t < 0) right = true
        else if (p[0] * q[0] + p[1] * q[1] <= 0) return 'The corners have to be different and go once around the field.'
        if (way) { if (last && way !== last) swings++; last = way; start ||= way }
      }
      if (left && right) return 'The field must not have a dent.'
      if (!left && !right) return 'The corners must not all lie on one line.'
      if (swings + (last !== start) > 2) return 'The corners must go around the field only once.'
    },
  },
  examples: [
    { in: { corners: [[0, 5], [2, 2], [6, 0], [14, 9], [6, 8]] }, out: 6.156315215, why: 'The hedge goes from about (8, 2.2) to (4.2, 7.1), and 30 lies on each side. A hedge straight up needs 7.75, and one that begins at a corner at least 7.45.' },
    { in: { corners: [[0, 0], [12, 0], [12, 5]] }, out: 3.464101615, why: 'The hedge cuts off the sharp corner (0, 0). Both of its ends are 8.83 away from there. The sister at the sharp corner gets 15, the other one too.' },
    { in: { corners: [[-3, 2], [3, 2], [9, 2], [9, -1], [-3, -1]] }, out: 3, why: 'In a long field the hedge goes straight across, from (3, 2) to (3, -1). The corners are given with the clock, and (3, 2) lies flat on a side.' },
  ],
  limits: [
    { is: '3 to 100,000 corners', so: 'Walking half round the field from every corner takes 5 billion steps.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'Twice the area has up to 15 digits. That does not fit into 32 bits, but a decimal number of 64 bits holds it exactly.' },
    { is: 'Two sides can lie side by side', so: 'Then the lines on which they lie never meet, and whoever computes their meeting point divides by 0.' },
  ],
  hints: [
    'Choose a direction. How many straight cuts in this direction halve the area? So turn the direction a little: where do the two ends of the cut go?',
    'Both ends walk round the field in the same direction, like the two ends of a clock hand. So find the other end for each corner, and take the next corner from there on instead of starting over.',
    'Between two such cuts, both ends stay on the same two sides. Cut off half of the area there: of all cuts between two straight lines, which one is the shortest? It leans against both lines in the same way.',
  ],
  asks: {
    views: { field: FIELD },
    *steps({ corners }) {
      const list = pairs(corners), win = list.reduce((a, b) => (b.size < a.size ? b : a)), { field, out } = ends(corners)
      yield { say: 'A field with an area of 60. One straight hedge has to leave 30 on each side.', field: plan(corners) }
      yield { say: `From a corner there is exactly one hedge that does it. This one is ${two(long(field[2], out[2].at))} long.`, field: plan(corners, [[field[2], out[2].at, 'now']], { part: [2, out[2].side, field[2], out[2].at] }) }
      yield { say: `The shortest one goes through no corner. It is only ${two(win.size)} long.`, field: plan(corners, [[...win.best, 'good']], { part: [win.i, win.j, ...win.best] }) }
    },
  },
  hidden: [
    { name: 'A leaning field', in: { corners: [[0, 0], [9, 2], [12, 8], [3, 6]] }, breaks: 'Dividing by the turn between the two sides. Here they lie side by side in pairs, and their lines never meet.', catches: ['Only cuts straight across or straight up', 'Only cuts through a corner', 'Tries every whole degree'] },
    { name: 'Narrow on the left, wide on the right', in: { corners: [[0, 3], [14, 0], [14, 9], [0, 4]] }, breaks: 'Giving both sisters the same length of edge. On the wide side the same area needs less of it.', catches: ['Halves the way round, not the area', 'Takes the shortest cut through the centre of gravity'] },
    { name: 'Two lowest places', in: { corners: [[0, 0], [6, 0], [13, 5], [3, 11]] }, breaks: 'Stopping as soon as the length rises again. On half a turn it can fall and rise several times.', catches: ['Stops where the length rises again'] },
    { name: 'The best one comes last', in: { corners: [[0, 6], [4, 5], [5, 5], [7, 14]] }, breaks: 'Ending the turn too early. It is complete only when the near end has reached the place where the far end began, and that is in the middle of a side.', catches: ['Stops where the length rises again'] },
    { name: 'Both ends at a corner at once', in: { corners: [[0, 0], [6, 0], [9, 5], [6, 10], [0, 10], [-3, 5]] }, breaks: 'Two corners that lie opposite each other. The hedge from the one ends exactly at the other, so both ends change their side in the same moment.' },
    { name: 'A needle', in: { corners: [[-10000000, -10000000], [10000000, 9999940], [10000000, 10000000]] }, breaks: 'Two sides with almost the same direction. The field is 28 million long, and the hedge only 30.', catches: ['Only cuts straight across or straight up', 'Halves the way round, not the area', 'Takes the shortest cut through the centre of gravity'] },
    { name: 'The largest square', in: { corners: [[-10000000, -10000000], [10000000, -10000000], [10000000, 10000000], [-10000000, 10000000]] }, breaks: 'Areas in 32 bits. Twice the area is 800,000,000,000,000 here.' },
    { name: 'Twenty-one valleys', in: { corners: [[9950008, 998667], [9212803, 3888991], [7658723, 6429927], [5422221, 8402352], [2703254, 9627690], [-253528, 9996786], [-3188470, 9478062], [-5841291, 8116607], [-7974305, 6034108], [-9398328, 3416348], [-9987785, 494113], [-9689729, -2471668], [-8530868, -5217691], [-6614548, -7499850], [-4108856, -9116869], [-1240654, -9922740], [1739781, -9847495], [4566641, -8896392], [6984709, -7156384], [8783840, -4779555], [9802295, -1978640]] }, breaks: 'Turning in coarse steps and then searching finely round the best one. The length falls and rises 21 times, and the lowest valley does not look lowest from afar.', catches: ['Only cuts through a corner', 'Tries every whole degree'] },
    { name: 'Three hundred corners', size: 300, make: (r, n) => ({ corners: turned(r, roundField(Math.max(3, n), 1000)) }), breaks: 'Many short sides. The best hedge lies between some two of them, and no corner is exactly there.', catches: ['Only cuts through a corner', 'Tries every whole degree'] },
    { name: 'Largest size, almost round', size: 100000, make: 'worst', breaks: 'Walking half round from each corner. That makes 5 billion steps.', catches: ['walk-from-each-corner'] },
    { name: 'Largest size, flat corners only', size: 100000, make: (r, n) => { const m = Math.max(1, Math.floor((n - 2) / 2)), step = Math.floor(20000000 / m), low = range(0, m + 1).map((i) => [i * step - 10000000, -7]), high = range(0, n - m - 1).map((i) => [(n - m - 2 - i) * step - 10000000, 6]); return { corners: turned(r, [...low, ...high.slice(Math.max(0, high.length - m - 1))]) } }, want: () => 13, breaks: 'A long field with thousands of corners flat on its two long sides. Every upright hedge is equally good there, and none of the sides turns at all.', catches: ['walk-from-each-corner'] },
    { name: 'Largest size, leaning', size: 100000, make: (r, n) => ({ corners: turned(r, roundField(Math.max(3, n), 2500000).map(([x, y]) => [x + 3 * y, y])) }), breaks: 'A long field that lies askew. No hedge straight up or straight across is near the best one.', catches: ['walk-from-each-corner', 'Only cuts straight across or straight up'] },
    { name: 'Largest size, half of a round field', size: 100000, make: (r, n) => ({ corners: turned(r, roundField(Math.max(6, 2 * n), 10000000).slice(0, Math.max(3, n))) }), breaks: 'One side that is longer than all others together. While one end crawls along it, the other one passes thousands of corners.', catches: ['walk-from-each-corner'] },
  ],
  random(r, n) {
    if (n) return { corners: turned(r, roundField(Math.max(3, Math.min(100000, n)), 10000000)) }
    const wide = r.pick([5, 12, 40]), high = r.pick([5, 12])
    for (;;) {
      const out = hull(range(0, r.int(3, 7)).map(() => [r.int(0, wide), r.int(0, high)]))
      if (out.length < 3) continue
      if (out.length < 7 && r.chance(0.3)) { const k = r.int(0, out.length - 1), a = out[k], b = out[(k + 1) % out.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (Number.isInteger(x) && Number.isInteger(y)) out.splice(k + 1, 0, [x, y]) }
      return { corners: turned(r, out) }
    }
  },
  worst: (n) => ({ corners: roundField(Math.max(3, n), 10000000) }),

  approaches: [
    {
      id: 'walk-from-each-corner',
      name: 'Walk half round from each corner',
      time: 'O(n² + n · log V)', space: 'O(n)', growth: false,
      cost: 'V is the length of a side divided by the exactness you want. From each corner the walk passes about half of the others. For 100,000 corners that makes 5 billion steps. The search between the cuts is cheap beside that.',
      idea: [
        'Plant the hedge at a corner first. Then only one end is open. Walk from corner to corner, and add up the triangles you cut off, until half of the area is reached. On the side where that happens, the hedge ends.',
        'Now turn the hedge slowly. Its two ends run round the field in the same direction, and always half of the area is cut off. They come to a new side only at a corner, and those cuts are known. After half a turn the two ends have changed places, so all cuts have been there once.',
        'So look at each pair of sides, from one cut at a corner to the next. In between, the length first falls and then rises, or it does only one of the two. So compare two places in the stretch, and throw away the third that cannot hold the shortest cut, 60 times.',
      ],
      right: 'For each direction exactly one cut halves the area, so the turning hedge meets all of them. Between two straight lines, all halving cuts together have a length whose square looks like p² + c / p², or like a plain square if the lines lie side by side. Such a curve has only one lowest place, so the search by thirds finds it.',
      use: 'For fields with some thousand corners. The search by thirds needs no formula, so it also works if something else than the length should be smallest.',
      views: { field: FIELD, sizes: LENGTHS },
      *steps({ corners }) { return yield* cutting(corners, { begin: 'area', corner: 'end', between: ['place', 'third', 'ends'], border: ['place', 'third', 'ends'] }) },
      code: {
        python: `
from math import hypot

def shortest_hedge(corners):
    n = len(corners)
    twice = sum(a * d - b * c for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]))  #@ area
    if twice < 0:                                        # go against the clock
        corners, twice = corners[::-1], -twice
    side, end = [], []                                   # the cut from each corner
    for i in range(n):
        x, y = corners[i]
        area, j = 0, i + 1
        while True:
            (a, b), (c, d) = corners[j % n], corners[(j + 1) % n]
            more = (a - x) * (d - y) - (b - y) * (c - x)
            if 2 * (area + more) >= twice:
                break
            area += more
            j += 1
        k = (twice / 2 - area) / more                    #@ end
        side.append(j)                                   #@ end
        end.append((a + (c - a) * k, b + (d - b) * k))   #@ end

    def length(ux, uy, vx, vy, dx, dy, t):               # one end moves by u * t, the other by v * k
        x, y = dx - ux * t, dy - uy * t                                                  #@ place
        gone = (ux * dy - uy * dx) * t                                                   #@ place
        k = gone / (x * vy - y * vx) if gone else 0                                      #@ place
        return hypot(x + vx * k, y + vy * k)                                             #@ place

    best = float("inf")
    for i in range(side[0] + 1):
        p, q = corners[i], end[i]
        for j in range(side[i], side[i + 1] + 1):        # from the cut p, q to the cut r, s
            if j < side[i + 1]:
                r, s = end[(j + 1) % n], corners[(j + 1) % n]
            else:
                r, s = corners[(i + 1) % n], end[i + 1]
            cut = (r[0] - p[0], r[1] - p[1], s[0] - q[0], s[1] - q[1],
                   q[0] - p[0], q[1] - p[1])
            low, high = 0.0, 1.0
            for _ in range(60):
                a, b = (2 * low + high) / 3, (low + 2 * high) / 3                        #@ third
                if length(*cut, a) < length(*cut, b):                                    #@ third
                    high = b
                else:
                    low = a
            best = min(best, length(*cut, 0), length(*cut, low), length(*cut, 1))    #@ ends
            p, q = r, s
    return best                                          #@ done
`,
        js: `
function shortestHedge(corners) {
  const n = corners.length;
  let twice = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = corners[i], [c, d] = corners[(i + 1) % n];
    twice += a * d - b * c;                              //@ area
  }
  if (twice < 0) corners = [...corners].reverse();       // go against the clock
  twice = Math.abs(twice);
  const side = [], end = [];                             // the cut from each corner
  for (let i = 0; i < n; i++) {
    const [x, y] = corners[i];
    for (let j = i + 1, area = 0; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n];
      const more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;             //@ end
        side.push(j);                                    //@ end
        end.push([a + (c - a) * k, b + (d - b) * k]);    //@ end
        break;
      }
      area += more;
    }
  }

  const less = (a, b) => [a[0] - b[0], a[1] - b[1]];
  function length(u, v, d, t) {                          // one end moves by u * t, the other by v * k
    const x = d[0] - u[0] * t, y = d[1] - u[1] * t;      //@ place
    const gone = (u[0] * d[1] - u[1] * d[0]) * t;        //@ place
    const k = gone ? gone / (x * v[1] - y * v[0]) : 0;   //@ place
    return Math.hypot(x + v[0] * k, y + v[1] * k);       //@ place
  }

  let best = Infinity;
  for (let i = 0; i <= side[0]; i++) {
    let p = corners[i], q = end[i];
    for (let j = side[i]; j <= side[i + 1]; j++) {       // from the cut p, q to the cut r, s
      const inside = j < side[i + 1];
      const r = inside ? end[(j + 1) % n] : corners[(i + 1) % n];
      const s = inside ? corners[(j + 1) % n] : end[i + 1];
      const u = less(r, p), v = less(s, q), d = less(q, p);
      let low = 0, high = 1;
      for (let round = 0; round < 60; round++) {
        const a = (2 * low + high) / 3, b = (low + 2 * high) / 3;                      //@ third
        if (length(u, v, d, a) < length(u, v, d, b)) high = b;                         //@ third
        else low = a;
      }
      best = Math.min(best, length(u, v, d, 0), length(u, v, d, low), length(u, v, d, 1));     //@ ends
      p = r;
      q = s;
    }
  }
  return best;                                           //@ done
}
`,
        java: `
class Solution {
  static double[] less(double[] a, double[] b) {
    return new double[] {a[0] - b[0], a[1] - b[1]};
  }

  // One end moves by u * t, the other by v * k.
  static double length(double[] u, double[] v, double[] d, double t) {
    double x = d[0] - u[0] * t, y = d[1] - u[1] * t;     //@ place
    double gone = (u[0] * d[1] - u[1] * d[0]) * t;       //@ place
    double k = gone == 0 ? 0 : gone / (x * v[1] - y * v[0]);                           //@ place
    return Math.hypot(x + v[0] * k, y + v[1] * k);       //@ place
  }

  static double shortestHedge(int[][] corners) {
    int n = corners.length;
    double twice = 0;
    for (int i = 0; i < n; i++) {
      int[] p = corners[i], q = corners[(i + 1) % n];
      twice += (double) p[0] * q[1] - (double) p[1] * q[0];                            //@ area
    }
    double[][] field = new double[n][];
    for (int i = 0; i < n; i++) {                        // go against the clock
      int[] p = corners[twice > 0 ? i : n - 1 - i];
      field[i] = new double[] {p[0], p[1]};
    }
    twice = Math.abs(twice);
    int[] side = new int[n];                         // the cut from each corner
    double[][] end = new double[n][];
    for (int i = 0; i < n; i++) {
      double x = field[i][0], y = field[i][1], area = 0;
      for (int j = i + 1; ; j++) {
        double[] a = field[j % n], b = field[(j + 1) % n];
        double more = (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
        if (2 * (area + more) >= twice) {
          double k = (twice / 2 - area) / more;          //@ end
          side[i] = j;                                   //@ end
          end[i] = new double[] {a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k};           //@ end
          break;
        }
        area += more;
      }
    }

    double best = Double.MAX_VALUE;
    for (int i = 0; i <= side[0]; i++) {
      double[] p = field[i], q = end[i];
      for (int j = side[i]; j <= side[i + 1]; j++) {     // from the cut p, q to the cut r, s
        boolean inside = j < side[i + 1];
        double[] r = inside ? end[(j + 1) % n] : field[(i + 1) % n];
        double[] s = inside ? field[(j + 1) % n] : end[i + 1];
        double[] u = less(r, p), v = less(s, q), d = less(q, p);
        double low = 0, high = 1;
        for (int round = 0; round < 60; round++) {
          double a = (2 * low + high) / 3, b = (low + 2 * high) / 3;                   //@ third
          if (length(u, v, d, a) < length(u, v, d, b)) high = b;                       //@ third
          else low = a;
        }
        for (double t : new double[] {0, low, 1}) best = Math.min(best, length(u, v, d, t));    //@ ends
        p = r;
        q = s;
      }
    }
    return best;                                         //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Point { double x, y; };
Point operator-(Point a, Point b) { return {a.x - b.x, a.y - b.y}; }
double cross(Point a, Point b) { return a.x * b.y - a.y * b.x; }

// One end moves by u * t, the other by v * k.
double length(Point u, Point v, Point d, double t) {
  Point rest = {d.x - u.x * t, d.y - u.y * t};           //@ place
  double gone = cross(u, d) * t;                         //@ place
  double k = gone == 0 ? 0 : gone / cross(rest, v);      //@ place
  return hypot(rest.x + v.x * k, rest.y + v.y * k);      //@ place
}

double shortestHedge(const vector<vector<int>>& corners) {
  int n = corners.size();
  double twice = 0;
  vector<Point> field;
  for (int i = 0; i < n; i++) {
    auto &p = corners[i], &q = corners[(i + 1) % n];
    twice += (double)p[0] * q[1] - (double)p[1] * q[0];  //@ area
    field.push_back({(double)p[0], (double)p[1]});
  }
  if (twice < 0) reverse(field.begin(), field.end());    // go against the clock
  twice = fabs(twice);
  vector<int> side;                                      // the cut from each corner
  vector<Point> end;
  for (int i = 0; i < n; i++) {
    double area = 0;
    for (int j = i + 1; ; j++) {
      Point a = field[j % n], b = field[(j + 1) % n];
      double more = cross(a - field[i], b - field[i]);
      if (2 * (area + more) >= twice) {
        side.push_back(j);                               //@ end
        double k = (twice / 2 - area) / more;            //@ end
        end.push_back({a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k});                 //@ end
        break;
      }
      area += more;
    }
  }

  double best = 1e30;
  for (int i = 0; i <= side[0]; i++) {
    Point p = field[i], q = end[i];
    for (int j = side[i]; j <= side[i + 1]; j++) {       // from the cut p, q to the cut r, s
      bool inside = j < side[i + 1];
      Point r = inside ? end[(j + 1) % n] : field[(i + 1) % n];
      Point s = inside ? field[(j + 1) % n] : end[i + 1];
      Point u = r - p, v = s - q, d = q - p;
      double low = 0, high = 1;
      for (int round = 0; round < 60; round++) {
        double a = (2 * low + high) / 3, b = (low + 2 * high) / 3;                     //@ third
        if (length(u, v, d, a) < length(u, v, d, b)) high = b;                         //@ third
        else low = a;
      }
      best = min({best, length(u, v, d, 0), length(u, v, d, low), length(u, v, d, 1)});        //@ ends
      p = r;
      q = s;
    }
  }
  return best;                                           //@ done
}
`,
      },
    },
    {
      id: 'both-ends-walk-on',
      name: 'Let both ends walk on together',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each end goes round the field about once, so the corners are found in 2n steps. There are about n pairs of sides, and each one takes a formula instead of a search.',
      idea: [
        'The cut from the next corner never ends further back than the cut from this one. So do not start over. Take away the triangle between the two corners and the old end, and let the far end walk on from there.',
        'Now a pair of sides. Say their lines meet in a point, and the ends of the cut are p and q away from it. Half of the area fixes p · q, and then p = q gives the shortest cut. It leans against both sides in the same way.',
        'Its length needs no meeting point. Let `high` be how far the second end lies from the first line, and `deep` how far the first end lies from the second line. Their product is the same for all cuts of the pair. The shortest one squared is 2 · high · deep / (1 − c), with c as the cosine between the two directions.',
        'Does this cut lie in the stretch? Yes, if the length still falls at the first cut and already rises at the last one. If not, take the shorter of these two.',
      ],
      right: 'As the hedge turns, each end only moves forward, so both walks find the same ends as the long way. All areas are whole numbers up to there, so nothing is rounded. Within a pair, the length falls up to the cut that leans evenly and rises after it. So either this cut is in the stretch, or the stretch lies completely on one side of it and the shorter border is best.',
      use: 'Whenever a line turns round a shape without dents and something stays equal on both sides: an area, a distance or a number of points.',
      views: { field: FIELD, sizes: LENGTHS },
      *steps({ corners }) { return yield* cutting(corners, { begin: 'area', corner: 'end', between: ['lean', 'even'], border: ['lean', 'ends'] }) },
      code: {
        python: `
from math import hypot

def shortest_hedge(corners):
    n = len(corners)
    twice = sum(a * d - b * c for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]))  #@ area
    if twice < 0:                                        # go against the clock
        corners, twice = corners[::-1], -twice
    side, end = [], []                                   # the cut from each corner
    j = area = 0                                         # twice the area of corners i to j
    for i in range(n):
        x, y = corners[i]
        while True:
            (a, b), (c, d) = corners[j % n], corners[(j + 1) % n]
            more = (a - x) * (d - y) - (b - y) * (c - x)
            if 2 * (area + more) >= twice:
                break
            area += more
            j += 1
        k = (twice / 2 - area) / more                    #@ end
        side.append(j)                                   #@ end
        end.append((a + (c - a) * k, b + (d - b) * k))   #@ end
        c, d = corners[(i + 1) % n]
        area -= (c - x) * (b - y) - (d - y) * (a - x)    # corner i drops out
    way = []                                             # directions of the sides
    for (a, b), (c, d) in zip(corners, corners[1:] + corners[:1]):
        size = hypot(c - a, d - b)
        way.append(((c - a) / size, (d - b) / size))

    best = float("inf")                                  # the square of the length
    for i in range(side[0] + 1):
        px, py = corners[i]
        qx, qy = end[i]
        ux, uy = way[i]
        for j in range(side[i], side[i + 1] + 1):        # from the cut p, q to the cut r, s
            if j < side[i + 1]:
                (rx, ry), (sx, sy) = end[(j + 1) % n], corners[(j + 1) % n]
            else:
                (rx, ry), (sx, sy) = corners[(i + 1) % n], end[i + 1]
            vx, vy = way[j % n]
            dx, dy, ex, ey = qx - px, qy - py, sx - rx, sy - ry                          #@ lean
            if dx * (ux - vx) + dy * (uy - vy) > 0 > ex * (ux - vx) + ey * (uy - vy):    #@ lean
                high, deep = ux * dy - uy * dx, dx * vy - dy * vx                        #@ even
                best = min(best, 2 * high * deep / (1 - ux * vx - uy * vy))              #@ even
            else:
                best = min(best, dx * dx + dy * dy, ex * ex + ey * ey)                   #@ ends
            px, py, qx, qy = rx, ry, sx, sy
    return best ** 0.5                                   #@ done
`,
        js: `
function shortestHedge(corners) {
  const n = corners.length;
  let twice = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = corners[i], [c, d] = corners[(i + 1) % n];
    twice += a * d - b * c;                              //@ area
  }
  if (twice < 0) corners = [...corners].reverse();       // go against the clock
  twice = Math.abs(twice);
  const side = [], end = [];                             // the cut from each corner
  let j = 0, area = 0;                                   // twice the area of corners i to j
  for (let i = 0; i < n; i++) {
    const [x, y] = corners[i], [e, f] = corners[(i + 1) % n];
    for (; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n];
      const more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;             //@ end
        side.push(j);                                    //@ end
        end.push([a + (c - a) * k, b + (d - b) * k]);    //@ end
        area -= (e - x) * (b - y) - (f - y) * (a - x);   // corner i drops out
        break;
      }
      area += more;
    }
  }
  const way = corners.map(([a, b], i) => {               // directions of the sides
    const [c, d] = corners[(i + 1) % n], size = Math.hypot(c - a, d - b);
    return [(c - a) / size, (d - b) / size];
  });

  let best = Infinity;                                   // the square of the length
  for (let i = 0; i <= side[0]; i++) {
    let p = corners[i], q = end[i];
    const [ux, uy] = way[i];
    for (let j = side[i]; j <= side[i + 1]; j++) {       // from the cut p, q to the cut r, s
      const inside = j < side[i + 1];
      const r = inside ? end[(j + 1) % n] : corners[(i + 1) % n];
      const s = inside ? corners[(j + 1) % n] : end[i + 1];
      const [vx, vy] = way[j % n];
      const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1];    //@ lean
      if (dx * (ux - vx) + dy * (uy - vy) > 0 && ex * (ux - vx) + ey * (uy - vy) < 0) { //@ lean
        const high = ux * dy - uy * dx, deep = dx * vy - dy * vx;                      //@ even
        best = Math.min(best, (2 * high * deep) / (1 - ux * vx - uy * vy));            //@ even
      } else {
        best = Math.min(best, dx * dx + dy * dy, ex * ex + ey * ey);                   //@ ends
      }
      p = r;
      q = s;
    }
  }
  return Math.sqrt(best);                                //@ done
}
`,
        java: `
class Solution {
  static double shortestHedge(int[][] corners) {
    int n = corners.length;
    double twice = 0;
    for (int i = 0; i < n; i++) {
      int[] p = corners[i], q = corners[(i + 1) % n];
      twice += (double) p[0] * q[1] - (double) p[1] * q[0];                            //@ area
    }
    double[][] field = new double[n][];
    for (int i = 0; i < n; i++) {                        // go against the clock
      int[] p = corners[twice > 0 ? i : n - 1 - i];
      field[i] = new double[] {p[0], p[1]};
    }
    twice = Math.abs(twice);
    int[] side = new int[n];                         // the cut from each corner
    double[][] end = new double[n][], way = new double[n][];
    double area = 0;                                     // twice the area of corners i to j
    for (int i = 0, j = 0; i < n; i++) {
      double x = field[i][0], y = field[i][1];
      double[] next = field[(i + 1) % n];
      for (; ; j++) {
        double[] a = field[j % n], b = field[(j + 1) % n];
        double more = (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
        if (2 * (area + more) >= twice) {
          double k = (twice / 2 - area) / more;          //@ end
          side[i] = j;                                   //@ end
          end[i] = new double[] {a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k};  //@ end
          // Corner i drops out.
          area -= (next[0] - x) * (a[1] - y) - (next[1] - y) * (a[0] - x);
          break;
        }
        area += more;
      }
      double size = Math.hypot(next[0] - x, next[1] - y);
      way[i] = new double[] {(next[0] - x) / size, (next[1] - y) / size};
    }

    double best = Double.MAX_VALUE;                      // the square of the length
    for (int i = 0; i <= side[0]; i++) {
      double[] p = field[i], q = end[i], u = way[i];
      for (int j = side[i]; j <= side[i + 1]; j++) {     // from the cut p, q to the cut r, s
        boolean inside = j < side[i + 1];
        double[] r = inside ? end[(j + 1) % n] : field[(i + 1) % n];
        double[] s = inside ? field[(j + 1) % n] : end[i + 1];
        double[] v = way[j % n];
        double dx = q[0] - p[0], dy = q[1] - p[1];       //@ lean
        double ex = s[0] - r[0], ey = s[1] - r[1];       //@ lean
        double first = dx * (u[0] - v[0]) + dy * (u[1] - v[1]);                        //@ lean
        double last = ex * (u[0] - v[0]) + ey * (u[1] - v[1]);                         //@ lean
        if (first > 0 && last < 0) {
          double high = u[0] * dy - u[1] * dx, deep = dx * v[1] - dy * v[0];           //@ even
          best = Math.min(best, 2 * high * deep / (1 - u[0] * v[0] - u[1] * v[1]));    //@ even
        } else {
          best = Math.min(best, Math.min(dx * dx + dy * dy, ex * ex + ey * ey));       //@ ends
        }
        p = r;
        q = s;
      }
    }
    return Math.sqrt(best);                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Point { double x, y; };
Point operator-(Point a, Point b) { return {a.x - b.x, a.y - b.y}; }
double cross(Point a, Point b) { return a.x * b.y - a.y * b.x; }
double dot(Point a, Point b) { return a.x * b.x + a.y * b.y; }

double shortestHedge(const vector<vector<int>>& corners) {
  int n = corners.size();
  double twice = 0;
  vector<Point> field;
  for (int i = 0; i < n; i++) {
    auto &p = corners[i], &q = corners[(i + 1) % n];
    twice += (double)p[0] * q[1] - (double)p[1] * q[0];  //@ area
    field.push_back({(double)p[0], (double)p[1]});
  }
  if (twice < 0) reverse(field.begin(), field.end());    // go against the clock
  twice = fabs(twice);
  vector<int> side;                                      // the cut from each corner
  vector<Point> end, way;
  double area = 0;                                       // twice the area of corners i to j
  for (int i = 0, j = 0; i < n; i++) {
    Point at = field[i], next = field[(i + 1) % n] - at;
    for (; ; j++) {
      Point a = field[j % n], b = field[(j + 1) % n];
      double more = cross(a - at, b - at);
      if (2 * (area + more) >= twice) {
        double k = (twice / 2 - area) / more;            //@ end
        side.push_back(j);                               //@ end
        end.push_back({a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k});                 //@ end
        area -= cross(next, a - at);                     // corner i drops out
        break;
      }
      area += more;
    }
    double size = hypot(next.x, next.y);
    way.push_back({next.x / size, next.y / size});
  }

  double best = 1e30;                                    // the square of the length
  for (int i = 0; i <= side[0]; i++) {
    Point p = field[i], q = end[i], u = way[i];
    for (int j = side[i]; j <= side[i + 1]; j++) {       // from the cut p, q to the cut r, s
      bool inside = j < side[i + 1];
      Point r = inside ? end[(j + 1) % n] : field[(i + 1) % n];
      Point s = inside ? field[(j + 1) % n] : end[i + 1];
      Point v = way[j % n], first = q - p, last = s - r; //@ lean
      if (dot(first, u - v) > 0 && dot(last, u - v) < 0) {                             //@ lean
        double high = cross(u, first), deep = cross(first, v);                         //@ even
        best = min(best, 2 * high * deep / (1 - dot(u, v)));                           //@ even
      } else {
        best = min({best, dot(first, first), dot(last, last)});                        //@ ends
      }
      p = r;
      q = s;
    }
  }
  return sqrt(best);                                     //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only cuts through a corner',
      js: `
function shortestHedge(corners) {
  const n = corners.length, side = [], end = [];
  let twice = 0, j = 0, area = 0;
  for (let i = 0; i < n; i++) twice += corners[i][0] * corners[(i + 1) % n][1] - corners[i][1] * corners[(i + 1) % n][0];
  if (twice < 0) corners = [...corners].reverse();
  twice = Math.abs(twice);
  for (let i = 0; i <= n; i++) {
    const [x, y] = corners[i % n], [e, f] = corners[(i + 1) % n];
    for (; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n], more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;
        side.push(j);
        end.push([a + (c - a) * k, b + (d - b) * k]);
        area -= (e - x) * (b - y) - (f - y) * (a - x);
        break;
      }
      area += more;
    }
  }
  let best = Infinity;
  for (let i = 0; i < n; i++) best = Math.min(best, Math.hypot(end[i][0] - corners[i][0], end[i][1] - corners[i][1]));
  return best;
}
`,
    },
    {
      name: 'Only cuts straight across or straight up',
      js: `
function shortestHedge(corners) {
  const n = corners.length, side = [], end = [];
  let twice = 0, j = 0, area = 0;
  for (let i = 0; i < n; i++) twice += corners[i][0] * corners[(i + 1) % n][1] - corners[i][1] * corners[(i + 1) % n][0];
  if (twice < 0) corners = [...corners].reverse();
  twice = Math.abs(twice);
  for (let i = 0; i <= n; i++) {
    const [x, y] = corners[i % n], [e, f] = corners[(i + 1) % n];
    for (; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n], more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;
        side.push(j);
        end.push([a + (c - a) * k, b + (d - b) * k]);
        area -= (e - x) * (b - y) - (f - y) * (a - x);
        break;
      }
      area += more;
    }
  }
  let best = Infinity;
  for (let i = 0; i <= side[0]; i++) {
    let p = corners[i], q = end[i];
    for (let j = side[i]; j <= side[i + 1]; j++) {
      const inside = j < side[i + 1], r = inside ? end[(j + 1) % n] : corners[(i + 1) % n], s = inside ? corners[(j + 1) % n] : end[i + 1];
      const from = Math.atan2(q[1] - p[1], q[0] - p[0]), to = from + Math.atan2((q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]), (q[0] - p[0]) * (s[0] - r[0]) + (q[1] - p[1]) * (s[1] - r[1])), step = Math.PI / 2;
      for (let k = Math.ceil(from / step - 1e-9); k * step <= to + 1e-9; k++) {
        const dx = Math.cos(k * step), dy = Math.sin(k * step);
        let low = 0, high = 1, size = Infinity;
        for (let round = 0; round < 60; round++) {
          const t = (low + high) / 2, x = p[0] + (r[0] - p[0]) * t, y = p[1] + (r[1] - p[1]) * t, gone = (x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0]);
          const m = gone === 0 ? 0 : gone / ((q[0] - x) * (s[1] - q[1]) - (q[1] - y) * (s[0] - q[0])), ex = q[0] + (s[0] - q[0]) * m - x, ey = q[1] + (s[1] - q[1]) * m - y;
          if (dx * ey - dy * ex > 0) high = t;
          else low = t;
          size = Math.hypot(ex, ey);
        }
        best = Math.min(best, size);
      }
      p = r;
      q = s;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Tries every whole degree',
      js: `
function shortestHedge(corners) {
  const n = corners.length, side = [], end = [];
  let twice = 0, j = 0, area = 0;
  for (let i = 0; i < n; i++) twice += corners[i][0] * corners[(i + 1) % n][1] - corners[i][1] * corners[(i + 1) % n][0];
  if (twice < 0) corners = [...corners].reverse();
  twice = Math.abs(twice);
  for (let i = 0; i <= n; i++) {
    const [x, y] = corners[i % n], [e, f] = corners[(i + 1) % n];
    for (; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n], more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;
        side.push(j);
        end.push([a + (c - a) * k, b + (d - b) * k]);
        area -= (e - x) * (b - y) - (f - y) * (a - x);
        break;
      }
      area += more;
    }
  }
  let best = Infinity;
  for (let i = 0; i <= side[0]; i++) {
    let p = corners[i], q = end[i];
    for (let j = side[i]; j <= side[i + 1]; j++) {
      const inside = j < side[i + 1], r = inside ? end[(j + 1) % n] : corners[(i + 1) % n], s = inside ? corners[(j + 1) % n] : end[i + 1];
      const from = Math.atan2(q[1] - p[1], q[0] - p[0]), to = from + Math.atan2((q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]), (q[0] - p[0]) * (s[0] - r[0]) + (q[1] - p[1]) * (s[1] - r[1])), step = Math.PI / 180;
      for (let k = Math.ceil(from / step - 1e-9); k * step <= to + 1e-9; k++) {
        const dx = Math.cos(k * step), dy = Math.sin(k * step);
        let low = 0, high = 1, size = Infinity;
        for (let round = 0; round < 60; round++) {
          const t = (low + high) / 2, x = p[0] + (r[0] - p[0]) * t, y = p[1] + (r[1] - p[1]) * t, gone = (x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0]);
          const m = gone === 0 ? 0 : gone / ((q[0] - x) * (s[1] - q[1]) - (q[1] - y) * (s[0] - q[0])), ex = q[0] + (s[0] - q[0]) * m - x, ey = q[1] + (s[1] - q[1]) * m - y;
          if (dx * ey - dy * ex > 0) high = t;
          else low = t;
          size = Math.hypot(ex, ey);
        }
        best = Math.min(best, size);
      }
      p = r;
      q = s;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Stops where the length rises again',
      js: `
function shortestHedge(corners) {
  const n = corners.length, side = [], end = [];
  let twice = 0, j = 0, area = 0;
  for (let i = 0; i < n; i++) twice += corners[i][0] * corners[(i + 1) % n][1] - corners[i][1] * corners[(i + 1) % n][0];
  if (twice < 0) corners = [...corners].reverse();
  twice = Math.abs(twice);
  for (let i = 0; i <= n; i++) {
    const [x, y] = corners[i % n], [e, f] = corners[(i + 1) % n];
    for (; ; j++) {
      const [a, b] = corners[j % n], [c, d] = corners[(j + 1) % n], more = (a - x) * (d - y) - (b - y) * (c - x);
      if (2 * (area + more) >= twice) {
        const k = (twice / 2 - area) / more;
        side.push(j);
        end.push([a + (c - a) * k, b + (d - b) * k]);
        area -= (e - x) * (b - y) - (f - y) * (a - x);
        break;
      }
      area += more;
    }
  }
  let best = Infinity;
  for (let i = 0; i <= side[0]; i++) {
    let p = corners[i], q = end[i];
    for (let j = side[i]; j <= side[i + 1]; j++) {
      const inside = j < side[i + 1], r = inside ? end[(j + 1) % n] : corners[(i + 1) % n], s = inside ? corners[(j + 1) % n] : end[i + 1];
      const a = corners[(i + 1) % n], b = corners[(j + 1) % n], c = corners[j % n];
      const size = Math.hypot(a[0] - corners[i][0], a[1] - corners[i][1]), long = Math.hypot(b[0] - c[0], b[1] - c[1]);
      const ux = (a[0] - corners[i][0]) / size, uy = (a[1] - corners[i][1]) / size, vx = (b[0] - c[0]) / long, vy = (b[1] - c[1]) / long;
      const dx = q[0] - p[0], dy = q[1] - p[1], ex = s[0] - r[0], ey = s[1] - r[1];
      best = Math.min(best, Math.hypot(dx, dy));
      if (dx * (ux - vx) + dy * (uy - vy) > 0 && ex * (ux - vx) + ey * (uy - vy) < 0) return Math.sqrt((2 * (ux * dy - uy * dx) * (dx * vy - dy * vx)) / (1 - ux * vx - uy * vy));
      best = Math.min(best, Math.hypot(ex, ey));
      p = r;
      q = s;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Halves the way round, not the area',
      js: `
function shortestHedge(corners) {
  const n = corners.length, at = [0];
  for (let i = 0; i < n; i++) at.push(at[i] + Math.hypot(corners[(i + 1) % n][0] - corners[i][0], corners[(i + 1) % n][1] - corners[i][1]));
  const half = at[n] / 2, place = (i, s) => {
    const p = corners[i % n], q = corners[(i + 1) % n], k = (s - at[i % n]) / (at[(i % n) + 1] - at[i % n]);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  let best = Infinity, j = 0;
  while (at[j + 1] <= half) j++;
  for (let i = 0, s = 0; s < half; ) {
    const length = (v) => { const p = place(i, v), q = place(j, j < n ? v + half : v + half - at[n]); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
    const far = Math.min(at[i + 1], (j < n ? at[j + 1] : at[j - n + 1] + at[n]) - half);
    let low = s, high = far;
    for (let round = 0; round < 40; round++) { const a = (2 * low + high) / 3, b = (low + 2 * high) / 3; if (length(a) < length(b)) high = b; else low = a; }
    best = Math.min(best, length((low + high) / 2));
    if (far === at[i + 1]) i++;
    else j++;
    s = far;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the shortest cut through the centre of gravity',
      js: `
function shortestHedge(corners) {
  const n = corners.length, [x0, y0] = corners[0];
  let area = 0, mx = 0, my = 0;
  for (let i = 1; i + 1 < n; i++) {
    const a = corners[i][0] - x0, b = corners[i][1] - y0, c = corners[i + 1][0] - x0, d = corners[i + 1][1] - y0, part = a * d - b * c;
    area += part;
    mx += (part * (a + c)) / 3;
    my += (part * (b + d)) / 3;
  }
  if (area < 0) corners = [...corners].reverse();
  const x = x0 + mx / area, y = y0 + my / area, turn = [];
  for (const [a, b] of corners) {
    let w = Math.atan2(b - y, a - x);
    while (turn.length && w < turn[turn.length - 1] - 1e-12) w += 2 * Math.PI;
    turn.push(w);
  }
  const reach = (w) => {
    while (w < turn[0]) w += 2 * Math.PI;
    while (w >= turn[0] + 2 * Math.PI) w -= 2 * Math.PI;
    let low = 0, high = n;
    while (high - low > 1) { const mid = (low + high) >> 1; if (turn[mid] <= w) low = mid; else high = mid; }
    const p = corners[low], q = corners[(low + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1];
    return ((p[0] - x) * dy - (p[1] - y) * dx) / (Math.cos(w) * dy - Math.sin(w) * dx);
  };
  const length = (w) => reach(w) + reach(w + Math.PI);
  let best = Infinity;
  for (let k = 0, step = Math.PI / 720; k < 720; k++) {
    let low = k * step, high = low + step;
    for (let round = 0; round < 40; round++) { const a = (2 * low + high) / 3, b = (low + 2 * high) / 3; if (length(a) < length(b)) high = b; else low = a; }
    best = Math.min(best, length((low + high) / 2));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only the cuts at the corners', text: 'They are easy to find, and there are only n of them. But the shortest hedge lies between two of them. At a real corner the hedge is always longer than a little before it or a little after it.', wrong: 'Only cuts through a corner', shows: { corners: [[0, 0], [9, 2], [12, 8], [3, 6]] } },
    { title: 'Always through the centre of gravity', text: 'In a field that looks the same after half a turn, every halving cut goes through its centre. In all others it does not: in a triangle, the cut beside a sharp corner passes the centre of gravity at some distance.', wrong: 'Takes the shortest cut through the centre of gravity', shows: { corners: [[0, 0], [12, 0], [12, 5]] } },
    { title: 'Turning in small steps', text: 'One degree more, one degree less: the length changes little there, but far more than a millionth. Between two corners the best cut can be computed, so no guessing is needed.', wrong: 'Tries every whole degree', shows: { corners: [[0, 0], [9, 2], [12, 8], [3, 6]] } },
    { title: 'One valley for the whole turn', text: 'The length falls and rises only once between two fixed sides. Over half a turn there can be a lowest place for each pair of sides. Search each stretch on its own.', wrong: 'Stops where the length rises again', shows: { corners: [[0, 0], [6, 0], [13, 5], [3, 11]] } },
    { title: 'Half of the edge instead of half of the area', text: 'Two ends that are half of the way round apart are easy to move. But a long thin tip has much edge and little area.', wrong: 'Halves the way round, not the area', shows: { corners: [[0, 3], [14, 0], [14, 9], [0, 4]] } },
  ],
  questions: [
    { q: 'Why is there exactly one halving cut for each direction?', a: 'Push a line in this direction across the field. The area behind it grows from nothing to everything without a jump, and it always grows while the line is inside. So it is exactly half once.' },
    { q: 'Can the shortest hedge go through a corner at all?', a: 'Only through a corner that lies flat on a side. At a real corner the side suddenly turns away, and because of that a hedge which gets longer towards the corner gets shorter behind it. So the corner is a top and never a valley. The code still compares the cuts at the corners: that costs nothing and helps when a valley lies exactly there.' },
    { q: 'Why is p = q the shortest, if p · q is fixed?', a: 'The square of the third side is p² + q² − 2 · p · q · c, where c belongs to the angle and does not change. So p² + q² has to be small. That is (p − q)² + 2 · p · q, and it is smallest if p − q is 0.' },
    { q: 'Where does the formula with high and deep come from?', a: 'If the cut is L long and meets both sides at the same angle w, then high and deep are both L · sin w. Their product is L² · sin² w, and 1 − c is 2 · sin² w, because the two directions differ by 2 · w. For any other cut of the pair, the product is the same, as p · q is.' },
    { q: 'Does it also work for a field with dents?', a: 'Not like this. There a straight cut can leave the field and come back, so it can fall into several pieces. And the two ends no longer walk only forward.' },
  ],
  related: ['area-of-a-polygon', 'largest-circle-inside-a-field', 'smallest-turned-frame-around-points', 'can-a-line-separate-two-colours'],
}
