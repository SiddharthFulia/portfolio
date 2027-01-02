const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const CLOSED = 2
const far = ([a, b], [c, d]) => Math.hypot(a - c, b - d)
const short = (x) => String(Math.round(x * 100) / 100)
const between = ([a, b], [c, d], k) => [a + (c - a) * k, b + (d - b) * k]

/** The same as in the solutions: how far each wall of a cell is open, and where the trip can first pass it. */
const table = (points, way) => points.map(([x, y]) => way.slice(1).map(([bx, by], k) => {
  const [ax, ay] = way[k], dx = bx - ax, dy = by - ay, square = dx * dx + dy * dy, across = dx * (y - ay) - dy * (x - ax)
  return [((x - ax) * dx + (y - ay) * dy) / square, across * across / square, square]
}))
const openPart = ([middle, apart, square], rope) => {
  const rest = rope * rope - apart, half = Math.sqrt(Math.max(0, rest) / square)
  return rest < 0 ? [CLOSED, 0] : [Math.max(0, middle - half), Math.min(1, middle + half)]
}
/** For each cell: the lowest place where its left wall is passed, and its lower wall. */
function entries(first, second, rope) {
  const sides = table(first, second), tops = table(second, first), cells = first.slice(1).map(() => [])
  const left = second.slice(1).map((_, j) => (j ? CLOSED : 0))
  let arrives = false
  for (let i = 0; i < cells.length; i++) {
    let below = CLOSED
    for (let j = 0; j < left.length; j++) {
      cells[i][j] = [left[j], below]
      const [a, b] = openPart(sides[i + 1][j], rope), [c, d] = openPart(tops[j + 1][i], rope)
      const right = below <= 1 ? a : Math.max(a, left[j]), top = left[j] <= 1 ? c : Math.max(c, below)
      left[j] = right <= b ? right : CLOSED
      below = top <= d ? top : CLOSED
    }
    arrives = left.at(-1) <= 1
  }
  return { cells, arrives }
}
const bounds = (first, second) => [Math.max(far(first[0], second[0]), far(first.at(-1), second.at(-1))), Math.max(...first.flatMap((p) => second.map((q) => far(p, q))))]

// The picture of both ways, with the climbers and the rope between them
const WAYS = { type: 'plane', label: 'both ridges on the map' }
function ways(first, second, rope, tone = 'now') {
  const points = [...first, ...second, ...(rope ?? [])], n = first.length, all = n + second.length
  return { points, lines: [...range(1, n).map((i) => [i - 1, i]), ...range(n + 1, all).map((i) => [i - 1, i]), ...(rope ? [[all, all + 1, tone]] : [])], tone: { pair: range(n, all), ...(rope ? { [tone]: [all, all + 1] } : {}) } }
}
// The picture of all pairs of places: so far the first one has come, so far the second one
const MAP = { type: 'grid', label: 'first to the right, second upwards', look: 'map' }
const COLUMNS = 9, ROWS = 13
function spots(way, count) {
  const lengths = way.slice(1).map((p, i) => far(way[i], p)), all = lengths.reduce((a, b) => a + b, 0)
  return range(0, count).map((k) => {
    let rest = all * k / (count - 1), i = 0
    while (i < lengths.length - 1 && rest > lengths[i] + 1e-9) rest -= lengths[i++]
    return { i, part: Math.min(1, rest / lengths[i]), at: all * k / (count - 1) }
  })
}
function map(first, second, rope, cell) {
  const xs = spots(first, COLUMNS), ys = spots(second, ROWS).reverse(), { cells } = entries(first, second, rope)
  const place = (way, { i, part }) => between(way[i], way[i + 1], part), near = ys.map((y) => xs.map((x) => far(place(first, x), place(second, y)) <= rope + 1e-9))
  const good = [], now = []
  ys.forEach((y, r) => xs.forEach((x, c) => {
    if (!near[r][c] || (cell && (x.i > cell[0] || (x.i === cell[0] && y.i > cell[1])))) return
    const [left, below] = cells[x.i][y.i]
    if (y.part >= left - 1e-9 || x.part >= below - 1e-9) (cell && x.i === cell[0] && y.i === cell[1] ? now : good).push([r, c])
  }))
  return { rows: near.map((row) => row.map((yes) => (yes ? '.' : '#'))), top: xs.map((x) => String(Math.round(x.at))), left: ys.map((y) => String(Math.round(y.at))), tone: { good, now } }
}

const randomWay = (r, n, most) => {
  const way = [[r.int(0, most), r.int(0, most)]]
  while (way.length < n) { const [x, y] = way.at(-1), p = [r.int(0, most), r.int(0, most)]; way.push(p[0] === x && p[1] === y ? [x ? x - 1 : 1, y] : p) }
  return way
}

// Some of the usual mistakes differ from the solution in one line only. This is what they share
const almost = ({ part = '[Math.max(0, middle - half), Math.min(1, middle + half)]', right = 'below <= 1 ? a : Math.max(a, left[j])', top = 'left[j] <= 1 ? c : Math.max(c, below)' }) => `
function shortestRope(first, second) {
  const table = (points, way) => points.map(([x, y]) => way.slice(1).map(([bx, by], k) => {
    const [ax, ay] = way[k], dx = bx - ax, dy = by - ay, square = dx * dx + dy * dy;
    const across = dx * (y - ay) - dy * (x - ax);
    return [((x - ax) * dx + (y - ay) * dy) / square, across * across / square, square];
  }));
  const openPart = ([middle, apart, square], rope) => {
    const rest = rope * rope - apart;
    if (rest < 0) return [2, 0];
    const half = Math.sqrt(rest / square);
    return ${part};
  };
  const sides = table(first, second), tops = table(second, first), n = first.length - 1, m = second.length - 1;
  const longEnough = (rope) => {
    const left = Array(m).fill(2);
    left[0] = 0;
    for (let i = 0; i < n; i++) {
      let below = 2;
      for (let j = 0; j < m; j++) {
        const [a, b] = openPart(sides[i + 1][j], rope), [c, d] = openPart(tops[j + 1][i], rope);
        const right = ${right}, top = ${top};
        left[j] = right <= b ? right : 2;
        below = top <= d ? top : 2;
      }
    }
    return left[m - 1] <= 1;
  };
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  let low = Math.max(dist(first[0], second[0]), dist(first[n], second[m])), high = 2000;
  while (high - low > 1e-9) {
    const rope = (low + high) / 2;
    if (longEnough(rope)) high = rope; else low = rope;
  }
  return high;
}
`

export default {
  rank: 3022,
  title: 'Shortest rope for two climbers on two ridges',
  known: ['Fréchet distance'],
  also: ['frechet distance of two polygonal curves', 'dog leash distance', 'free space diagram', 'man and dog on two paths'],
  level: 'very hard',
  sections: ['geometry', 'dp-grids'],
  parts: { 'two-pointers': 'two-walkers' },
  tags: ['two pointers', 'binary search', 'geometry', 'dynamic programming'],
  topics: [],
  about: 'Two climbers on a rope go along two ridges, at any speed but never back. Find the shortest rope that is enough.',

  task: [
    'Two climbers are tied together by a rope. Each of them goes along a ridge of his own. On the map, `first` and `second` give the two ridges as points `[x, y]`, joined by straight pieces.',
    'Both start at the first point of their ridge and end at the last one. Each may go at any speed and wait anywhere, also in the middle of a piece, but nobody ever turns back. At every moment the rope has to be at least as long as the straight line between the two on the map.',
    'Return the length of the shortest rope that is enough for the whole trip, if both go as cleverly as possible. Your answer may be off by 0.000001, or by one millionth of itself if it is larger than 1.',
  ],
  call: {
    name: 'shortestRope',
    takes: {
      first: { type: 'int[][]', label: 'First ridge (points x, y)', min: 0, max: 1000, least: 2, upTo: 100, most: 5 },
      second: { type: 'int[][]', label: 'Second ridge (points x, y)', min: 0, max: 1000, least: 2, upTo: 100, most: 5 },
    },
    gives: 'double',
    valid({ first, second }) {
      for (const way of [first, second]) {
        if (way.some((p) => p.length !== 2)) return 'A point has two numbers, x and y.'
        if (way.some(([x, y], i) => i && x === way[i - 1][0] && y === way[i - 1][1])) return 'Two points that follow each other are never the same.'
      }
      return undefined
    },
  },
  examples: [
    { in: { first: [[0, 7], [0, 3], [12, 3]], second: [[0, 6], [10, 6], [2, 0], [12, 0]] }, out: 5, why: 'The second ridge has the shape of a Z. When the second climber is at (10, 6), the first one waits at (6, 3), in the middle of a piece. That takes 5. From there it is also 5 to (2, 0), the other bend of the Z.' },
    { in: { first: [[0, 0], [6, 8]], second: [[0, 8], [6, 0]] }, out: 8, why: 'The ridges cross, and the two could meet there. But they begin and end 8 apart.' },
    { in: { first: [[1, 1], [5, 1], [5, 4]], second: [[1, 1], [5, 1], [5, 4]] }, out: 0, why: 'Both ridges are the same. They go side by side and need no rope at all.' },
  ],
  limits: [
    { is: '2 to 100 points on each ridge', so: 'That makes up to 99 · 99 = 9,801 pairs of pieces. Each pair may be looked at many times, but not each way through all the pairs.' },
    { is: 'Coordinates are whole numbers from 0 to 1,000', so: 'No rope is longer than 1,415. About 40 halvings bring that below a billionth.' },
  ],
  hints: [
    'Turn the question round. Somebody gives you a rope. How do you find out whether it is enough? Once you can do that, you can halve the length between one that is too short and one that is enough.',
    'Where both are is one point in a rectangle: how far the first one has come, and how far the second one. The trip goes from the lower left corner to the upper right one, never left and never down. The pieces of the ridges cut the rectangle into cells.',
    'Within one cell both are on straight pieces. The allowed points there have no dent: between two of them everything is allowed. So what do you have to know about a cell, apart from the places where its walls can be passed?',
  ],
  asks: {
    views: { ways: WAYS },
    *steps({ first, second }) {
      const draw = (say, rope, tone) => ({ say, ways: ways(first, second, rope, tone) })
      yield draw('Two ridges on the map. The first one begins at (0, 7), the second one is a Z and begins at (0, 6).')
      yield draw('At the start the climbers are 1 apart.', [[0, 7], [0, 6]])
      yield draw('The second one comes to the bend at (10, 6). The first one waits at (6, 3). Here the rope has to be 5 long.', [[6, 3], [10, 6]])
      yield draw('Why not go on to (10, 3)? Then 3 would be enough here. But the second one goes back to (2, 0) now, and that is much too far.', [[10, 3], [2, 0]], 'bad')
      yield draw('From (6, 3) it is 5 as well to the bend at (2, 0). So waiting in the middle is the best.', [[6, 3], [2, 0]])
      yield draw('At the end they are 3 apart. The longest line was 5, and no other trip needs less. Return 5.', [[12, 3], [12, 0]], 'good')
    },
  },
  hidden: [
    { name: 'One straight piece each, head to head', in: { first: [[0, 0], [7, 0]], second: [[7, 3], [0, 3]] }, breaks: 'Looking only at the moment when they pass each other. They begin and end much farther apart.', catches: ['Takes the nearest place of the other ridge'] },
    { name: 'The second one runs back', in: { first: [[0, 0], [20, 0]], second: [[0, 5], [16, 5], [4, 5], [20, 5]] }, breaks: 'Letting the first one run back as well. He has to wait at (10, 0) in the middle of his only piece.', catches: ['Lets the climbers turn back', 'Compares only the corners'] },
    { name: 'Waiting right at the start', in: { first: [[2, 2], [12, 2]], second: [[2, 2], [2, 9], [2, 2], [12, 2]] }, breaks: 'Starting both at once. The second one goes up and comes back first, and the first one does best to wait.', catches: ['Lets both go at an even speed'] },
    { name: 'Past the beginning of a piece', in: { first: [[4, 8], [6, 8]], second: [[6, 8], [0, 8], [8, 6]] }, breaks: 'Measuring to the line on which a piece lies. At (0, 8) the second climber stands on that line, but the first ridge begins 4 away from him.', catches: ['Measures to the whole line', 'Compares only the start and the end'] },
    { name: 'Far away and back again', in: { first: [[6, 8], [8, 12]], second: [[12, 10], [0, 0], [0, 14]] }, breaks: 'Measuring to the whole line again. From (0, 0) it is 10 to the beginning of the first ridge, and no place on it is nearer.', catches: ['Measures to the whole line', 'Lets both go at an even speed'] },
    { name: 'A point in the middle of a straight line', in: { first: [[0, 0], [3, 4], [9, 12]], second: [[0, 0], [6, 8], [9, 12]] }, breaks: 'Going from corner to corner. Both ridges are the same line, only cut in different places, and no rope is needed.', catches: ['Compares only the corners'] },
    { name: 'Two turns back, one after the other', in: { first: [[0, 4], [30, 4]], second: [[0, 0], [12, 0], [4, 0], [20, 8], [14, 8], [30, 8]] }, breaks: 'Handing on the whole open part of a wall. Where he waited at the first turn, the first climber cannot be behind it at the next one.' },
    { name: 'Largest size, by chance and moved', size: 100, make: (r, n) => { const first = randomWay(r, n, 600); return { first, second: first.map(([x, y]) => [x + 300, y + 400]) } }, want: () => 500, breaks: 'Following each way through the cells. The second ridge is the first one, moved by 500, so side by side they need a rope of exactly 500.', near: ['follow-every-way-through-the-cells'] },
    { name: 'Largest size, the hard place comes last', size: 100, make: (r, n) => ({ first: [...randomWay(r, n - 2, 150), [400, 150], [1000, 150]], second: [...randomWay(r, n - 4, 150), [400, 300], [900, 300], [500, 0], [1000, 0]] }), want: () => 250, breaks: 'Following each way through the cells. For a long time every place is allowed, and only at the end it shows that a rope is too short.', catches: ['follow-every-way-through-the-cells', 'Lets the climbers turn back', 'Compares only the corners', 'Takes the nearest place of the other ridge'] },
    { name: 'Largest size, twice the same ridge', size: 100, make: (r, n) => { const way = randomWay(r, n, 1000); return { first: way, second: way } }, want: () => 0, breaks: 'Dividing by the length of the rope, or a halving that never comes to an end near 0.' },
    { name: 'Largest size, one piece against 99', size: 100, make: (r, n) => ({ first: [[0, 500], [1000, 500]], second: range(0, n).map((i) => [Math.min(1000, Math.max(0, Math.round(1000 * i / (n - 1)) + (i % n ? r.int(-200, 200) : 0))), i % 2 ? 1000 : 0]) }), breaks: 'Losing the lowest place from cell to cell. The first climber stays on one piece for the whole trip and waits again and again.', catches: ['Lets the climbers turn back'] },
  ],
  random(r, n = 0) {
    if (n) return { first: randomWay(r, n, 1000), second: randomWay(r, n, 1000) }
    const most = r.pick([3, 8, 12])
    return { first: randomWay(r, r.int(2, 5), most), second: randomWay(r, r.int(2, 5), most) }
  },
  worst: (n) => ({ first: range(0, n).map((i) => [i % 2 ? 1000 : 0, 5 * i % 1001]), second: range(0, n).map((i) => [i % 2 ? 1000 : 0, (5 * i + 500) % 1001]) }),

  approaches: [
    {
      id: 'follow-every-way-through-the-cells',
      name: 'Follow every way through the cells',
      time: 'O(2^(n + m) · log(L / ε))', space: 'O(n · m)',
      growth: false,
      cost: 'For n and m points, L as the largest distance and ε as the allowed error. From each cell the trip goes on to the right or upwards. For 100 points on each ridge nobody can count these ways, and when the rope is too short, all of them fail.',
      idea: [
        'Draw a rectangle: to the right how far the first climber has come, upwards how far the second one. Two pieces that meet form a cell. The trip leads from the lower left corner to the upper right one.',
        'For a given rope, work out for each wall between two cells which part of it is open. There one climber stands at a corner and the other one is somewhere on a piece, so it is a question of a point and a line.',
        'Then follow the cells. Who comes through the left wall can leave through the right one only at the same height or higher, but through the top wall wherever it is open. From below it is the other way round. If the last cell is reached, the rope is long enough. In the picture, grey places are too far apart, and green ones can be reached.',
      ],
      right: 'The allowed places of a cell have no dent: if two pairs of places are close enough, so is everything on the straight line between them, because both climbers move evenly there. So from an entry you can go straight to each open place of another wall that does not lie lower or farther left. A longer rope opens more and never less, and that is why halving the length works. The distance at the start and at the end is the least, the largest distance of two corners is always enough.',
      use: 'To understand the cells, or for ridges with a few pieces.',
      views: { ways: WAYS, map: MAP },
      *steps({ first, second }) {
        let [low, high] = bounds(first, second), round = 0
        const ridges = ways(first, second), vars = () => ({ low: short(low), high: short(high) })
        yield { at: ['walls', 'bounds'], say: `At the start and the end the rope has to reach over ${short(low)}. With ${short(high)}, the largest distance of two corners, nothing can go wrong.`, vars: vars(), ways: ridges, map: map(first, second, high) }
        while (high - low > 1e-9) {
          const rope = (low + high) / 2, { cells, arrives } = entries(first, second, rope)
          let tried = 0
          const sides = table(first, second), tops = table(second, first), follow = (i, j, left, below) => {
            tried++
            if (i === cells.length - 1 && j === cells[0].length - 1) return true
            const [a, b] = openPart(sides[i + 1][j], rope), [c, d] = openPart(tops[j + 1][i], rope), right = below <= 1 ? a : Math.max(a, left), top = left <= 1 ? c : Math.max(c, below)
            return (i < cells.length - 1 && right <= b && follow(i + 1, j, right, CLOSED)) || (j < cells[0].length - 1 && top <= d && follow(i, j + 1, CLOSED, top))
          }
          if (round < 6) follow(0, 0, 0, CLOSED)
          if (arrives) high = rope; else low = rope
          if (round++ < 6) yield { at: ['halve', 'open', ...(first.length + second.length > 4 ? ['go'] : []), ...(arrives ? ['arrive', 'enough'] : ['less'])], say: `Halfway is a rope of ${short(rope)}. ${arrives ? `It is long enough: the last cell is reached after ${tried} ${tried === 1 ? 'cell' : 'cells'}.` : `It is too short: after ${tried} ${tried === 1 ? 'cell' : 'cells'} every way has come to an end.`}`, vars: vars(), ways: ridges, map: map(first, second, rope) }
        }
        yield { at: 'done', say: `${round > 6 ? `After ${round - 6} more halvings` : 'Now'} both lengths are the same up to a billionth. The shortest rope is ${short(high)}.`, vars: vars(), ways: ridges, map: map(first, second, high) }
        return high
      },
      code: {
        python: `
from math import dist, sqrt

CLOSED = 2                       # walls go from 0 to 1, so nobody gets through at 2


def table(points, way):
    """One climber at each point, one on each piece: nearest place, distance², length²."""
    rows = []
    for x, y in points:
        row = []
        for (ax, ay), (bx, by) in zip(way, way[1:]):
            dx, dy = bx - ax, by - ay
            square, across = dx * dx + dy * dy, dx * (y - ay) - dy * (x - ax)
            along = (x - ax) * dx + (y - ay) * dy
            row.append((along / square, across * across / square, square))
        rows.append(row)
    return rows


def open_part(wall, rope):
    middle, apart, square = wall
    rest = rope * rope - apart                                       #@ open
    if rest < 0:
        return CLOSED, 0
    half = sqrt(rest / square)
    return max(0, middle - half), min(1, middle + half)


def shortest_rope(first, second):
    sides, tops = table(first, second), table(second, first)         #@ walls
    last_i, last_j = len(first) - 2, len(second) - 2

    def arrives(i, j, left, below, rope):
        if i == last_i and j == last_j:
            return True                                              #@ arrive
        if i < last_i:
            a, b = open_part(sides[i + 1][j], rope)                  #@ go
            right = a if below <= 1 else max(a, left)
            if right <= b and arrives(i + 1, j, right, CLOSED, rope):
                return True
        if j < last_j:
            c, d = open_part(tops[j + 1][i], rope)                   #@ go
            top = c if left <= 1 else max(c, below)
            if top <= d and arrives(i, j + 1, CLOSED, top, rope):
                return True
        return False

    low = max(dist(first[0], second[0]), dist(first[-1], second[-1]))   #@ bounds
    high = max(dist(p, q) for p in first for q in second)            #@ bounds
    while high - low > 1e-9:
        rope = (low + high) / 2                                      #@ halve
        if arrives(0, 0, 0, CLOSED, rope):                           #@ halve
            high = rope                                              #@ enough
        else:
            low = rope                                               #@ less
    return high                                                      #@ done
`,
        js: `
const CLOSED = 2;                // walls go from 0 to 1, so nobody gets through at 2

// One climber at each point, one on each piece: nearest place, distance², length²
function table(points, way) {
  return points.map(([x, y]) => way.slice(1).map(([bx, by], k) => {
    const [ax, ay] = way[k], dx = bx - ax, dy = by - ay, square = dx * dx + dy * dy;
    const across = dx * (y - ay) - dy * (x - ax);
    return [((x - ax) * dx + (y - ay) * dy) / square, across * across / square, square];
  }));
}

function openPart([middle, apart, square], rope) {
  const rest = rope * rope - apart;                                  //@ open
  if (rest < 0) return [CLOSED, 0];
  const half = Math.sqrt(rest / square);
  return [Math.max(0, middle - half), Math.min(1, middle + half)];
}

function shortestRope(first, second) {
  const sides = table(first, second), tops = table(second, first);   //@ walls
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const n = first.length - 1, m = second.length - 1;

  function arrives(i, j, left, below, rope) {
    if (i === n - 1 && j === m - 1) return true;                     //@ arrive
    if (i < n - 1) {
      const [a, b] = openPart(sides[i + 1][j], rope);                //@ go
      const right = below <= 1 ? a : Math.max(a, left);
      if (right <= b && arrives(i + 1, j, right, CLOSED, rope)) return true;
    }
    if (j < m - 1) {
      const [c, d] = openPart(tops[j + 1][i], rope);                 //@ go
      const top = left <= 1 ? c : Math.max(c, below);
      if (top <= d && arrives(i, j + 1, CLOSED, top, rope)) return true;
    }
    return false;
  }

  let low = Math.max(dist(first[0], second[0]), dist(first[n], second[m])), high = 0;   //@ bounds
  for (const p of first) for (const q of second) high = Math.max(high, dist(p, q));   //@ bounds
  while (high - low > 1e-9) {
    const rope = (low + high) / 2;                                   //@ halve
    if (arrives(0, 0, 0, CLOSED, rope)) high = rope;                    //@ enough
    else low = rope;                                                 //@ less
  }
  return high;                                                       //@ done
}
`,
        java: `
class Solution {
  static final double CLOSED = 2;   // walls go from 0 to 1, so nobody gets through at 2
  static double[][][] sides, tops;
  static int n, m;

  // One climber at each point, one on each piece: nearest place, distance², length²
  static double[][][] table(int[][] points, int[][] way) {
    double[][][] rows = new double[points.length][way.length - 1][];
    for (int i = 0; i < points.length; i++) {
      for (int k = 0; k + 1 < way.length; k++) {
        double dx = way[k + 1][0] - way[k][0], dy = way[k + 1][1] - way[k][1];
        double x = points[i][0] - way[k][0], y = points[i][1] - way[k][1];
        double square = dx * dx + dy * dy, across = dx * y - dy * x;
        double along = x * dx + y * dy;
        rows[i][k] = new double[] {along / square, across * across / square, square};
      }
    }
    return rows;
  }

  static double from(double[] wall, double rope) {
    double rest = rope * rope - wall[1];                             //@ open
    return rest < 0 ? CLOSED : Math.max(0, wall[0] - Math.sqrt(rest / wall[2]));   //@ open
  }

  static double to(double[] wall, double rope) {
    double rest = rope * rope - wall[1];                             //@ open
    return rest < 0 ? 0 : Math.min(1, wall[0] + Math.sqrt(rest / wall[2]));   //@ open
  }

  static double dist(int[] p, int[] q) {
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  }

  static boolean arrives(int i, int j, double left, double below, double rope) {
    if (i == n - 1 && j == m - 1) return true;                       //@ arrive
    if (i < n - 1) {
      double a = from(sides[i + 1][j], rope), b = to(sides[i + 1][j], rope);   //@ go
      double right = below <= 1 ? a : Math.max(a, left);
      if (right <= b && arrives(i + 1, j, right, CLOSED, rope)) return true;
    }
    if (j < m - 1) {
      double c = from(tops[j + 1][i], rope), d = to(tops[j + 1][i], rope);   //@ go
      double top = left <= 1 ? c : Math.max(c, below);
      if (top <= d && arrives(i, j + 1, CLOSED, top, rope)) return true;
    }
    return false;
  }

  static double shortestRope(int[][] first, int[][] second) {
    n = first.length - 1;
    m = second.length - 1;
    sides = table(first, second);                                    //@ walls
    tops = table(second, first);                                     //@ walls
    double low = Math.max(dist(first[0], second[0]), dist(first[n], second[m]));   //@ bounds
    double high = 0;
    for (int[] p : first) for (int[] q : second) high = Math.max(high, dist(p, q));   //@ bounds
    while (high - low > 1e-9) {
      double rope = (low + high) / 2;                                //@ halve
      if (arrives(0, 0, 0, CLOSED, rope)) high = rope;                  //@ enough
      else low = rope;                                               //@ less
    }
    return high;                                                     //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <functional>
#include <vector>
using namespace std;

const double CLOSED = 2;         // walls go from 0 to 1, so nobody gets through at 2

struct Wall {
  double middle, apart, square;  // nearest place, distance² and length² of the piece

  double from(double rope) const {
    double rest = rope * rope - apart;                               //@ open
    return rest < 0 ? CLOSED : max(0.0, middle - sqrt(rest / square));   //@ open
  }

  double to(double rope) const {
    double rest = rope * rope - apart;                               //@ open
    return rest < 0 ? 0 : min(1.0, middle + sqrt(rest / square));    //@ open
  }
};

using Way = vector<vector<int>>;

// One climber at each point, the other one on each piece of his way
vector<vector<Wall>> table(const Way& points, const Way& way) {
  vector<vector<Wall>> rows(points.size());
  for (size_t i = 0; i < points.size(); i++) {
    for (size_t k = 0; k + 1 < way.size(); k++) {
      double dx = way[k + 1][0] - way[k][0], dy = way[k + 1][1] - way[k][1];
      double x = points[i][0] - way[k][0], y = points[i][1] - way[k][1];
      double square = dx * dx + dy * dy, across = dx * y - dy * x;
      rows[i].push_back({(x * dx + y * dy) / square, across * across / square, square});
    }
  }
  return rows;
}

double dist(const vector<int>& p, const vector<int>& q) {
  return hypot(p[0] - q[0], p[1] - q[1]);
}

double shortestRope(const Way& first, const Way& second) {
  auto sides = table(first, second), tops = table(second, first);    //@ walls
  int n = first.size() - 1, m = second.size() - 1;

  function<bool(int, int, double, double, double)> arrives =
      [&](int i, int j, double left, double below, double rope) {
    if (i == n - 1 && j == m - 1) return true;                       //@ arrive
    if (i < n - 1) {
      double a = sides[i + 1][j].from(rope), b = sides[i + 1][j].to(rope);   //@ go
      double right = below <= 1 ? a : max(a, left);
      if (right <= b && arrives(i + 1, j, right, CLOSED, rope)) return true;
    }
    if (j < m - 1) {
      double c = tops[j + 1][i].from(rope), d = tops[j + 1][i].to(rope);   //@ go
      double top = left <= 1 ? c : max(c, below);
      if (top <= d && arrives(i, j + 1, CLOSED, top, rope)) return true;
    }
    return false;
  };

  double low = max(dist(first[0], second[0]), dist(first[n], second[m])), high = 0;   //@ bounds
  for (const auto& p : first)
    for (const auto& q : second) high = max(high, dist(p, q));       //@ bounds
  while (high - low > 1e-9) {
    double rope = (low + high) / 2;                                  //@ halve
    if (arrives(0, 0, 0, CLOSED, rope)) high = rope;                    //@ enough
    else low = rope;                                                 //@ less
  }
  return high;                                                       //@ done
}
`,
      },
    },
    {
      id: 'lowest-open-place-of-each-wall',
      name: 'Hand on the lowest open place of each wall',
      time: 'O(n · m · log(L / ε))', space: 'O(n · m)',
      growth: false,
      cost: 'For n and m points, L as the largest distance and ε as the error that is allowed. Each length that is tried looks at two walls of every cell. With 9,801 cells and about 40 halvings that is less than a million walls.',
      idea: [
        'The cells and their open walls are the same as before. But many ways come to the same cell, and how they came there does not matter.',
        'For each wall, one number is enough: the lowest place where the trip can pass it. Everything above it that is open can be reached too, by going on from there. Here 0 is the beginning of a piece and 1 its end.',
        'Go through the cells piece by piece. From the lowest places on the left and below come the lowest places on the right and on top. At the end ask whether the last cell was entered. Green places in the picture can be reached, grey ones are too far apart.',
      ],
      right: 'Who can pass a wall at a low place can also go up along it, as long as it is open, and an open part has no gap. So the lowest place allows all that any higher one allows. If the trip comes from below, it can reach each open place of the right wall, for all of them lie higher. If it comes only from the left, it can reach what is not lower than its entry. The top wall is the same with both climbers exchanged.',
      use: 'To compare two lines drawn by hand, two routes or two movements that do not run at the same speed.',
      views: { ways: WAYS, map: MAP },
      *steps({ first, second }) {
        let [low, high] = bounds(first, second), round = 0
        const ridges = ways(first, second), vars = () => ({ low: short(low), high: short(high) })
        yield { at: ['walls', 'bounds'], say: `The rope is at least ${short(low)} long, the distance at the start or the end, and ${short(high)} is enough in any case.`, vars: vars(), ways: ridges, map: map(first, second, high) }
        while (high - low > 1e-9) {
          const rope = (low + high) / 2, { cells, arrives } = entries(first, second, rope), sides = table(first, second), tops = table(second, first)
          if (!round) {
            for (const [i, column] of cells.entries()) for (const [j, [left, below]] of column.entries()) {
              const [a, b] = openPart(sides[i + 1][j], rope), [c, d] = openPart(tops[j + 1][i], rope), right = below <= 1 ? a : Math.max(a, left), top = left <= 1 ? c : Math.max(c, below)
              const name = (low, high) => (low <= high ? `open from ${short(low)}` : 'closed')
              yield { at: ['halve', 'open', 'right', 'top'], say: left > 1 && below > 1 ? `Rope ${short(rope)}, piece ${i} and piece ${j}: nobody gets into this cell.` : `Rope ${short(rope)}, piece ${i} and piece ${j}. For the trip the right wall is ${name(right, b)}, the top wall ${name(top, d)}.`, vars: vars(), ways: ridges, map: map(first, second, rope, [i, j]) }
            }
          }
          if (arrives) high = rope; else low = rope
          if (round++ < 7) yield { at: ['halve', 'open', 'right', 'top', 'last', arrives ? 'enough' : 'less'], say: `A rope of ${short(rope)} ${arrives ? 'is long enough, the upper right corner is reached. Look for a shorter one.' : 'is too short. The trip gets stuck before the last cell, so look for a longer one.'}`, vars: vars(), ways: ridges, map: map(first, second, rope) }
        }
        yield { at: 'done', say: `${round > 7 ? `After ${round - 7} more halvings` : 'Now'} both lengths are the same up to a billionth. The shortest rope is ${short(high)}.`, vars: vars(), ways: ridges, map: map(first, second, high) }
        return high
      },
      code: {
        python: `
from math import dist, sqrt

CLOSED = 2                       # walls go from 0 to 1, so nobody gets through at 2


def table(points, way):
    """One climber at each point, one on each piece: nearest place, distance², length²."""
    rows = []
    for x, y in points:
        row = []
        for (ax, ay), (bx, by) in zip(way, way[1:]):
            dx, dy = bx - ax, by - ay
            square, across = dx * dx + dy * dy, dx * (y - ay) - dy * (x - ax)
            along = (x - ax) * dx + (y - ay) * dy
            row.append((along / square, across * across / square, square))
        rows.append(row)
    return rows


def open_part(wall, rope):
    middle, apart, square = wall
    rest = rope * rope - apart                                       #@ open
    if rest < 0:
        return CLOSED, 0
    half = sqrt(rest / square)
    return max(0, middle - half), min(1, middle + half)


def shortest_rope(first, second):
    sides, tops = table(first, second), table(second, first)         #@ walls
    n, m = len(first) - 1, len(second) - 1

    def long_enough(rope):
        left = [0] + [CLOSED] * (m - 1)        # lowest way in through each left wall
        for i in range(n):
            below = CLOSED                     # and through the wall below
            for j in range(m):
                a, b = open_part(sides[i + 1][j], rope)              #@ right
                c, d = open_part(tops[j + 1][i], rope)               #@ top
                right = a if below <= 1 else max(a, left[j])         #@ right
                top = c if left[j] <= 1 else max(c, below)           #@ top
                left[j] = right if right <= b else CLOSED            #@ right
                below = top if top <= d else CLOSED                  #@ top
        return left[m - 1] <= 1                                      #@ last

    low = max(dist(first[0], second[0]), dist(first[-1], second[-1]))   #@ bounds
    high = max(dist(p, q) for p in first for q in second)            #@ bounds
    while high - low > 1e-9:
        rope = (low + high) / 2                                      #@ halve
        if long_enough(rope):                                        #@ halve
            high = rope                                              #@ enough
        else:
            low = rope                                               #@ less
    return high                                                      #@ done
`,
        js: `
const CLOSED = 2;                // walls go from 0 to 1, so nobody gets through at 2

// One climber at each point, one on each piece: nearest place, distance², length²
function table(points, way) {
  return points.map(([x, y]) => way.slice(1).map(([bx, by], k) => {
    const [ax, ay] = way[k], dx = bx - ax, dy = by - ay, square = dx * dx + dy * dy;
    const across = dx * (y - ay) - dy * (x - ax);
    return [((x - ax) * dx + (y - ay) * dy) / square, across * across / square, square];
  }));
}

function openPart([middle, apart, square], rope) {
  const rest = rope * rope - apart;                                  //@ open
  if (rest < 0) return [CLOSED, 0];
  const half = Math.sqrt(rest / square);
  return [Math.max(0, middle - half), Math.min(1, middle + half)];
}

function shortestRope(first, second) {
  const sides = table(first, second), tops = table(second, first);   //@ walls
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const n = first.length - 1, m = second.length - 1;

  function longEnough(rope) {
    const left = Array(m).fill(CLOSED);          // lowest way in through each left wall
    left[0] = 0;
    for (let i = 0; i < n; i++) {
      let below = CLOSED;                        // and through the wall below
      for (let j = 0; j < m; j++) {
        const [a, b] = openPart(sides[i + 1][j], rope);              //@ right
        const [c, d] = openPart(tops[j + 1][i], rope);               //@ top
        const right = below <= 1 ? a : Math.max(a, left[j]);         //@ right
        const top = left[j] <= 1 ? c : Math.max(c, below);           //@ top
        left[j] = right <= b ? right : CLOSED;                       //@ right
        below = top <= d ? top : CLOSED;                             //@ top
      }
    }
    return left[m - 1] <= 1;                                         //@ last
  }

  let low = Math.max(dist(first[0], second[0]), dist(first[n], second[m])), high = 0;   //@ bounds
  for (const p of first) for (const q of second) high = Math.max(high, dist(p, q));   //@ bounds
  while (high - low > 1e-9) {
    const rope = (low + high) / 2;                                   //@ halve
    if (longEnough(rope)) high = rope;                    //@ enough
    else low = rope;                                                 //@ less
  }
  return high;                                                       //@ done
}
`,
        java: `
class Solution {
  static final double CLOSED = 2;   // walls go from 0 to 1, so nobody gets through at 2
  static double[][][] sides, tops;
  static int n, m;

  // One climber at each point, one on each piece: nearest place, distance², length²
  static double[][][] table(int[][] points, int[][] way) {
    double[][][] rows = new double[points.length][way.length - 1][];
    for (int i = 0; i < points.length; i++) {
      for (int k = 0; k + 1 < way.length; k++) {
        double dx = way[k + 1][0] - way[k][0], dy = way[k + 1][1] - way[k][1];
        double x = points[i][0] - way[k][0], y = points[i][1] - way[k][1];
        double square = dx * dx + dy * dy, across = dx * y - dy * x;
        double along = x * dx + y * dy;
        rows[i][k] = new double[] {along / square, across * across / square, square};
      }
    }
    return rows;
  }

  static double from(double[] wall, double rope) {
    double rest = rope * rope - wall[1];                             //@ open
    return rest < 0 ? CLOSED : Math.max(0, wall[0] - Math.sqrt(rest / wall[2]));   //@ open
  }

  static double to(double[] wall, double rope) {
    double rest = rope * rope - wall[1];                             //@ open
    return rest < 0 ? 0 : Math.min(1, wall[0] + Math.sqrt(rest / wall[2]));   //@ open
  }

  static double dist(int[] p, int[] q) {
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  }

  static boolean longEnough(double rope) {
    double[] left = new double[m];               // lowest way in through each left wall
    for (int j = 1; j < m; j++) left[j] = CLOSED;
    for (int i = 0; i < n; i++) {
      double below = CLOSED;                     // and through the wall below
      for (int j = 0; j < m; j++) {
        double a = from(sides[i + 1][j], rope), b = to(sides[i + 1][j], rope);   //@ right
        double c = from(tops[j + 1][i], rope), d = to(tops[j + 1][i], rope);   //@ top
        double right = below <= 1 ? a : Math.max(a, left[j]);        //@ right
        double top = left[j] <= 1 ? c : Math.max(c, below);          //@ top
        left[j] = right <= b ? right : CLOSED;                       //@ right
        below = top <= d ? top : CLOSED;                             //@ top
      }
    }
    return left[m - 1] <= 1;                                         //@ last
  }

  static double shortestRope(int[][] first, int[][] second) {
    n = first.length - 1;
    m = second.length - 1;
    sides = table(first, second);                                    //@ walls
    tops = table(second, first);                                     //@ walls
    double low = Math.max(dist(first[0], second[0]), dist(first[n], second[m]));   //@ bounds
    double high = 0;
    for (int[] p : first) for (int[] q : second) high = Math.max(high, dist(p, q));   //@ bounds
    while (high - low > 1e-9) {
      double rope = (low + high) / 2;                                //@ halve
      if (longEnough(rope)) high = rope;                  //@ enough
      else low = rope;                                               //@ less
    }
    return high;                                                     //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

const double CLOSED = 2;         // walls go from 0 to 1, so nobody gets through at 2

struct Wall {
  double middle, apart, square;  // nearest place, distance² and length² of the piece

  double from(double rope) const {
    double rest = rope * rope - apart;                               //@ open
    return rest < 0 ? CLOSED : max(0.0, middle - sqrt(rest / square));   //@ open
  }

  double to(double rope) const {
    double rest = rope * rope - apart;                               //@ open
    return rest < 0 ? 0 : min(1.0, middle + sqrt(rest / square));    //@ open
  }
};

using Way = vector<vector<int>>;

// One climber at each point, the other one on each piece of his way
vector<vector<Wall>> table(const Way& points, const Way& way) {
  vector<vector<Wall>> rows(points.size());
  for (size_t i = 0; i < points.size(); i++) {
    for (size_t k = 0; k + 1 < way.size(); k++) {
      double dx = way[k + 1][0] - way[k][0], dy = way[k + 1][1] - way[k][1];
      double x = points[i][0] - way[k][0], y = points[i][1] - way[k][1];
      double square = dx * dx + dy * dy, across = dx * y - dy * x;
      rows[i].push_back({(x * dx + y * dy) / square, across * across / square, square});
    }
  }
  return rows;
}

double dist(const vector<int>& p, const vector<int>& q) {
  return hypot(p[0] - q[0], p[1] - q[1]);
}

double shortestRope(const Way& first, const Way& second) {
  auto sides = table(first, second), tops = table(second, first);    //@ walls
  int n = first.size() - 1, m = second.size() - 1;

  auto longEnough = [&](double rope) {
    vector<double> left(m, CLOSED);              // lowest way in through each left wall
    left[0] = 0;
    for (int i = 0; i < n; i++) {
      double below = CLOSED;                     // and through the wall below
      for (int j = 0; j < m; j++) {
        double a = sides[i + 1][j].from(rope), b = sides[i + 1][j].to(rope);   //@ right
        double c = tops[j + 1][i].from(rope), d = tops[j + 1][i].to(rope);   //@ top
        double right = below <= 1 ? a : max(a, left[j]);             //@ right
        double top = left[j] <= 1 ? c : max(c, below);               //@ top
        left[j] = right <= b ? right : CLOSED;                       //@ right
        below = top <= d ? top : CLOSED;                             //@ top
      }
    }
    return left[m - 1] <= 1;                                         //@ last
  };

  double low = max(dist(first[0], second[0]), dist(first[n], second[m])), high = 0;   //@ bounds
  for (const auto& p : first)
    for (const auto& q : second) high = max(high, dist(p, q));       //@ bounds
  while (high - low > 1e-9) {
    double rope = (low + high) / 2;                                  //@ halve
    if (longEnough(rope)) high = rope;                    //@ enough
    else low = rope;                                                 //@ less
  }
  return high;                                                       //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares only the corners',
      js: `
function shortestRope(first, second) {
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const best = [];
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < second.length; j++) {
      const before = [];
      if (i) before.push(best[j]);
      if (j) before.push(best[j - 1]);
      if (i && j) before.push(best.corner);
      best.corner = best[j];
      best[j] = Math.max(dist(first[i], second[j]), before.length ? Math.min(...before) : 0);
    }
  }
  return best[second.length - 1];
}
`,
    },
    {
      name: 'Lets the climbers turn back',
      js: almost({ right: 'below <= 1 || left[j] <= 1 ? a : 2', top: 'left[j] <= 1 || below <= 1 ? c : 2' }),
    },
    {
      name: 'Takes the nearest place of the other ridge',
      js: `
function shortestRope(first, second) {
  const nearest = ([x, y], way) => Math.min(...way.slice(1).map(([bx, by], k) => {
    const [ax, ay] = way[k], dx = bx - ax, dy = by - ay;
    const place = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(ax + place * dx - x, ay + place * dy - y);
  }));
  return Math.max(...first.map((p) => nearest(p, second)), ...second.map((p) => nearest(p, first)));
}
`,
    },
    {
      name: 'Lets both go at an even speed',
      js: `
function shortestRope(first, second) {
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  const marks = (way) => {
    const at = [0];
    for (let i = 1; i < way.length; i++) at.push(at[i - 1] + dist(way[i - 1], way[i]));
    return at.map((x) => x / at[at.length - 1]);
  };
  const one = marks(first), two = marks(second);
  const place = (way, at, time) => {
    let i = 1;
    while (i < at.length - 1 && at[i] < time) i++;
    const part = (time - at[i - 1]) / (at[i] - at[i - 1]);
    return [0, 1].map((k) => way[i - 1][k] + (way[i][k] - way[i - 1][k]) * part);
  };
  return Math.max(...[...one, ...two].map((time) => dist(place(first, one, time), place(second, two, time))));
}
`,
    },
    {
      name: 'Measures to the whole line',
      js: almost({ part: '[middle - half, middle + half]' }),
    },
    {
      name: 'Compares only the start and the end',
      js: `
function shortestRope(first, second) {
  const dist = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  return Math.max(dist(first[0], second[0]), dist(first[first.length - 1], second[second.length - 1]));
}
`,
    },
  ],
  mistakes: [
    { title: 'Jumping from corner to corner', text: 'The best place to wait is often somewhere in the middle of a piece. Who knows only the corners finds a rope that is too long. Cutting each piece into small steps comes closer, but never to six decimals.', wrong: 'Compares only the corners', shows: { first: [[0, 0], [20, 0]], second: [[0, 5], [16, 5], [4, 5], [20, 5]] } },
    { title: 'Handing on the whole open part', text: 'When the trip goes through a cell from left to right, it cannot come out lower than it went in, because the second climber does not turn back. Keep the lowest place where a wall is entered and not only whether it is open.', wrong: 'Lets the climbers turn back', shows: { first: [[0, 0], [20, 0]], second: [[0, 5], [16, 5], [4, 5], [20, 5]] } },
    { title: 'Asking for the nearest place each time', text: 'The nearest place of the other ridge can jump back and forth. A rope of that length would be enough only if everybody could turn round.', wrong: 'Takes the nearest place of the other ridge', shows: { first: [[0, 7], [0, 3], [12, 3]], second: [[0, 6], [10, 6], [2, 0], [12, 0]] } },
    { title: 'Forgetting where a piece ends', text: 'A piece is a part of a line. The open part of a wall has to be cut off at 0 and at 1, or a climber waits on the line behind the end of his ridge.', wrong: 'Measures to the whole line', shows: { first: [[4, 8], [6, 8]], second: [[6, 8], [0, 8], [8, 6]] } },
  ],
  questions: [
    { q: 'Why does an allowed area within a cell have no dent?', a: 'Take two pairs of places that are both close enough, and let both climbers go evenly from the one to the other. The line between them then changes evenly as well, in length and direction, and such a line is never longer than the longer one of its two ends.' },
    { q: 'How do I find the open part of a wall?', a: 'One climber stands at a corner, the other one is on a piece. Go from the corner straight to the line of the piece. With the rope as the long side of a right triangle, Pythagoras tells how far he may be from there, to both sides. Then cut off what lies beyond the piece.' },
    { q: 'Could the exact length be found without halving?', a: 'Yes. The shortest rope is always one of three kinds: the distance at the start or the end, the way from a corner to a piece, or a place on a piece that is equally far from two corners. You can sort all of these and halve that list, but there are about n² · m of them.' },
    { q: 'What changes if the climbers may turn back?', a: 'Then it is enough that each open part is connected with the next one, and the lowest place does not matter. The rope can only get shorter. In the first sample it would be 3 and not 5.' },
  ],
  related: ['two-beads-that-stay-at-the-same-height'],
}
