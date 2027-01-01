const name = (p) => `(${p[0]}, ${p[1]})`
const same = (p, q) => p[0] === q[0] && p[1] === q[1]
const square = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
const put = (v) => (v < 0 ? `(${v})` : `${v}`)
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
// Stakes in the same hole are one point in the drawing. Lines without length are left out, and so are lines that are there already.
function meadow(stakes, lines = [], tone = {}, more = []) {
  const points = [], spot = [...stakes, ...more].map((p) => { const i = points.findIndex((q) => same(p, q)); return i < 0 ? points.push(p) - 1 : i })
  const drawn = [], used = new Set(), looks = {}
  for (const [i, j, look] of lines) {
    const a = Math.min(spot[i], spot[j]), b = Math.max(spot[i], spot[j])
    if (a !== b && !used.has(`${a},${b}`)) { used.add(`${a},${b}`); drawn.push([a, b, look]) }
  }
  const taken = new Set()
  for (const [look, list] of Object.entries(tone)) looks[look] = [...new Set(list.map((i) => spot[i]))].filter((i) => !taken.has(i) && taken.add(i))
  return { points, lines: drawn, tone: looks }
}
const ring = (way, look) => way.map((i, k) => [i, way[(k + 1) % 4], look])
const MEADOW = { type: 'plane', label: 'the four stakes from above' }

export default {
  rank: 668,
  title: 'Do four points form a square',
  known: ['valid square'],
  also: ['check four corners', 'six distances of four points', 'two-distance sets'],
  level: 'easy',
  tags: ['geometry', 'maths', 'sorting', 'hash set'],
  topics: ['sorting', 'hash-tables'],
  about: 'Four points in any order: are they the corners of a square, tilted or not? The six distances between them tell it.',

  task: [
    'Somebody has driven four stakes into a meadow, for a sandbox. The box is to become a square. `stakes` holds the four places as `[x, y]`, in whole decimetres and in any order.',
    'Return `true` if the four stakes are the corners of a square, otherwise `false`. The square may stand at any slant. Several stakes may be in the same hole. That is no square, not even with all four in one hole.',
  ],
  call: {
    name: 'isSquare',
    takes: { stakes: { type: 'int[][]', label: 'Places of the stakes', min: -30000000, max: 30000000, least: 4, upTo: 4, wide: 2, most: 4 } },
    gives: 'bool',
    valid({ stakes }) { if (stakes.some((p) => p.length !== 2)) return 'Every stake needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { stakes: [[2, 1], [5, 8], [7, 3], [0, 6]] }, out: true, why: 'A slanted square. Around it goes (2, 1), (7, 3), (5, 8), (0, 6), not in the order of the list.' },
    { in: { stakes: [[4, 0], [8, 3], [4, 6], [0, 3]] }, out: false, why: 'All four sides are 5 long, but the corners are not right angles. This is a rhombus.' },
    { in: { stakes: [[1, 1], [7, 1], [7, 5], [1, 5]] }, out: false, why: 'All corners are right angles, but the sides are 6 and 4 long.' },
    { in: { stakes: [[2, 3], [6, 3], [2, 3], [6, 3]] }, out: false, why: 'Two stakes are in each hole. That makes a line and no square.' },
  ],
  limits: [
    { is: 'Always four stakes, in any order', so: 'There are only three ways to go around four points. So the amount of work never grows.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'Squares of distances reach 7,200 trillion. That is still exact in JavaScript, Java and C++ need 64 bits.' },
  ],
  hints: [
    'Every stake has one that lies opposite. There are three possibilities for that, and with each of them the way around is settled.',
    'You do not have to know the order. Between four points there are six distances. How many of them are sides of a square, and how many are diagonals?',
    'Compare the squares of the distances, without a root. How much larger is the square over the diagonal than the one over a side?',
  ],
  asks: {
    views: { meadow: MEADOW },
    *steps({ stakes }) {
      yield { say: 'Four stakes in a meadow. Are they the corners of a square?', meadow: meadow(stakes) }
      yield { say: 'If you connect them in the order of the list, the line crosses itself. But the list promises no order.', meadow: meadow(stakes, ring([0, 1, 2, 3], 'bad')) }
      yield { say: 'This is a better way around. Every side goes 5 in one direction and 2 in the other, so all four are equally long.', meadow: meadow(stakes, ring([0, 2, 1, 3], 'now')) }
      yield { say: 'The corners are right angles as well: a side goes 5 across and 2 up, the next one 2 back and 5 up. That is a square, so the answer is true.', meadow: meadow(stakes, ring([0, 2, 1, 3], 'good'), { good: [0, 1, 2, 3] }) }
    },
  },
  cases: [
    { name: 'Upright, and in order around it', in: { stakes: [[0, 0], [4, 0], [4, 4], [0, 4]] } },
    { name: 'On its tip, all below zero', in: { stakes: [[-5, -1], [-5, -9], [-1, -5], [-9, -5]] } },
    { name: 'All four in one hole', in: { stakes: [[5, 5], [5, 5], [5, 5], [5, 5]] } },
    { name: 'Three in one hole', in: { stakes: [[3, 3], [3, 3], [7, 3], [3, 3]] } },
    { name: 'A kite with equal diagonals', in: { stakes: [[0, 3], [2, 0], [6, 3], [2, 6]] } },
    { name: 'Two and two in a hole, at a slant', in: { stakes: [[1, 2], [6, 7], [6, 7], [1, 2]] } },
    { name: 'Pushed over to one side', in: { stakes: [[0, 0], [8, 8], [7, 1], [1, 7]] } },
    { name: 'The largest square there is', in: { stakes: [[-30000000, -30000000], [30000000, 30000000], [30000000, -30000000], [-30000000, 30000000]] } },
    { name: 'As large, but one stake is off by 1', in: { stakes: [[-30000000, -30000000], [30000000, 30000000], [30000000, -30000000], [-30000000, 29999999]] } },
    { name: 'A narrow strip, very long', in: { stakes: [[0, 0], [256, 0], [256, 8388864], [0, 8388864]] } },
  ],
  large: [1000, 30000000],
  random(r, n) {
    const top = n ?? 9, low = n ? -n : 0, most = n ?? 6
    for (;;) {
      const at = () => [r.int(low, top), r.int(low, top)]
      const p = at(), a = r.int(-most, most), b = r.int(-most, most), kind = r.int(0, 10)
      // The second side: turned by 90 degrees, only equally long, or only at a right angle
      const [c, d] = kind < 5 ? [-b, a] : kind === 5 ? [b, a] : kind === 10 ? [-a, b] : kind === 6 ? [-2 * b, 2 * a] : [-b, a]
      const stakes = [p, [p[0] + a, p[1] + b], [p[0] + a + c, p[1] + b + d], [p[0] + c, p[1] + d]]
      if (kind === 7) stakes[2][r.int(0, 1)] += r.pick([-1, 1])
      if (kind === 8) stakes[3] = at()
      if (kind === 9) { stakes[1] = [...stakes[0]]; if (r.chance(0.5)) stakes[2] = [...stakes[3]] }
      if (stakes.every((s) => s.every((v) => v >= low && v <= top))) return { stakes: r.shuffle(stakes) }
    }
  },
  // Four equal sides, and one diagonal is only a little longer than the other
  worst: (n) => ({ stakes: [[-n, -n], [n, n], [n - 1, 1 - n], [1 - n, n - 1]] }),

  approaches: [
    {
      id: 'three-ways-around',
      name: 'Try the three ways around',
      time: 'O(1)', space: 'O(1)',
      cost: 'There are three ways at most, and each one needs a handful of sums and products.',
      idea: [
        'If you knew the order around the box, the check would be short: opposite sides run the same way, two neighbouring sides are equally long, and between them is a right angle.',
        'You do not know the order, but there are not many. One of the other three stakes lies opposite the first one, and the remaining two are its neighbours. That makes three ways around, so try each of them.',
        'A right angle is there exactly if `ux · vx + uy · vy` is 0 for the two sides `u` and `v` at this corner. No angle in degrees is needed.',
      ],
      right: 'Whether you start at another corner or go the other way around changes nothing, the shape stays the same. So the three ways are all there are. If the opposite stake lies where both sides together lead, the four form a parallelogram. With one right angle all corners are right, and with two equal neighbouring sides all sides are equal. That is a square, and nothing else is.',
      use: 'If you also need the order of the corners, for example to draw the box. The same check without the equal sides finds rectangles, and without the right angle it finds rhombuses. But then all four places have to be different, so check that first.',
      views: { meadow: MEADOW },
      *steps({ stakes }) {
        yield { at: 'ways', say: `Stake ${name(stakes[0])} has one opposite it. There are three possibilities, and each gives one way around.`, vars: {}, meadow: meadow(stakes, [], { now: [0] }) }
        for (const way of [[0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3]]) {
          const [p, q, r, s] = way.map((i) => stakes[i]), u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - p[0], s[1] - p[1]], end = [p[0] + u[0] + v[0], p[1] + u[1] + v[1]]
          const dot = u[0] * v[0] + u[1] * v[1], a = square(p, q), b = square(p, s)
          const show = (look, more = [], tone = {}) => meadow(stakes, ring(way, look), { now: [way[0]], pair: [way[2]], ...tone }, more)
          if (!same(end, r)) { yield { at: 'fourth', say: `Is ${name(r)} opposite? The two sides from ${name(p)} together lead to ${name(end)}, and not there. So this way around is no parallelogram.`, vars: {}, meadow: show('bad', [end], { gone: [4] }) }; continue }
          yield { at: 'fourth', say: `Is ${name(r)} opposite? The two sides from ${name(p)} together lead exactly there. So opposite sides are parallel and equally long.`, vars: {}, meadow: show('now') }
          if (dot !== 0) { yield { at: 'angle', say: `The corner at ${name(p)}: ${u[0]} · ${put(v[0])} + ${put(u[1])} · ${put(v[1])} = ${dot}. That is not 0, so it is no right angle.`, vars: {}, meadow: show('bad') }; continue }
          yield { at: 'angle', say: `The corner at ${name(p)}: ${u[0]} · ${put(v[0])} + ${put(u[1])} · ${put(v[1])} = 0. So it is a right angle.`, vars: {}, meadow: show('now') }
          if (a !== b || a === 0) { yield { at: 'equal', say: a === b ? 'But these sides have no length, because the stakes are in one hole.' : `The squares over the two sides are ${a} and ${b}. They differ, so this is no square.`, vars: {}, meadow: show('bad') }; continue }
          yield { at: 'equal', say: `The squares over the two sides are ${a} and ${b}, so the sides are equally long. That is a square: true.`, vars: {}, meadow: show('good', [], { now: [], pair: [], good: [0, 1, 2, 3] }) }
          return true
        }
        yield { at: 'ways', say: 'None of the three ways gives a square, and there are no others. The answer is false.', vars: {}, meadow: meadow(stakes, [], { bad: [0, 1, 2, 3] }) }
        return false
      },
      code: {
        python: `
def is_square(stakes):
    a, b, c, d = stakes
    return around(a, b, c, d) or around(a, b, d, c) or around(a, c, b, d)   #@ ways

def around(p, q, r, s):                      # is p, q, r, s a square in this order?
    ux, uy = q[0] - p[0], q[1] - p[1]        # the two sides at p
    vx, vy = s[0] - p[0], s[1] - p[1]
    if p[0] + ux + vx != r[0] or p[1] + uy + vy != r[1]:   #@ fourth
        return False
    if ux * vx + uy * vy != 0:               #@ angle
        return False
    return ux * ux + uy * uy == vx * vx + vy * vy > 0   #@ equal
`,
        js: `
function isSquare(stakes) {
  const [a, b, c, d] = stakes;
  return around(a, b, c, d) || around(a, b, d, c) || around(a, c, b, d);   //@ ways
}

function around(p, q, r, s) {                // is p, q, r, s a square in this order?
  const ux = q[0] - p[0], uy = q[1] - p[1];  // the two sides at p
  const vx = s[0] - p[0], vy = s[1] - p[1];
  if (p[0] + ux + vx !== r[0] || p[1] + uy + vy !== r[1]) return false;   //@ fourth
  if (ux * vx + uy * vy !== 0) return false;   //@ angle
  const side = ux * ux + uy * uy;            //@ equal
  return side > 0 && side === vx * vx + vy * vy;   //@ equal
}
`,
        java: `
class Solution {
  static boolean isSquare(int[][] stakes) {
    int[] a = stakes[0], b = stakes[1], c = stakes[2], d = stakes[3];
    return around(a, b, c, d) || around(a, b, d, c) || around(a, c, b, d);   //@ ways
  }

  static boolean around(int[] p, int[] q, int[] r, int[] s) {   // a square in this order?
    long ux = q[0] - p[0], uy = q[1] - p[1];   // the two sides at p
    long vx = s[0] - p[0], vy = s[1] - p[1];
    if (p[0] + ux + vx != r[0] || p[1] + uy + vy != r[1]) return false;   //@ fourth
    if (ux * vx + uy * vy != 0) return false;   //@ angle
    long side = ux * ux + uy * uy;           //@ equal
    return side > 0 && side == vx * vx + vy * vy;   //@ equal
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Stake = vector<int>;

bool around(const Stake& p, const Stake& q, const Stake& r, const Stake& s) {
  long long ux = q[0] - p[0], uy = q[1] - p[1];   // the two sides at p
  long long vx = s[0] - p[0], vy = s[1] - p[1];
  if (p[0] + ux + vx != r[0] || p[1] + uy + vy != r[1]) return false;   //@ fourth
  if (ux * vx + uy * vy != 0) return false;   //@ angle
  long long side = ux * ux + uy * uy;        //@ equal
  return side > 0 && side == vx * vx + vy * vy;   //@ equal
}

bool isSquare(const vector<vector<int>>& stakes) {
  const auto &a = stakes[0], &b = stakes[1], &c = stakes[2], &d = stakes[3];
  return around(a, b, c, d) || around(a, b, d, c) || around(a, c, b, d);   //@ ways
}
`,
      },
    },
    {
      id: 'turn-a-side',
      name: 'Turn one side by 90 degrees',
      time: 'O(1)', space: 'O(1)',
      cost: 'Three neighbours at most are tried for the first stake, and for each one two places are looked up.',
      idea: [
        'Two corners next to each other settle the whole square. Take the side from one to the other and turn it by 90 degrees to the left. Put it at both corners, and you have the other two.',
        'Turning is quick: if a side goes `dx` across and `dy` up, the turned one goes `-dy` across and `dx` up. Nothing is rounded.',
        'So start at the first stake and take each of the others as its neighbour. Work out where the two missing corners would have to be, and look whether stakes are there.',
      ],
      right: 'If the four form a square, then one of them is the next corner after the first stake, going round against the clock. For this one the turned sides lead exactly to the other two, so the square is found. In the other direction: if stakes are in both places, the four are the corners of the square that was just built, as long as its side has a length.',
      use: 'When you look for squares among many points: go through pairs of points and look up the two missing corners in a hash set. That takes O(n²) and not O(n⁴).',
      views: { meadow: { type: 'plane', label: 'the stakes, and where the others have to be' } },
      *steps({ stakes }) {
        const p = stakes[0], there = (c) => stakes.findIndex((s) => same(s, c))
        yield { at: 'start', say: `Start at ${name(p)}. Take each of the other stakes as the next corner, and build the square to its left.`, vars: {}, meadow: meadow(stakes, [], { now: [0] }) }
        for (let i = 1; i < 4; i++) {
          const q = stakes[i], dx = q[0] - p[0], dy = q[1] - p[1]
          if (!dx && !dy) { yield { at: 'side', say: `The next stake is in the same hole ${name(q)}. A side without length makes no square.`, vars: { dx, dy }, meadow: meadow(stakes, [], { bad: [0] }) }; continue }
          yield { at: 'side', say: `Suppose ${name(q)} is the next corner. This side goes ${dx} across and ${dy} up. Turned to the left it goes ${-dy || 0} across and ${dx} up.`, vars: { dx, dy }, meadow: meadow(stakes, [[0, i, 'now']], { now: [0, i] }) }
          const c = [q[0] - dy, q[1] + dx], d = [p[0] - dy, p[1] + dx], hits = [c, d].map(there), all = hits.every((h) => h >= 0), looks = hits.map((h) => (h >= 0 ? 'good' : 'bad'))
          yield { at: 'corners', say: `So the other corners have to be at ${name(c)} and ${name(d)}. ${all ? 'Stakes are in both places, so this is a square: true.' : hits.some((h) => h >= 0) ? 'Only one of them has a stake.' : 'There is no stake in either place.'}`, vars: { dx, dy }, meadow: meadow(stakes, [[0, i, all ? 'good' : 'now'], [i, 4, looks[0]], [4, 5, all ? 'good' : 'bad'], [5, 0, looks[1]]], all ? { good: [0, 1, 2, 3] } : { now: [0, i], good: [4, 5].filter((k) => hits[k - 4] >= 0), gone: [4, 5].filter((k) => hits[k - 4] < 0) }, [c, d]) }
          if (all) return true
        }
        yield { at: 'end', say: 'No other stake is the next corner of a square. The answer is false.', vars: {}, meadow: meadow(stakes, [], { bad: [0, 1, 2, 3] }) }
        return false
      },
      code: {
        python: `
def is_square(stakes):
    places = {tuple(p) for p in stakes}
    x, y = stakes[0]                         #@ start
    for nx, ny in stakes[1:]:
        dx, dy = nx - x, ny - y              #@ side
        if dx == 0 and dy == 0:
            continue
        if (nx - dy, ny + dx) in places and (x - dy, y + dx) in places:   #@ corners
            return True
    return False                             #@ end
`,
        js: `
function isSquare(stakes) {
  const places = new Set(stakes.map((p) => p.join()));
  const [x, y] = stakes[0];                  //@ start
  for (const [nx, ny] of stakes.slice(1)) {
    const dx = nx - x, dy = ny - y;          //@ side
    if (dx === 0 && dy === 0) continue;
    const c = [nx - dy, ny + dx], d = [x - dy, y + dx];   //@ corners
    if (places.has(c.join()) && places.has(d.join())) return true;   //@ corners
  }
  return false;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isSquare(int[][] stakes) {
    Set<List<Integer>> places = new HashSet<>();
    for (int[] p : stakes) places.add(List.of(p[0], p[1]));
    int x = stakes[0][0], y = stakes[0][1];   //@ start
    for (int i = 1; i < 4; i++) {
      int nx = stakes[i][0], ny = stakes[i][1];
      int dx = nx - x, dy = ny - y;          //@ side
      if (dx == 0 && dy == 0) continue;
      List<Integer> c = List.of(nx - dy, ny + dx), d = List.of(x - dy, y + dx);   //@ corners
      if (places.contains(c) && places.contains(d)) return true;   //@ corners
    }
    return false;                            //@ end
  }
}
`,
        cpp: `
#include <set>
#include <utility>
#include <vector>
using namespace std;

bool isSquare(const vector<vector<int>>& stakes) {
  set<pair<int, int>> places;
  for (const auto& p : stakes) places.insert({p[0], p[1]});
  int x = stakes[0][0], y = stakes[0][1];    //@ start
  for (int i = 1; i < 4; i++) {
    int nx = stakes[i][0], ny = stakes[i][1];
    int dx = nx - x, dy = ny - y;            //@ side
    if (dx == 0 && dy == 0) continue;
    pair<int, int> c{nx - dy, ny + dx}, d{x - dy, y + dx};   //@ corners
    if (places.count(c) && places.count(d)) return true;     //@ corners
  }
  return false;                              //@ end
}
`,
      },
    },
    {
      id: 'six-distances',
      name: 'Compare the six distances',
      time: 'O(1)', space: 'O(1)',
      cost: 'Six distances are worked out and sorted, always the same small number.',
      idea: [
        'The order was the awkward part. So use something that needs no order: the distances. Between four points there are six of them, whoever comes first.',
        'In a square four of them are sides and two are diagonals. All sides are equal, both diagonals are equal, and the square over a diagonal is twice as large as the one over a side. That is Pythagoras in the triangle made of two sides.',
        'So take the squares of all six distances and sort them. The first four have to be equal, the last two have to be twice as large. And the smallest one must not be 0, or two stakes are in the same hole.',
      ],
      right: 'Could another shape have the same six numbers? Suppose the two long distances met at one stake. Then the other three stakes would all be equally far from each other, and the long distances would come out about 1.93 times a side, not 1.41 times. So the two long ones have no stake in common. The four short ones then form a ring of equal sides, and as the diagonal fits Pythagoras, its corners are right angles.',
      use: 'When the order is unknown and only yes or no counts. Distances stay the same when a shape is moved, turned or mirrored. So if the sorted distances of two shapes differ, the shapes differ. If they are equal, the shapes can still differ.',
      views: { meadow: MEADOW, far: { type: 'row', label: 'squares of the distances' } },
      *steps({ stakes }) {
        const all = [], drawn = []
        for (const [i, j] of PAIRS) {
          const p = stakes[i], q = stakes[j], d = square(p, q)
          all.push(d)
          yield { at: 'measure', say: `${name(p)} and ${name(q)}: ${Math.abs(p[0] - q[0])} across and ${Math.abs(p[1] - q[1])} up or down. ${Math.abs(p[0] - q[0])}² + ${Math.abs(p[1] - q[1])}² = ${d}.`, vars: {}, meadow: meadow(stakes, [[i, j, 'now'], ...drawn.map(([a, b]) => [a, b, 'pair'])], { now: [i, j] }), far: { cells: [...all, ...Array(6 - all.length).fill('')], tone: { now: [all.length - 1] } } }
          drawn.push([i, j])
        }
        const order = PAIRS.map((_, k) => k).sort((a, b) => all[a] - all[b] || a - b), far = order.map((k) => all[k]), line = (from, to, look) => order.slice(from, to).map((k) => [...PAIRS[k], look])
        yield { at: 'measure', say: `Sorted, the six numbers are ${far.join(', ')}. The first four have to be the sides, the last two the diagonals.`, vars: {}, meadow: meadow(stakes, line(0, 6, 'pair')), far: { cells: far } }
        const sides = far[0] > 0 && far[0] === far[3]
        yield { at: 'sides', say: far[0] === 0 ? 'The smallest number is 0, so two stakes are in the same hole. That is no square: false.' : sides ? `The first four are all ${far[0]}. So there are four equal sides.` : `The first four are not all equal, from ${far[0]} to ${far[3]}. So there are no four equal sides: false.`, vars: {}, meadow: meadow(stakes, line(0, 4, sides ? 'good' : 'bad')), far: { cells: far, tone: { [sides ? 'good' : 'bad']: far[0] === 0 ? far.flatMap((d, k) => (d ? [] : [k])) : [0, 1, 2, 3] } } }
        if (!sides) return false
        const fits = far[4] === 2 * far[0] && far[5] === far[4]
        yield { at: 'diagonals', say: fits ? `The last two are both ${far[4]}, and that is 2 · ${far[0]}. So these are the diagonals of a square: true.` : `The diagonals would have to give 2 · ${far[0]} = ${2 * far[0]} each. But they give ${far[4]} and ${far[5]}, so the corners are no right angles: false.`, vars: {}, meadow: meadow(stakes, [...line(0, 4, fits ? 'good' : 'pair'), ...line(4, 6, fits ? 'kept' : 'bad')], fits ? { good: [0, 1, 2, 3] } : {}), far: { cells: far, tone: { [fits ? 'good' : 'pair']: [0, 1, 2, 3], [fits ? 'kept' : 'bad']: [4, 5] } } }
        return fits
      },
      code: {
        python: `
from itertools import combinations

def is_square(stakes):
    far = sorted((x - u) ** 2 + (y - v) ** 2   #@ measure
                 for (x, y), (u, v) in combinations(stakes, 2))   #@ measure
    if far[0] == 0 or far[0] != far[3]:      #@ sides
        return False
    return far[4] == far[5] == 2 * far[0]    #@ diagonals
`,
        js: `
function isSquare(stakes) {
  const far = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const dx = stakes[i][0] - stakes[j][0], dy = stakes[i][1] - stakes[j][1];
      far.push(dx * dx + dy * dy);           //@ measure
    }
  }
  far.sort((a, b) => a - b);
  if (far[0] === 0 || far[0] !== far[3]) return false;   //@ sides
  return far[4] === 2 * far[0] && far[5] === far[4];     //@ diagonals
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isSquare(int[][] stakes) {
    long[] far = new long[6];
    int n = 0;
    for (int i = 0; i < 4; i++) {
      for (int j = i + 1; j < 4; j++) {
        long dx = stakes[i][0] - stakes[j][0], dy = stakes[i][1] - stakes[j][1];
        far[n++] = dx * dx + dy * dy;        //@ measure
      }
    }
    Arrays.sort(far);
    if (far[0] == 0 || far[0] != far[3]) return false;   //@ sides
    return far[4] == 2 * far[0] && far[5] == far[4];     //@ diagonals
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isSquare(const vector<vector<int>>& stakes) {
  vector<long long> far;
  for (int i = 0; i < 4; i++) {
    for (int j = i + 1; j < 4; j++) {
      long long dx = stakes[i][0] - stakes[j][0], dy = stakes[i][1] - stakes[j][1];
      far.push_back(dx * dx + dy * dy);      //@ measure
    }
  }
  sort(far.begin(), far.end());
  if (far[0] == 0 || far[0] != far[3]) return false;   //@ sides
  return far[4] == 2 * far[0] && far[5] == far[4];     //@ diagonals
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Trusts the order of the list',
      js: `
function isSquare([p, q, r, s]) {
  const ux = q[0] - p[0], uy = q[1] - p[1], vx = s[0] - p[0], vy = s[1] - p[1];
  if (p[0] + ux + vx !== r[0] || p[1] + uy + vy !== r[1]) return false;
  return ux * vx + uy * vy === 0 && ux * ux + uy * uy === vx * vx + vy * vy && (ux !== 0 || uy !== 0);
}
`,
    },
    {
      name: 'Asks only for four equal sides',
      js: `
function isSquare(stakes) {
  const far = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) far.push((stakes[i][0] - stakes[j][0]) ** 2 + (stakes[i][1] - stakes[j][1]) ** 2);
  far.sort((a, b) => a - b);
  return far[0] > 0 && far[0] === far[3];
}
`,
    },
    {
      name: 'Asks only for two equal diagonals',
      js: `
function isSquare(stakes) {
  const far = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) far.push((stakes[i][0] - stakes[j][0]) ** 2 + (stakes[i][1] - stakes[j][1]) ** 2);
  far.sort((a, b) => a - b);
  return far[0] > 0 && far[4] === far[5];
}
`,
    },
    {
      name: 'Counts how many different distances there are',
      js: `
function isSquare(stakes) {
  const far = new Set();
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) far.add((stakes[i][0] - stakes[j][0]) ** 2 + (stakes[i][1] - stakes[j][1]) ** 2);
  return far.size === 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the order of the list', text: 'Four corners of a square can come in 24 orders, and only 8 of them go around it. In the others the second or the fourth stake lies opposite the first one.', wrong: 'Trusts the order of the list', shows: { stakes: [[0, 0], [4, 4], [4, 0], [0, 4]] } },
    { title: 'Four equal sides are not enough', text: 'If you push a square over to one side, the sides keep their length. It becomes a rhombus. Only the diagonals change: one gets longer, the other one shorter.', wrong: 'Asks only for four equal sides', shows: { stakes: [[4, 0], [8, 3], [4, 6], [0, 3]] } },
    { title: 'Two equal diagonals are not enough', text: 'Every rectangle has two diagonals of the same length, a long and narrow one as well. The sides have to be compared, too.', wrong: 'Asks only for two equal diagonals', shows: { stakes: [[1, 1], [7, 1], [7, 5], [1, 5]] } },
    { title: 'Forgetting stakes in the same hole', text: 'Two different numbers sound like sides and diagonals. But with stakes in the same hole one of the two numbers is 0. Ask for that first.', wrong: 'Counts how many different distances there are', shows: { stakes: [[3, 3], [3, 3], [3, 3], [7, 3]] } },
    { title: 'Taking roots', text: 'With roots the numbers are rounded, and then a diagonal is often not exactly √2 times a side. The squares of the distances are whole numbers and can be compared with an equals sign.' },
  ],
  questions: [
    { q: 'Which other shapes have only two different distances?', a: 'With any places in the plane there are five besides the square: a rhombus made of two equilateral triangles, such a triangle with its centre, two kites (one of them with a dent) that contain such a triangle, and four corners of a regular pentagon. It is a well-known puzzle to find all six.' },
    { q: 'Can they turn up here?', a: 'No. None of those five fits on whole numbers. So here “exactly two different distances, and neither is 0” would already be enough. With decimal places you need the check with the factor 2, and that one is always right.' },
    { q: 'Do I need all six numbers?', a: 'The smallest and the largest are enough: the smallest is above 0, and the largest is exactly twice as large. Among four points in the plane, three always form an angle of 90 degrees or more. The distance opposite it is at least √2 times the smallest one, and only in a square no distance is longer than that.' },
    { q: 'Does the test also work in space?', a: 'No. Take an equilateral triangle and put a fourth point straight above one corner, as high as a side is long. That gives four equal distances and two whose squares are twice as large, but no square. In space, check in addition that the long ones share no point.' },
    { q: 'How do I count all squares among many points?', a: 'Take every pair of points as a side, in both directions, turn it to the left by 90 degrees and look up the two missing corners in a hash set. That is O(n²). Each square is found four times, once for each side, so divide by 4 at the end.' },
    { q: 'And if the numbers are measured and not exact?', a: 'Then take the roots after all, and compare the distances with a tolerance that fits the size of the square, for example a thousandth of the side. With an equals sign a real square would nearly always be refused.' },
  ],
  related: ['two-points-that-are-farthest-apart', 'left-or-right-of-a-line', 'closest-two-points', 'do-two-rectangles-overlap'],
}
