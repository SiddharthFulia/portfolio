const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const two = (v) => Math.round(v * 100) / 100 + 0
const name = (p) => `(${p.join(', ')})`.replaceAll('-', '−')
const long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
// Above 0: c lies on the left of the line from p to q
const side = (p, q, c) => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0])
const cornersOf = (pond) => range(0, pond.length >> 1).map((i) => [pond[2 * i], pond[2 * i + 1]])
// Two shapes without dents lie apart if an edge of one of them has the other one completely in front of it
const apart = (a, b) => (a.length === 1 && b.length === 1) || [[a, b], [b, a]].some(([s, o]) => s.length > 2 && s.some((p, i) => o.every((c) => side(p, s[(i + 1) % s.length], c) < 0)))
// Is the straight line from p to q dry?
const dry = (p, q, shapes) => !shapes.some((shape) => {
  const left = shape.find((c) => side(p, q, c) > 0), right = shape.find((c) => side(p, q, c) < 0)
  return left && right && side(left, right, p) > 0 !== side(left, right, q) > 0
})
// The places, the ponds as lists of place numbers, and all dry lines
function meadow({ start, goal, ponds }) {
  const spots = [start, goal], rings = []
  for (const pond of ponds) { const own = cornersOf(pond); rings.push(range(spots.length, spots.length + own.length)); spots.push(...own) }
  const shapes = ponds.map(cornersOf), roads = spots.map(() => [])
  spots.forEach((p, i) => spots.forEach((q, j) => { if (i !== j && dry(p, q, shapes)) roads[i].push(j) }))
  return { spots, rings, roads }
}
// Places in the order in which they are reached: [place, the one before it, length of the way]
function reached({ spots, roads }) {
  const far = spots.map((_, i) => (i ? Infinity : 0)), from = spots.map(() => -1), done = new Set(), out = []
  while (!done.has(1)) {
    const i = range(0, spots.length).filter((v) => !done.has(v)).reduce((a, b) => (far[b] < far[a] ? b : a))
    done.add(i); out.push([i, from[i], far[i]])
    for (const j of roads[i]) if (far[i] + long(spots[i], spots[j]) < far[j] - 1e-12) { far[j] = far[i] + long(spots[i], spots[j]); from[j] = i }
  }
  return out
}
function wayTo(list, i) { const back = new Map(list.map(([a, b]) => [a, b])), out = []; for (; i >= 0; i = back.get(i)) out.unshift(i); return out }
const picture = ({ spots, rings }, lines = [], tone = {}) => {
  const used = new Set(lines.map(([a, b]) => [a, b].sort((x, y) => x - y).join())), edges = rings.flatMap((ring) => ring.map((i, k) => [i, ring[(k + 1) % ring.length], 'kept'])).filter(([a, b]) => !used.has([a, b].sort((x, y) => x - y).join()))
  return { points: spots, lines: [...edges, ...lines], tone: { kept: rings.flat(), good: [0, 1], ...tone } }
}
const MEADOW = { type: 'plane', label: 'the meadow with its ponds' }
const WAY = { type: 'line', label: 'length of the way so far' }
const pathOf = (way, tone) => range(1, way.length).map((k) => [way[k - 1], way[k], tone])
const scale = (list, k) => { const top = Math.ceil(list.at(-1)[2]) + 1, points = [...new Set(list.slice(0, k).map((v) => two(v[2])))]; return { from: 0, to: top, points, at: points.length ? { now: points.at(-1) } : {}, tone: { kept: points.slice(0, -1), now: points.slice(-1) } } }
// Both ways end with the same search through the finished network
function* walk(land, marks) {
  const list = reached(land)
  for (const [k, [i, , far]] of list.entries()) {
    const way = wayTo(list, i), all = list.slice(0, k + 1).flatMap(([a, b]) => (b < 0 ? [] : [[b, a, 'pair']])).filter(([a, b]) => !way.some((v, m) => m && v === b && way[m - 1] === a))
    if (i === 1) { yield { at: marks.done, say: `The nearest open place is the goal. Nothing that is still open can lead there on a shorter way: ${two(far)}.`, vars: {}, field: picture(land, pathOf(way, 'good')), way: scale(list, k + 1) }; return far }
    yield { at: marks.nearest, say: i ? `The nearest open place is ${name(land.spots[i])}, and the way there is ${two(far)} long. Go on along its ${land.roads[i].length} dry lines.` : `Now walk. Everything begins at the start, and ${land.roads[0].length} dry lines lead on from there.`, vars: {}, field: picture(land, [...all, ...pathOf(way, 'now')], i ? { now: [i] } : {}), way: scale(list, k + 1) }
  }
}

// n corners on whole numbers around [0, 0], against the clock, stretched to the given sizes
function round(n, wide, tall) {
  const s = Math.ceil(Math.sqrt(n / 1.8)) + 2, steps = [], common = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
  for (let x = -s; x <= s; x++) for (let y = 0; y <= s; y++) if ((y > 0 || x > 0) && common(x, y) === 1) steps.push([x, y])
  const half = steps.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[0] - b[0]).slice(0, Math.ceil(n / 2)), all = [...half, ...half.map(([x, y]) => [-x, -y])].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  let x = 0, y = 0
  const way = all.map(([u, v]) => [(x += u), (y += v)]), low = [0, 1].map((k) => Math.min(...way.map((p) => p[k]))), high = [0, 1].map((k) => Math.max(...way.map((p) => p[k]))), grow = [wide, tall].map((f, k) => Math.max(1, Math.floor((2 * f) / (high[k] - low[k]))))
  return way.map((p) => p.map((v, k) => (v - low[k]) * grow[k] - Math.floor(((high[k] - low[k]) * grow[k]) / 2))).slice(0, n)
}
const moved = (shape, x, y) => shape.flatMap(([a, b]) => [a + x, b + y])
// n corners shared out to ponds that stand in a ring, with the start in its middle
function ring(n, ponds) {
  const k = Math.max(1, Math.min(ponds, Math.floor(n / 4))), size = Math.floor(n / k), wide = Math.floor(Math.min(36000, 180000 / k))
  return { start: [0, 0], goal: [99000, 99000], ponds: range(0, k).map((i) => moved(round(size, wide, wide), Math.round(60000 * Math.cos((2 * Math.PI * i) / k)), Math.round(60000 * Math.sin((2 * Math.PI * i) / k)))) }
}
function hull(points) {
  const order = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && side(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return [...half(order), ...half(order.reverse())]
}

export default {
  rank: 30034,
  title: 'Shortest way round the ponds',
  known: ['visibility graph'],
  also: ['shortest path among polygonal obstacles', 'Euclidean shortest path', 'bitangents of convex polygons', 'tangent visibility graph'],
  level: 'very hard',
  sections: ['shortest-paths', 'graph-search'],
  parts: { geometry: 'turning-and-sweeping' },
  tags: ['geometry', 'graph', 'shortest path', 'heap'],
  topics: [],
  about: 'Cross a meadow with dry feet. Find the length of the shortest way from start to goal around ponds without dents.',

  task: [
    'A meadow is full of ponds, and you want to walk from `start` to `goal` with dry feet. Both are places `[x, y]` on dry land. Each pond in `ponds` is a list `x1, y1, x2, y2 …` of its corners, in order against the clock.',
    'No pond has a dent or a flat corner, and no two ponds touch each other. You may walk along the edge of a pond, but not through the water.',
    'Return the length of the shortest way. An answer counts as right if it is off by at most 0.000001, or by at most one millionth of itself if it is larger than 1.',
  ],
  call: {
    name: 'shortestWay',
    takes: {
      start: { type: 'int[]', label: 'Start', min: -100000, max: 100000, least: 2, upTo: 2, most: 2 },
      goal: { type: 'int[]', label: 'Goal', min: -100000, max: 100000, least: 2, upTo: 2, most: 2 },
      ponds: { type: 'int[][]', label: 'Ponds with their corners', min: -100000, max: 100000, least: 0, upTo: 30, most: 3 },
    },
    gives: 'double',
    valid({ start, goal, ponds }) {
      if (ponds.some((p) => p.length < 6 || p.length % 2)) return 'Every pond needs at least three corners, each with x and y.'
      if (ponds.reduce((s, p) => s + p.length / 2, 0) > 3000) return 'The ponds may have 3,000 corners together.'
      const shapes = ponds.map(cornersOf)
      for (const s of shapes) {
        const m = s.length, turn = range(0, m).map((i) => side(s[i], s[(i + 1) % m], s[(i + 2) % m]))
        if (turn.some((t) => t <= 0)) return 'The corners of a pond have to go against the clock, without a dent and without a flat corner.'
        if (range(0, m).filter((i) => { const a = s[(i + 1) % m][0] - s[i][0] || s[(i + 1) % m][1] - s[i][1], b = s[(i + 2) % m][0] - s[(i + 1) % m][0] || s[(i + 2) % m][1] - s[(i + 1) % m][1]; return a > 0 !== b > 0 }).length > 2) return 'The corners of a pond must go around it only once.'
      }
      for (const [i, s] of shapes.entries()) {
        for (const o of shapes.slice(0, i)) if (!apart(s, o)) return 'Two ponds must not touch each other.'
        for (const p of [start, goal]) if (!apart(s, [p])) return 'Start and goal have to lie on dry land, not at the edge of a pond.'
      }
    },
  },
  examples: [
    { in: { start: [0, 5], goal: [15, 2], ponds: [[5, 0, 7, 0, 10, 1, 9, 3], [1, 4, 4, 2, 6, 2, 3, 8]] }, out: 16.264805028, why: 'The way leads below the first pond, over (1, 4), (4, 2) and (6, 2), and then above the second one, over (9, 3). Below both of them it would be 17.32, above both of them 17.66.' },
    { in: { start: [-3, 1], goal: [9, 2], ponds: [[0, 0, 6, 0, 6, 4, 0, 4]] }, out: 12.767828936, why: 'Below the pond: 3.16 to the corner (0, 0), then 6 along the edge, then 3.61 to the goal. Above the pond it is longer.' },
    { in: { start: [0, 0], goal: [13, 0], ponds: [[3, 0, 5, 3, 2, 4], [6, -4, 10, -5, 8, 0]] }, out: 13, why: 'The straight line only touches the two ponds, one at (3, 0) and one at (8, 0). So you can walk straight on.' },
  ],
  limits: [
    { is: 'Up to 30 ponds', so: 'Together they have at most 3,000 corners. That makes 4.5 million lines, and comparing each with every corner takes more than 10 billion steps.' },
    { is: 'x and y from -100,000 to 100,000', so: 'Whether a point lies left or right of a line can be computed with whole numbers of 64 bits. Nothing is rounded, except for the lengths.' },
    { is: 'Start and goal on dry land', so: 'Neither of them lies in the water or on the edge of a pond. They may be the same place.' },
  ],
  hints: [
    'Think of the way as a thread, and pull it tight. Where can it bend?',
    'Only at corners of ponds. So the way is made of straight lines between corners, and the lines that stay dry form a network. Which algorithm finds the shortest way in a network?',
    'A tight thread that bends at a corner hugs the pond there. So a line that leaves a corner into its own pond, or straight away from it, is never used. How many straight lines can touch two ponds without cutting either of them?',
  ],
  asks: {
    views: { field: MEADOW },
    *steps(input) {
      const land = meadow(input), list = reached(land), way = wayTo(list, 1), { spots } = land, straight = long(spots[0], spots[1])
      yield { say: `Two ponds lie between the start at ${name(spots[0])} and the goal at ${name(spots[1])}. Straight on it would be ${two(straight)}, but that is wet.`, field: picture(land, [[0, 1, 'bad']]) }
      yield { say: `A tight way bends only at corners of the ponds. These are the corners that can be reached straight from the start or from the goal.`, field: picture(land, [0, 1].flatMap((i) => land.roads[i].map((j) => [i, j, 'pair']))) }
      yield { say: `The shortest way in this network is ${two(list.at(-1)[2])} long. A part of it runs along the edges.`, field: picture(land, pathOf(way, 'good')) }
    },
  },
  hidden: [
    { name: 'No pond at all', in: { start: [-4, 7], goal: [5, -5], ponds: [] }, breaks: 'Expecting at least one pond. Without any, the way is a straight line, 15 long.' },
    { name: 'You are there already', in: { start: [2, 2], goal: [2, 2], ponds: [[4, 0, 8, 0, 6, 5]] }, breaks: 'Start and goal at the same place. The way is 0 long.' },
    { name: 'Along an edge and straight on', in: { start: [0, 2], goal: [14, 2], ponds: [[4, 2, 6, -2, 10, 2], [11, 3, 13, 3, 12, 6]] }, breaks: 'Taking a line along an edge for a line through the water. All corners of the first pond lie on one side of it or exactly on it.' },
    { name: 'A large square in the way', in: { start: [1, -1], goal: [9, 9], ponds: [[0, 0, 10, 0, 10, 8, 0, 8]] }, breaks: 'Lines between two corners of the same pond. The one from (0, 0) to (10, 8) crosses no edge, and still it is all water.', catches: ['Swims from corner to corner of a pond', 'Never walks along an edge'] },
    { name: 'The detour leads into the next pond', in: { start: [1, 8], goal: [13, 4], ponds: [[6, 5, 10, 4, 10, 9], [1, 7, 5, 4, 6, 6]] }, breaks: 'Going round only those ponds that the straight line crosses. The detour below the first one leads into the second one.', catches: ['Looks only at the ponds on the straight line'] },
    { name: 'Once left, once right', in: { start: [0, 5], goal: [18, 5], ponds: [[4, 4, 6, 4, 6, 12, 4, 12], [11, -2, 13, -2, 13, 6, 11, 6]] }, breaks: 'Keeping all ponds on the same hand. Here the first one is passed below and the second one above.', catches: ['Keeps all ponds on the same side'] },
    { name: 'From one end of the map to the other', in: { start: [100000, 100000], goal: [-100000, -100000], ponds: [[-100000, 100000, -100000, 99000, 99000, -100000, 100000, -100000]] }, breaks: 'Products in 32 bits. The pond lies across the whole map, and the way along the border is exactly 400,000 long.' },
    { name: 'By chance, two hundred corners', size: 200, make: 'random', breaks: 'Always going on where the goal is nearest. The nearest corner can lie in front of the longest edge.', catches: ['Always goes on where the goal is nearest', 'Takes the way with the fewest bends'] },
    { name: 'Largest size, a ring of ponds', size: 3000, make: 'worst', breaks: 'Comparing each line between two corners with every corner. That makes more than 10 billion steps.', catches: ['try-every-line'] },
    { name: 'Largest size, by chance', size: 3000, make: 'random', breaks: 'Comparing each line with every corner, although most of them already end in their own pond.', catches: ['try-every-line'] },
    { name: 'Largest size, one pond, almost round', size: 3000, make: (r, n) => ({ start: [-99000, r.int(-500, 500)], goal: [99000, r.int(-500, 500)], ponds: [moved(round(Math.max(3, n), 90000, 60000), 0, 0)] }), breaks: 'Walking from edge to edge. The way bends at more than a thousand corners.', catches: ['try-every-line', 'Never walks along an edge', 'Swims from corner to corner of a pond'] },
    { name: 'Largest size, walls of water', size: 3000, make: (r, n) => { const k = Math.max(1, Math.min(15, Math.floor(n / 4))); return { start: [-98000, r.int(-50000, 50000)], goal: [98000, r.int(-50000, 50000)], ponds: range(0, k).map((i) => moved(round(Math.floor(n / k), 2500, 40000), Math.round((i - (k - 1) / 2) * 12000), (i % 2 ? 1 : -1) * r.int(33000, 39000))) } }, breaks: 'Passing each pond in the shortest way and looking at the next one only then. The ends of the walls stand now above, now below.', catches: ['try-every-line', 'Keeps all ponds on the same side'] },
  ],
  random(r, n) {
    if (n) {
      const k = Math.max(1, Math.min(30, Math.floor(n / 4))), size = Math.floor(n / k), cells = range(0, 36), at = []
      for (const _ of range(0, k)) at.push(cells.splice(r.int(0, cells.length - 1), 1)[0])
      return { start: [-100000, -100000 + r.int(0, 20000)], goal: [100000, 100000 - r.int(0, 20000)], ponds: at.map((c) => moved(round(size, r.int(2000, 14000), r.int(2000, 14000)), (c % 6) * 32000 - 80000 + r.int(-1500, 1500), Math.floor(c / 6) * 32000 - 80000 + r.int(-1500, 1500))) }
    }
    const size = r.pick([8, 12]), shapes = [], ends = []
    for (const _ of range(0, 8)) {
      const x = r.int(1, size - 1), y = r.int(3, 6), own = hull(range(0, r.int(3, 4)).map(() => [x + r.int(-3, 3), y + r.int(-4, 4)]))
      if (own.length > 2 && shapes.length < 3 && shapes.every((s) => apart(s, own))) shapes.push(own)
    }
    while (ends.length < 2) { const p = [ends.length ? r.int(size - 1, size + 3) : r.int(-3, 1), r.int(0, 9)]; if (shapes.every((s) => apart(s, [p]))) ends.push(p) }
    return { start: ends[0], goal: ends[1], ponds: shapes.map((s) => s.flat()) }
  },
  worst: (n) => ring(n, 30),

  approaches: [
    {
      id: 'try-every-line',
      name: 'Try the line between any two corners',
      time: 'O(n³)', space: 'O(n + e)',
      cost: 'Let n be the number of corners and e the number of dry lines. There are n² / 2 lines, and each one is compared with up to n corners. For 3,000 corners that takes more than 10 billion steps.',
      idea: [
        'The shortest way is like a thread that is pulled tight: it runs straight, and it bends only at corners of ponds. So start, goal and all corners are the places of a network, and a dry straight line between two of them is a road.',
        'Is a line dry? Look at one pond after the other. If all its corners lie on one side of the line, the line misses it or only touches it. If there is a corner on the left and one on the right, join these two: that line runs through the water. If it separates the two ends from each other, then our line goes through the water as well.',
        'At last walk through the network from the start: always go on from the nearest place that is still open, until that place is the goal.',
      ],
      right: 'If a way bends in the middle of the meadow or on an edge, a short cut near the bend makes it shorter. So the shortest one bends only at corners, and all its pieces are dry lines between places. The network holds all of these, and the search finds the shortest way in it.',
      use: 'For a few hundred corners. It does not need to know much about the ponds, only which lines are dry.',
      views: { field: MEADOW, way: WAY },
      *steps(input) {
        const land = meadow(input)
        for (const [i, p] of land.spots.entries()) {
          const on = land.roads[i].filter((j) => j < i)
          if (i) yield { at: on.length ? ['line', 'road'] : 'line', say: `From ${name(p)}, ${i === 1 ? `the line to the start is ${on.length ? 'dry' : 'not dry'}` : `${on.length} of the ${i} lines to earlier places ${on.length === 1 ? 'is' : 'are'} dry`}.`, vars: { i }, field: picture(land, on.map((j) => [i, j, 'now']), { now: [i], pair: on.filter((j) => j > 1) }), way: scale(reached(land), 0) }
        }
        return yield* walk(land, { nearest: ['nearest', 'on'], done: ['nearest', 'done'] })
      },
      code: {
        python: `
from heapq import heappop, heappush
from math import dist, inf

def shortest_way(start, goal, ponds):
    shapes = [list(zip(pond[::2], pond[1::2])) for pond in ponds]
    places = [tuple(start), tuple(goal)] + [c for shape in shapes for c in shape]

    def side(p, q, c):                   # above 0: c lies on the left of the line from p to q
        return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0])

    def dry(p, q):
        for shape in shapes:
            left = right = None
            for c in shape:
                turn = side(p, q, c)
                if turn > 0:
                    left = c
                elif turn < 0:
                    right = c
            # The line cuts this pond. Does it do that between p and q?
            if left and right and (side(left, right, p) > 0) != (side(left, right, q) > 0):
                return False
        return True

    roads = [[] for _ in places]
    for i in range(len(places)):
        for j in range(i):
            if dry(places[i], places[j]):                    #@ line
                size = dist(places[i], places[j])            #@ road
                roads[i].append((j, size))                   #@ road
                roads[j].append((i, size))                   #@ road

    far = [inf] * len(places)
    far[0], queue = 0, [(0, 0)]
    while True:
        way, i = heappop(queue)          #@ nearest
        if i == 1:
            return way                   #@ done
        if way > far[i]:
            continue
        for j, size in roads[i]:         #@ on
            if way + size < far[j]:
                far[j] = way + size
                heappush(queue, (far[j], j))
`,
        js: `
function shortestWay(start, goal, ponds) {
  const places = [start, goal], shapes = [];
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
    places.push(...shape);
  }
  // Above 0: c lies on the left of the line from p to q.
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  function dry(p, q) {
    for (const shape of shapes) {
      let left = null, right = null;
      for (const c of shape) {
        const turn = side(p, q, c);
        if (turn > 0) left = c;
        else if (turn < 0) right = c;
      }
      if (!left || !right) continue;
      // The line cuts this pond. Does it do that between p and q?
      if (side(left, right, p) > 0 !== side(left, right, q) > 0) return false;
    }
    return true;
  }

  const roads = places.map(() => []);
  for (let i = 0; i < places.length; i++) {
    for (let j = 0; j < i; j++) {
      const p = places[i], q = places[j];
      if (!dry(p, q)) continue;          //@ line
      const size = Math.hypot(q[0] - p[0], q[1] - p[1]);     //@ road
      roads[i].push([j, size]);          //@ road
      roads[j].push([i, size]);          //@ road
    }
  }

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();              //@ nearest
    if (i === 1) return way;             //@ done
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {  //@ on
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;

class Solution {
  // Above 0: c lies on the left of the line from p to q.
  static double side(double[] p, double[] q, double[] c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }

  static boolean dry(double[] p, double[] q, double[][][] shapes) {
    for (double[][] shape : shapes) {
      double[] left = null, right = null;
      for (double[] c : shape) {
        double turn = side(p, q, c);
        if (turn > 0) left = c;
        else if (turn < 0) right = c;
      }
      if (left == null || right == null) continue;
      // The line cuts this pond. Does it do that between p and q?
      if (side(left, right, p) > 0 != side(left, right, q) > 0) return false;
    }
    return true;
  }

  static double shortestWay(int[] start, int[] goal, int[][] ponds) {
    List<double[]> places = new ArrayList<>();
    places.add(new double[] {start[0], start[1]});
    places.add(new double[] {goal[0], goal[1]});
    double[][][] shapes = new double[ponds.length][][];
    for (int k = 0; k < ponds.length; k++) {
      shapes[k] = new double[ponds[k].length / 2][];
      for (int i = 0; i < shapes[k].length; i++) {
        shapes[k][i] = new double[] {ponds[k][2 * i], ponds[k][2 * i + 1]};
        places.add(shapes[k][i]);
      }
    }
    int n = places.size();
    List<List<double[]>> roads = new ArrayList<>();          // place, length
    for (int i = 0; i < n; i++) {
      roads.add(new ArrayList<>());
      for (int j = 0; j < i; j++) {
        double[] p = places.get(i), q = places.get(j);
        if (!dry(p, q, shapes)) continue;                    //@ line
        double size = Math.hypot(q[0] - p[0], q[1] - p[1]);  //@ road
        roads.get(i).add(new double[] {j, size});            //@ road
        roads.get(j).add(new double[] {i, size});            //@ road
      }
    }

    double[] far = new double[n];
    Arrays.fill(far, Double.MAX_VALUE);
    far[0] = 0;
    PriorityQueue<double[]> queue =
        new PriorityQueue<>((a, b) -> Double.compare(a[0], b[0]));
    queue.add(new double[] {0, 0});
    while (true) {
      double[] top = queue.poll();       //@ nearest
      int i = (int) top[1];
      if (i == 1) return top[0];         //@ done
      if (top[0] > far[i]) continue;
      for (double[] road : roads.get(i)) {                   //@ on
        int j = (int) road[0];
        if (top[0] + road[1] < far[j]) {
          far[j] = top[0] + road[1];
          queue.add(new double[] {far[j], j});
        }
      }
    }
  }
}
`,
        cpp: `
#include <cmath>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

struct Place { double x, y; };
using Item = pair<double, int>;

// Above 0: c lies on the left of the line from p to q.
double side(Place p, Place q, Place c) {
  return (q.x - p.x) * (c.y - p.y) - (q.y - p.y) * (c.x - p.x);
}

bool dry(Place p, Place q, const vector<vector<Place>>& shapes) {
  for (const auto& shape : shapes) {
    const Place *left = nullptr, *right = nullptr;
    for (const Place& c : shape) {
      double turn = side(p, q, c);
      if (turn > 0) left = &c;
      else if (turn < 0) right = &c;
    }
    if (!left || !right) continue;
    // The line cuts this pond. Does it do that between p and q?
    if ((side(*left, *right, p) > 0) != (side(*left, *right, q) > 0)) return false;
  }
  return true;
}

double shortestWay(const vector<int>& start, const vector<int>& goal,
                   const vector<vector<int>>& ponds) {
  vector<Place> places = {{(double)start[0], (double)start[1]},
                          {(double)goal[0], (double)goal[1]}};
  vector<vector<Place>> shapes;
  for (const auto& pond : ponds) {
    vector<Place> shape;
    for (size_t i = 0; i < pond.size(); i += 2) {
      shape.push_back({(double)pond[i], (double)pond[i + 1]});
    }
    shapes.push_back(shape);
    places.insert(places.end(), shape.begin(), shape.end());
  }
  int n = places.size();
  vector<vector<Item>> roads(n);         // length, place
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      Place p = places[i], q = places[j];
      if (!dry(p, q, shapes)) continue;  //@ line
      double size = hypot(q.x - p.x, q.y - p.y);             //@ road
      roads[i].push_back({size, j});     //@ road
      roads[j].push_back({size, i});     //@ road
    }
  }

  vector<double> far(n, 1e18);
  priority_queue<Item, vector<Item>, greater<Item>> queue;
  far[0] = 0;
  queue.push({0, 0});
  while (true) {
    auto [way, i] = queue.top();         //@ nearest
    queue.pop();                         //@ nearest
    if (i == 1) return way;              //@ done
    if (way > far[i]) continue;
    for (auto [size, j] : roads[i]) {    //@ on
      if (way + size < far[j]) {
        far[j] = way + size;
        queue.push({far[j], j});
      }
    }
  }
}
`,
      },
    },
    {
      id: 'only-lines-that-touch',
      name: 'Keep only lines that touch two ponds',
      time: 'O(n · k + k³)', space: 'O(n + k²)', growth: false,
      cost: 'n is the number of corners, k the number of ponds. 3,000 corners and 30 ponds make 90,000 pairs, and in each the touching corners move only a little. At most four lines touch two given ponds, so only some thousand are compared with the other ponds.',
      idea: [
        'Pull the thread tight again. Where it leaves a pond, it lies at the pond like a ruler that is pressed against it. So the pond lies on one side of the line, and the same goes for the pond it reaches.',
        'Two ponds without dents have at most four such lines. Take a corner and look at another pond from there. It covers some angle, and only the corners at the left and the right border of that angle can be touched.',
        'Go round your own pond from corner to corner. The two touching corners of the other pond move only a little each time. So let them walk on from where they stand, instead of searching the whole pond again.',
        'The same two corners tell whether a pond is in the way: then the line runs between them and ends behind them. That is one look for each pond, however many corners it has. Edges of ponds are roads too. Then walk through this small network as before.',
      ],
      right: 'Suppose the shortest way uses a line that goes into the angle of its own pond, or one that leaves the pond on both sides. Then the bend at that corner could be cut short on dry land, and the way was not the shortest. So every line on a shortest way touches the ponds at both ends, or it is an edge. Exactly these are kept.',
      use: 'Whenever a way or a rope has to be tight around round things: robots between obstacles, a belt around wheels.',
      views: { field: MEADOW, way: WAY },
      *steps(input) {
        const land = meadow(input), { spots, rings } = land, all = [[0], [1], ...rings], own = (i) => all.find((s) => s.includes(i)), kept = spots.map(() => [])
        for (const i of spots.keys()) {
          const mine = own(i), at = mine.indexOf(i), before = mine.at(at - 1), after = mine[(at + 1) % mine.length], lines = [], edge = mine.length > 1 ? [before, after] : [], tone = { pair: [], bad: [], good: [], gone: [] }
          let wet = 0, cuts = 0
          for (const other of all) {
            if (other === mine) continue
            const best = (way) => other.reduce((a, b) => { const t = way * side(spots[i], spots[a], spots[b]); return t > 0 || (t === 0 && long(spots[i], spots[b]) < long(spots[i], spots[a])) ? b : a })
            for (const k of new Set([best(1), best(-1)])) {
              if (side(spots[i], spots[k], spots[before]) * side(spots[i], spots[k], spots[after]) < 0) { cuts++; continue }
              if (!land.roads[i].includes(k)) { wet++; continue }
              lines.push([i, k, 'now']); kept[i].push(k)
            }
          }
          kept[i].push(...edge)
          const say = `From ${name(spots[i])}: ${lines.length || 'no'} ${lines.length === 1 ? 'line touches' : 'lines touch'} the ponds at both ends and ${lines.length === 1 ? 'stays' : 'stay'} dry.${cuts ? ` ${cuts} would cut its own pond.` : ''}${wet ? ` ${wet} would cross another pond.` : ''}`
          yield { at: ['edge', 'touch', ...(cuts ? ['own'] : []), ...(lines.length + wet ? ['wet'] : []), ...(lines.length ? ['road'] : [])], say, vars: { a: all.indexOf(mine), i: at }, field: picture(land, lines, { now: [i], pair: lines.map((l) => l[1]).filter((v) => v > 1) }), way: scale(reached(land), 0) }
        }
        return yield* walk({ ...land, roads: kept }, { nearest: ['nearest', 'on'], done: ['nearest', 'done'] })
      },
      code: {
        python: `
from heapq import heappop, heappush
from math import dist, inf

def shortest_way(start, goal, ponds):
    shapes = [[tuple(start)], [tuple(goal)]]                 # like ponds with one corner
    shapes += [list(zip(pond[::2], pond[1::2])) for pond in ponds]
    first, places = [], []               # number of the first corner of each shape
    for shape in shapes:
        first.append(len(places))
        places += shape

    def side(p, q, c):                   # above 0: c lies on the left of the line from p to q
        return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0])

    def outermost(p, shape, k, hand):    # seen from p: on the left for 1, on the right for -1
        while True:
            c = shape[k]
            for g in (k + 1) % len(shape), (k - 1) % len(shape):
                turn = hand * side(p, c, shape[g])
                if turn > 0 or turn == 0 and dist(p, shape[g]) < dist(p, c):
                    k = g
                    break
            else:
                return k

    roads = [[] for _ in places]
    for a, mine in enumerate(shapes):
        left, right = [0] * len(shapes), [0] * len(shapes)
        for i, p in enumerate(mine):
            before, after = (i - 1) % len(mine), (i + 1) % len(mine)
            near = roads[first[a] + i]
            for k in before, after:
                near.append((first[a] + k, dist(p, mine[k])))                        #@ edge
            for b, other in enumerate(shapes):
                left[b] = outermost(p, other, left[b], 1)    #@ touch
                right[b] = outermost(p, other, right[b], -1)                         #@ touch
            for b, other in enumerate(shapes):
                for k in left[b], right[b]:
                    q = other[k]
                    # Is it the same pond, or does the line cut the one it comes from?
                    if b == a or side(p, q, mine[before]) * side(p, q, mine[after]) < 0:       #@ own
                        continue
                    wet = any(c != a and c != b
                              and side(p, q, pond[left[c]]) > 0 > side(p, q, pond[right[c]])
                              and side(pond[left[c]], pond[right[c]], q) > 0
                              for c, pond in enumerate(shapes))                      #@ wet
                    if not wet:
                        near.append((first[b] + k, dist(p, q)))                      #@ road

    far = [inf] * len(places)
    far[0], queue = 0, [(0, 0)]
    while True:
        way, i = heappop(queue)          #@ nearest
        if i == 1:
            return way                   #@ done
        if way > far[i]:
            continue
        for j, size in roads[i]:         #@ on
            if way + size < far[j]:
                far[j] = way + size
                heappush(queue, (far[j], j))
`,
        js: `
function shortestWay(start, goal, ponds) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  // Above 0: c lies on the left of the line from p to q.
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  // Seen from p: on the left for 1, on the right for -1.
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      for (const k of [before, after]) near.push([first[a] + k, dist(p, mine[k])]);  //@ edge
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);       //@ touch
        right[b] = outermost(p, shapes[b], right[b], -1);    //@ touch
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          // Is it the same pond, or does the line cut the one it comes from?
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;     //@ own
          const wet = shapes.some((pond, c) => c !== a && c !== b                    //@ wet
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0       //@ wet
            && side(pond[left[c]], pond[right[c]], q) > 0);  //@ wet
          if (!wet) near.push([first[b] + k, dist(p, q)]);   //@ road
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();              //@ nearest
    if (i === 1) return way;             //@ done
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {  //@ on
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  // Above 0: c lies on the left of the line from p to q.
  static double side(double[] p, double[] q, double[] c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }

  static double dist(double[] p, double[] q) {
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  }

  // Seen from p: on the left for 1, on the right for -1.
  static int outermost(double[] p, double[][] shape, int k, int hand) {
    for (int tries = 0, n = shape.length; tries < 2; tries++) {
      int g = (k + (tries == 0 ? 1 : n - 1)) % n;
      double turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || turn == 0 && dist(p, shape[g]) >= dist(p, shape[k])) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  static double shortestWay(int[] start, int[] goal, int[][] ponds) {
    int count = ponds.length + 2, n = 0;
    double[][][] shapes = new double[count][][];
    int[] first = new int[count];        // number of the first corner of each shape
    for (int k = 0; k < count; k++) {    // start and goal are like ponds with one corner
      int[] pond = k == 0 ? start : k == 1 ? goal : ponds[k - 2];
      shapes[k] = new double[pond.length / 2][];
      for (int i = 0; i < shapes[k].length; i++) {
        shapes[k][i] = new double[] {pond[2 * i], pond[2 * i + 1]};
      }
      first[k] = n;
      n += shapes[k].length;
    }

    List<List<double[]>> roads = new ArrayList<>();          // place, length
    for (int a = 0; a < count; a++) {
      double[][] mine = shapes[a];
      int[] left = new int[count], right = new int[count];
      for (int i = 0, m = mine.length; i < m; i++) {
        int before = (i + m - 1) % m, after = (i + 1) % m;
        double[] p = mine[i];
        List<double[]> near = new ArrayList<>();
        near.add(new double[] {first[a] + before, dist(p, mine[before])});           //@ edge
        near.add(new double[] {first[a] + after, dist(p, mine[after])});             //@ edge
        for (int b = 0; b < count; b++) {
          left[b] = outermost(p, shapes[b], left[b], 1);     //@ touch
          right[b] = outermost(p, shapes[b], right[b], -1);  //@ touch
        }
        for (int b = 0; b < count; b++) {
          for (int k : new int[] {left[b], right[b]}) {
            double[] q = shapes[b][k];
            boolean wet = side(p, q, mine[before]) * side(p, q, mine[after]) < 0;    //@ own
            if (b == a || wet) continue; // the same pond, or its own one is cut     //@ own
            for (int c = 0; c < count && !wet; c++) {        //@ wet
              if (c == a || c == b) continue;
              double[] l = shapes[c][left[c]], r = shapes[c][right[c]];
              wet = side(p, q, l) > 0 && side(p, q, r) < 0 && side(l, r, q) > 0;
            }
            if (!wet) near.add(new double[] {first[b] + k, dist(p, q)});             //@ road
          }
        }
        roads.add(near);
      }
    }

    double[] far = new double[n];
    Arrays.fill(far, Double.MAX_VALUE);
    far[0] = 0;
    PriorityQueue<double[]> queue =
        new PriorityQueue<>((a, b) -> Double.compare(a[0], b[0]));
    queue.add(new double[] {0, 0});
    while (true) {
      double[] top = queue.poll();       //@ nearest
      int i = (int) top[1];
      if (i == 1) return top[0];         //@ done
      if (top[0] > far[i]) continue;
      for (double[] road : roads.get(i)) {                   //@ on
        int j = (int) road[0];
        if (top[0] + road[1] < far[j]) {
          far[j] = top[0] + road[1];
          queue.add(new double[] {far[j], j});
        }
      }
    }
  }
}
`,
        cpp: `
#include <cmath>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

struct Place { double x, y; };
using Item = pair<double, int>;

// Above 0: c lies on the left of the line from p to q.
double side(Place p, Place q, Place c) {
  return (q.x - p.x) * (c.y - p.y) - (q.y - p.y) * (c.x - p.x);
}
double dist(Place p, Place q) { return hypot(q.x - p.x, q.y - p.y); }

// Seen from p: on the left for 1, on the right for -1.
int outermost(Place p, const vector<Place>& shape, int k, int hand) {
  for (int tries = 0, n = shape.size(); tries < 2; tries++) {
    int g = (k + (tries == 0 ? 1 : n - 1)) % n;
    double turn = hand * side(p, shape[k], shape[g]);
    if (turn < 0 || (turn == 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
    k = g;
    tries = -1;
  }
  return k;
}

double shortestWay(const vector<int>& start, const vector<int>& goal,
                   const vector<vector<int>>& ponds) {
  vector<vector<int>> all = {start, goal};                   // like ponds with one corner
  all.insert(all.end(), ponds.begin(), ponds.end());
  int count = all.size(), n = 0;
  vector<vector<Place>> shapes(count);
  vector<int> first;                     // number of the first corner of each shape
  for (int k = 0; k < count; k++) {
    for (size_t i = 0; i < all[k].size(); i += 2) {
      shapes[k].push_back({(double)all[k][i], (double)all[k][i + 1]});
    }
    first.push_back(n);
    n += shapes[k].size();
  }

  vector<vector<Item>> roads(n);         // length, place
  for (int a = 0; a < count; a++) {
    const auto& mine = shapes[a];
    vector<int> left(count), right(count);
    for (int i = 0, m = mine.size(); i < m; i++) {
      int before = (i + m - 1) % m, after = (i + 1) % m;
      Place p = mine[i];
      auto& near = roads[first[a] + i];
      for (int k : {before, after}) near.push_back({dist(p, mine[k]), first[a] + k});  //@ edge
      for (int b = 0; b < count; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);       //@ touch
        right[b] = outermost(p, shapes[b], right[b], -1);    //@ touch
      }
      for (int b = 0; b < count; b++) {
        for (int k : {left[b], right[b]}) {
          Place q = shapes[b][k];
          // Is it the same pond, or does the line cut the one it comes from?
          if (b == a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;      //@ own
          bool wet = false;
          for (int c = 0; c < count && !wet; c++) {          //@ wet
            if (c == a || c == b) continue;
            Place l = shapes[c][left[c]], r = shapes[c][right[c]];
            wet = side(p, q, l) > 0 && side(p, q, r) < 0 && side(l, r, q) > 0;
          }
          if (!wet) near.push_back({dist(p, q), first[b] + k});                      //@ road
        }
      }
    }
  }

  vector<double> far(n, 1e18);
  priority_queue<Item, vector<Item>, greater<Item>> queue;
  far[0] = 0;
  queue.push({0, 0});
  while (true) {
    auto [way, i] = queue.top();         //@ nearest
    queue.pop();                         //@ nearest
    if (i == 1) return way;              //@ done
    if (way > far[i]) continue;
    for (auto [size, j] : roads[i]) {    //@ on
      if (way + size < far[j]) {
        far[j] = way + size;
        queue.push({far[j], j});
      }
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks only at the ponds on the straight line',
      js: `
function shortestWay(start, goal, ponds) {
  const turn = (p, q, c) => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  ponds = ponds.filter((pond) => {
    let left = null, right = null;
    for (let i = 0; i < pond.length; i += 2) {
      const c = [pond[i], pond[i + 1]], side = turn(start, goal, c);
      if (side > 0) left = c;
      if (side < 0) right = c;
    }
    return left && right && turn(left, right, start) > 0 !== turn(left, right, goal) > 0;
  });
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      for (const k of [before, after]) near.push([first[a] + k, dist(p, mine[k])]);
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q)]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();
    if (i === 1) return way;
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
    },
    {
      name: 'Swims from corner to corner of a pond',
      js: `
function shortestWay(start, goal, ponds) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      for (const k of [before, after]) near.push([first[a] + k, dist(p, mine[k])]);
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q)]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();
    if (i === 1) return way;
    if (way > far[i]) continue;
    const own = first.findLastIndex((v) => v <= i);
    for (let j = first[own]; j < first[own] + shapes[own].length; j++) {
      if (way + dist(places[i], places[j]) < far[j]) {
        far[j] = way + dist(places[i], places[j]);
        push([far[j], j]);
      }
    }
    for (const [j, size] of roads[i]) {
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
    },
    {
      name: 'Never walks along an edge',
      js: `
function shortestWay(start, goal, ponds) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q)]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();
    if (i === 1) return way;
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
    },
    {
      name: 'Takes the way with the fewest bends',
      js: `
function shortestWay(start, goal, ponds) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      for (const k of [before, after]) near.push([first[a] + k, dist(p, mine[k]) + 1e9]);
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q) + 1e9]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();
    if (i === 1) return way % 1e9;
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
`,
    },
    {
      name: 'Keeps all ponds on the same side',
      js: `
function oneSide(start, goal, ponds, hand) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, way) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = way * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      near.push([first[a] + (hand > 0 ? after : before), dist(p, mine[hand > 0 ? after : before])]);
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const other = shapes[b], s = other.length, one = other[(k + 1) % s], two = other[(k + s - 1) % s];
          if (Math.min(hand * side(p, q, mine[before]), hand * side(p, q, mine[after]), hand * side(p, q, one), hand * side(p, q, two)) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q)]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    if (!heap.length) return Infinity;
    const [way, i] = pop();
    if (i === 1) return way;
    if (way > far[i]) continue;
    for (const [j, size] of roads[i]) {
      if (way + size < far[j]) {
        far[j] = way + size;
        push([far[j], j]);
      }
    }
  }
}
function shortestWay(start, goal, ponds) {
  return Math.min(oneSide(start, goal, ponds, 1), oneSide(start, goal, ponds, -1));
}
`,
    },
    {
      name: 'Always goes on where the goal is nearest',
      js: `
function shortestWay(start, goal, ponds) {
  const shapes = [[start], [goal]];      // like ponds with one corner
  for (const pond of ponds) {
    const shape = [];
    for (let i = 0; i < pond.length; i += 2) shape.push([pond[i], pond[i + 1]]);
    shapes.push(shape);
  }
  const first = [], places = [];         // number of the first corner of each shape
  for (const shape of shapes) {
    first.push(places.length);
    places.push(...shape);
  }
  function side(p, q, c) {
    return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
  }
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  function outermost(p, shape, k, hand) {
    for (let tries = 0, n = shape.length; tries < 2; tries++) {
      const g = (k + (tries ? n - 1 : 1)) % n, turn = hand * side(p, shape[k], shape[g]);
      if (turn < 0 || (turn === 0 && dist(p, shape[g]) >= dist(p, shape[k]))) continue;
      k = g;
      tries = -1;
    }
    return k;
  }

  const roads = places.map(() => []);
  shapes.forEach((mine, a) => {
    const left = shapes.map(() => 0), right = shapes.map(() => 0), n = mine.length;
    mine.forEach((p, i) => {
      const before = (i + n - 1) % n, after = (i + 1) % n, near = roads[first[a] + i];
      for (const k of [before, after]) near.push([first[a] + k, dist(p, mine[k])]);
      for (let b = 0; b < shapes.length; b++) {
        left[b] = outermost(p, shapes[b], left[b], 1);
        right[b] = outermost(p, shapes[b], right[b], -1);
      }
      for (let b = 0; b < shapes.length; b++) {
        for (const k of [left[b], right[b]]) {
          const q = shapes[b][k];
          if (b === a || side(p, q, mine[before]) * side(p, q, mine[after]) < 0) continue;
          const wet = shapes.some((pond, c) => c !== a && c !== b
            && side(p, q, pond[left[c]]) > 0 && side(p, q, pond[right[c]]) < 0
            && side(pond[left[c]], pond[right[c]], q) > 0);
          if (!wet) near.push([first[b] + k, dist(p, q)]);
        }
      }
    });
  });

  const far = places.map(() => Infinity), heap = [];         // [way, place], the smallest on top
  function push(item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop() {
    const top = heap[0], item = heap.pop();
    for (let i = 0, k = 1; heap.length; i = k, k = 2 * i + 1) {
      if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
      if (k >= heap.length || heap[k][0] >= item[0]) { heap[i] = item; break; }
      heap[i] = heap[k];
    }
    return top;
  }
  far[0] = 0;
  push([0, 0]);
  for (;;) {
    const [way, i] = pop();
    if (i === 1) return far[1];
    for (const [j, size] of roads[i]) {
      if (far[j] === Infinity) {
        far[j] = far[i] + size;
        push([dist(places[j], goal), j]);
      }
    }
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Ponds off the straight line', text: 'It looks as if only the ponds between start and goal could matter. But the detour round one of them can lead through the next one, which the straight line never saw.', wrong: 'Looks only at the ponds on the straight line', shows: { start: [1, 8], goal: [13, 4], ponds: [[6, 5, 10, 4, 10, 9], [1, 7, 5, 4, 6, 6]] } },
    { title: 'From corner to corner through the water', text: 'A line between two corners of the same pond crosses none of its edges, it only meets them at its ends. Who counts crossings lets it through, although it is all water.', wrong: 'Swims from corner to corner of a pond', shows: { start: [1, -1], goal: [9, 9], ponds: [[0, 0, 10, 0, 10, 8, 0, 8]] } },
    { title: 'Forgetting the edges', text: 'An edge of a pond is a dry line as well. Without them, a way can only bounce from pond to pond, and round a single large one there is none at all.', wrong: 'Never walks along an edge', shows: { start: [-3, 1], goal: [9, 2], ponds: [[0, 0, 6, 0, 6, 4, 0, 4]] } },
    { title: 'Fewer bends are not shorter', text: 'Counting lines instead of adding lengths finds the way with the fewest bends. A way that hugs a pond bends more often, and is shorter.', wrong: 'Takes the way with the fewest bends', shows: { start: [0, 5], goal: [18, 5], ponds: [[4, 4, 6, 4, 6, 12, 4, 12], [11, -2, 13, -2, 13, 6, 11, 6]] } },
    { title: 'Always towards the goal', text: 'The corner that is nearest to the goal can lie at the wrong end of a long edge. What counts is the way behind you plus the next line, not how near the goal seems.', wrong: 'Always goes on where the goal is nearest', shows: { start: [-3, 1], goal: [9, 2], ponds: [[0, 0, 6, 0, 6, 4, 0, 4]] } },
  ],
  questions: [
    { q: 'Why does the shortest way bend only at corners?', a: 'If it bent on open land, you could cut off the bend with a short straight line. On an edge the same works, because the edge is straight. At a corner the water is in the way of the short cut, so only there it has to bend.' },
    { q: 'Why at most four lines between two ponds?', a: 'Put a ruler against both. Either both ponds lie on the same side of it, or one on each side. In both cases there are two places for the ruler. So 30 ponds have at most 1,740 such lines, however many corners they have.' },
    { q: 'What if a line only touches a corner of a third pond?', a: 'Then it is dry. All corners of that pond lie on one side of the line or on it, and only the inside of a pond is water. So the comparison has to be with above 0 and not with 0 and more.' },
    { q: 'Why is the join of a left and a right corner enough to see whether the pond is in the way?', a: 'The pond has no dent, so the join runs through its inside, and the line crosses it there. The two ends of the line lie outside the water. So either the whole crossing lies between them, or none of it, and the join tells which.' },
    { q: 'What changes if a pond has dents?', a: 'The first way still works once the test for dry lines can handle dents. In the second way, only corners that stick out can be touched, and a pond can cover a line in several places. Then a beam that turns once round each corner is the usual tool.' },
  ],
  related: ['what-does-the-lamp-light', 'do-two-segments-cross', 'smallest-fence-around-points'],
}
