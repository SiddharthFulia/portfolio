const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const far = (a, p) => (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2
const beyond = (a, b, p) => (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) > 0
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const lower = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
const name = (p) => `(${p[0]}, ${p[1]})`
// A row of places as lines from each one to the next.
const path = (list, look) => list.slice(1).map((b, i) => (look ? [list[i], b, look] : [list[i], b]))
const different = (points) => points.filter((p, i) => points.findIndex((q) => same(p, q)) === i)

export default {
  rank: 94,
  title: 'Smallest fence around points',
  known: ['convex hull', 'Graham scan', 'gift wrapping'],
  also: ['monotone chain', 'Jarvis march', 'outline of a set of points', 'rubber band around nails'],
  level: 'medium',
  tags: ['geometry', 'sorting', 'stack'],
  topics: ['convex-hull', 'sorting', 'stacks'],
  about: 'Find the corners of the tightest outline without a dent that has all given points inside or on it.',

  task: [
    'Young trees stand in a meadow, and deer like to eat them. A rope is laid around all of them and pulled tight. It then touches only some of the trees, runs straight between them, and has no dent anywhere. `points` gives the place of each tree as `[x, y]`.',
    'Return the trees at which the rope bends, against the clock, beginning with the one furthest left. If several are furthest left, begin with the lowest of them. A tree in the middle of a straight side is no corner.',
    'Two trees can be noted at the same place. If all are at one place, the answer is this one place. If all are on one line, it is the two ends.',
  ],
  call: {
    name: 'ropeCorners',
    takes: { points: { type: 'int[][]', label: 'Places of the trees', min: -10000000, max: 10000000, least: 1, upTo: 50000, wide: 2, most: 12 } },
    gives: 'int[][]',
    valid({ points }) { if (points.some((p) => p.length !== 2)) return 'Each tree needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { points: [[4, 4], [2, 6], [6, 0], [10, 3], [5, 6], [0, 2], [8, 6], [7, 3], [2, 0]] }, out: [[0, 2], [2, 0], [6, 0], [10, 3], [8, 6], [2, 6]], why: '(4, 4) and (7, 3) are inside. (5, 6) touches the rope, but the rope does not bend there.' },
    { in: { points: [[0, 3], [3, 3], [0, 0], [3, 0], [3, 3]] }, out: [[0, 0], [3, 0], [3, 3], [0, 3]], why: 'Two trees are furthest left, (0, 3) and (0, 0). The lower one comes first. (3, 3) is noted twice but is one corner.' },
    { in: { points: [[3, 3], [1, 1], [5, 5], [2, 2]] }, out: [[1, 1], [5, 5]], why: 'All trees are on one line. The rope goes from one end to the other and back.' },
    { in: { points: [[4, 1], [4, 1]] }, out: [[4, 1]], why: 'Both trees are at the same place, so there is only one corner.' },
  ],
  limits: [
    { is: '1 to 50,000 trees', so: 'Testing every pair against every tree is hopeless. Sorting them takes less than a million steps, and after it one walk in each direction is enough.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'The products reach 400 trillion. JavaScript still has that exactly, but in Java and C++ it needs 64 bits.' },
  ],
  hints: [
    'Think of the rope between two neighbouring corners as an arrow. On which side of it are all the other trees?',
    'You can tell with two products whether a tree lies left or right of an arrow from a to b. No angle and no root is needed.',
    'Go through the trees from left to right and keep a chain that only bends to the left. What do you do when a new tree would make it bend to the right?',
  ],
  asks: {
    views: { meadow: { type: 'plane', label: 'the trees in the meadow' } },
    *steps({ points }) {
      yield { say: 'Nine trees. A rope is to go around all of them and be as short as possible.', meadow: { points } }
      const wide = [5, 8, 2, 3, 6, 1]
      yield { say: 'This rope runs around all trees, but it goes in to (7, 3) and out again. Pulled tight it would not do that.', meadow: { points, lines: [...path([5, 8, 2]), [2, 7, 'bad'], [7, 3, 'bad'], ...path([3, 6, 1, 5])], tone: { bad: [7] } } }
      yield { say: 'Pulled tight, the rope has no dent. It goes straight from (6, 0) to (10, 3), and (7, 3) stays inside.', meadow: { points, shape: wide } }
      yield { say: 'At (5, 6) the rope touches a tree but runs straight on. So this is no corner.', meadow: { points, shape: wide, tone: { gone: [4] } } }
      yield { say: 'The answer names the corners against the clock. It begins furthest left, at (0, 2).', meadow: { points, shape: wide, tone: { now: [5], good: [8, 2, 3, 6, 1], gone: [4] } } }
    },
  },
  cases: [
    { name: 'A single tree', in: { points: [[7, -2]] } },
    { name: 'Two trees, one above the other', in: { points: [[3, 8], [3, 1]] } },
    { name: 'An upright line', in: { points: [[2, 5], [2, 9], [2, 1], [2, 7]] } },
    { name: 'Trees along all four sides', in: { points: [[0, 0], [2, 0], [4, 0], [4, 2], [4, 4], [2, 4], [0, 4], [0, 2], [2, 2]] } },
    { name: 'Places below zero, some noted twice', in: { points: [[-5, -1], [0, 3], [-5, -1], [2, -6], [0, 3], [-1, -1], [2, -6]] } },
    { name: 'Two on the left and two on the right', in: { points: [[9, 10], [1, 8], [9, 2], [1, 3], [5, 6]] } },
    { name: 'One tree a little outside the line', in: { points: [[0, 0], [10, 1], [20, 2], [30, 4], [40, 4]] } },
    { name: 'A wide meadow', in: { points: [[-10000000, -10000000], [9000000, -9500000], [1000000, 2000000], [10000000, 10000000], [-8000000, 9000000], [-3000000, -4000000]] } },
    { name: 'The corners of the largest meadow', in: { points: [[10000000, 10000000], [-10000000, 10000000], [9999999, 9999999], [-10000000, -10000000], [10000000, -10000000], [0, 9999999]] } },
  ],
  large: [500, 50000],
  random(r, n) {
    if (n) return { points: r.list(n, () => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]) }
    if (r.chance(0.15)) { const dx = r.int(0, 3), dy = r.int(-3, 3); return { points: r.list(r.int(2, 6), () => { const k = r.int(0, 4); return [dx * k, dy * k] }) } }
    return { points: r.list(r.int(3, 11), () => [r.int(-7, 12), r.int(-4, 7)]) }
  },
  // Up to 500 trees on a large circle, all of them corners, and the rest inside.
  worst(n) {
    const h = Math.min(n, 500)
    return { points: range(0, n).map((i) => { const R = i < h ? 9999999 : 90000 * (1 + (i * 37) % 100), w = (-2 * Math.PI * i) / h; return [Math.round(R * Math.cos(w)), Math.round(R * Math.sin(w))] }) }
  },

  approaches: [
    {
      id: 'test-every-pair',
      name: 'Test each pair of trees as a side',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n² arrows from one tree to another, and each may have to be compared with all n trees.',
      idea: [
        'Follow the rope against the clock. Along each straight piece all trees are on its left side or on the piece itself. So take every pair a and b, and ask whether the arrow from a to b has this property.',
        'The question of left or right is answered by `turn(a, b, p)`, a difference of two products. It is above 0 if p lies left of the arrow, below 0 if p lies right of it, and 0 if p is on the line. For each corner note where the rope goes next, and at the end walk along these notes.',
      ],
      right: 'If a tree is right of the arrow, the rope cannot run there, because the tree would be outside. If there is none, nothing can be further out, so the rope has to run there. Trees on the line must lie between a and b, otherwise the side is longer than this piece. So each corner has exactly one next one.',
      use: 'As a check for a faster solution, with up to some hundred points. It follows straight from the task.',
      views: { meadow: { type: 'plane', label: 'arrow from a to b, and a tree that forbids it' } },
      *steps({ points: given }) {
        const points = different(given), next = points.map(() => -1), sides = []
        const draw = (lines, tone) => ({ meadow: { points, lines: [...sides, ...lines], tone } })
        for (const [i, a] of points.entries()) {
          let shown = false
          for (const [j, b] of points.entries()) {
            if (i === j) continue
            const k = points.findIndex((p) => turn(a, b, p) < 0 || (turn(a, b, p) === 0 && beyond(a, b, p)))
            if (k < 0) {
              next[i] = j
              sides.push([i, j, 'good'])
              yield { at: ['test', 'side'], say: `From ${name(a)} to ${name(b)} no tree lies to the right. So the rope runs here.`, vars: { a: name(a), b: name(b) }, ...draw([], { now: [i], good: [j] }) }
              break
            }
            if (shown) continue
            shown = true
            const t = turn(a, b, points[k])
            yield { at: 'test', say: `From ${name(a)} to ${name(b)}: ${t < 0 ? `${name(points[k])} lies to the right, turn is ${t}. The rope cannot run here` : `${name(points[k])} is on this line but further out. The side is longer than this`}.`, vars: { a: name(a), b: name(b), turn: t }, ...draw([[i, j, 'bad']], { now: [i], pair: [j], bad: [k] }) }
          }
          if (next[i] < 0 && points.length > 1) yield { at: 'test', say: `No arrow from ${name(a)} has every tree on its left or on the piece itself. So the rope does not bend at ${name(a)}.`, vars: { a: name(a) }, ...draw([], { gone: [i] }) }
        }
        let start = 0
        points.forEach((p, i) => { if (lower(p, points[start])) start = i })
        yield { at: 'start', say: `Furthest left is ${name(points[start])}${points.some((p, i) => i !== start && p[0] === points[start][0]) ? ', the lowest one there' : ''}. The answer begins with it.`, vars: { start: name(points[start]) }, ...draw([], { now: [start] }) }
        const order = []
        for (let i = start; i >= 0 && !order.includes(i); i = next[i]) order.push(i)
        yield { at: 'walk', say: order.length > 1 ? `Follow the notes from corner to corner until the rope is back. It has ${order.length} corners.` : 'There is no other place, so this is the only corner.', vars: { corners: order.length }, meadow: { points, lines: order.length === 2 ? sides : [], ...(order.length > 2 ? { shape: order } : {}), tone: { good: order } } }
        return order.map((i) => points[i])
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def is_side(a, b, points):
    for p in points:
        t = turn(a, b, p)
        if t < 0:
            return False
        x, y = p[0] - a[0], p[1] - a[1]
        behind = x * (p[0] - b[0]) + y * (p[1] - b[1]) > 0
        if t == 0 and behind:
            return False
    return True

def rope_corners(points):
    n = len(points)
    following = [-1] * n
    for i in range(n):
        for j in range(n):
            if points[i] != points[j] and is_side(points[i], points[j], points):   #@ test
                following[i] = j                      #@ side
                break
    start = min(range(n), key=lambda i: points[i])    #@ start
    corners, i = [points[start]], following[start]
    while i >= 0 and points[i] != points[start]:      #@ walk
        corners.append(points[i])                     #@ walk
        i = following[i]                              #@ walk
    return corners
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function same(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}

function isSide(a, b, points) {
  for (const p of points) {
    const t = turn(a, b, p);
    if (t < 0) return false;
    const x = p[0] - a[0], y = p[1] - a[1];
    const behind = x * (p[0] - b[0]) + y * (p[1] - b[1]) > 0;
    if (t === 0 && behind) return false;
  }
  return true;
}

function ropeCorners(points) {
  const n = points.length, next = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!same(points[i], points[j]) && isSide(points[i], points[j], points)) {   //@ test
        next[i] = j;                                  //@ side
        break;
      }
    }
  }
  let start = 0;
  for (let i = 1; i < n; i++) {
    const [x, y] = points[i], [sx, sy] = points[start];
    if (x < sx || (x === sx && y < sy)) start = i;    //@ start
  }
  const corners = [points[start]];
  for (let i = next[start]; i >= 0 && !same(points[i], points[start]); i = next[i]) {   //@ walk
    corners.push(points[i]);                          //@ walk
  }
  return corners;
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean isSide(int[] a, int[] b, int[][] points) {
    for (int[] p : points) {
      long t = turn(a, b, p);
      if (t < 0) return false;
      long x = p[0] - a[0], y = p[1] - a[1];
      boolean behind = x * (p[0] - b[0]) + y * (p[1] - b[1]) > 0;
      if (t == 0 && behind) return false;
    }
    return true;
  }

  static int[][] ropeCorners(int[][] points) {
    int n = points.length, start = 0;
    int[] next = new int[n];
    Arrays.fill(next, -1);
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < n; j++) {
        if (!Arrays.equals(points[i], points[j]) && isSide(points[i], points[j], points)) {   //@ test
          next[i] = j;                                //@ side
          break;
        }
      }
    }
    for (int i = 1; i < n; i++) {
      if (Arrays.compare(points[i], points[start]) < 0) start = i;   //@ start
    }
    List<int[]> corners = new ArrayList<>(List.of(points[start]));
    int i = next[start];
    while (i >= 0 && !Arrays.equals(points[i], points[start])) {   //@ walk
      corners.add(points[i]);                         //@ walk
      i = next[i];                                    //@ walk
    }
    return corners.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

bool isSide(const Point& a, const Point& b, const vector<Point>& points) {
  for (const Point& p : points) {
    long long t = turn(a, b, p);
    if (t < 0) return false;
    long long x = p[0] - a[0], y = p[1] - a[1];
    bool behind = x * (p[0] - b[0]) + y * (p[1] - b[1]) > 0;
    if (t == 0 && behind) return false;
  }
  return true;
}

vector<vector<int>> ropeCorners(const vector<vector<int>>& points) {
  int n = points.size();
  vector<int> following(n, -1);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
      if (points[i] != points[j] && isSide(points[i], points[j], points)) {   //@ test
        following[i] = j;                             //@ side
        break;
      }
    }
  }
  int start = min_element(points.begin(), points.end()) - points.begin();   //@ start
  vector<Point> corners = {points[start]};
  for (int i = following[start]; i >= 0 && points[i] != points[start]; i = following[i]) {   //@ walk
    corners.push_back(points[i]);                     //@ walk
  }
  return corners;
}
`,
      },
    },
    {
      id: 'wrap-corner-by-corner',
      name: 'Wrap the rope from corner to corner',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'h is the number of corners. Each of them takes one look at all n trees. With few corners that is quick, with thousands it is not.',
      growth: false,
      idea: [
        'The tree furthest left is a corner for sure. Tie the rope there and swing it round until it touches the next tree. That one is the next corner, and from there it goes on the same way.',
        'To find the next corner take any tree as a guess and compare it with all the others. If one of them lies right of the line to the guess, the rope hits it earlier, so it becomes the new guess. Among trees on the same line take the one further away.',
      ],
      right: 'After looking at all trees none lies right of the line to the last guess, so this line is a side of the outline. Seen from a corner all trees lie within less than half a turn. So "further right" is a proper order, and one pass finds the furthest.',
      use: 'When the outline is known to have few corners, as with points spread evenly over a square. It needs no sorting.',
      views: { meadow: { type: 'plane', label: 'the rope so far, and the line to the guess' } },
      *steps({ points: given }) {
        const points = different(given), order = []
        let start = 0
        points.forEach((p, i) => { if (lower(p, points[start])) start = i })
        const draw = (lines, tone) => ({ meadow: { points, lines: [...path(order, 'good'), ...lines], tone: { good: order, ...tone } } })
        yield { at: 'start', say: `${name(points[start])} is furthest left${points.some((p, i) => i !== start && p[0] === points[start][0]) ? ', and the lowest there' : ''}. Nothing is beyond it, so the rope bends here.`, vars: { at: name(points[start]) }, ...draw([], { now: [start] }) }
        let here = start
        do {
          order.push(here)
          let best = here
          for (const [k, p] of points.entries()) {
            const t = turn(points[here], points[best], p)
            if (!(t < 0 || (t === 0 && far(points[here], p) > far(points[here], points[best])))) continue
            const old = best
            best = k
            yield { at: 'better', say: old === here ? `From ${name(points[here])} take ${name(p)} as the first guess.` : t < 0 ? `${name(p)} lies right of the line to ${name(points[old])}. The rope hits it earlier, so it is the new guess.` : `${name(p)} is on the same line as ${name(points[old])}, but further away. Take it instead.`, vars: { at: name(points[here]), best: name(p) }, ...draw([...(old === here ? [] : [[here, old, 'bad']]), [here, k, 'now']], { now: [k] }) }
          }
          const last = here
          here = best
          yield { at: 'corner', say: best === last ? 'There is no other place. The rope has only this one corner.' : best === start ? `Nothing lies right of the line to ${name(points[best])}. This is where the rope began, so it is closed.` : `All trees are looked at, and none is right of the line to ${name(points[best])}. The rope goes there.`, vars: { at: name(points[best]) }, ...(best === start && order.length > 2 ? { meadow: { points, shape: [...order], tone: { good: [...order] } } } : draw(best === last ? [] : [[last, best, 'good']], { good: [...order, best] })) }
        } while (here !== start)
        return order.map((i) => points[i])
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def far(a, p):
    return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2

def rope_corners(points):
    start = min(points)                          #@ start
    corners = []
    here = start
    while True:
        corners.append(here)
        best = here
        for p in points:
            t = turn(here, best, p)
            if t < 0 or t == 0 and far(here, p) > far(here, best):   #@ better
                best = p                         #@ better
        here = best                              #@ corner
        if here == start:                        #@ corner
            return corners
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function far(a, p) {
  return (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2;
}

function ropeCorners(points) {
  let start = points[0];
  for (const p of points) {
    if (p[0] < start[0] || (p[0] === start[0] && p[1] < start[1])) start = p;   //@ start
  }
  const corners = [];
  let here = start;
  do {
    corners.push(here);
    let best = here;
    for (const p of points) {
      const t = turn(here, best, p);
      if (t < 0 || (t === 0 && far(here, p) > far(here, best))) best = p;   //@ better
    }
    here = best;                                 //@ corner
  } while (here[0] !== start[0] || here[1] !== start[1]);   //@ corner
  return corners;
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static long far(int[] a, int[] p) {
    long dx = p[0] - a[0], dy = p[1] - a[1];
    return dx * dx + dy * dy;
  }

  static int[][] ropeCorners(int[][] points) {
    int[] start = points[0];
    for (int[] p : points) {
      if (Arrays.compare(p, start) < 0) start = p;   //@ start
    }
    List<int[]> corners = new ArrayList<>();
    int[] here = start;
    do {
      corners.add(here);
      int[] best = here;
      for (int[] p : points) {
        long t = turn(here, best, p);
        if (t < 0 || (t == 0 && far(here, p) > far(here, best))) best = p;   //@ better
      }
      here = best;                               //@ corner
    } while (!Arrays.equals(here, start));       //@ corner
    return corners.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

long long far(const Point& a, const Point& p) {
  long long dx = p[0] - a[0], dy = p[1] - a[1];
  return dx * dx + dy * dy;
}

vector<vector<int>> ropeCorners(const vector<vector<int>>& points) {
  Point start = *min_element(points.begin(), points.end());   //@ start
  vector<Point> corners;
  Point here = start;
  do {
    corners.push_back(here);
    const Point* best = &here;
    for (const Point& p : points) {
      long long t = turn(here, *best, p);
      if (t < 0 || (t == 0 && far(here, p) > far(here, *best))) best = &p;   //@ better
    }
    here = Point(*best);                         //@ corner
  } while (here != start);                       //@ corner
  return corners;
}
`,
      },
    },
    {
      id: 'lower-and-upper-chain',
      name: 'Sort, then build a lower and an upper chain',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes the most. After it each tree is added to a chain once and taken out of it once at most, in both directions.',
      idea: [
        'Sort the trees from left to right, those above each other from bottom to top. The rope consists of a lower part from the first to the last tree, and an upper part back again.',
        'For the lower part walk through the sorted trees and hang each one at the end of a chain. The rope may only bend to the left. If the last two trees of the chain and the new one make a bend to the right, or none at all, the middle one is no corner: take it out and look again.',
        'For the upper part do exactly the same from right to left. The two chains share their ends, so leave out the last tree of each one.',
      ],
      right: 'A tree is taken out only when it lies on or above the line between two others of the lower chain. Then it is no lower corner, whatever comes later. In the end the chain bends to the left everywhere, so no tree can be below it, and it is the lower part of the rope. The upper part is the same picture upside down.',
      use: 'The one to use. It is short, does not care how many corners there are, and works with whole numbers only.',
      views: { meadow: { type: 'plane', label: 'the chain, from tree to tree' } },
      *steps({ points: given }) {
        const points = different(given).sort((a, b) => a[0] - b[0] || a[1] - b[1]), n = points.length
        yield { at: 'sort', say: n > 1 ? `Sort the ${n} places from left to right. The first is ${name(points[0])}, the last ${name(points[n - 1])}. Both are corners.` : 'All trees are at one place, so this is the only corner.', vars: { places: n }, meadow: { points, tone: n > 1 ? { now: [0, n - 1] } : { good: [0] } } }
        if (n === 1) return points
        const done = []
        for (const [part, order] of [['lower', range(0, n)], ['upper', range(0, n).reverse()]]) {
          const chain = [], before = path(done, 'kept')
          const draw = (lines, tone) => ({ meadow: { points, lines: [...before, ...lines], tone } })
          for (const k of order) {
            while (chain.length > 1 && turn(points[chain.at(-2)], points[chain.at(-1)], points[k]) <= 0) {
              const a = chain.at(-2), b = chain.at(-1), t = turn(points[a], points[b], points[k])
              yield { at: 'drop', say: `${name(points[k])}: ${t ? `at ${name(points[b])} the chain would bend to the right` : `${name(points[b])} lies on a straight line to it`}. So take ${name(points[b])} out.`, vars: { p: name(points[k]), turn: t }, ...draw([...path(chain.slice(0, -1), 'now'), [a, b, 'bad'], [b, k, 'bad']], { pair: chain.slice(0, -1), bad: [b], now: [k] }) }
              chain.pop()
            }
            chain.push(k)
            if (chain.length === 1) continue
            const t = chain.length > 2 ? turn(points[chain.at(-3)], points[chain.at(-2)], points[k]) : null
            yield { at: 'add', say: t === null ? `${chain.length === 2 && k === order[1] ? `The ${part} chain begins at ${name(points[chain[0]])}. Hang ${name(points[k])} on it.` : `Only ${name(points[chain[0]])} is left in the chain. Hang ${name(points[k])} on it.`}` : `At ${name(points[chain.at(-2)])} the chain bends to the left, as it should. Hang ${name(points[k])} on it.`, vars: { p: name(points[k]), ...(t === null ? {} : { turn: t }) }, ...draw(path(chain, 'now'), { pair: chain.slice(0, -1), now: [k] }) }
          }
          done.push(...(done.length ? chain.slice(1) : chain))
          if (part === 'lower') yield { at: 'part', say: `The lower part is ready: ${chain.length} trees. Now go back from right to left and do the same above.`, vars: {}, ...draw(path(chain, 'good'), { good: [...chain] }) }
        }
        const corners = done.slice(0, -1)
        yield { at: 'join', say: `Both parts together are the rope with ${corners.length} corners. The shared ends are named only once.`, vars: { corners: corners.length }, meadow: { points, ...(corners.length > 2 ? { shape: corners } : { lines: [[0, n - 1, 'good']] }), tone: { good: corners } } }
        return corners.map((i) => points[i])
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def chain(places):
    kept = []
    for p in places:
        while len(kept) > 1 and turn(kept[-2], kept[-1], p) <= 0:   #@ drop
            kept.pop()                           #@ drop
        kept.append(p)                           #@ add
    return kept[:-1]                             #@ part join

def rope_corners(points):
    places = sorted(set(map(tuple, points)))     #@ sort
    if len(places) == 1:
        return places
    return chain(places) + chain(places[::-1])   #@ part join
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function chain(places) {
  const kept = [];
  for (const p of places) {
    while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) {   //@ drop
      kept.pop();                                //@ drop
    }
    kept.push(p);                                //@ add
  }
  kept.pop();                                    //@ part join
  return kept;
}

function ropeCorners(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);   //@ sort
  const places = [];
  for (const p of sorted) {
    const last = places[places.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) places.push(p);
  }
  if (places.length === 1) return places;
  return [...chain(places), ...chain(places.reverse())];   //@ part join
}
`,
        java: `
import java.util.*;

class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static List<int[]> chain(List<int[]> places) {
    int[][] kept = new int[places.size()][];
    int size = 0;
    for (int[] p : places) {
      while (size > 1 && turn(kept[size - 2], kept[size - 1], p) <= 0) {   //@ drop
        size--;                                  //@ drop
      }
      kept[size++] = p;                          //@ add
    }
    return new ArrayList<>(Arrays.asList(kept).subList(0, size - 1));   //@ part join
  }

  static int[][] ropeCorners(int[][] points) {
    int[][] sorted = points.clone();
    Arrays.sort(sorted, Arrays::compare);        //@ sort
    List<int[]> places = new ArrayList<>();
    for (int[] p : sorted) {
      if (!places.isEmpty() && Arrays.equals(places.get(places.size() - 1), p)) continue;
      places.add(p);
    }
    if (places.size() == 1) return places.toArray(new int[0][]);
    List<int[]> corners = chain(places);
    Collections.reverse(places);
    corners.addAll(chain(places));               //@ part join
    return corners.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

vector<Point> chain(const vector<Point>& places) {
  vector<Point> kept;
  for (const Point& p : places) {
    while (kept.size() > 1 && turn(kept[kept.size() - 2], kept.back(), p) <= 0) {   //@ drop
      kept.pop_back();                           //@ drop
    }
    kept.push_back(p);                           //@ add
  }
  kept.pop_back();                               //@ part join
  return kept;
}

vector<vector<int>> ropeCorners(const vector<vector<int>>& points) {
  vector<Point> places = points;
  sort(places.begin(), places.end());            //@ sort
  places.erase(unique(places.begin(), places.end()), places.end());
  if (places.size() == 1) return places;
  vector<Point> corners = chain(places);
  reverse(places.begin(), places.end());
  vector<Point> upper = chain(places);
  corners.insert(corners.end(), upper.begin(), upper.end());   //@ part join
  return corners;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps trees in the middle of a straight side',
      js: `
function ropeCorners(points) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const places = [...new Map(points.map((p) => [p.join(), p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (places.length === 1) return places;
  const chain = (list) => {
    const kept = [];
    for (const p of list) {
      while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) < 0) kept.pop();
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...chain(places), ...chain(places.reverse())];
}
`,
    },
    {
      name: 'Sorts by x and ignores y',
      js: `
function ropeCorners(points) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const places = [...new Map(points.map((p) => [p.join(), p])).values()].sort((a, b) => a[0] - b[0]);
  if (places.length === 1) return places;
  const chain = (list) => {
    const kept = [];
    for (const p of list) {
      while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) kept.pop();
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...chain(places), ...chain(places.reverse())];
}
`,
    },
    {
      name: 'Checks each bend only once',
      js: `
function ropeCorners(points) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const places = [...new Map(points.map((p) => [p.join(), p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (places.length === 1) return places;
  const chain = (list) => {
    const kept = [];
    for (const p of list) {
      if (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) kept.pop();
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...chain(places), ...chain(places.reverse())];
}
`,
    },
    {
      name: 'Names only the outermost trees in four directions',
      js: `
function ropeCorners(points) {
  const by = (f) => points.reduce((best, p) => (f(p) < f(best) ? p : best));
  const four = [by((p) => p[0]), by((p) => p[1]), by((p) => -p[0]), by((p) => -p[1])];
  return [...new Map(four.map((p) => [p.join(), p])).values()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting straight pieces pass', text: 'If a tree is taken out only when the chain bends to the right, trees in the middle of a side stay in. The bend there is 0, so the comparison has to be `<= 0`.', wrong: 'Keeps trees in the middle of a straight side', shows: { points: [[0, 0], [3, 0], [6, 0], [6, 4], [0, 4]] } },
    { title: 'Not sorting trees with the same x', text: 'With equal x the order would be left to chance, and the chain jumps up and down there. The answer can then begin at the wrong tree or miss one. Sort by y as well when x is the same.', wrong: 'Sorts by x and ignores y', shows: { points: [[0, 3], [0, 0], [3, 0], [3, 3]] } },
    { title: 'Taking out only one tree', text: 'After one tree is gone, the bend before it is a different one and may be wrong now. So this needs a loop that goes back until the chain bends to the left again.', wrong: 'Checks each bend only once', shows: { points: [[0, 0], [2, 1], [4, 3], [6, 6], [8, 0]] } },
    { title: 'Taking the outermost trees only', text: 'The trees furthest left, right, up and down are on the rope, but there can be many more corners between them.', wrong: 'Names only the outermost trees in four directions', shows: { points: [[0, 3], [1, 1], [4, 0], [7, 4], [4, 7]] } },
    { title: 'Comparing slopes or angles', text: 'Dividing gives numbers with a rounding error, and an upright line has no slope at all. Then trees that are exactly on a line look as if they were beside it. The two products use whole numbers only and are exact.' },
    { title: 'Products in 32 bits', text: 'Two differences of 20 million multiply to 400 trillion. In Java and C++ one factor has to be a 64-bit number before the multiplication, or the sign comes out by chance.' },
  ],
  questions: [
    { q: 'Where does the formula for the turn come from?', a: 'It is twice the area of the triangle a, b, p, with a sign. The area is 0 if the three are on one line. It is positive if you go round the triangle against the clock, and that is a turn to the left.' },
    { q: 'Is there a way without sorting that is always fast?', a: 'There are methods in O(n log h), which combine wrapping with groups that are solved first. But no method can beat sorting in general: from the outline of the points (x, x · x) you can read off the sorted numbers.' },
    { q: 'What if trees along the sides should be named too?', a: 'Take out a tree only for a real bend to the right, so compare with `< 0`. Take care when all are on one line: then both chains hold all trees, and those in the middle would be named twice.' },
    { q: 'Why does each tree cost so little although there is a loop in a loop?', a: 'The inner loop takes trees out of the chain, and each tree gets in only once. So over the whole walk it runs n times at most, not n times for each tree.' },
    { q: 'What is the outline good for?', a: 'The two points that are furthest apart are both corners of it, so they are found quickly from there. It also gives the smallest box around a shape, and games use it for a first check whether two things touch.' },
  ],
  related: [],
}
