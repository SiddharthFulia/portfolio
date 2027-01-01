const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const name = (p) => `(${p[0]}, ${p[1]})`
const round = (n) => range(0, n).map((i) => [i, (i + 1) % n])
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0])
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

const between = (a, b, p) => Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1])
function meet(a, b, c, d) {
  const [s, t, u, v] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)].map(Math.sign)
  return (s !== t && u !== v) || (!s && between(a, b, c)) || (!t && between(a, b, d)) || (!u && between(c, d, a)) || (!v && between(c, d, b))
}
// Two walls that have no corner in common must not meet, and two neighbours only in their corner.
function tangled(q) {
  const n = q.length
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], c = q[(i + 2) % n]
    if ((a[0] === b[0] && a[1] === b[1]) || (turn(a, b, c) === 0 && (between(a, b, c) || between(b, c, a)))) return true
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && meet(a, b, q[j], q[(j + 1) % n])) return true
  }
  return false
}

// A hall with n corners and no dent. Its walls are short ways without a common factor, each with
// its opposite, in the order of their directions. An odd n gets one corner in a straight wall.
function roundHall(n) {
  const half = Math.floor(n / 2), ways = [[1, 0], [0, 1]]
  for (let far = 1; ways.length < half * 1.3 + 4; far++) for (let q = 1; q <= far; q++) if (gcd(far, q) === 1) ways.push([far, q], [-far, q], ...(far > q ? [[q, far], [-q, far]] : []))
  const list = ways.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2).slice(0, half).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]))
  const extra = n % 2 ? [list[0]] : [], back = list.map(([x, y], i) => (n % 2 && !i ? [-2 * x, -2 * y] : [-x, -y]))
  let at = [0, 0]
  const corners = [...extra, ...list, ...back].map(([x, y]) => (at = [at[0] + x, at[1] + y]))
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]), low = [xs, ys].map((v) => v.reduce((a, b) => (b < a ? b : a))), high = [xs, ys].map((v) => v.reduce((a, b) => (b > a ? b : a)))
  const grow = Math.floor(19000000 / Math.max(high[0] - low[0], high[1] - low[1])), mid = [0, 1].map((k) => Math.round((low[k] + high[k]) / 2))
  return corners.map((p) => [(p[0] - mid[0]) * grow, (p[1] - mid[1]) * grow])
}

export default {
  rank: 177,
  title: 'Has a polygon a dent',
  known: ['convex polygon test'],
  also: ['is a polygon convex', 'concave or convex', 'reflex corner', 'all turns to the same side'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Find out from the corners of a shape alone whether its outline runs inwards somewhere.',

  task: [
    'Children want to play hide and seek in an empty hall with straight walls. That only works if there is a corner to hide behind, which means that the walls run inwards somewhere. If they never do, everybody sees everybody.',
    '`corners` holds the corners of the hall as `[x, y]`, in the order in which you pass them on a walk along the walls. The walk may go either way round and begin anywhere. The walls do not cross or touch each other.',
    'Return `true` if the hall has such a dent, otherwise `false`. A corner can also be noted in the middle of a straight wall. That is no dent.',
  ],
  call: {
    name: 'hasDent',
    takes: { corners: { type: 'int[][]', label: 'Corners in order', min: -10000000, max: 10000000, least: 3, upTo: 10000, wide: 2, most: 10 } },
    gives: 'bool',
    valid({ corners }) {
      if (corners.some((p) => p.length !== 2)) return 'Each corner needs exactly two numbers, x and y.'
      if (corners.length <= 60 && tangled(corners)) return 'The walls must not cross or touch each other. Name the corners in the order in which you walk past them.'
    },
  },
  examples: [
    { in: { corners: [[0, 0], [5, 0], [10, 0], [10, 7], [6, 3], [2, 7]] }, out: true, why: 'The corner at (6, 3) points into the hall. Whoever stands at (2, 7) is not seen from (10, 7).' },
    { in: { corners: [[0, 0], [0, 4], [0, 6], [7, 6], [9, 1]] }, out: false, why: 'This walk goes with the clock, so it turns right all the time. At (0, 4) it goes straight on, and that is no dent.' },
    { in: { corners: [[4, 3], [8, 0], [6, 8], [0, 4]] }, out: true, why: 'Here the dent is at the very first corner. To see it you need the last corner and the second one.' },
  ],
  limits: [
    { is: '3 to 10,000 corners', so: 'Comparing every wall with every corner takes up to 100 million tests. One walk along the walls needs 10,000.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'Two differences multiply to up to 400 trillion. Java and C++ need 64 bits for that, JavaScript is exact.' },
  ],
  hints: [
    'Stand at one wall of a hall without a dent and look along it. On how many sides of this line can the other corners be?',
    'Walk along the walls of such a hall. In which direction do you turn at the corners?',
    'Three corners in a row tell you the direction of one turn, with a difference of two products. Which two directions must not both occur?',
  ],
  asks: {
    views: { hall: { type: 'plane', label: 'the hall from above' } },
    *steps({ corners }) {
      yield { say: 'A hall with six corners, listed in the order of a walk along the walls.', hall: { points: corners, lines: round(6), tone: { now: [0] } } }
      yield { say: 'At (6, 3) the walls run inwards. From (10, 7) nobody sees a child at (2, 7).', hall: { points: corners, lines: [...round(6), [3, 5, 'bad']], tone: { bad: [4], now: [3, 5] } } }
      yield { say: 'At (5, 0) the wall goes straight on. This corner is no dent.', hall: { points: corners, lines: round(6), tone: { gone: [1] } } }
      yield { say: 'If the wall went straight from (10, 7) to (2, 7), nobody could hide, and the answer would be false.', hall: { points: corners, shape: [0, 1, 2, 3, 5], tone: { gone: [4] } } }
      yield { say: 'With the corner at (6, 3) the hall has a dent. The answer is true.', hall: { points: corners, lines: round(6), tone: { bad: [4] } } }
    },
  },
  cases: [
    { name: 'A triangle', in: { corners: [[0, 0], [7, 2], [3, 6]] } },
    { name: 'The dent is at the last corner', in: { corners: [[8, 1], [5, 9], [0, 0], [4, 2]] } },
    { name: 'With the clock, dent at the start', in: { corners: [[5, 4], [1, 0], [3, 9], [9, 6]] } },
    { name: 'Straight on at the first two corners', in: { corners: [[2, 0], [4, 0], [6, 0], [6, 5], [0, 5], [0, 0]] } },
    { name: 'A plus sign', in: { corners: [[3, 0], [6, 0], [6, 3], [9, 3], [9, 6], [6, 6], [6, 9], [3, 9], [3, 6], [0, 6], [0, 3], [3, 3]] } },
    { name: 'A straight corner first, then a dent', in: { corners: [[4, 0], [8, 0], [8, 8], [4, 5], [0, 8], [0, 0]] } },
    { name: 'Two straight corners first, then a dent', in: { corners: [[3, 0], [6, 0], [9, 0], [9, 6], [5, 2], [0, 6], [0, 0]] } },
    { name: 'One step inwards in the largest hall', in: { corners: [[-10000000, -10000000], [10000000, -10000000], [10000000, 10000000], [1, 9999999], [-10000000, 10000000]] } },
    { name: 'A large hall with slanted walls', in: { corners: [[-10000000, -10000000], [9000000, -9500000], [10000000, 10000000], [-8000000, 9000000]] } },
    { name: 'With the clock, a straight corner first', in: { corners: [[-9, -5], [-9, -2], [-2, -2], [-6, -5], [-2, -8], [-9, -8]] } },
    { name: 'A square, with the clock', in: { corners: [[0, 0], [0, 5], [5, 5], [5, 0]] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    let list
    if (n) {
      // One corner is turned inwards. It moves to the other side of the line between its neighbours.
      list = roundHall(n)
      const i = r.int(1, n - 2), [a, b, c] = [list[i - 1], list[i], list[i + 1]]
      list[i] = [a[0] + c[0] - b[0], a[1] + c[1] - b[1]]
    } else for (;;) {
      const at = [r.int(-1, 7), r.int(-1, 5)], seen = new Map()
      for (const p of r.list(r.int(3, 9), () => [r.int(-2, 10), r.int(-2, 7)])) {
        const w = Math.atan2(p[1] - at[1], p[0] - at[0])
        if ((p[0] !== at[0] || p[1] !== at[1]) && ![...seen.keys()].some((x) => Math.abs(x - w) < 1e-9)) seen.set(w, p)
      }
      list = [...seen].sort((a, b) => a[0] - b[0]).map(([, p]) => p)
      // In half of the halls every dent is left out, corners in a straight wall stay.
      if (r.chance(0.5)) for (let i = 0, still = 0; still <= list.length && list.length > 2; i++) {
        const k = list.length, j = i % k
        if (turn(list[(j + k - 1) % k], list[j], list[(j + 1) % k]) < 0) { list.splice(j, 1); still = 0 } else still++
      }
      if (list.length > 2 && !tangled(list)) break
    }
    const start = r.int(0, list.length - 1), corners = [...list.slice(start), ...list.slice(0, start)]
    return { corners: r.chance(0.5) ? corners : corners.reverse() }
  },
  worst: (n) => ({ corners: roundHall(n) }),

  approaches: [
    {
      id: 'every-wall-against-all-corners',
      name: 'Hold every wall against all corners',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n walls, and for each one all n corners are looked at. Only a hall without a dent takes the full time.',
      idea: [
        'Take one wall and draw it on in both directions. In a hall without a dent all of the hall lies on one side of this line. Where the walls run inwards, the line of such a wall cuts through the hall, and there are corners on both sides.',
        'So take one wall after the other and look at all corners. The difference of two products tells the side: above 0 is left of the wall, below 0 is right of it, and 0 is on its line. If a wall has corners on both sides, there is a dent.',
      ],
      right: 'Without a dent the hall lies completely on one side of every wall, so no wall can have corners on both sides. If there is a dent, look at the two walls that meet there. The hall fills more than half a turn between them, so there are parts of it on both sides of the line of such a wall. Then there are corners on both sides too, because a hall never reaches further than its corners.',
      use: 'As a check for the faster way. It asks directly for what the word means, and it does not matter in which order the corners are listed inside the loop.',
      views: { hall: { type: 'plane', label: 'one wall, and on which side the corners are' } },
      *steps({ corners }) {
        const n = corners.length
        for (let j = 0; j < n; j++) {
          const i = (j + n - 1) % n, a = corners[i], b = corners[j], sides = corners.map((p) => Math.sign(turn(a, b, p)))
          const left = range(0, n).filter((k) => sides[k] > 0), right = range(0, n).filter((k) => sides[k] < 0), line = range(0, n).filter((k) => !sides[k] && k !== i && k !== j)
          const lines = [...round(n).filter(([k]) => k !== i), [i, j, 'now']]
          if (left.length && right.length) {
            yield { at: ['side', 'both'], say: `From ${name(a)} to ${name(b)}: ${name(corners[left[0]])} is left of the line, ${name(corners[right[0]])} is right of it. So the hall has a dent.`, vars: { left: true, right: true }, hall: { points: corners, lines, tone: { now: [i, j], pair: left, bad: right } } }
            return true
          }
          yield { at: 'side', say: `From ${name(a)} to ${name(b)}: ${line.length ? `${and(line.map((k) => name(corners[k])))} ${line.length > 1 ? 'are' : 'is'} in line, the others` : `the other corners`} are all on the ${left.length ? 'left' : 'right'}.`, vars: { left: left.length > 0, right: right.length > 0 }, hall: { points: corners, lines, tone: { now: [i, j], pair: [...left, ...right], gone: line } } }
        }
        yield { at: 'none', say: 'No wall has corners on both sides. So the hall has no dent, and nobody can hide.', vars: {}, hall: { points: corners, shape: range(0, n) } }
        return false
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def has_dent(corners):
    a = corners[-1]
    for b in corners:
        left = right = False
        for p in corners:
            t = turn(a, b, p)                       #@ side
            left = left or t > 0
            right = right or t < 0
        if left and right:                          #@ both
            return True                             #@ both
        a = b
    return False                                    #@ none
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function hasDent(corners) {
  let a = corners[corners.length - 1];
  for (const b of corners) {
    let left = false, right = false;
    for (const p of corners) {
      const t = turn(a, b, p);                     //@ side
      if (t > 0) left = true;
      if (t < 0) right = true;
    }
    if (left && right) return true;                //@ both
    a = b;
  }
  return false;                                    //@ none
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean hasDent(int[][] corners) {
    int[] a = corners[corners.length - 1];
    for (int[] b : corners) {
      boolean left = false, right = false;
      for (int[] p : corners) {
        long t = turn(a, b, p);                    //@ side
        if (t > 0) left = true;
        if (t < 0) right = true;
      }
      if (left && right) return true;              //@ both
      a = b;
    }
    return false;                                  //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

bool hasDent(const vector<Point>& corners) {
  Point a = corners.back();
  for (const Point& b : corners) {
    bool left = false, right = false;
    for (const Point& p : corners) {
      long long t = turn(a, b, p);                 //@ side
      if (t > 0) left = true;
      if (t < 0) right = true;
    }
    if (left && right) return true;                //@ both
    a = b;
  }
  return false;                                    //@ none
}
`,
      },
    },
    {
      id: 'watch-the-turns',
      name: 'Watch the turns on one walk',
      time: 'O(n)', space: 'O(1)',
      cost: 'One turn for each corner, with two multiplications. Two switches are all it has to remember.',
      idea: [
        'Walk along the walls once. In a hall without a dent you turn to the same side at every corner, against the clock always left, with the clock always right. A dent is a corner where you turn to the other side.',
        'You do not have to know which way round the walk goes. Remember if there was a turn to the left and if there was one to the right. As soon as both have occurred, there is a dent. A corner where the way goes straight on counts for neither.',
        'Every corner needs its two neighbours. The neighbour before the first corner is the last one, and the one after the last corner is the first.',
      ],
      right: 'A walk round a hall whose walls do not cross makes one full turn in total. If all turns go to the same side, the hall lies on the same side of every wall. If one turn goes against the others, the hall fills more than half a turn at that corner, and that is what a dent is. A full turn always needs turns to the main side, so a dent never stands alone.',
      use: 'The one to use. It reads the corners once, and the same turn also gives the outline and the area of a set of points.',
      views: { hall: { type: 'plane', label: 'the walk, and the turns so far' } },
      *steps({ corners }) {
        const n = corners.length, seen = { left: [], right: [], straight: [] }
        const draw = (i, j, k, look) => ({ hall: { points: corners, lines: [...round(n).filter(([x]) => x !== i && x !== j), [i, j, 'now'], [j, k, 'now']], tone: { pair: seen.left, kept: seen.right, gone: seen.straight, [look]: [j] } } })
        for (let j = 0; j < n; j++) {
          const i = (j + n - 1) % n, k = (j + 1) % n, [a, b, c] = [corners[i], corners[j], corners[k]], t = turn(a, b, c)
          const way = t > 0 ? 'left' : t < 0 ? 'right' : 'straight', other = t > 0 ? 'right' : 'left', before = seen[way].length
          const vars = { turn: t, left: seen.left.length > 0 || t > 0, right: seen.right.length > 0 || t < 0 }
          if (t && seen[other].length) {
            yield { at: ['look', 'both'], say: `At ${name(b)} the walk turns ${way}, but at ${name(corners[seen[other][0]])} it turned ${other}. A walk without a dent never does both.`, vars, ...draw(i, j, k, 'bad') }
            return true
          }
          yield { at: ['look', 'note'], say: t ? `At ${name(b)}, coming from ${name(a)} and going to ${name(c)}, the walk turns ${way}${before ? ' as well' : ''}. The number is ${t}.` : `At ${name(b)} the walk goes straight on, the number is 0. That counts for neither side.`, vars, ...draw(i, j, k, 'now') }
          seen[way].push(j)
        }
        yield { at: 'none', say: `The round is complete, and every turn went ${seen.left.length ? 'left' : 'right'}. So there is no dent.`, vars: { left: seen.left.length > 0, right: seen.right.length > 0 }, hall: { points: corners, shape: range(0, n) } }
        return false
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def has_dent(corners):
    n = len(corners)
    left = right = False
    for i in range(n):
        after = corners[(i + 1) % n]
        t = turn(corners[i - 1], corners[i], after)   #@ look
        left = left or t > 0                        #@ note
        right = right or t < 0                      #@ note
        if left and right:                          #@ both
            return True                             #@ both
    return False                                    #@ none
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function hasDent(corners) {
  const n = corners.length;
  let left = false, right = false;
  for (let i = 0; i < n; i++) {
    const before = corners[(i + n - 1) % n], after = corners[(i + 1) % n];
    const t = turn(before, corners[i], after);     //@ look
    if (t > 0) left = true;                        //@ note
    if (t < 0) right = true;                       //@ note
    if (left && right) return true;                //@ both
  }
  return false;                                    //@ none
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean hasDent(int[][] corners) {
    int n = corners.length;
    boolean left = false, right = false;
    for (int i = 0; i < n; i++) {
      int[] before = corners[(i + n - 1) % n], after = corners[(i + 1) % n];
      long t = turn(before, corners[i], after);    //@ look
      if (t > 0) left = true;                      //@ note
      if (t < 0) right = true;                     //@ note
      if (left && right) return true;              //@ both
    }
    return false;                                  //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

bool hasDent(const vector<Point>& corners) {
  int n = corners.size();
  bool left = false, right = false;
  for (int i = 0; i < n; i++) {
    const Point &before = corners[(i + n - 1) % n], &after = corners[(i + 1) % n];
    long long t = turn(before, corners[i], after);   //@ look
    if (t > 0) left = true;                        //@ note
    if (t < 0) right = true;                       //@ note
    if (left && right) return true;                //@ both
  }
  return false;                                    //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes a corner in a straight wall for a dent',
      js: `
function hasDent(corners) {
  const n = corners.length;
  const directions = new Set();
  for (let i = 0; i < n; i++) {
    const [ax, ay] = corners[(i + n - 1) % n], [bx, by] = corners[i], [cx, cy] = corners[(i + 1) % n];
    directions.add(Math.sign((bx - ax) * (cy - by) - (by - ay) * (cx - bx)));
  }
  return directions.size > 1;
}
`,
    },
    {
      name: 'Takes every turn to the right for a dent',
      js: `
function hasDent(corners) {
  const n = corners.length;
  return corners.some(([bx, by], i) => {
    const [ax, ay] = corners[(i + n - 1) % n], [cx, cy] = corners[(i + 1) % n];
    return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0;
  });
}
`,
    },
    {
      name: 'Leaves out the turns at the first and the last corner',
      js: `
function hasDent(corners) {
  let left = false, right = false;
  for (let i = 1; i + 1 < corners.length; i++) {
    const [ax, ay] = corners[i - 1], [bx, by] = corners[i], [cx, cy] = corners[i + 1];
    const t = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (t > 0) left = true;
    if (t < 0) right = true;
  }
  return left && right;
}
`,
    },
    {
      name: 'Takes the direction from the first corner, also if it is straight',
      js: `
function hasDent(corners) {
  const n = corners.length, signs = corners.map(([bx, by], i) => {
    const [ax, ay] = corners[(i + n - 1) % n], [cx, cy] = corners[(i + 1) % n];
    return Math.sign((bx - ax) * (cy - by) - (by - ay) * (cx - bx));
  });
  return signs.some((s) => s * signs[0] < 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting straight on as a turn', text: 'If a corner stands in the middle of a wall, the number is 0. That is neither left nor right. Whoever asks for the same sign everywhere finds a dent where there is none.', wrong: 'Takes a corner in a straight wall for a dent', shows: { corners: [[0, 0], [3, 0], [6, 0], [6, 4], [0, 4]] } },
    { title: 'Taking the direction for granted', text: 'A turn to the right is a dent only if the walk goes against the clock. Here it may go either way. So ask whether both directions occur, not whether one of them does.', wrong: 'Takes every turn to the right for a dent', shows: { corners: [[0, 0], [0, 5], [6, 3]] } },
    { title: 'Not closing the round', text: 'A loop over three corners in a row that stops at the end of the list never sees the turns at the first and the last corner. The dent may be right there.', wrong: 'Leaves out the turns at the first and the last corner', shows: { corners: [[4, 3], [8, 0], [6, 8], [0, 4]] } },
    { title: 'Trusting the first corner', text: 'If the first corner stands in a straight wall, it has no direction, only a 0. Compared with that no turn goes the other way, and every dent is missed. Remember which directions have occurred instead.', wrong: 'Takes the direction from the first corner, also if it is straight', shows: { corners: [[4, 0], [8, 0], [8, 8], [4, 5], [0, 8], [0, 0]] } },
    { title: 'Products in 32 bits', text: 'In the largest hall a turn is a product of 20 million by 20 million. In Java and C++ this does not fit into an `int`, and the sign that is left over means nothing. Work with 64 bits.' },
  ],
  questions: [
    { q: 'What do convex and concave mean?', a: 'A shape is convex if the straight line between any two of its places never leaves it. That is a shape without a dent. All others are called concave, however small the dent is.' },
    { q: 'Do turns to one side always mean that there is no dent?', a: 'Only if the walls do not cross. A star with five points that is drawn in one stroke turns to the same side at every corner, but it goes round twice and crosses itself. For such input you would have to add up the angles as well.' },
    { q: 'Can I use angles instead of products?', a: 'Yes, but each angle needs `atan2`, comes with a rounding error and has to be brought into the right range. If you allow a tolerance for that error, such as 1e-9, a very flat dent gets lost. The product needs whole numbers only and is exact.' },
    { q: 'Why does it matter whether a shape has a dent?', a: 'Many tasks are much quicker without one: whether a point is inside, where two shapes touch, how to split it into triangles. Games and drawing programs test this first and cut other shapes into pieces.' },
    { q: 'How do I find out which corner is the dent?', a: 'First find the main direction, for example from the sign of the area. Then every corner with a turn to the other side is a dent. There can be several.' },
  ],
  related: ['left-or-right-of-a-line', 'area-of-a-polygon', 'smallest-fence-around-points'],
}
