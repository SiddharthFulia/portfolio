const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')

const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const walled = (all) => `${all.length === 1 ? 'wall' : 'walls'} ${list(all)}`
const Walled = (all) => walled(all).replace('w', 'W')
// The walls seen from the lamp, and the number of the direction of each end. `dirs` has one end for each direction
function around(lamp, walls) {
  const ends = walls.map(([a, b, c, d]) => { const p = [a - lamp[0], b - lamp[1]], q = [c - lamp[0], d - lamp[1]]; return cross(p, q) > 0 ? [p, q] : [q, p] })
  const order = ends.flatMap((e, w) => e.map((p, k) => [Math.atan2(p[1], p[0]), 2 * w + k, p])).sort((a, b) => a[0] - b[0]), place = Array(2 * walls.length), dirs = []
  let last = -9
  for (const [angle, e, p] of order) { if (angle - last > 1e-12) { dirs.push(p); last = angle } place[e] = dirs.length - 1 }
  return { ends, place, dirs, count: dirs.length }
}
const side = ([p, q], x) => (q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])
const nearer = (a, b) => (side(a, b[0]) <= 0 && side(a, b[1]) <= 0) || (side(b, a[0]) >= 0 && side(b, a[1]) >= 0)
const there = ({ place }, w, k) => { const a = place[2 * w], b = place[2 * w + 1]; return a < b ? a <= k && k < b : k >= a || k < b }
const nearestIn = (town, k) => range(0, town.ends.length).filter((w) => there(town, w, k)).reduce((best, w) => (best < 0 || nearer(town.ends[w], town.ends[best]) ? w : best), -1)
// The cellar from above: the lamp, the walls, and the slice between direction k and the next one
function cellar(lamp, walls, town, { slice, tone = {}, ray } = {}) {
  const points = [lamp], at = (p) => { const k = points.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return k < 0 ? points.push(p) - 1 : k }
  const wall = walls.map(([a, b, c, d]) => [at([a, b]), at([c, d])]), look = walls.map((_, w) => Object.keys(tone).find((t) => tone[t].includes(w)) ?? 'kept'), lines = wall.map(([a, b], w) => [a, b, look[w]])
  const back = (p) => [p[0] + lamp[0], p[1] + lamp[1]], out = { points, lines, tone: { now: [0] } }
  if (slice !== undefined) {
    const p = town.dirs[slice], q = town.dirs[(slice + 1) % town.count]
    if (cross(p, q) > 0) out.shape = { of: [0, at(back(p)), at(back(q))], tone: 'pair' }
  }
  if (ray !== undefined) { const e = at(back(town.dirs[ray])); if (!lines.some(([a, b]) => Math.min(a, b) === 0 && Math.max(a, b) === e)) lines.push([0, e, 'now']) }
  return out
}
const CELLAR = { type: 'plane', label: 'the cellar from above, with the lamp' }
const LIT = { type: 'row', label: 'which walls get light, from wall 0 on' }
const litRow = (lit, now) => ({ cells: lit.map((v) => (v ? 'yes' : '·')), tone: { good: range(0, lit.length).filter((w) => lit[w] && w !== now), ...(now >= 0 ? { now: [now] } : {}) } })

// For two walls: 0 apart, 1 they touch in one point, 2 they cross or lie on each other
function meet([a, b, c, d], [e, f, g, h]) {
  const A = [a, b], B = [c, d], C = [e, f], D = [g, h], turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), on = (p, q, r) => [0, 1].every((k) => Math.min(p[k], q[k]) <= r[k] && r[k] <= Math.max(p[k], q[k]))
  const x = turn(A, B, C), y = turn(A, B, D), z = turn(C, D, A), t = turn(C, D, B)
  if (!x && !y) { const k = a === c ? 1 : 0, low = Math.max(Math.min(A[k], B[k]), Math.min(C[k], D[k])), high = Math.min(Math.max(A[k], B[k]), Math.max(C[k], D[k])); return low < high ? 2 : low === high ? 1 : 0 }
  if (x * y < 0 && z * t < 0) return 2
  return (!x && on(A, B, C)) || (!y && on(A, B, D)) || (!z && on(C, D, A)) || (!t && on(C, D, B)) ? 1 : 0
}
const through = (lamp, [a, b, c, d]) => (a - lamp[0]) * (d - lamp[1]) === (b - lamp[1]) * (c - lamp[0])
// n walls one behind the other in four directions, each a little wider. `vary` shortens each side by a part from 0 to 0.1
function stack(n, vary) {
  const deep = Math.ceil(n / 4), step = Math.floor(99000 / deep)
  return { lamp: [0, 0], walls: range(0, n).map((i) => { const k = 1 + (i >> 2), h = k * step, wide = h * (0.2 + (0.7 * k) / deep), a = -Math.floor(wide * (1 - vary(2 * i))), b = Math.floor(wide * (1 - vary(2 * i + 1))); return [[a, h, b, h], [-h, a, -h, b], [a, -h, b, -h], [h, a, h, b]][i % 4] }) }
}
// Rings around the lamp, each with a gap in the same direction. The gap is wide inside and narrow outside
function rings(r, n) {
  const each = Math.min(200, n), many = Math.ceil(n / each), centre = (r.int(0, 628) / 100), out = []
  for (let j = 0; j < many; j++) {
    const far = 99000 * 0.97 ** (many - 1 - j), gap = Math.PI * (0.95 - (0.9 * j) / many), at = (k) => { const a = centre + gap + (k * 2 * (Math.PI - gap)) / each; return [Math.round(far * Math.cos(a)) + 0, Math.round(far * Math.sin(a)) + 0] } // + 0 makes 0 of -0
    for (let k = 0; k < each; k++) out.push([...at(k), ...at(k + 1)])
  }
  return { lamp: [0, 0], walls: r.shuffle(out.filter((w) => !through([0, 0], w))).slice(0, n) }
}
// Small walls, each inside a cell of its own
function small(r, n) {
  const wide = Math.ceil(Math.sqrt(3 * n)), cell = Math.floor(200000 / wide), lamp = [r.int(-500, 500), r.int(-500, 500)], walls = []
  for (const c of r.shuffle(range(0, wide * wide))) {
    const x = (c % wide) * cell - 100000, y = Math.floor(c / wide) * cell - 100000, w = [x + r.int(1, cell - 1), y + r.int(1, cell - 1), x + r.int(1, cell - 1), y + r.int(1, cell - 1)]
    if (!through(lamp, w)) walls.push(w)
    if (walls.length === n) break
  }
  return { lamp, walls }
}
const mixed = (walls) => walls.map((_, i) => walls[(i * 7919) % walls.length])

export default {
  rank: 30031,
  title: 'Walls in the light of a lamp',
  known: ['rotational sweep', 'visibility of segments'],
  also: ['visible segments from a point', 'visibility polygon', 'angular sweep with a balanced tree', 'lower envelope around a point'],
  level: 'very hard',
  sections: ['search-trees', 'offline-methods'],
  parts: { geometry: 'turning-and-sweeping', 'search-trees': 'balanced-trees', 'offline-methods': 'grid-compression-cdq' },
  tags: ['geometry', 'sweep line', 'segment tree', 'coordinate compression', 'sorting'],
  topics: ['segment-trees', 'sorting'],
  about: 'A lamp stands between up to 40,000 straight walls. Find out which of them get some of its light.',

  task: [
    'In the cellar of an old castle a lamp stands on the floor at the place `lamp`, `[x, y]`. Around it are straight walls that reach up to the ceiling. Seen from above, `walls` holds for each of them the two ends as `[x1, y1, x2, y2]`.',
    'Light goes straight and never through a wall. Walls can touch each other in one point, but they do not cross. No wall points straight at the lamp, and none goes through it.',
    'Return for each wall whether it gets light on some stretch. A wall that light reaches only in a single point, for example where two other walls meet, counts as dark.',
  ],
  call: {
    name: 'litWalls',
    takes: {
      lamp: { type: 'int[]', label: 'Place of the lamp', min: -100000, max: 100000, least: 2, upTo: 2, most: 2 },
      walls: { type: 'int[][]', label: 'Ends of each wall', min: -100000, max: 100000, least: 1, upTo: 40000, wide: 4, most: 7 },
    },
    gives: 'bool[]',
    valid({ lamp, walls }) {
      if (walls.some((w) => w.length !== 4)) return 'Every wall needs exactly four numbers.'
      if (walls.some((w) => w[0] === w[2] && w[1] === w[3])) return 'The two ends of a wall have to be different.'
      if (walls.some((w) => through(lamp, w))) return 'No wall may point straight at the lamp or go through it.'
      if (walls.length <= 300 && walls.some((w, i) => range(0, i).some((j) => meet(w, walls[j]) === 2))) return 'Walls may touch in one point, but not cross or lie on each other.'
    },
  },
  examples: [
    { in: { lamp: [6, 6], walls: [[1, 8, 8, 7], [8, 7, 4, 0], [1, 8, 6, 9], [6, 9, 10, 5], [0, 5, 2, 6]] }, out: [true, true, false, false, true], why: 'The walls 0 and 1 meet at (8, 7) and hide everything behind them. Together they hide wall 3, and wall 0 alone hides wall 2. On the left there is nothing between the lamp and wall 4.' },
    { in: { lamp: [6, 6], walls: [[2, 1, 1, 6], [11, 5, 8, 1], [6, 0, 10, 2], [8, 1, 0, 0], [8, 1, 3, 6]] }, out: [false, true, false, false, true], why: 'Three walls end at (8, 1), and this place lies on wall 2. Light reaches wall 2 only there, in a single point, so it is dark.' },
  ],
  limits: [
    { is: '1 to 40,000 walls', so: 'Their ends lie in up to 80,000 directions. Looking at all walls for each direction would be 3.2 billion looks.' },
    { is: 'x and y from -100,000 to 100,000', so: 'Seen from the lamp, numbers go up to 200,000, and products of them up to 80 billion. That needs 64 bits.' },
    { is: 'Walls only touch, they never cross', so: 'So in the part between two neighbouring directions the order of the walls is the same everywhere.' },
  ],
  hints: [
    'The nearest wall can only change in directions in which a wall begins or ends. Sort these directions around the lamp. How many parts are between them?',
    'Two walls that both lie in the same part: one is completely before the other there. Cross products of their ends tell which one, without any angle or distance.',
    'Let a ray turn once around the lamp and keep the walls it hits in a row, the nearest first. As walls do not cross, the order of the others never changes when one enters or leaves.',
  ],
  asks: {
    views: { cellar: CELLAR },
    *steps({ lamp, walls }) {
      const town = around(lamp, walls)

      yield { say: 'A lamp at (6, 6) and five walls, seen from above. Which walls get light?', cellar: cellar(lamp, walls, town) }
      yield { say: 'Wall 0, from (1, 8) to (8, 7), gets light. Everything behind it is dark.', cellar: cellar(lamp, walls, town, { tone: { good: [0], gone: [2] } }) }
      yield { say: 'Wall 3, from (6, 9) to (10, 5), is hidden by the walls 0 and 1 together. Neither of them could do it alone.', cellar: cellar(lamp, walls, town, { tone: { good: [0, 1], bad: [3] } }) }
      yield { say: 'The walls 0, 1 and 4 get light. The other two stay dark.', cellar: cellar(lamp, walls, town, { tone: { good: [0, 1, 4], gone: [2, 3] } }) }
    },
  },
  hidden: [
    { name: 'A single wall on the left', in: { lamp: [4, 1], walls: [[1, 5, 1, -2]] }, breaks: 'A wall over the direction in which the turn begins. Its first end has a larger number than its last one.', catches: ['Forgets the walls across the starting direction'] },
    { name: 'Seen through a gap', in: { lamp: [0, 0], walls: [[-9, 8, 9, 8], [-7, 3, -1, 3], [1, 3, 8, 3]] }, breaks: 'Looking only at the ends of a wall. Both ends of the wall at the back are hidden, but its middle is not.', catches: ['Only looks at the two ends of a wall'] },
    { name: 'A pole before the middle', in: { lamp: [5, 0], walls: [[0, 7, 10, 7], [4, 2, 6, 2], [-4, 1, -4, -2]] }, breaks: 'Looking only at the middle of a wall. Here the middle is hidden, and there is light on both sides of it.', catches: ['Only looks at the middle of a wall'] },
    { name: 'Two walls side by side', in: { lamp: [0, -4], walls: [[-3, 2, 3, 2], [-5, 0, 0, -1], [0, -1, 6, 1]] }, breaks: 'Asking for each wall whether another one hides it. Here two walls do it together, and neither could do it alone.', catches: ['Expects one wall to hide another alone', 'Counts light that arrives in a single point'] },
    { name: 'A long wall that begins nearby', in: { lamp: [0, 0], walls: [[2, -1, 30, 9], [7, 6, 8, 3], [6, -1, 5, 0]] }, breaks: 'Comparing walls by the distance of their middles. The middle of the long wall is far away, but it passes close to the lamp.', catches: ['Compares the distance to the middle of the walls'] },
    { name: 'Like the blades of a mill', in: { lamp: [0, 0], walls: [[3, -5, 3, 2], [-2, 3, 6, 3], [9, 2, 7, 7], [-3, 5, -4, -3], [2, -3, -7, -4]] }, breaks: 'Sorting all walls once from near to far. Four of them stand each partly before the next one, all the way around, so there is no such order.', catches: ['Expects one wall to hide another alone'] },
    { name: 'A wall against the middle of another', in: { lamp: [5, 5], walls: [[4, 8, 6, 7], [7, 9, 12, 1], [7, 3, 7, 10], [12, 1, 10, 8], [6, 7, 3, 9], [10, 7, 11, 4], [6, 7, 7, 6]] }, breaks: 'Ends that lie on another wall. There a cross product is 0, and the other end has to decide.' },
    { name: 'Lines that run between two ends', in: { lamp: [4, 7], walls: [[3, 4, 1, 7], [12, 9, 5, 0], [5, 0, 13, 9], [2, 0, 6, 0], [5, 0, 0, 10], [9, 4, 13, 0], [2, 0, 3, 4]] }, breaks: 'Comparing with the line of one wall only. If that line runs between the two ends of the other wall, it says nothing, and the line of the other wall has to decide.' },
    { name: 'From one corner to the other', in: { lamp: [-100000, -100000], walls: [[99999, 100000, 100000, 99999], [99999, 99998, 99998, 99999], [100000, 100000, 99999, 100000]] }, breaks: 'Directions that differ by less than a billionth of a degree. Whoever takes them for the same one finds no slice at all.' },
    { name: 'Across the whole cellar', in: { lamp: [100000, -100000], walls: [[-100000, -98000, 97000, 100000], [-100000, 20000, -30000, 100000], [99000, -40000, 20000, -99000], [-100000, 100000, -99000, 100000]] }, breaks: 'Products beyond 32 bits. Seen from the lamp, the walls are up to 200,000 away in both directions.', catches: ['Multiplies in 32 bits'] },
    { name: 'A slit as narrow as it gets', in: { lamp: [-100000, -100000], walls: [[99997, 99999, 99999, 99998], [0, -1, -1, 0]] }, breaks: 'Angles with a tolerance. The far wall sticks out beside the near one by only 0.000000000025 of the unit for angles.', catches: ['Only looks at the middle of a wall'] },
    { name: 'Sixty small walls', size: 60, make: (r, n) => small(r, n), breaks: 'Every answer that is only right when walls hide each other completely.', catches: ['Only looks at the middle of a wall', 'Forgets the walls across the starting direction'] },
    { name: 'Thirty thousand, one behind the other', size: 30000, make: (r, n) => { const { lamp, walls } = stack(n, () => r.int(0, 1000) / 10000); return { lamp, walls: r.shuffle(walls) } }, breaks: 'Looking at all walls in each part. In each of four directions 7,500 walls stand one behind the other.', catches: ['every-part-every-wall'] },
    { name: 'Largest size, rings with a gap', size: 40000, make: (r, n) => rings(r, n), breaks: 'Very many directions close to each other, and walls of which only a little gets light.', catches: ['every-part-every-wall: js, python', 'Multiplies in 32 bits'], near: ['every-part-every-wall: java, cpp'] },
    { name: 'Largest size, small walls everywhere', size: 40000, make: (r, n) => small(r, n), breaks: 'Comparing each wall with each other one. Most of these walls are dark, but only many together hide them.', catches: ['every-part-every-wall: js, python', 'Multiplies in 32 bits'], near: ['every-part-every-wall: java, cpp'] },
  ],
  random(r, n) {
    if (n) return small(r, n)
    const lamp = [r.int(3, 9), r.int(2, 7)], walls = [], spots = [], most = r.int(1, 6)
    for (let t = 0; t < 40 && walls.length < most; t++) {
      const from = spots.length && r.chance(0.4) ? r.pick(spots) : [r.int(0, 12), r.int(0, 9)], to = [r.int(0, 12), r.int(0, 9)], w = [...from, ...to]
      if ((from[0] === to[0] && from[1] === to[1]) || through(lamp, w) || walls.some((v) => meet(v, w) === 2)) continue
      walls.push(w); spots.push(from, to)
    }
    return { lamp, walls: walls.length ? walls : [[lamp[0] - 1, lamp[1] + 1, lamp[0] + 1, lamp[1] + 1]] }
  },
  worst: (n) => { const { lamp, walls } = stack(n, (i) => ((i * 104729) % 1009) / 10090); return { lamp, walls: mixed(walls) } },

  approaches: [
    {
      id: 'every-part-every-wall',
      name: 'Look at all walls in each part',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n walls have up to 2 · n ends, so there are up to 2 · n parts, and each of them looks at all n walls. For 40,000 walls these are 3.2 billion looks, and many of them compare two walls.',
      idea: [
        'Draw a line from the lamp through every end of a wall. These directions cut the floor into parts like slices of a cake. Inside a slice no wall begins or ends, so the same walls stand there one behind the other, and the nearest one gets all the light.',
        'So number the directions in order around the lamp. A wall lies in all slices from its first to its last direction. If the number of its last direction is the smaller one, it lies over the place where the counting begins.',
        'To compare two walls in the same slice, look at the line through one of them. If both ends of the other are behind this line, it is farther away. If the line cuts the other wall, then that one does not cut the line of the first, and you ask the other way around.',
      ],
      right: 'Two walls in one slice do not cross, so one of them is nearer in the whole slice. Hence exactly one wall gets the light of a slice, and on a whole stretch. A wall gets light on a stretch exactly if it is the nearest in some slice.',
      use: 'For a few thousand walls. It also gives the shape of the lit floor: one triangle for each slice.',
      views: { cellar: CELLAR, lit: LIT },
      *steps({ lamp, walls }) {
        const town = around(lamp, walls), lit = walls.map(() => false), at = (k) => name([town.dirs[k][0] + lamp[0], town.dirs[k][1] + lamp[1]])
        yield { at: 'order', say: `The ends of the walls lie in ${town.count} directions. Sort them around the lamp, beginning on the left, and look at the ${town.count} slices between them.`, vars: {}, cellar: cellar(lamp, walls, town), lit: litRow(lit) }
        for (let k = 0; k < town.count; k++) {
          const all = range(0, walls.length).filter((w) => there(town, w, k)), best = nearestIn(town, k), next = (k + 1) % town.count, slice = town.count > 1 ? `From ${at(k)} to ${at(next)}` : 'All around'
          if (best < 0) { yield { at: 'there', say: `${slice}: no wall is in this slice.`, vars: { k }, cellar: cellar(lamp, walls, town, { slice: k, tone: { good: range(0, walls.length).filter((w) => lit[w]) } }), lit: litRow(lit) }; continue }
          lit[best] = true
          yield { at: ['there', 'near', 'lit'], say: `${slice}: ${all.length === 1 ? `only ${walled(all)} is there` : `${walled(all)} are there, and wall ${best} is the nearest`}. It gets light.`, vars: { k, best }, cellar: cellar(lamp, walls, town, { slice: k, tone: { now: [best], pair: all.filter((w) => w !== best), good: range(0, walls.length).filter((w) => lit[w] && !all.includes(w)) } }), lit: litRow(lit, best) }
        }
        yield { at: 'done', say: `${Walled(range(0, walls.length).filter((w) => lit[w]))} ${lit.filter(Boolean).length === 1 ? 'gets' : 'get'} light.`, vars: {}, cellar: cellar(lamp, walls, town, { tone: { good: range(0, walls.length).filter((w) => lit[w]), gone: range(0, walls.length).filter((w) => !lit[w]) } }), lit: litRow(lit) }
        return lit
      },
      code: {
        python: `
from math import atan2
def around(lamp, walls):                 # the walls as seen from the lamp
    ends, order = [], []
    for w, (x, y, u, v) in enumerate(walls):
        p, q = (x - lamp[0], y - lamp[1]), (u - lamp[0], v - lamp[1])
        if p[0] * q[1] < p[1] * q[0]:
            p, q = q, p                  # turning left, p comes first
        ends.append((p, q))
        order += [(atan2(p[1], p[0]), 2 * w), (atan2(q[1], q[0]), 2 * w + 1)]
    place, count, last = [0] * len(order), 0, -9.0
    for angle, e in sorted(order):                           #@ order
        if angle - last > 1e-12:         # a new direction
            count += 1
            last = angle
        place[e] = count - 1             # the number of the direction of this end
    return ends, place, count
def side(wall, p):                       # below 0 if p is behind the line of this wall
    (x, y), (u, v) = wall
    return (u - x) * (p[1] - y) - (v - y) * (p[0] - x)

def nearer(a, b):                        # for two walls that lie in the same slice
    return (side(a, b[0]) <= 0 and side(a, b[1]) <= 0
            or side(b, a[0]) >= 0 and side(b, a[1]) >= 0)
def lit_walls(lamp, walls):
    ends, place, count = around(lamp, walls)
    lit = [False] * len(walls)
    for k in range(count):               # the slice between direction k and the next one
        best = -1
        for w in range(len(walls)):
            a, b = place[2 * w], place[2 * w + 1]
            there = a <= k < b if a < b else k >= a or k < b                       #@ there
            if there and (best < 0 or nearer(ends[w], ends[best])):                #@ there
                best = w                                     #@ near
        if best >= 0:
            lit[best] = True                                 #@ lit
    return lit                                               #@ done
`,
        js: `
function around(lamp, walls) {           // the walls as seen from the lamp
  const ends = [], order = [], place = [];
  walls.forEach(([x, y, u, v], w) => {
    let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]];
    if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p];          // turning left, p comes first
    ends.push([p, q]);
    order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]);
  });
  order.sort((a, b) => a[0] - b[0]);                         //@ order
  let count = 0, last = -9;
  for (const [angle, e] of order) {
    if (angle - last > 1e-12) {          // a new direction
      count++;
      last = angle;
    }
    place[e] = count - 1;                // the number of the direction of this end
  }
  return { ends, place, count };
}
// Below 0 if the place [a, b] is behind the line of this wall
const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);

function nearer(a, b) {                  // for two walls that lie in the same slice
  return (side(a, b[0]) <= 0 && side(a, b[1]) <= 0)
    || (side(b, a[0]) >= 0 && side(b, a[1]) >= 0);
}
function litWalls(lamp, walls) {
  const { ends, place, count } = around(lamp, walls);
  const lit = Array(walls.length).fill(false);
  for (let k = 0; k < count; k++) {      // the slice between direction k and the next one
    let best = -1;
    for (let w = 0; w < walls.length; w++) {
      const a = place[2 * w], b = place[2 * w + 1];
      const there = a < b ? a <= k && k < b : k >= a || k < b;                     //@ there
      if (there && (best < 0 || nearer(ends[w], ends[best]))) {                    //@ there
        best = w;                                            //@ near
      }
    }
    if (best >= 0) lit[best] = true;                         //@ lit
  }
  return lit;                                                //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[][] ends;                  // each wall as seen from the lamp: x, y, u, v
  static int[] place;                    // the number of the direction of each end

  static int around(int[] lamp, int[][] walls) {
    int n = walls.length, count = 0;
    ends = new long[n][];
    place = new int[2 * n];
    double[][] order = new double[2 * n][];
    for (int w = 0; w < n; w++) {
      long x = walls[w][0] - lamp[0], y = walls[w][1] - lamp[1];
      long u = walls[w][2] - lamp[0], v = walls[w][3] - lamp[1];
      // Turning left, the first end comes first
      long[] e = x * v > y * u ? new long[] {x, y, u, v} : new long[] {u, v, x, y};
      ends[w] = e;
      order[2 * w] = new double[] {Math.atan2(e[1], e[0]), 2 * w};
      order[2 * w + 1] = new double[] {Math.atan2(e[3], e[2]), 2 * w + 1};
    }
    Arrays.sort(order, (a, b) -> Double.compare(a[0], b[0]));                      //@ order
    double last = -9;
    for (double[] o : order) {
      if (o[0] - last > 1e-12) {         // a new direction
        count++;
        last = o[0];
      }
      place[(int) o[1]] = count - 1;
    }
    return count;
  }
  // Below 0 if the place (a, b) is behind the line of wall e
  static long side(long[] e, long a, long b) {
    return (e[2] - e[0]) * (b - e[1]) - (e[3] - e[1]) * (a - e[0]);
  }

  static boolean nearer(long[] a, long[] b) {                // for two walls in one slice
    return side(a, b[0], b[1]) <= 0 && side(a, b[2], b[3]) <= 0
        || side(b, a[0], a[1]) >= 0 && side(b, a[2], a[3]) >= 0;
  }
  static boolean[] litWalls(int[] lamp, int[][] walls) {
    int count = around(lamp, walls);
    boolean[] lit = new boolean[walls.length];
    for (int k = 0; k < count; k++) {    // the slice between direction k and the next one
      int best = -1;
      for (int w = 0; w < walls.length; w++) {
        int a = place[2 * w], b = place[2 * w + 1];
        boolean there = a < b ? a <= k && k < b : k >= a || k < b;                 //@ there
        if (there && (best < 0 || nearer(ends[w], ends[best]))) {                  //@ there
          best = w;                                          //@ near
        }
      }
      if (best >= 0) lit[best] = true;                       //@ lit
    }
    return lit;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

using Point = pair<long long, long long>;
using Wall = pair<Point, Point>;

struct Around {                          // the walls as seen from the lamp
  vector<Wall> ends;
  vector<int> place;                     // the number of the direction of each end
  int count = 0;
  Around(const vector<int>& lamp, const vector<vector<int>>& walls) {
    place.resize(2 * walls.size());
    vector<pair<double, int>> order;
    for (const auto& w : walls) {
      Point p = {w[0] - lamp[0], w[1] - lamp[1]}, q = {w[2] - lamp[0], w[3] - lamp[1]};
      if (p.first * q.second < p.second * q.first) swap(p, q);                     // p first
      ends.push_back({p, q});
      for (Point e : {p, q}) order.push_back({atan2(e.second, e.first), order.size()});
    }
    sort(order.begin(), order.end());                        //@ order
    double last = -9;
    for (auto [angle, e] : order) {
      if (angle - last > 1e-12) {        // a new direction
        count++;
        last = angle;
      }
      place[e] = count - 1;
    }
  }
};
// Below 0 if p is behind the line of this wall
long long side(const Wall& w, Point p) {
  auto [a, b] = w;
  long long x = b.first - a.first, y = b.second - a.second;
  return x * (p.second - a.second) - y * (p.first - a.first);
}

bool nearer(const Wall& a, const Wall& b) {                  // for two walls in one slice
  return (side(a, b.first) <= 0 && side(a, b.second) <= 0)
      || (side(b, a.first) >= 0 && side(b, a.second) >= 0);
}
vector<bool> litWalls(const vector<int>& lamp, const vector<vector<int>>& walls) {
  Around all(lamp, walls);
  int n = walls.size();
  vector<bool> lit(n);
  for (int k = 0; k < all.count; k++) {  // the slice between direction k and the next one
    int best = -1;
    for (int w = 0; w < n; w++) {
      int a = all.place[2 * w], b = all.place[2 * w + 1];
      bool there = a < b ? a <= k && k < b : k >= a || k < b;                      //@ there
      if (there && (best < 0 || nearer(all.ends[w], all.ends[best]))) {            //@ there
        best = w;                                            //@ near
      }
    }
    if (best >= 0) lit[best] = true;                         //@ lit
  }
  return lit;                                                //@ done
}
`,
      },
    },
    {
      id: 'a-turning-ray',
      name: 'Turn a ray and keep the walls in order',
      time: 'O(n · (log n + k))', space: 'O(n)', growth: false,
      cost: 'k is the largest number of walls that stand one behind the other. Each wall enters and leaves the row once, and about 16 comparisons find its place. The entries behind it move as one block of memory, which hardly costs time. A balanced tree avoids it.',
      idea: [
        'Let a ray turn to the left around the lamp. Keep the walls it hits in a row, the nearest first. Between two directions nothing changes, and the first wall in the row gets the light.',
        'When the ray comes to a direction, first take out the walls that end there. Then put in those that begin there. Walls never cross, so the order of all others stays as it is.',
        'The row is sorted, so the place of a wall is found by halving. Look whether its end that lies on the ray is before or behind the wall in the middle. If it lies exactly on it, the other end decides.',
        'The turn begins on the left. The walls that lie over this direction have to be in the row before it starts.',
      ],
      right: 'All walls in the row are hit by the same ray, so “before” and “behind” are clear for each pair, and two walls could only change their order by crossing. So the row is sorted at every moment, and its first wall is the nearest one in the slice that follows.',
      use: 'When you need the order along the ray, for example also the second wall or the number of walls up to a place. Languages with a sorted set that takes a rule of comparison can use that for the row.',
      views: { cellar: CELLAR, row: { type: 'row', label: 'walls on the ray, nearest first' }, lit: LIT },
      *steps({ lamp, walls }) {
        const town = around(lamp, walls), { ends, place, dirs, count } = town, n = walls.length, lit = walls.map(() => false), row = [], all = range(0, n), at = (k) => name([dirs[k][0] + lamp[0], dirs[k][1] + lamp[1]])
        const behind = (w, e, a) => (side(ends[a], ends[w][e]) || side(ends[a], ends[w][1 - e])) < 0, put = (w) => row.splice(row.filter((a) => behind(w, 0, a)).length, 0, w)
        const cells = () => (row.length ? [...row] : ['·']), over = all.filter((w) => place[2 * w + 1] < place[2 * w]).sort((a, b) => place[2 * a] - place[2 * b])
        over.forEach(put)
        yield { at: over.length ? ['order', 'before'] : 'order', say: `The ends lie in ${count} directions. The turn begins on the left. ${over.length ? `${Walled(over)} ${over.length === 1 ? 'lies' : 'lie'} over this direction, so put ${over.length === 1 ? 'it' : 'them'} into the row first.` : 'No wall lies over this direction, so the row is empty.'}`, vars: {}, cellar: cellar(lamp, walls, town, { tone: { now: over } }), row: { cells: cells() }, lit: litRow(lit) }
        for (let k = 0; k < count; k++) {
          const gone = all.filter((w) => place[2 * w + 1] === k), come = all.filter((w) => place[2 * w] === k)
          for (const w of gone) row.splice(row.indexOf(w), 1)
          come.forEach(put)
          const first = row.length ? row[0] : -1
          if (first >= 0) lit[first] = true
          yield { at: [...(gone.length ? ['leave'] : []), ...(come.length ? ['enter'] : []), ...(first >= 0 ? ['lit'] : [])], say: `The ray is at ${at(k)}.${gone.length ? ` ${Walled(gone)} ${gone.length === 1 ? 'ends' : 'end'} here.` : ''}${come.length ? ` ${Walled(come)} ${come.length === 1 ? 'begins' : 'begin'} here.` : ''} ${first >= 0 ? `The nearest is now wall ${first}, and it gets light.` : 'No wall is on the ray now.'}`, vars: { k }, cellar: cellar(lamp, walls, town, { ray: k, slice: k, tone: { now: first >= 0 ? [first] : [], pair: row.slice(1), good: all.filter((w) => lit[w] && !row.includes(w)) } }), row: { cells: cells(), tone: first >= 0 ? { now: [0] } : {} }, lit: litRow(lit, first) }
        }
        yield { at: 'done', say: `The ray has turned once around. ${Walled(all.filter((w) => lit[w]))} ${lit.filter(Boolean).length === 1 ? 'gets' : 'get'} light.`, vars: {}, cellar: cellar(lamp, walls, town, { tone: { good: all.filter((w) => lit[w]), gone: all.filter((w) => !lit[w]) } }), row: { cells: cells() }, lit: litRow(lit) }
        return lit
      },
      code: {
        python: `
from math import atan2
def around(lamp, walls):                 # the walls as seen from the lamp
    ends, order = [], []
    for w, (x, y, u, v) in enumerate(walls):
        p, q = (x - lamp[0], y - lamp[1]), (u - lamp[0], v - lamp[1])
        if p[0] * q[1] < p[1] * q[0]:
            p, q = q, p                  # turning left, p comes first
        ends.append((p, q))
        order += [(atan2(p[1], p[0]), 2 * w), (atan2(q[1], q[0]), 2 * w + 1)]
    place, count, last = [0] * len(order), 0, -9.0
    for angle, e in sorted(order):                           #@ order
        if angle - last > 1e-12:         # a new direction
            count += 1
            last = angle
        place[e] = count - 1             # the number of the direction of this end
    return ends, place, count
def side(wall, p):                       # below 0 if p is behind the line of this wall
    (x, y), (u, v) = wall
    return (u - x) * (p[1] - y) - (v - y) * (p[0] - x)
def lit_walls(lamp, walls):
    ends, place, count = around(lamp, walls)
    row, lit = [], [False] * len(walls)  # row: the walls on the ray, nearest first

    def spot(w, k):                      # how many walls in the row are before end k of w
        here, other = ends[w][k], ends[w][1 - k]
        low, high = 0, len(row)
        while low < high:
            mid = (low + high) // 2
            wall = ends[row[mid]]
            if (side(wall, here) or side(wall, other)) < 0:
                low = mid + 1
            else:
                high = mid
        return low

    first, last = [[] for _ in range(count)], [[] for _ in range(count)]
    for w in range(len(walls)):
        first[place[2 * w]].append(w)
        last[place[2 * w + 1]].append(w)
    for k in range(count):
        for w in first[k]:
            if place[2 * w + 1] < k:     # it lies over the direction where the turn begins
                row.insert(spot(w, 0), w)                    #@ before
    for k in range(count):
        for w in last[k]:
            row.pop(spot(w, 1))                              #@ leave
        for w in first[k]:
            row.insert(spot(w, 0), w)                        #@ enter
        if row:
            lit[row[0]] = True                               #@ lit
    return lit                                               #@ done
`,
        js: `
function around(lamp, walls) {           // the walls as seen from the lamp
  const ends = [], order = [], place = [];
  walls.forEach(([x, y, u, v], w) => {
    let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]];
    if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p];          // turning left, p comes first
    ends.push([p, q]);
    order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]);
  });
  order.sort((a, b) => a[0] - b[0]);                         //@ order
  let count = 0, last = -9;
  for (const [angle, e] of order) {
    if (angle - last > 1e-12) {          // a new direction
      count++;
      last = angle;
    }
    place[e] = count - 1;                // the number of the direction of this end
  }
  return { ends, place, count };
}
// Below 0 if the place [a, b] is behind the line of this wall
const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
function litWalls(lamp, walls) {
  const { ends, place, count } = around(lamp, walls);
  const lit = Array(walls.length).fill(false), row = [];     // the walls on the ray

  function spot(w, k) {                  // how many walls in the row are before end k of w
    let low = 0, high = row.length;
    while (low < high) {
      const mid = (low + high) >> 1, wall = ends[row[mid]];
      if ((side(wall, ends[w][k]) || side(wall, ends[w][1 - k])) < 0) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  const first = Array.from({ length: count }, () => []);
  const last = Array.from({ length: count }, () => []);
  walls.forEach((_, w) => {
    first[place[2 * w]].push(w);
    last[place[2 * w + 1]].push(w);
  });
  for (let k = 0; k < count; k++) {
    for (const w of first[k]) {          // does it lie over the direction of the beginning?
      if (place[2 * w + 1] < k) row.splice(spot(w, 0), 0, w);                      //@ before
    }
  }
  for (let k = 0; k < count; k++) {
    for (const w of last[k]) row.splice(spot(w, 1), 1);      //@ leave
    for (const w of first[k]) row.splice(spot(w, 0), 0, w);  //@ enter
    if (row.length) lit[row[0]] = true;                      //@ lit
  }
  return lit;                                                //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static long[][] ends;                  // each wall as seen from the lamp: x, y, u, v
  static int[] place;                    // the number of the direction of each end

  static int around(int[] lamp, int[][] walls) {
    int n = walls.length, count = 0;
    ends = new long[n][];
    place = new int[2 * n];
    double[][] order = new double[2 * n][];
    for (int w = 0; w < n; w++) {
      long x = walls[w][0] - lamp[0], y = walls[w][1] - lamp[1];
      long u = walls[w][2] - lamp[0], v = walls[w][3] - lamp[1];
      // Turning left, the first end comes first
      long[] e = x * v > y * u ? new long[] {x, y, u, v} : new long[] {u, v, x, y};
      ends[w] = e;
      order[2 * w] = new double[] {Math.atan2(e[1], e[0]), 2 * w};
      order[2 * w + 1] = new double[] {Math.atan2(e[3], e[2]), 2 * w + 1};
    }
    Arrays.sort(order, (a, b) -> Double.compare(a[0], b[0]));                      //@ order
    double last = -9;
    for (double[] o : order) {
      if (o[0] - last > 1e-12) {         // a new direction
        count++;
        last = o[0];
      }
      place[(int) o[1]] = count - 1;
    }
    return count;
  }
  // Below 0 if the place (a, b) is behind the line of wall e
  static long side(long[] e, long a, long b) {
    return (e[2] - e[0]) * (b - e[1]) - (e[3] - e[1]) * (a - e[0]);
  }
  static List<Integer> row;              // the walls on the ray, nearest first

  // How many walls in the row are before wall w, seen at its first or its last end?
  static int spot(int w, boolean first) {
    long[] e = ends[w];
    int low = 0, high = row.size();
    while (low < high) {
      int mid = (low + high) / 2;
      long[] wall = ends[row.get(mid)];
      long one = side(wall, e[0], e[1]), two = side(wall, e[2], e[3]);
      long here = first ? one : two, other = first ? two : one;
      if (here < 0 || here == 0 && other < 0) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static boolean[] litWalls(int[] lamp, int[][] walls) {
    int count = around(lamp, walls), n = walls.length;
    boolean[] lit = new boolean[n];
    row = new ArrayList<>();
    List<List<Integer>> first = new ArrayList<>(), last = new ArrayList<>();
    for (int k = 0; k < count; k++) {
      first.add(new ArrayList<>());
      last.add(new ArrayList<>());
    }
    for (int w = 0; w < n; w++) {
      first.get(place[2 * w]).add(w);
      last.get(place[2 * w + 1]).add(w);
    }
    for (int k = 0; k < count; k++) {
      for (int w : first.get(k)) {       // does it lie over the direction of the beginning?
        if (place[2 * w + 1] < k) row.add(spot(w, true), w);                       //@ before
      }
    }
    for (int k = 0; k < count; k++) {
      for (int w : last.get(k)) row.remove(spot(w, false));  //@ leave
      for (int w : first.get(k)) row.add(spot(w, true), w);  //@ enter
      if (!row.isEmpty()) lit[row.get(0)] = true;            //@ lit
    }
    return lit;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

using Point = pair<long long, long long>;
using Wall = pair<Point, Point>;

struct Around {                          // the walls as seen from the lamp
  vector<Wall> ends;
  vector<int> place;                     // the number of the direction of each end
  int count = 0;
  Around(const vector<int>& lamp, const vector<vector<int>>& walls) {
    place.resize(2 * walls.size());
    vector<pair<double, int>> order;
    for (const auto& w : walls) {
      Point p = {w[0] - lamp[0], w[1] - lamp[1]}, q = {w[2] - lamp[0], w[3] - lamp[1]};
      if (p.first * q.second < p.second * q.first) swap(p, q);                     // p first
      ends.push_back({p, q});
      for (Point e : {p, q}) order.push_back({atan2(e.second, e.first), order.size()});
    }
    sort(order.begin(), order.end());                        //@ order
    double last = -9;
    for (auto [angle, e] : order) {
      if (angle - last > 1e-12) {        // a new direction
        count++;
        last = angle;
      }
      place[e] = count - 1;
    }
  }
};
// Below 0 if p is behind the line of this wall
long long side(const Wall& w, Point p) {
  auto [a, b] = w;
  long long x = b.first - a.first, y = b.second - a.second;
  return x * (p.second - a.second) - y * (p.first - a.first);
}
vector<bool> litWalls(const vector<int>& lamp, const vector<vector<int>>& walls) {
  Around all(lamp, walls);
  int n = walls.size();
  vector<bool> lit(n);
  vector<int> row;                       // the walls on the ray, nearest first
  // How many walls in the row are before wall w, seen at its end k?
  auto spot = [&](int w, int k) {
    Point here = k ? all.ends[w].second : all.ends[w].first;
    Point other = k ? all.ends[w].first : all.ends[w].second;
    int low = 0, high = row.size();
    while (low < high) {
      int mid = (low + high) / 2;
      long long s = side(all.ends[row[mid]], here);
      if (s == 0) s = side(all.ends[row[mid]], other);
      if (s < 0) low = mid + 1;
      else high = mid;
    }
    return row.begin() + low;
  };
  vector<vector<int>> first(all.count), last(all.count);
  for (int w = 0; w < n; w++) {
    first[all.place[2 * w]].push_back(w);
    last[all.place[2 * w + 1]].push_back(w);
  }
  for (int k = 0; k < all.count; k++) {
    for (int w : first[k]) {             // does it lie over the direction of the beginning?
      if (all.place[2 * w + 1] < k) row.insert(spot(w, 0), w);                     //@ before
    }
  }
  for (int k = 0; k < all.count; k++) {
    for (int w : last[k]) row.erase(spot(w, 1));             //@ leave
    for (int w : first[k]) row.insert(spot(w, 0), w);        //@ enter
    if (!row.empty()) lit[row[0]] = true;                    //@ lit
  }
  return lit;                                                //@ done
}
`,
      },
    },
    {
      id: 'a-tree-over-the-slices',
      name: 'A tree over the slices that keeps one wall per node',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each wall goes to at most 2 · log n nodes, about 32, and is compared with one wall at each of them. At the end every node hands its wall down once. There is no row in which entries have to move.',
      idea: [
        'Number the slices and build a tree over them: each node stands for a stretch of slices, each half of it for a child. A wall lies over a stretch of slices too, and this stretch can be put together from a few nodes.',
        'At each of these nodes only the nearest wall is of interest. All walls that come to a node lie over all of its slices, so they can be compared, and the same one is the nearest in the whole stretch. The other one is dropped.',
        'At the end go from the top to the bottom. Each node hands its wall to both children, and they keep the nearer one. At a single slice the wall is left that gets the light.',
        'The walls can come in any order. A wall over the beginning of the counting is put in as two stretches.',
      ],
      right: 'In one slice, every wall that lies there has been put into exactly one node above it. So the nearest of the walls kept on the way from the top to the slice is the nearest of all, because a wall is only dropped for one that is nearer in all slices of the node.',
      use: 'When no order of the walls is given and you do not want to remove anything. The same tree keeps the best line of many in a stretch, if two lines cross at most once.',
      views: { cellar: CELLAR, tree: { type: 'tree', label: 'nearest wall per node, slices from 0 below' }, lit: LIT },
      *steps({ lamp, walls }) {
        const town = around(lamp, walls), { ends, place, count } = town, n = walls.length, lit = walls.map(() => false)
        let size = 1
        while (size < count) size *= 2
        const best = Array(2 * size).fill(-1), notes = Object.fromEntries(range(0, count).map((k) => [size + k - 1, `${k}`])), tree = (tone = {}) => ({ cells: best.slice(1).map((v) => (v < 0 ? '·' : v)), notes, tone })
        const keep = (k, w) => { const better = best[k] < 0 || nearer(ends[w], ends[best[k]]); if (better) best[k] = w; return better }
        yield { at: 'order', say: `The ends of the walls lie in ${count} directions, so there are ${count} slices, counted from 0. The tree has one place for each of them at the bottom.`, vars: {}, cellar: cellar(lamp, walls, town), tree: tree(), lit: litRow(lit) }
        for (let w = 0; w < n; w++) {
          const a = place[2 * w], b = place[2 * w + 1], took = [], lost = []
          for (let [l, r] of a < b ? [[a, b]] : [[a, count], [0, b]]) for (l += size, r += size; l < r; l >>= 1, r >>= 1) { if (l & 1) (keep(l, w) ? took : lost).push(l++); if (r & 1) (keep(--r, w) ? took : lost).push(r) }
          const all = range(0, count).filter((k) => there(town, w, k)), nodes = took.length + lost.length
          yield { at: 'put', say: `Wall ${w} lies over ${all.length === 1 ? 'slice' : 'slices'} ${list(all)}. ${nodes === 1 ? 'One node is enough for that' : `${nodes} nodes make up this stretch`}. ${lost.length ? `${took.length ? `${took.length} of them ${took.length === 1 ? 'keeps' : 'keep'} it, at ${lost.length === 1 ? 'the other one' : 'the others'} a nearer wall stays.` : 'A nearer wall stays there, so this one is dropped.'}` : nodes === 1 ? 'The node keeps it.' : 'All of them keep it.'}`, vars: { w }, cellar: cellar(lamp, walls, town, { tone: { now: [w] } }), tree: tree({ ...(took.length ? { now: took.map((k) => k - 1) } : {}), ...(lost.length ? { bad: lost.map((k) => k - 1) } : {}) }), lit: litRow(lit) }
        }
        const fresh = []
        for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0 && (k < size || k - size < count) && best[k] !== best[k >> 1] && keep(k, best[k >> 1])) fresh.push(k - 1)
        yield { at: 'down', say: 'Now go from the top to the bottom. Each node hands its wall to both children, and they keep the nearer one.', vars: {}, cellar: cellar(lamp, walls, town), tree: tree(fresh.length ? { now: fresh } : {}), lit: litRow(lit) }
        for (const w of best.slice(size)) if (w >= 0) lit[w] = true
        yield { at: ['lit', 'done'], say: `The bottom row shows the nearest wall of each slice. ${Walled(range(0, n).filter((w) => lit[w]))} ${lit.filter(Boolean).length === 1 ? 'gets' : 'get'} light.`, vars: {}, cellar: cellar(lamp, walls, town, { tone: { good: range(0, n).filter((w) => lit[w]), gone: range(0, n).filter((w) => !lit[w]) } }), tree: tree({ good: range(0, count).filter((k) => best[size + k] >= 0).map((k) => size + k - 1) }), lit: litRow(lit) }
        return lit
      },
      code: {
        python: `
from math import atan2
def around(lamp, walls):                 # the walls as seen from the lamp
    ends, order = [], []
    for w, (x, y, u, v) in enumerate(walls):
        p, q = (x - lamp[0], y - lamp[1]), (u - lamp[0], v - lamp[1])
        if p[0] * q[1] < p[1] * q[0]:
            p, q = q, p                  # turning left, p comes first
        ends.append((p, q))
        order += [(atan2(p[1], p[0]), 2 * w), (atan2(q[1], q[0]), 2 * w + 1)]
    place, count, last = [0] * len(order), 0, -9.0
    for angle, e in sorted(order):                           #@ order
        if angle - last > 1e-12:         # a new direction
            count += 1
            last = angle
        place[e] = count - 1             # the number of the direction of this end
    return ends, place, count
def side(wall, p):                       # below 0 if p is behind the line of this wall
    (x, y), (u, v) = wall
    return (u - x) * (p[1] - y) - (v - y) * (p[0] - x)

def nearer(a, b):                        # for two walls that lie in the same slice
    return (side(a, b[0]) <= 0 and side(a, b[1]) <= 0
            or side(b, a[0]) >= 0 and side(b, a[1]) >= 0)
def lit_walls(lamp, walls):
    ends, place, count = around(lamp, walls)
    size = 1
    while size < count:
        size *= 2
    best = [-1] * (2 * size)             # best[1] is the top, the slices begin at best[size]

    def keep(k, w):
        if best[k] < 0 or nearer(ends[w], ends[best[k]]):
            best[k] = w

    for w in range(len(walls)):
        a, b = place[2 * w], place[2 * w + 1]
        for low, high in [(a, b)] if a < b else [(a, count), (0, b)]:
            low, high = low + size, high + size
            while low < high:
                if low & 1:
                    keep(low, w)                             #@ put
                    low += 1
                if high & 1:
                    high -= 1
                    keep(high, w)                            #@ put
                low, high = low // 2, high // 2
    for k in range(2, 2 * size):
        if best[k // 2] >= 0:
            keep(k, best[k // 2])                            #@ down
    lit = [False] * len(walls)
    for w in best[size:]:
        if w >= 0:
            lit[w] = True                                    #@ lit
    return lit                                               #@ done
`,
        js: `
function around(lamp, walls) {           // the walls as seen from the lamp
  const ends = [], order = [], place = [];
  walls.forEach(([x, y, u, v], w) => {
    let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]];
    if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p];          // turning left, p comes first
    ends.push([p, q]);
    order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]);
  });
  order.sort((a, b) => a[0] - b[0]);                         //@ order
  let count = 0, last = -9;
  for (const [angle, e] of order) {
    if (angle - last > 1e-12) {          // a new direction
      count++;
      last = angle;
    }
    place[e] = count - 1;                // the number of the direction of this end
  }
  return { ends, place, count };
}
// Below 0 if the place [a, b] is behind the line of this wall
const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);

function nearer(a, b) {                  // for two walls that lie in the same slice
  return (side(a, b[0]) <= 0 && side(a, b[1]) <= 0)
    || (side(b, a[0]) >= 0 && side(b, a[1]) >= 0);
}
function litWalls(lamp, walls) {
  const { ends, place, count } = around(lamp, walls);
  let size = 1;
  while (size < count) size *= 2;
  const best = Array(2 * size).fill(-1); // best[1]: the top, from best[size] on: the slices

  function keep(k, w) {
    if (best[k] < 0 || nearer(ends[w], ends[best[k]])) best[k] = w;
  }

  function put(low, high, w) {           // for all slices from low to high - 1
    low += size;
    high += size;
    for (; low < high; low >>= 1, high >>= 1) {
      if (low & 1) keep(low++, w);                           //@ put
      if (high & 1) keep(--high, w);                         //@ put
    }
  }

  for (let w = 0; w < walls.length; w++) {
    const a = place[2 * w], b = place[2 * w + 1];
    if (a < b) {
      put(a, b, w);
    } else {
      put(a, count, w);
      put(0, b, w);
    }
  }
  for (let k = 2; k < 2 * size; k++) {
    if (best[k >> 1] >= 0) keep(k, best[k >> 1]);            //@ down
  }
  const lit = Array(walls.length).fill(false);
  for (let k = size; k < 2 * size; k++) {
    if (best[k] >= 0) lit[best[k]] = true;                   //@ lit
  }
  return lit;                                                //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[][] ends;                  // each wall as seen from the lamp: x, y, u, v
  static int[] place;                    // the number of the direction of each end

  static int around(int[] lamp, int[][] walls) {
    int n = walls.length, count = 0;
    ends = new long[n][];
    place = new int[2 * n];
    double[][] order = new double[2 * n][];
    for (int w = 0; w < n; w++) {
      long x = walls[w][0] - lamp[0], y = walls[w][1] - lamp[1];
      long u = walls[w][2] - lamp[0], v = walls[w][3] - lamp[1];
      // Turning left, the first end comes first
      long[] e = x * v > y * u ? new long[] {x, y, u, v} : new long[] {u, v, x, y};
      ends[w] = e;
      order[2 * w] = new double[] {Math.atan2(e[1], e[0]), 2 * w};
      order[2 * w + 1] = new double[] {Math.atan2(e[3], e[2]), 2 * w + 1};
    }
    Arrays.sort(order, (a, b) -> Double.compare(a[0], b[0]));                      //@ order
    double last = -9;
    for (double[] o : order) {
      if (o[0] - last > 1e-12) {         // a new direction
        count++;
        last = o[0];
      }
      place[(int) o[1]] = count - 1;
    }
    return count;
  }
  // Below 0 if the place (a, b) is behind the line of wall e
  static long side(long[] e, long a, long b) {
    return (e[2] - e[0]) * (b - e[1]) - (e[3] - e[1]) * (a - e[0]);
  }

  static boolean nearer(long[] a, long[] b) {                // for two walls in one slice
    return side(a, b[0], b[1]) <= 0 && side(a, b[2], b[3]) <= 0
        || side(b, a[0], a[1]) >= 0 && side(b, a[2], a[3]) >= 0;
  }
  static int[] best;                     // best[1] is the top, the slices begin at best[size]

  static void keep(int k, int w) {
    if (best[k] < 0 || nearer(ends[w], ends[best[k]])) best[k] = w;
  }

  static void put(int low, int high, int w) {                // slices from low to high - 1
    low += best.length / 2;
    high += best.length / 2;
    for (; low < high; low /= 2, high /= 2) {
      if (low % 2 == 1) keep(low++, w);                      //@ put
      if (high % 2 == 1) keep(--high, w);                    //@ put
    }
  }

  static boolean[] litWalls(int[] lamp, int[][] walls) {
    int count = around(lamp, walls), size = 1;
    while (size < count) size *= 2;
    best = new int[2 * size];
    Arrays.fill(best, -1);
    for (int w = 0; w < walls.length; w++) {
      int a = place[2 * w], b = place[2 * w + 1];
      if (a < b) {
        put(a, b, w);
      } else {
        put(a, count, w);
        put(0, b, w);
      }
    }
    for (int k = 2; k < 2 * size; k++) {
      if (best[k / 2] >= 0) keep(k, best[k / 2]);            //@ down
    }
    boolean[] lit = new boolean[walls.length];
    for (int k = size; k < 2 * size; k++) {
      if (best[k] >= 0) lit[best[k]] = true;                 //@ lit
    }
    return lit;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

using Point = pair<long long, long long>;
using Wall = pair<Point, Point>;

struct Around {                          // the walls as seen from the lamp
  vector<Wall> ends;
  vector<int> place;                     // the number of the direction of each end
  int count = 0;
  Around(const vector<int>& lamp, const vector<vector<int>>& walls) {
    place.resize(2 * walls.size());
    vector<pair<double, int>> order;
    for (const auto& w : walls) {
      Point p = {w[0] - lamp[0], w[1] - lamp[1]}, q = {w[2] - lamp[0], w[3] - lamp[1]};
      if (p.first * q.second < p.second * q.first) swap(p, q);                     // p first
      ends.push_back({p, q});
      for (Point e : {p, q}) order.push_back({atan2(e.second, e.first), order.size()});
    }
    sort(order.begin(), order.end());                        //@ order
    double last = -9;
    for (auto [angle, e] : order) {
      if (angle - last > 1e-12) {        // a new direction
        count++;
        last = angle;
      }
      place[e] = count - 1;
    }
  }
};
// Below 0 if p is behind the line of this wall
long long side(const Wall& w, Point p) {
  auto [a, b] = w;
  long long x = b.first - a.first, y = b.second - a.second;
  return x * (p.second - a.second) - y * (p.first - a.first);
}

bool nearer(const Wall& a, const Wall& b) {                  // for two walls in one slice
  return (side(a, b.first) <= 0 && side(a, b.second) <= 0)
      || (side(b, a.first) >= 0 && side(b, a.second) >= 0);
}
vector<bool> litWalls(const vector<int>& lamp, const vector<vector<int>>& walls) {
  Around all(lamp, walls);
  int n = walls.size(), size = 1;
  while (size < all.count) size *= 2;
  vector<int> best(2 * size, -1);        // best[1] is the top, the slices begin at best[size]
  auto keep = [&](int k, int w) {
    if (best[k] < 0 || nearer(all.ends[w], all.ends[best[k]])) best[k] = w;
  };
  auto put = [&](int low, int high, int w) {                 // slices from low to high - 1
    low += size;
    high += size;
    for (; low < high; low /= 2, high /= 2) {
      if (low % 2 == 1) keep(low++, w);                      //@ put
      if (high % 2 == 1) keep(--high, w);                    //@ put
    }
  };
  for (int w = 0; w < n; w++) {
    int a = all.place[2 * w], b = all.place[2 * w + 1];
    if (a < b) {
      put(a, b, w);
    } else {
      put(a, all.count, w);
      put(0, b, w);
    }
  }
  for (int k = 2; k < 2 * size; k++) {
    if (best[k / 2] >= 0) keep(k, best[k / 2]);              //@ down
  }
  vector<bool> lit(n);
  for (int k = size; k < 2 * size; k++) {
    if (best[k] >= 0) lit[best[k]] = true;                   //@ lit
  }
  return lit;                                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only looks at the middle of a wall',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  return ends.map(([p, q], w) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return !ends.some((e, v) => v !== w && cross(e[0], m) > 0 && cross(m, e[1]) > 0 && side(e, m) < 0); });
}
`,
    },
    {
      name: 'Only looks at the two ends of a wall',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  return ends.map((e, w) => e.some((p) => !ends.some((f, v) => v !== w && cross(f[0], p) >= 0 && cross(p, f[1]) >= 0 && side(f, p) < 0)));
}
`,
    },
    {
      name: 'Compares the distance to the middle of the walls',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const far = ends.map(([p, q]) => (p[0] + q[0]) ** 2 + (p[1] + q[1]) ** 2), nearer = (a, b) => far[a] < far[b];
  const lit = Array(n).fill(false), best = Array(262144).fill(-1), size = 131072, keep = (k, w) => { if (best[k] < 0 || nearer(w, best[k])) best[k] = w; };
  const put = (l, r, w) => { for (l += size, r += size; l < r; l >>= 1, r >>= 1) { if (l & 1) keep(l++, w); if (r & 1) keep(--r, w); } };
  for (let w = 0; w < n; w++) { const a = place[2 * w], b = place[2 * w + 1]; if (a < b) put(a, b, w); else { put(a, count, w); put(0, b, w); } }
  for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0) keep(k, best[k >> 1]);
  for (let k = size; k < 2 * size; k++) if (best[k] >= 0) lit[best[k]] = true;
  return lit;
}
`,
    },
    {
      name: 'Forgets the walls across the starting direction',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const nearer = (w, b) => { const a = ends[w], c = ends[b]; return (side(a, c[0]) <= 0 && side(a, c[1]) <= 0) || (side(c, a[0]) >= 0 && side(c, a[1]) >= 0); };
  const lit = Array(n).fill(false), best = Array(262144).fill(-1), size = 131072, keep = (k, w) => { if (best[k] < 0 || nearer(w, best[k])) best[k] = w; };
  const put = (l, r, w) => { for (l += size, r += size; l < r; l >>= 1, r >>= 1) { if (l & 1) keep(l++, w); if (r & 1) keep(--r, w); } };
  for (let w = 0; w < n; w++) { const a = place[2 * w], b = place[2 * w + 1]; put(a, b, w); }
  for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0) keep(k, best[k >> 1]);
  for (let k = size; k < 2 * size; k++) if (best[k] >= 0) lit[best[k]] = true;
  return lit;
}
`,
    },
    {
      name: 'Counts light that arrives in a single point',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const nearer = (w, b) => { const a = ends[w], c = ends[b]; return (side(a, c[0]) <= 0 && side(a, c[1]) <= 0) || (side(c, a[0]) >= 0 && side(c, a[1]) >= 0); };
  const lit = Array(n).fill(false), best = Array(262144).fill(-1), size = 131072, keep = (k, w) => { if (best[k] < 0 || nearer(w, best[k])) best[k] = w; };
  const put = (l, r, w) => { for (l += size, r += size; l < r; l >>= 1, r >>= 1) { if (l & 1) keep(l++, w); if (r & 1) keep(--r, w); } };
  for (let w = 0; w < n; w++) { const a = place[2 * w], b = place[2 * w + 1]; if (a < b) put(a, b, w); else { put(a, count, w); put(0, b, w); } }
  for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0) keep(k, best[k >> 1]);
  for (let k = size; k < 2 * size; k++) if (best[k] >= 0) lit[best[k]] = true;
  best.fill(-1);
  for (let w = 0; w < n; w++) { const a = place[2 * w], b = place[2 * w + 1]; if (a < b) put(a + 1, b, w); else { put(a + 1, count, w); put(0, b, w); } }
  for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0) keep(k, best[k >> 1]);
  for (let k = size; k < 2 * size; k++) if (best[k] >= 0) lit[best[k]] = true;
  return lit;
}
`,
    },
    {
      name: 'Expects one wall to hide another alone',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (p[0] * q[1] < p[1] * q[0]) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
  const nearer = (w, b) => { const a = ends[w], c = ends[b]; return (side(a, c[0]) <= 0 && side(a, c[1]) <= 0) || (side(c, a[0]) >= 0 && side(c, a[1]) >= 0); };
  const over = (v, k) => { const a = place[2 * v], b = place[2 * v + 1]; return a < b ? a <= k && k < b : k >= a || k < b; };
  return ends.map((_, w) => !ends.some((_, v) => { if (v === w || !over(v, place[2 * w]) || !nearer(v, w)) return false; for (let k = place[2 * w]; k !== place[2 * w + 1]; k = (k + 1) % count) if (!over(v, k)) return false; return true; }));
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function litWalls(lamp, walls) {
  const ends = [], order = [], place = [], n = walls.length;
  walls.forEach(([x, y, u, v], w) => { let p = [x - lamp[0], y - lamp[1]], q = [u - lamp[0], v - lamp[1]]; if (Math.imul(p[0], q[1]) < Math.imul(p[1], q[0])) [p, q] = [q, p]; ends.push([p, q]); order.push([Math.atan2(p[1], p[0]), 2 * w], [Math.atan2(q[1], q[0]), 2 * w + 1]); });
  let count = 0, last = -9;
  for (const [angle, e] of order.sort((a, b) => a[0] - b[0])) { if (angle - last > 1e-12) { count++; last = angle; } place[e] = count - 1; }
  const side = ([[x, y], [u, v]], [a, b]) => (Math.imul(u - x, b - y) - Math.imul(v - y, a - x)) | 0;
  const nearer = (w, b) => { const a = ends[w], c = ends[b]; return (side(a, c[0]) <= 0 && side(a, c[1]) <= 0) || (side(c, a[0]) >= 0 && side(c, a[1]) >= 0); };
  const lit = Array(n).fill(false), best = Array(262144).fill(-1), size = 131072, keep = (k, w) => { if (best[k] < 0 || nearer(w, best[k])) best[k] = w; };
  const put = (l, r, w) => { for (l += size, r += size; l < r; l >>= 1, r >>= 1) { if (l & 1) keep(l++, w); if (r & 1) keep(--r, w); } };
  for (let w = 0; w < n; w++) { const a = place[2 * w], b = place[2 * w + 1]; if (a < b) put(a, b, w); else { put(a, count, w); put(0, b, w); } }
  for (let k = 2; k < 2 * size; k++) if (best[k >> 1] >= 0) keep(k, best[k >> 1]);
  for (let k = size; k < 2 * size; k++) if (best[k] >= 0) lit[best[k]] = true;
  return lit;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ends alone are not enough', text: 'A wall can be hidden at both ends and still get light in the middle, through a gap between two others. And it can be hidden in the middle and lit at both ends. Look at every slice, not at chosen places of the wall.', wrong: 'Only looks at the two ends of a wall', shows: { lamp: [0, 0], walls: [[-9, 8, 9, 8], [-7, 3, -1, 3], [1, 3, 8, 3]] } },
    { title: 'Near is not a matter of the middle', text: 'A long wall can pass close to the lamp although its middle is far away. Neither the middle nor the nearest end says which wall stands before the other. Only their order on a common ray does.', wrong: 'Compares the distance to the middle of the walls', shows: { lamp: [0, 0], walls: [[2, -1, 30, 9], [7, 6, 8, 3], [6, -1, 5, 0]] } },
    { title: 'The turn has to begin somewhere', text: 'A wall can lie over the direction in which the counting begins. Its last direction then has a smaller number than its first one, and a loop from first to last does nothing at all.', wrong: 'Forgets the walls across the starting direction', shows: { lamp: [4, 1], walls: [[1, 5, 1, -2]] } },
    { title: 'Light in a single point', text: 'Where two walls meet, the ray through this point touches both only with their ends. Whoever shoots a ray exactly there finds the wall behind and calls it lit. Look between the directions, not along them.', wrong: 'Counts light that arrives in a single point', shows: { lamp: [0, -4], walls: [[-3, 2, 3, 2], [-5, 0, 0, -1], [0, -1, 6, 1]] } },
    { title: 'Out before in', text: 'If one wall ends where another begins, take the first one out of the row before you put the second one in. Otherwise two walls are in the row that have no common ray, and comparing them means nothing.' },
  ],
  questions: [
    { q: 'Is it safe to sort by an angle with decimals?', a: 'Here it is. Two different directions with whole numbers up to 200,000 differ by at least 1 / 80,000,000,000, which is 0.0000000000125. An angle in 64 bits is off by about 0.0000000000000004. So everything closer than 0.000000000001 is the same direction. With much larger numbers you would compare by cross products.' },
    { q: 'How do you get the area that is lit?', a: 'In each slice the light fills a triangle between the lamp and the nearest wall. Cut that wall with the two directions of the slice, and add up half the cross products of the cuts. Where no wall is, the light goes on for ever, so you need a frame around everything.' },
    { q: 'Why can the walls not be sorted from near to far once?', a: 'Because there may be no such order. Four walls can stand like the blades of a mill, each one partly before the next. In a single slice there is always an order, and that is all these ways use.' },
    { q: 'What if walls may cross?', a: 'Then two walls can change places within a slice. Either cut them at the crossings first, which can make n² pieces, or watch neighbours in the row, compute when they cross, and treat that as one more event of the turn.' },
    { q: 'What if the lamp moves along a line?', a: 'Then the turn begins anew for each place. Between two places the result stays the same as long as no three ends and the lamp change their order. For films and games the whole turn is done for every picture, which takes a few milliseconds for some hundred walls.' },
  ],
  related: ['do-any-two-segments-cross', 'most-points-within-sight', 'sort-points-around-a-centre', 'do-two-segments-cross'],
}
