const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const name = (p) => `(${p[0]}, ${p[1]})`
const put = (v) => (v < 0 ? `(${v})` : `${v}`)
const between = (a, b, p) => (p[0] - a[0]) * (p[0] - b[0]) <= 0 && (p[1] - a[1]) * (p[1] - b[1]) <= 0
function meet(a, b, c, d) {
  const [s, t, u, v] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)].map(Math.sign)
  return (s !== t && u !== v) || (!s && between(a, b, c)) || (!t && between(a, b, d)) || (!u && between(c, d, a)) || (!v && between(c, d, b))
}
// Pieces that share no stone must not meet, and neighbours only in their stone
function tangled(q) {
  const n = q.length
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n], c = q[(i + 2) % n]
    if ((a[0] === b[0] && a[1] === b[1]) || (turn(a, b, c) === 0 && (between(a, b, c) || between(b, c, a)))) return true
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && meet(a, b, q[j], q[(j + 1) % n])) return true
  }
  return false
}
// The way as arrows from stone to stone. A stone shows its number in the list, its place or a note stands beside it.
function way(stones, { tone = {}, hot = [], look = 'now', notes = stones.map((p) => `${p[0]}, ${p[1]}`), back = false } = {}) {
  const n = stones.length
  return {
    nodes: stones.map((_, i) => (back ? n - i : i + 1)), edges: stones.map((_, i) => (back ? [(i + 1) % n, i] : [i, (i + 1) % n])), pos: stones.map(([x, y]) => [x, -y]),
    notes: Object.fromEntries(notes.map((t, i) => [i, t])), tone, paths: { [look]: hot.map((i) => [i, (i + 1) % n]) },
  }
}
const WAY = { type: 'graph', directed: true, label: 'the way round the lake, stone after stone' }

export default {
  rank: 661,
  title: 'Which way round is a polygon drawn',
  known: ['orientation of a polygon', 'winding order'],
  also: ['clockwise or counterclockwise', 'is a polygon clockwise', 'direction of a closed outline', 'ring orientation'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'The corners of a shape are listed in the order of a walk round it. Does this walk go with the clock or against it?',

  task: [
    'A path runs round a lake in straight pieces from stone to stone, and at the end back to the first one. `stones` holds the places of the stones as `[x, y]`, in the order in which a walker passes them. The lake lies inside the path. It may have bays and tongues, but the path never crosses or touches itself.',
    'Return `true` if the walker always has the water on the right hand. Seen from above, the walk then goes with the clock. Return `false` if the water is on the left. A stone may also stand in the middle of a straight piece, where the path does not turn at all.',
  ],
  call: {
    name: 'waterOnTheRight',
    takes: { stones: { type: 'int[][]', label: 'Stones in order', min: -100000, max: 100000, least: 3, upTo: 50000, wide: 2, most: 9 } },
    gives: 'bool',
    valid({ stones }) {
      if (stones.some((p) => p.length !== 2)) return 'Every stone needs exactly two numbers, x and y.'
      if (stones.length <= 60 && tangled(stones)) return 'The path must not cross or touch itself. Name the stones in the order in which you walk past them.'
    },
  },
  examples: [
    { in: { stones: [[3, 6], [6, 5], [9, 6], [12, 8], [6, 0], [0, 8]] }, out: true, why: 'Along the bay to the right, down to (6, 0) and up again: that is with the clock, although three of the six turns go left.' },
    { in: { stones: [[1, 1], [7, 2], [4, 6]] }, out: false, why: 'To the right, up and back. The lake is on the left hand all the time.' },
    { in: { stones: [[4, 0], [0, 0], [0, 4], [8, 4], [8, 0]] }, out: true, why: 'Along the lower side to the left, up, to the right and down again. At the first stone the path does not turn.' },
  ],
  limits: [
    { is: '3 to 50,000 stones', so: 'One walk along the list is enough. Every stone has to be looked at, because one stone far away can change the answer.' },
    { is: 'x and y from -100,000 to 100,000', so: 'One product can reach 40 billion. In Java and C++ this needs 64 bits, otherwise its sign may turn round.' },
  ],
  hints: [
    'At some stones the path turns right, at others left. Is there a stone at which the turn must tell the truth?',
    'A left turn on a walk with the clock is a bay, and there the path bends into the shape. Can the path do that at its very lowest stone?',
    'Below the lowest stone there is nothing. So look only at the way into this stone and the way out of it. And if two stones are equally low?',
  ],
  asks: {
    views: { path: WAY },
    *steps({ stones }) {
      yield { say: 'Six stones, numbered in the order of a walk round a lake. The arrows show where the walker goes.', path: way(stones) }
      yield { say: 'At stone 2 the path turns left. That alone says nothing, because the shore has a bay here.', path: way(stones, { hot: [0, 1], tone: { bad: [1] }, look: 'bad' }) }
      yield { say: 'From stone 4 down to stone 5 and up to stone 6: the lake is on the right hand side of these pieces.', path: way(stones, { hot: [3, 4], tone: { now: [3, 4, 5] } }) }
      yield { say: 'And so it is on every other piece. The walk goes with the clock, so the answer is true.', path: way(stones, { hot: range(0, 6), look: 'good' }) }
      yield { say: 'If somebody walked the same way backwards, the water would be on the left, and the answer would be false.', path: way(stones, { back: true }) }
    },
  },
  cases: [
    { name: 'The first stone on an upright left shore', in: { stones: [[0, 3], [0, 7], [6, 5], [0, 0]] } },
    { name: 'The first stone on a level lower shore', in: { stones: [[7, 0], [3, 0], [0, 0], [2, 6], [9, 0]] } },
    { name: 'The long upper shore comes last', in: { stones: [[9, 9], [9, 5], [5, 5], [0, 5], [0, 9]] } },
    { name: 'Wound up like a snail', in: { stones: [[0, 0], [9, 0], [9, 9], [2, 9], [2, 4], [5, 4], [5, 6], [4, 6], [4, 7], [7, 7], [7, 2], [0, 2]] } },
    { name: 'Two lowest tips and a bay between them', in: { stones: [[9, 8], [8, 0], [5, 6], [1, 0], [0, 7]] } },
    { name: 'All below zero, against the clock', in: { stones: [[-2, -9], [-1, -1], [-5, -4], [-9, -2], [-8, -7]] } },
    { name: 'A very long and thin lake', in: { stones: [[-100000, -100000], [99999, 100000], [100000, 99999]] } },
    { name: 'A star with three tips', in: { stones: [[5, 9], [6, 4], [10, 0], [5, 2], [0, 0], [4, 4]] } },
    { name: 'A round bay', in: { stones: [[0, 6], [2, 3], [4, 2], [6, 2], [8, 3], [10, 6], [10, 0], [0, 0]] } },
    { name: 'Wide shores, the lower one is level', in: { stones: [[0, -100000], [-100000, -100000], [-90000, 60000], [0, 80000], [100000, 90000], [70000, -100000]] } },
  ],
  large: [1000, 50000],
  // Seen from a place inside, the stones lie in rising directions, so the path cannot cross itself
  random(r, n) {
    if (n) {
      const list = range(0, n).map((i) => { const far = r.int(50000, 100000), w = (2 * Math.PI * i) / n; return [Math.round(far * Math.cos(w)), Math.round(far * Math.sin(w))] })
      return { stones: r.chance(0.5) ? list : list.reverse() }
    }
    for (;;) {
      const at = [r.int(1, 8), r.int(-1, 5)], seen = []
      for (const p of r.list(r.int(3, 9), () => [r.int(0, 9), r.chance(0.3) ? 0 : r.int(0, 8)])) {
        const w = Math.atan2(p[1] - at[1], p[0] - at[0])
        if ((p[0] !== at[0] || p[1] !== at[1]) && !seen.some((s) => Math.abs(s[0] - w) < 1e-9)) seen.push([w, p])
      }
      const list = seen.sort((a, b) => a[0] - b[0]).map((s) => s[1])
      if (list.length < 3 || tangled(list)) continue
      const start = r.int(0, list.length - 1), stones = [...list.slice(start), ...list.slice(0, start)]
      return { stones: r.chance(0.5) ? stones : stones.reverse() }
    }
  },
  // Teeth that hang down side by side, half of them equally low
  worst(n) {
    const step = Math.max(1, Math.floor(200000 / (n - 1)))
    return { stones: [[-100000, 100000], [100000, 100000], ...range(0, n - 2).map((i) => [100000 - step * (i + 1), i % 2 ? 99990 : -100000])] }
  },

  approaches: [
    {
      id: 'add-up-all-turns',
      name: 'Add up all turns of the path',
      time: 'O(n)', space: 'O(1)',
      cost: 'One angle for each of the n stones. Working out an angle takes several times as long as a product.',
      idea: [
        'Walk once round the lake and note at each stone how far you turn, right below 0 and left above 0. When you are back at the start and look the same way as before, you have turned once completely. All in all that is 360 degrees to the right or 360 to the left.',
        'Turns into a bay go the other way, but later the path has to turn back by as much. So do not count the turns, add their angles. The sign of the sum is the answer.',
      ],
      right: 'On a closed way that never crosses itself you turn round exactly once, whatever the shape. Take a round lake: the walk with the clock turns to the right all the time, 360 degrees together. Press bays into its shore bit by bit. The sum changes without a jump, but it always has to be a full circle, so it stays the same.',
      use: 'To understand why bays do not matter. The angles are rounded, but -360 and 360 are far enough apart.',
      views: { path: { ...WAY, label: 'the way, and the turn in degrees' } },
      *steps({ stones }) {
        const n = stones.length, notes = stones.map(() => '')
        let sum = 0
        yield { at: 'start', say: 'Which way does the walker turn all in all? At each stone, compare the directions of the way in and the way out. The degrees are rounded, so a sum can look wrong by 1.', vars: { degrees: 0 }, path: way(stones, { notes }) }
        for (let i = 0; i < n; i++) {
          const a = stones[(i + n - 1) % n], b = stones[i], c = stones[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]
          const w = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), deg = Math.round((w * 180) / Math.PI) || 0
          sum += w
          notes[i] = `${deg}`
          const all = Math.round((sum * 180) / Math.PI) || 0
          yield { at: 'turn', say: deg ? `At stone ${i + 1} the path turns ${Math.abs(deg)} degrees to the ${deg > 0 ? 'left' : 'right'}. Together that makes ${all}.` : `At stone ${i + 1} the path runs straight on. The sum stays ${all}.`, vars: { degrees: all }, path: way(stones, { hot: [(i + n - 1) % n, i], tone: { now: [i] }, notes }) }
        }
        yield { at: 'end', say: sum < 0 ? 'One full turn to the right is left. So the walk goes with the clock, and the water is on the right: true.' : 'One full turn to the left is left. So the walk goes against the clock, and the water is on the left: false.', vars: { degrees: Math.round((sum * 180) / Math.PI) }, path: way(stones, { hot: range(0, n), look: 'good', notes }) }
        return sum < 0
      },
      code: {
        python: `
from math import atan2

def water_on_the_right(stones):
    n = len(stones)
    total = 0.0                              #@ start
    for i in range(n):
        ax, ay = stones[i - 1]
        bx, by = stones[i]
        cx, cy = stones[(i + 1) % n]
        ux, uy, vx, vy = bx - ax, by - ay, cx - bx, cy - by   # way in, way out
        total += atan2(ux * vy - uy * vx, ux * vx + uy * vy)  #@ turn
    return total < 0                         #@ end
`,
        js: `
function waterOnTheRight(stones) {
  const n = stones.length;
  let total = 0;                             //@ start
  for (let i = 0; i < n; i++) {
    const [ax, ay] = stones[(i + n - 1) % n];
    const [bx, by] = stones[i];
    const [cx, cy] = stones[(i + 1) % n];
    const ux = bx - ax, uy = by - ay, vx = cx - bx, vy = cy - by;   // way in, way out
    total += Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);      //@ turn
  }
  return total < 0;                          //@ end
}
`,
        java: `
class Solution {
  static boolean waterOnTheRight(int[][] stones) {
    int n = stones.length;
    double total = 0;                        //@ start
    for (int i = 0; i < n; i++) {
      int[] a = stones[(i + n - 1) % n], b = stones[i], c = stones[(i + 1) % n];
      double ux = b[0] - a[0], uy = b[1] - a[1];   // way in
      double vx = c[0] - b[0], vy = c[1] - b[1];   // way out
      total += Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);    //@ turn
    }
    return total < 0;                        //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

bool waterOnTheRight(const vector<vector<int>>& stones) {
  int n = stones.size();
  double total = 0;                          //@ start
  for (int i = 0; i < n; i++) {
    const auto &a = stones[(i + n - 1) % n], &b = stones[i], &c = stones[(i + 1) % n];
    double ux = b[0] - a[0], uy = b[1] - a[1];   // way in
    double vx = c[0] - b[0], vy = c[1] - b[1];   // way out
    total += atan2(ux * vy - uy * vx, ux * vx + uy * vy);           //@ turn
  }
  return total < 0;                          //@ end
}
`,
      },
    },
    {
      id: 'sign-of-the-area',
      name: 'Look at the sign of the area',
      time: 'O(n)', space: 'O(1)',
      cost: 'One product for each piece of the path. All numbers stay whole, nothing is rounded.',
      idea: [
        'On a walk with the clock the upper shore is passed from left to right and the lower shore from right to left. Against the clock it is the other way round. So the question is: does the upper shore run to the right?',
        'Below each piece of the path there is a strip that reaches down to height 0. Add the strips of the pieces that go to the right and take away those that go to the left. The strips under the upper shore are larger, so they decide the sign.',
      ],
      right: 'Think of an upright line anywhere over the lake. It meets the path several times, and from top to bottom the pieces there go right, left, right, left, if the walk goes with the clock. So each stretch over water is added once and all below it cancels out. The sum is twice the area of the lake, above 0. Against the clock all signs are swapped.',
      use: 'The best known way, and the right one if you need the area as well. Mind that the sum gets much larger than a single product.',
      views: { lake: { type: 'plane', label: 'strip from the path down to height 0' } },
      *steps({ stones }) {
        const n = stones.length, look = stones.map((p, i) => Math.sign(stones[(i + 1) % n][0] - p[0])), TONE = { 1: 'good', '-1': 'bad', 0: undefined }
        const rest = (skip, upTo) => range(0, n).filter((i) => i !== skip).map((i) => [i, (i + 1) % n, i < upTo ? TONE[look[i]] : undefined])
        let sum = 0
        yield { at: 'start', say: 'Does the upper shore run to the right or to the left? Look at each piece of the path and at the strip below it.', vars: { sum }, lake: { points: stones, lines: rest(-1, 0) } }
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, a = stones[i], b = stones[j], dx = b[0] - a[0], part = dx * (a[1] + b[1]) || 0, points = [...stones]
          sum += part
          const foot = (k) => (stones[k][1] ? points.push([stones[k][0], 0]) - 1 : k), ends = [...new Set([i, j, foot(j), foot(i)])]
          yield { at: 'strip', say: dx ? `${name(a)} to ${name(b)} goes ${Math.abs(dx)} to the ${dx > 0 ? 'right: add' : 'left: take away'} ${Math.abs(dx)} · (${a[1]} + ${put(b[1])}) = ${Math.abs(dx) * (a[1] + b[1])}. The sum is ${sum}.` : `${name(a)} to ${name(b)} goes straight ${b[1] > a[1] ? 'up' : 'down'}. There is no strip, the sum stays ${sum}.`, vars: { sum }, lake: { points, lines: [...rest(i, i), [i, j, 'now']], ...(dx && ends.length > 2 ? { shape: { of: ends, tone: TONE[look[i]] } } : {}), tone: { now: [i, j] } } }
        }
        yield { at: 'end', say: sum > 0 ? `The sum is above 0: the upper shore runs to the right. That is with the clock, so the answer is true.` : `The sum is below 0: the upper shore runs to the left. That is against the clock, so the answer is false.`, vars: { sum }, lake: { points: stones, lines: rest(-1, n), shape: range(0, n) } }
        return sum > 0
      },
      code: {
        python: `
def water_on_the_right(stones):
    total = 0                                #@ start
    for i in range(len(stones)):
        ax, ay = stones[i]
        bx, by = stones[(i + 1) % len(stones)]
        total += (bx - ax) * (ay + by)       #@ strip
    return total > 0                         #@ end
`,
        js: `
function waterOnTheRight(stones) {
  let total = 0;                             //@ start
  for (let i = 0; i < stones.length; i++) {
    const [ax, ay] = stones[i];
    const [bx, by] = stones[(i + 1) % stones.length];
    total += (bx - ax) * (ay + by);          //@ strip
  }
  return total > 0;                          //@ end
}
`,
        java: `
class Solution {
  static boolean waterOnTheRight(int[][] stones) {
    long total = 0;                          //@ start
    for (int i = 0; i < stones.length; i++) {
      int[] a = stones[i], b = stones[(i + 1) % stones.length];
      total += (long) (b[0] - a[0]) * (a[1] + b[1]);   //@ strip
    }
    return total > 0;                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool waterOnTheRight(const vector<vector<int>>& stones) {
  long long total = 0;                       //@ start
  int n = stones.size();
  for (int i = 0; i < n; i++) {
    const auto &a = stones[i], &b = stones[(i + 1) % n];
    total += (long long)(b[0] - a[0]) * (a[1] + b[1]);   //@ strip
  }
  return total > 0;                          //@ end
}
`,
      },
    },
    {
      id: 'turn-at-the-lowest-stone',
      name: 'Look only at the lowest stone',
      time: 'O(n)', space: 'O(1)',
      cost: 'Finding the lowest stone takes n comparisons. After that there are two products, no matter how long the path is.',
      idea: [
        'Most turns can mislead, because the shore may have a bay there. But one cannot. Take the lowest stone. All other stones are above it, so the path comes down to it and goes up again. The lake lies above it, between the way in and the way out.',
        'So at this stone the path bends round the lake and not into a bay. If it turns right, the water is on the right, and the same holds for the whole walk. The sign of a difference of two products tells the turn: below 0 is right, above 0 is left.',
        'If several stones are equally low, take the one furthest left. One in the middle of a level piece would be no use, the path does not turn there.',
      ],
      right: 'Nothing of the path is below the lowest stone, so there is no water below it either. The water at this stone fills the angle between the two pieces that go up from it, and this angle is less than half a circle. Whoever comes down one piece and leaves by the other turns towards it. The stone furthest left has no piece to its left at the same height, so the two pieces never form a straight line.',
      use: 'The shortest calculation, and the one with the smallest numbers. The same trick finds a corner that is surely no dent, whenever you need one.',
      views: { path: WAY },
      *steps({ stones }) {
        const n = stones.length
        let low = 0
        yield { at: 'start', say: `At which stone does the turn surely tell the truth? At the lowest one. Begin with stone 1 at ${name(stones[0])} and look for a lower one.`, vars: { 'lowest stone': 1 }, path: way(stones, { tone: { kept: [0] } }) }
        for (let i = 1; i < n; i++) {
          const p = stones[i], q = stones[low], lower = p[1] < q[1] || (p[1] === q[1] && p[0] < q[0]), was = low
          if (lower) low = i
          const how = p[1] === q[1] ? `is just as low as stone ${was + 1}, ${lower ? 'but further left' : 'but not further left'}` : lower ? `is lower than stone ${was + 1}` : `is higher than stone ${was + 1}`
          yield { at: lower ? ['compare', 'lower'] : 'compare', say: `Stone ${i + 1} at ${name(p)} ${how}. ${lower ? 'Take it.' : `Stone ${low + 1} stays.`}`, vars: { 'lowest stone': low + 1 }, path: way(stones, { tone: { kept: [low], now: i === low ? [] : [i], ...(lower ? { now: [i], kept: [] } : {}) } }) }
        }
        const from = (low + n - 1) % n, to = (low + 1) % n, a = stones[from], b = stones[low], c = stones[to], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], t = u[0] * v[1] - u[1] * v[0]
        yield { at: 'corner', say: `All stones are above stone ${low + 1}${stones.some((p, i) => i !== low && p[1] === b[1]) ? ' or level with it on the right' : ''}. So here the path cannot bend into a bay: the lake lies between the way in and the way out.`, vars: { 'lowest stone': low + 1 }, path: way(stones, { hot: [from, low], tone: { now: [low], pair: [from, to] } }) }
        yield { at: 'turn', say: `The way in is ${name(u)}, the way out ${name(v)}. ${put(u[0])} · ${put(v[1])} - ${put(u[1])} · ${put(v[0])} = ${t}, ${t < 0 ? 'below 0: a turn to the right' : 'above 0: a turn to the left'}.`, vars: { 'lowest stone': low + 1, turn: t }, path: way(stones, { hot: [from, low], tone: { now: [low], pair: [from, to] } }) }
        yield { at: 'turn', say: t < 0 ? 'The path turns right here, towards the water. So the water is on the right on the whole walk: true.' : 'The path turns left here, towards the water. So the water is on the left on the whole walk: false.', vars: { 'lowest stone': low + 1, turn: t }, path: way(stones, { hot: range(0, n), look: 'good', tone: { good: [low] } }) }
        return t < 0
      },
      code: {
        python: `
def water_on_the_right(stones):
    low = 0                                  #@ start
    for i, (x, y) in enumerate(stones):
        if (y, x) < (stones[low][1], stones[low][0]):   #@ compare
            low = i                          #@ lower
    ax, ay = stones[low - 1]                 #@ corner
    bx, by = stones[low]
    cx, cy = stones[(low + 1) % len(stones)]   #@ corner
    return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0   #@ turn
`,
        js: `
function waterOnTheRight(stones) {
  const n = stones.length;
  let low = 0;                               //@ start
  for (let i = 1; i < n; i++) {
    const [x, y] = stones[i], [lowX, lowY] = stones[low];
    if (y < lowY || (y === lowY && x < lowX)) {   //@ compare
      low = i;                               //@ lower
    }
  }
  const [ax, ay] = stones[(low + n - 1) % n];   //@ corner
  const [bx, by] = stones[low];
  const [cx, cy] = stones[(low + 1) % n];    //@ corner
  return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0;   //@ turn
}
`,
        java: `
class Solution {
  static boolean waterOnTheRight(int[][] stones) {
    int n = stones.length, low = 0;          //@ start
    for (int i = 1; i < n; i++) {
      int[] p = stones[i], q = stones[low];
      if (p[1] < q[1] || (p[1] == q[1] && p[0] < q[0])) {   //@ compare
        low = i;                             //@ lower
      }
    }
    int[] a = stones[(low + n - 1) % n];     //@ corner
    int[] b = stones[low];
    int[] c = stones[(low + 1) % n];         //@ corner
    long ux = b[0] - a[0], uy = b[1] - a[1];
    return ux * (c[1] - b[1]) - uy * (c[0] - b[0]) < 0;     //@ turn
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool waterOnTheRight(const vector<vector<int>>& stones) {
  int n = stones.size(), low = 0;            //@ start
  for (int i = 1; i < n; i++) {
    const auto &p = stones[i], &q = stones[low];
    if (p[1] < q[1] || (p[1] == q[1] && p[0] < q[0])) {     //@ compare
      low = i;                               //@ lower
    }
  }
  const auto& a = stones[(low + n - 1) % n];   //@ corner
  const auto& b = stones[low];
  const auto& c = stones[(low + 1) % n];     //@ corner
  long long ux = b[0] - a[0], uy = b[1] - a[1];
  return ux * (c[1] - b[1]) - uy * (c[0] - b[0]) < 0;       //@ turn
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts whether more turns go right than left',
      js: `
function waterOnTheRight(stones) {
  const n = stones.length;
  let right = 0, left = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = stones[i], [bx, by] = stones[(i + 1) % n], [cx, cy] = stones[(i + 2) % n];
    const t = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (t < 0) right++;
    if (t > 0) left++;
  }
  return right > left;
}
`,
    },
    {
      name: 'Looks only at the turn after the first piece',
      js: `
function waterOnTheRight(stones) {
  const [[ax, ay], [bx, by], [cx, cy]] = stones;
  return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0;
}
`,
    },
    {
      name: 'Takes any of the lowest stones, also one on a level piece',
      js: `
function waterOnTheRight(stones) {
  const n = stones.length;
  let low = 0;
  for (let i = 1; i < n; i++) if (stones[i][1] < stones[low][1]) low = i;
  const [ax, ay] = stones[(low + n - 1) % n], [bx, by] = stones[low], [cx, cy] = stones[(low + 1) % n];
  return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0;
}
`,
    },
    {
      name: 'Forgets the piece from the last stone back to the first',
      js: `
function waterOnTheRight(stones) {
  let total = 0;
  for (let i = 0; i + 1 < stones.length; i++) total += (stones[i + 1][0] - stones[i][0]) * (stones[i][1] + stones[i + 1][1]);
  return total > 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the turns vote', text: 'A bay can have many small turns, while the rest of the shore needs only a few large ones. In the first example three turns go left and three go right, but the three to the right are much larger. Only the sum of the angles counts.', wrong: 'Counts whether more turns go right than left', shows: { stones: [[3, 6], [6, 5], [9, 6], [12, 8], [6, 0], [0, 8]] } },
    { title: 'Trusting the first turn', text: 'The list may begin anywhere, also in a bay, where the path bends the other way for a while. Only an outermost stone is safe.', wrong: 'Looks only at the turn after the first piece', shows: { stones: [[2, 6], [4, 3], [8, 7], [7, 0], [0, 1]] } },
    { title: 'Two stones that are equally low', text: 'If the lowest one found stands in the middle of a level piece, the way in and the way out go in the same direction. The turn is 0 and says nothing. Of the lowest stones take the one furthest left, or the one furthest right.', wrong: 'Takes any of the lowest stones, also one on a level piece', shows: { stones: [[4, 0], [0, 0], [0, 4], [8, 4], [8, 0]] } },
    { title: 'Not closing the round', text: 'The path goes back from the last stone to the first. Without this piece the strips do not cancel out below the lake, and the sign can be anything.', wrong: 'Forgets the piece from the last stone back to the first', shows: { stones: [[9, 9], [9, 5], [0, 5], [0, 9]] } },
    { title: 'A screen counts downwards', text: 'In pictures and web pages y grows towards the bottom. The same list of numbers then shows the mirror image, and with the clock becomes against the clock. Swap the answer there, or put a minus in front of every y first.' },
  ],
  questions: [
    { q: 'Why does it matter which way round a shape is listed?', a: 'Many programs rely on it. In files with maps and letters the outer border goes one way round and the border of a hole the other. In 3D pictures a triangle whose corners go the wrong way round is taken for a back side and not drawn.' },
    { q: 'How do I turn the direction round?', a: 'Reverse the list. If the first corner is to stay the first, reverse all others and leave it in its place.' },
    { q: 'Would the highest stone or the one furthest left do as well?', a: 'Yes. Beyond any outermost stone there is nothing of the lake, whatever direction you choose. With the one furthest left, take the lowest or the highest of several, so that it does not stand in the middle of an upright piece.' },
    { q: 'What if the path crosses itself?', a: 'Then the question has no clear answer. In a figure eight one half goes with the clock and the other against it. The three ways may even give different answers, because each of them measures something else.' },
    { q: 'Is any corner enough if the shape has no dents?', a: 'Yes. Without dents all turns go to the same side, so the first corner at which the path turns at all tells the answer. A corner in the middle of a straight side has to be skipped.' },
  ],
  related: ['area-of-a-polygon', 'has-a-polygon-a-dent', 'left-or-right-of-a-line'],
}
