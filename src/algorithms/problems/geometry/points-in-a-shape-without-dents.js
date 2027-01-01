const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const name = (p) => `(${p[0]}, ${p[1]})`
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

// Corners against the clock, none of them in a straight side
function outline(points) {
  const list = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (row) => { const out = []; for (const p of row) { while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p) } return out.slice(0, -1) }
  return [...half(list), ...half(list.reverse())]
}
// A roof with n corners (a multiple of 4): short ways without a common factor, sorted by direction and set end to end
function roundRoof(n) {
  const quarter = Math.max(1, Math.round(n / 4)), ways = [[1, 0]]
  for (let far = 1; ways.length < quarter * 1.4 + 3; far++) for (let q = 1; q <= far; q++) if (gcd(far, q) === 1) ways.push([far, q], ...(far > q ? [[q, far]] : []))
  let some = ways.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2).slice(0, quarter).sort((a, b) => a[1] * b[0] - b[1] * a[0])
  const all = []
  for (let k = 0; k < 4; k++) { all.push(...some); some = some.map(([x, y]) => [-y, x]) }
  let at = [0, 0]
  const corners = all.map(([x, y]) => (at = [at[0] + x, at[1] + y])), xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1])
  const low = (v) => v.reduce((a, b) => (b < a ? b : a)), mid = [low(xs), low(ys)].map((v, k) => v - Math.round(low([xs, ys][k].map((u) => -u)) + v) / 2).map(Math.round)
  const grow = Math.floor(9000000 / corners.reduce((a, p) => Math.max(a, Math.abs(p[0] - mid[0]), Math.abs(p[1] - mid[1])), 1))
  return corners.map((p) => [(p[0] - mid[0]) * grow, (p[1] - mid[1]) * grow])
}

// The picture: corners first, then the drops. A line that is drawn on top replaces the side below it.
function roof({ corners, drops }, found, { lines = [], shape, tone = {} } = {}) {
  const n = corners.length, sides = range(0, n).map((i) => [i, (i + 1) % n]).filter(([i, j]) => !lines.some((l) => (l[0] === i && l[1] === j) || (l[0] === j && l[1] === i)))
  const add = (key, list) => [...list, ...(tone[key] ?? [])]
  return {
    points: [...corners, ...drops], lines: [...sides, ...lines], ...(shape ? { shape } : {}),
    tone: { ...tone, good: add('good', found.flatMap((v, k) => (v ? [n + k] : []))), bad: add('bad', found.flatMap((v, k) => (v ? [] : [n + k]))) },
  }
}

export default {
  rank: 421,
  title: 'Many points in a shape without dents',
  known: ['point in convex polygon', 'binary search', 'triangle fan'],
  also: ['points inside a convex polygon', 'logarithmic point in polygon', 'convex polygon queries'],
  level: 'medium',
  sections: ['binary-search'],
  tags: ['geometry', 'binary search', 'maths'],
  topics: ['convex-hull', 'searching'],
  about: 'Answer for 50,000 points whether a shape with 50,000 corners contains them, in 16 steps each.',

  task: [
    'A glass roof has straight sides and no dent: the outline never runs inwards. `corners` holds its corners as `[x, y]`, seen from above, in the order against the clock. No three of them lie on one line.',
    'It begins to rain. `drops` holds the places where the drops come down. Return a list with `true` for each drop that hits the glass and `false` for each one that falls past it. The rim belongs to the glass, so a drop exactly on a side or a corner counts as a hit.',
  ],
  call: {
    name: 'hitsRoof',
    takes: {
      corners: { type: 'int[][]', label: 'Corners of the roof', min: -10000000, max: 10000000, least: 3, upTo: 50000, wide: 2, most: 9 },
      drops: { type: 'int[][]', label: 'Places of the drops', min: -10000000, max: 10000000, least: 1, upTo: 50000, wide: 2, most: 4 },
    },
    gives: 'bool[]',
    valid({ corners, drops }) {
      if ([...corners, ...drops].some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.'
      const n = corners.length
      if (corners.some((p, i) => turn(p, corners[(i + 1) % n], corners[(i + 2) % n]) <= 0) || corners.some((p, i) => i > 0 && i < n - 1 && turn(corners[0], p, corners[i + 1]) <= 0)) return 'The roof needs corners in the order against the clock, without a dent and without three in one line.'
    },
  },
  examples: [
    { in: { corners: [[1, 2], [4, 0], [8, 1], [9, 5], [6, 8], [2, 7]], drops: [[5, 4], [8, 7], [9, 5], [1, 0]] }, out: [true, false, true, false], why: '(8, 7) falls just past the slanted side at the upper right. (9, 5) hits a corner, and the rim counts.' },
    { in: { corners: [[0, 0], [7, 0], [0, 7]], drops: [[3, 4], [4, 4], [0, 5]] }, out: [true, false, true], why: 'The sides are the two axes and the line x + y = 7. At (4, 4) the sum is 8.' },
    { in: { corners: [[2, 2], [7, 2], [7, 6], [2, 6]], drops: [[9, 2], [2, 8], [2, 2]] }, out: [false, false, true], why: 'The first two lie on the lines of two sides, but beyond their ends.' },
  ],
  limits: [
    { is: '3 to 50,000 corners, 1 to 50,000 drops', so: 'Testing every drop with every side takes 2.5 billion tests. Halving the corners takes about 16 for each drop.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'A product of two differences can have 15 digits. Take 64 bits for it in Java and C++.' },
  ],
  hints: [
    'If the shape has no dent, on which side of each of its sides does the inside lie?',
    'Most sides are far away from a drop. Which single side could the drop have fallen past?',
    'Cut the roof like a cake, always starting at the same corner. In which slice does the drop lie, and how do you find that slice without trying all of them?',
  ],
  asks: {
    views: { roof: { type: 'plane', label: 'the roof from above, and four drops' }, found: { type: 'items', label: 'does it hit?' } },
    *steps(input) {
      const n = input.corners.length, show = (say, found, extra) => ({ say, roof: roof(input, found, extra), found: { cells: found.map(String) } })
      yield show('A glass roof with six corners, and four drops of rain. Which drops hit the glass?', [], { tone: { now: range(n, n + 4) } })
      yield show('The drop at (5, 4) comes down in the middle of the glass: true.', [true])
      yield show('The drop at (8, 7) falls past the side from (9, 5) to (6, 8): false.', [true, false], { lines: [[3, 4, 'pair']] })
      yield show('(9, 5) is a corner of the roof. The rim is glass too, so this is a hit.', [true, false, true])
      yield show('(1, 0) is just outside the side from (1, 2) to (4, 0). The answer has one word for each drop.', [true, false, true, false], { lines: [[0, 1, 'pair']] })
    },
  },
  cases: [
    { name: 'Every corner of a triangle', in: { corners: [[1, 1], [8, 3], [4, 9]], drops: [[1, 1], [8, 3], [4, 9], [4, 4]] } },
    { name: 'Behind the first corner', in: { corners: [[3, 3], [9, 4], [8, 9], [4, 8]], drops: [[2, 2], [3, 2], [2, 3], [0, 0]] } },
    { name: 'On the first and last side, and beyond', in: { corners: [[2, 1], [5, 1], [8, 4], [5, 8], [2, 5]], drops: [[4, 1], [7, 1], [2, 4], [2, 7]] } },
    { name: 'Before the first and after the last side', in: { corners: [[2, 2], [6, 2], [8, 5], [6, 8], [2, 8]], drops: [[4, 1], [1, 5], [7, 3], [7, 7]] } },
    { name: 'One step beside a long side', in: { corners: [[-10000000, -10000000], [10000000, 9999999], [-9999999, 10000000]], drops: [[0, 0], [0, -1], [1, 0], [10000000, 10000000]] } },
    { name: 'A narrow strip of glass', in: { corners: [[0, 0], [9, 8], [9, 9], [1, 2]], drops: [[5, 5], [5, 4], [4, 5], [8, 8]] } },
    { name: 'Inside the box, past the corners', in: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], drops: [[1, 1], [7, 1], [7, 7], [6, 6]] } },
    { name: 'One drop beside a tiny roof', in: { corners: [[0, 0], [1, 0], [0, 1]], drops: [[1, 1]] } },
    { name: 'A flat triangle, drops below it', in: { corners: [[0, 1], [9, 1], [5, 3]], drops: [[5, 0], [5, 2], [4, 1], [4, 0]] } },
    { name: 'A long roof with corners at one end', in: { corners: [[0, 0], [9, 3], [9, 4], [8, 5], [1, 2]], drops: [[4, 1], [4, 2], [4, 4], [6, 4]] } },
    { name: 'Far behind the first corner', in: { corners: [[0, 0], [5, 0], [0, 5]], drops: [[-10000000, -10000000]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (n) {
      const corners = roundRoof(n), at = r.int(0, corners.length - 1), turned = [...corners.slice(at), ...corners.slice(0, at)]
      return { corners: turned, drops: r.list(n, (i) => {
        const p = r.pick(corners)
        return i % 3 ? [r.int(-9000000, 9000000), r.int(-9000000, 9000000)] : i % 2 ? [p[0], p[1]] : [p[0] + r.int(-60, 60), p[1] + r.int(-60, 60)]
      }) }
    }
    for (;;) {
      const corners = outline(r.list(r.int(4, 11), () => [r.int(0, 9), r.int(0, 9)]))
      if (corners.length < 3 || corners.length > 9) continue
      const at = r.int(0, corners.length - 1)
      return { corners: [...corners.slice(at), ...corners.slice(0, at)], drops: r.list(r.int(2, 4), () => (r.chance(0.1) ? r.pick(corners) : [r.int(0, 9), r.int(0, 9)])) }
    }
  },
  worst: (n) => ({ corners: roundRoof(n), drops: range(0, n).map((i) => [((i * 7919) % 8000001) - 4000000, ((i * 104729) % 8000009) - 4000000]) }),

  approaches: [
    {
      id: 'every-side',
      name: 'Hold every drop against every side',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'n is the number of corners, q the number of drops. A drop on the glass is compared with all n sides.',
      idea: [
        'Walk along the rim against the clock. Since there is no dent, the glass is on your left all the way. So a drop hits the glass if it is on the left of every side, or on the side itself.',
        'The difference of two products tells where the drop is: `turn(a, b, p)` is above 0 if p lies left of the way from a to b, below 0 if it lies right, and 0 if all three are in line. One side with a result below 0 is enough for `false`.',
      ],
      right: 'Take the line of one side. All of the glass lies on its left or on it, so a drop on the right has missed. If a drop is not right of any side, look from the middle of the roof to the drop: on this way you never get over a side, so you never leave the glass.',
      use: 'For a few drops, or for a shape with a handful of corners, as in most games.',
      views: { roof: { type: 'plane', label: 'one drop and one side of the roof' }, found: { type: 'items', label: 'does it hit?' } },
      *steps(input) {
        const { corners, drops } = input, n = corners.length, found = []
        for (let k = 0; k < drops.length; k++) {
          const p = drops[k], me = n + k, passed = []
          let past = false
          for (let i = 0; i < n && !past; i++) {
            const j = (i + 1) % n, t = turn(corners[i], corners[j], p), look = [...passed.map((s) => [s, (s + 1) % n, 'kept'])]
            past = t < 0
            if (past) found.push(false)
            yield { at: past ? ['side', 'past'] : 'side', say: `${name(p)}, side from ${name(corners[i])} to ${name(corners[j])}: ${past ? 'the drop is on the right, outside. It falls past the roof: false.' : t ? 'the drop is on the left, where the glass is. Go on.' : 'the drop is on the line of this side. That is fine so far.'}`, vars: { turn: t }, roof: roof(input, found, { lines: [...look, [i, j, past ? 'bad' : 'now']], shape: { of: [i, j, me], tone: past ? 'bad' : 'now' }, tone: past ? {} : { now: [me] } }), found: { cells: found.map(String) } }
            passed.push(i)
          }
          if (past) continue
          found.push(true)
          yield { at: 'hit', say: `${name(p)} is not on the right of any of the ${n} sides. So it hits the glass: true.`, vars: {}, roof: roof(input, found, { lines: passed.map((s) => [s, (s + 1) % n, 'kept']) }), found: { cells: found.map(String) } }
        }
        return found
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def hits_roof(corners, drops):
    n = len(corners)

    def hits(p):
        for i in range(n):
            if turn(corners[i], corners[(i + 1) % n], p) < 0:   #@ side
                return False                 #@ past
        return True                          #@ hit

    return [hits(p) for p in drops]
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function hitsRoof(corners, drops) {
  const n = corners.length;
  const hits = (p) => {
    for (let i = 0; i < n; i++) {
      if (turn(corners[i], corners[(i + 1) % n], p) < 0) {   //@ side
        return false;                        //@ past
      }
    }
    return true;                             //@ hit
  };
  return drops.map(hits);
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    return (long) (b[0] - a[0]) * (p[1] - a[1]) - (long) (b[1] - a[1]) * (p[0] - a[0]);
  }

  static boolean hits(int[][] corners, int[] p) {
    int n = corners.length;
    for (int i = 0; i < n; i++) {
      if (turn(corners[i], corners[(i + 1) % n], p) < 0) {   //@ side
        return false;                        //@ past
      }
    }
    return true;                             //@ hit
  }

  static boolean[] hitsRoof(int[][] corners, int[][] drops) {
    boolean[] found = new boolean[drops.length];
    for (int k = 0; k < drops.length; k++) found[k] = hits(corners, drops[k]);
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long turn(const vector<int>& a, const vector<int>& b, const vector<int>& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

bool hits(const vector<vector<int>>& corners, const vector<int>& p) {
  int n = corners.size();
  for (int i = 0; i < n; i++) {
    if (turn(corners[i], corners[(i + 1) % n], p) < 0) {   //@ side
      return false;                          //@ past
    }
  }
  return true;                               //@ hit
}

vector<bool> hitsRoof(const vector<vector<int>>& corners,
                      const vector<vector<int>>& drops) {
  vector<bool> found;
  for (const auto& p : drops) found.push_back(hits(corners, p));
  return found;
}
`,
      },
    },
    {
      id: 'lower-and-upper-rim',
      name: 'Look straight down and straight up',
      time: 'O(n + q log n)', space: 'O(n)', growth: false,
      cost: 'Splitting the rim takes one walk around it. Then each drop needs two binary searches over at most n corners.',
      idea: [
        'Seen from below, the rim consists of two borders from the leftmost to the rightmost corner: a lower one and an upper one. On each of them the x of the corners only grows.',
        'For a drop only the piece of the lower border at its own x counts, and the piece of the upper border there. A binary search finds the two: look at the corner in the middle, and go on in the half where the x of the drop lies. The drop hits the glass if it is not below the one piece and not above the other.',
      ],
      right: 'Without a dent, an upright line cuts the roof in one stretch: it enters at the lower border and leaves at the upper one. So a drop is on the glass exactly when it lies between these two places. All other sides belong to other values of x and cannot say anything about it. Further left or right than all corners there is no glass.',
      use: 'When you also want to know how far it is to the rim above or below the drop. It also works for a shape with dents, as long as every upright line cuts it in one stretch and only the leftmost and the rightmost side are upright.',
      views: { roof: { type: 'plane', label: 'the pieces below and above the drop' }, lower: { type: 'items', label: 'x of the corners of the lower border' }, upper: { type: 'items', label: 'x of the corners of the upper border' } },
      *steps(input) {
        const { corners, drops } = input, n = corners.length, found = []
        let first = 0
        for (let i = 1; i < n; i++) if (corners[i][0] < corners[first][0] || (corners[i][0] === corners[first][0] && corners[i][1] < corners[first][1])) first = i
        const walk = range(0, n + 1).map((i) => (first + i) % n), x = (i) => corners[walk[i]][0]
        let k = 0
        while (k < n && x(k + 1) > x(k)) k++
        const low = walk.slice(0, k + 1), begin = x(k + 1) === x(k) ? k + 1 : k
        k = begin
        while (k < n && x(k + 1) < x(k)) k++
        const high = walk.slice(begin, k + 1).reverse()
        const path = (chain, look) => chain.slice(1).map((c, i) => [chain[i], c, look])
        const row = (chain, tone = {}) => ({ cells: chain.map((c) => corners[c][0]), tone })
        yield { at: 'split', say: `Cut the rim at the leftmost and the rightmost corner. The lower border has ${low.length} corners, the upper one ${high.length}.`, vars: {}, roof: roof(input, found, { lines: [...path(low, 'pair'), ...path(high, 'kept')] }), lower: row(low), upper: row(high) }
        for (let d = 0; d < drops.length; d++) {
          const p = drops[d], me = n + d, from = corners[low[0]][0], to = corners[low.at(-1)][0]
          if (p[0] < from || p[0] > to) {
            found.push(false)
            yield { at: 'width', say: `${name(p)}: the roof reaches from ${from} to ${to}, and x is ${p[0]}. The drop falls past it: false.`, vars: { x: p[0] }, roof: roof(input, found), lower: row(low), upper: row(high) }
            continue
          }
          const search = (chain) => { let lo = 0, hi = chain.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (corners[chain[mid]][0] <= p[0]) lo = mid; else hi = mid } return [lo, hi] }
          const [a, b] = search(low), [c, e] = search(high), under = turn(corners[low[a]], corners[low[b]], p) < 0, over = turn(corners[high[c]], corners[high[e]], p) > 0
          if (under) found.push(false)
          yield { at: under ? ['below', 'miss'] : 'below', say: `${name(p)}: x = ${p[0]} lies between ${corners[low[a]][0]} and ${corners[low[b]][0]}. ${under ? 'The drop is below this piece of the lower border, so it falls past: false.' : 'The drop is not below this piece of the lower border.'}`, vars: { x: p[0] }, roof: roof(input, found, { lines: [[low[a], low[b], under ? 'bad' : 'now']], shape: { of: [low[a], low[b], me], tone: under ? 'bad' : 'now' }, tone: under ? {} : { now: [me] } }), lower: row(low, { now: [a, b] }), upper: row(high) }
          if (under) continue
          found.push(!over)
          yield { at: 'above', say: `Above it, x = ${p[0]} lies between ${corners[high[c]][0]} and ${corners[high[e]][0]}. ${over ? 'The drop is above this piece of the upper border: false.' : 'The drop is not above this piece either, so it hits the glass: true.'}`, vars: { x: p[0] }, roof: roof(input, found, { lines: [[high[c], high[e], over ? 'bad' : 'good']], shape: { of: [high[c], high[e], me], tone: over ? 'bad' : 'good' } }), lower: row(low), upper: row(high, { now: [c, e] }) }
        }
        return found
      },
      code: {
        python: `
from bisect import bisect_right

def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def hits_roof(corners, drops):
    n = len(corners)
    first = corners.index(min(corners))
    walk = corners[first:] + corners[:first + 1]
    k = 0
    while k < n and walk[k + 1][0] > walk[k][0]:
        k += 1
    low = walk[:k + 1]                       #@ split
    if walk[k + 1][0] == walk[k][0]:
        k += 1
    start = k
    while k < n and walk[k + 1][0] < walk[k][0]:
        k += 1
    high = walk[start:k + 1][::-1]           #@ split
    low_x, high_x = [p[0] for p in low], [p[0] for p in high]

    def hits(p):
        if p[0] < low_x[0] or p[0] > low_x[-1]:
            return False                     #@ width
        i = min(bisect_right(low_x, p[0]), len(low) - 1)   #@ below
        if turn(low[i - 1], low[i], p) < 0:  #@ below
            return False                     #@ miss
        i = min(bisect_right(high_x, p[0]), len(high) - 1)   #@ above
        return turn(high[i - 1], high[i], p) <= 0   #@ above

    return [hits(p) for p in drops]
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function side(border, p) {
  let lo = 0, hi = border.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (border[mid][0] <= p[0]) lo = mid;
    else hi = mid;
  }
  return turn(border[lo], border[hi], p);
}

function hitsRoof(corners, drops) {
  const n = corners.length;
  let first = 0;
  for (let i = 1; i < n; i++) {
    const [x, y] = corners[i], [left, bottom] = corners[first];
    if (x < left || (x === left && y < bottom)) first = i;
  }
  const walk = [...corners.slice(first), ...corners.slice(0, first + 1)];
  let k = 0;
  while (k < n && walk[k + 1][0] > walk[k][0]) k++;
  const low = walk.slice(0, k + 1);               //@ split
  if (walk[k + 1][0] === walk[k][0]) k++;
  const start = k;
  while (k < n && walk[k + 1][0] < walk[k][0]) k++;
  const high = walk.slice(start, k + 1).reverse();   //@ split
  const from = low[0][0], to = low[low.length - 1][0];
  return drops.map((p) => {
    if (p[0] < from || p[0] > to) return false;   //@ width
    if (side(low, p) < 0) return false;           //@ below miss
    return side(high, p) <= 0;               //@ above
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static long side(List<int[]> border, int[] p) {
    int lo = 0, hi = border.size() - 1;
    while (hi - lo > 1) {
      int mid = (lo + hi) / 2;
      if (border.get(mid)[0] <= p[0]) lo = mid;
      else hi = mid;
    }
    int[] a = border.get(lo), b = border.get(hi);
    return (long) (b[0] - a[0]) * (p[1] - a[1]) - (long) (b[1] - a[1]) * (p[0] - a[0]);
  }

  static boolean[] hitsRoof(int[][] corners, int[][] drops) {
    int n = corners.length, first = 0;
    for (int i = 1; i < n; i++) {
      int[] c = corners[i], f = corners[first];
      if (c[0] < f[0] || (c[0] == f[0] && c[1] < f[1])) first = i;
    }
    int[][] walk = new int[n + 1][];
    for (int i = 0; i <= n; i++) walk[i] = corners[(first + i) % n];
    List<int[]> low = new ArrayList<>(), high = new ArrayList<>();
    int k = 0;
    low.add(walk[0]);
    while (k < n && walk[k + 1][0] > walk[k][0]) low.add(walk[++k]);   //@ split
    if (walk[k + 1][0] == walk[k][0]) k++;
    high.add(walk[k]);
    while (k < n && walk[k + 1][0] < walk[k][0]) high.add(walk[++k]);   //@ split
    Collections.reverse(high);
    int from = low.get(0)[0], to = low.get(low.size() - 1)[0];
    boolean[] found = new boolean[drops.length];
    for (int d = 0; d < drops.length; d++) {
      int[] p = drops[d];
      if (p[0] < from || p[0] > to) continue;     //@ width
      if (side(low, p) < 0) continue;             //@ below miss
      found[d] = side(high, p) <= 0;         //@ above
    }
    return found;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Corners = vector<vector<int>>;

long long side(const Corners& border, const vector<int>& p) {
  int lo = 0, hi = border.size() - 1;
  while (hi - lo > 1) {
    int mid = (lo + hi) / 2;
    if (border[mid][0] <= p[0]) lo = mid;
    else hi = mid;
  }
  const vector<int>&a = border[lo], &b = border[hi];
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

vector<bool> hitsRoof(const Corners& corners, const Corners& drops) {
  int n = corners.size();
  Corners walk = corners;
  rotate(walk.begin(), min_element(walk.begin(), walk.end()), walk.end());
  vector<int> back = walk[0];
  walk.push_back(back);
  int k = 0;
  Corners low = {walk[0]};
  while (k < n && walk[k + 1][0] > walk[k][0]) low.push_back(walk[++k]);   //@ split
  if (walk[k + 1][0] == walk[k][0]) k++;
  Corners high = {walk[k]};
  while (k < n && walk[k + 1][0] < walk[k][0]) high.push_back(walk[++k]);   //@ split
  reverse(high.begin(), high.end());
  vector<bool> found;
  for (const auto& p : drops) {
    bool hit = p[0] >= low[0][0] && p[0] <= low.back()[0];   //@ width
    if (hit) hit = side(low, p) >= 0;                        //@ below miss
    if (hit) hit = side(high, p) <= 0;       //@ above
    found.push_back(hit);
  }
  return found;
}
`,
      },
    },
    {
      id: 'slices-of-a-cake',
      name: 'Find the slice of the cake by halving',
      time: 'O(n + q log n)', space: 'O(1)', growth: false,
      cost: 'For each drop two tests at the border, about log₂ n halvings and one last test. With 50,000 corners that is about 19. Nothing has to be prepared.',
      idea: [
        'Draw lines from corner 0 to all other corners. They cut the roof into slices, all with their tip in corner 0. The lines are in order: each one lies further to the left than the one before.',
        'So a binary search finds the slice of a drop. Take the line in the middle. If the drop is on its left, all slices on the right are out of question, otherwise all on the left. When two neighbouring lines are left over, the drop lies between them.',
        'Each slice has only one piece of the rim. If the drop is on the inner side of this piece, it hits the glass. A drop right of the first line or left of the last one is in no slice at all, so test that first.',
      ],
      right: 'A drop between two neighbouring lines can leave its slice only through the piece of the rim at the end of the slice, unless it is behind corner 0, and that is ruled out at the beginning. So all other sides cannot matter, and one test is enough. The lines are sorted because the corners go round against the clock and there is no dent, and therefore half of them may be dropped after each look.',
      use: 'For many points and one shape that stays the same. It works straight on the list of the corners.',
      views: { roof: { type: 'plane', label: 'the slices, seen from corner 0' }, left: { type: 'row', label: 'corners that may border the slice', index: false }, found: { type: 'items', label: 'does it hit?' } },
      *steps(input) {
        const { corners, drops } = input, n = corners.length, found = [], cells = range(1, n)
        const row = (lo, hi, mid) => ({ cells, tone: { gone: cells.map((c) => c - 1).filter((c) => c < lo - 1 || c > hi - 1), ...(mid ? { now: [mid - 1] } : { now: [lo - 1, hi - 1] }) } })
        const end = () => ({ cells: found.map(String) })
        yield { at: 'fan', say: `Corner 0 is ${name(corners[0])}. Lines from there to all other corners cut the roof into ${n - 2} ${n === 3 ? 'slice' : 'slices'}. In which one does a drop lie?`, vars: {}, roof: roof(input, found, { lines: range(1, n).map((i) => [0, i, 'pair']), tone: { now: [0] } }), left: { cells }, found: end() }
        for (let k = 0; k < drops.length; k++) {
          const p = drops[k], me = n + k, before = turn(corners[0], corners[1], p) < 0, after = turn(corners[0], corners[n - 1], p) > 0
          if (before || after) {
            const i = before ? 1 : n - 1
            found.push(false)
            yield { at: ['border', 'outside'], say: `${name(p)} lies ${before ? 'right of the first line, to corner 1' : `left of the last line, to corner ${n - 1}`}. There is no slice, so it falls past: false.`, vars: {}, roof: roof(input, found, { lines: [[0, i, 'bad']], shape: { of: [0, i, me], tone: 'bad' } }), left: { cells, tone: { bad: [i - 1] } }, found: end() }
            continue
          }
          let lo = 1, hi = n - 1
          yield { at: 'border', say: `${name(p)} lies between the first line and the last one. Its slice is somewhere between corner ${lo} and corner ${hi}.`, vars: { lo, hi }, roof: roof(input, found, { lines: [[0, lo, 'pair'], [0, hi, 'pair']], tone: { now: [me] } }), left: row(lo, hi), found: end() }
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1, t = turn(corners[0], corners[mid], p), was = [lo, hi]
            if (t >= 0) lo = mid; else hi = mid
            yield { at: ['halve', t >= 0 ? 'up' : 'down'], say: `Line to corner ${mid}, ${name(corners[mid])}: the drop is ${t > 0 ? 'left of' : t ? 'right of' : 'on'} it. The slice lies between corner ${lo} and corner ${hi}${hi - lo > 1 ? '' : ', and that is one slice'}.`, vars: { lo, mid, hi }, roof: roof(input, found, { lines: [...was.filter((c) => c !== lo && c !== hi).map((c) => [0, c, 'gone']), [0, lo, lo === mid ? 'now' : 'pair'], [0, hi, hi === mid ? 'now' : 'pair']], shape: { of: range(lo, hi + 1).reduce((list, c) => [...list, c], [0]), tone: 'now' }, tone: { now: [me] } }), left: row(lo, hi), found: end() }
          }
          const t = turn(corners[lo], corners[hi], p), hit = t >= 0
          found.push(hit)
          yield { at: 'rim', say: `The slice has one piece of the rim, from ${name(corners[lo])} to ${name(corners[hi])}. ${name(p)} is ${t ? hit ? 'on the inner side' : 'on the outer side' : 'exactly on it'}: ${hit}.`, vars: { lo, hi, turn: t }, roof: roof(input, found, { lines: [[0, lo, 'pair'], [0, hi, 'pair'], [lo, hi, hit ? 'good' : 'bad']].filter(([i, j], at, all) => all.findIndex(([u, v]) => (u === i && v === j) || (u === j && v === i)) === at), shape: { of: [0, lo, hi], tone: hit ? 'good' : 'bad' } }), left: row(lo, hi), found: end() }
        }
        return found
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def hits_roof(corners, drops):
    tip = corners[0]                         #@ fan
    n = len(corners)

    def hits(p):
        if turn(tip, corners[1], p) < 0 or turn(tip, corners[n - 1], p) > 0:  #@ border
            return False                     #@ outside
        lo, hi = 1, n - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2             #@ halve
            if turn(tip, corners[mid], p) >= 0:   #@ halve
                lo = mid                     #@ up
            else:
                hi = mid                     #@ down
        return turn(corners[lo], corners[hi], p) >= 0   #@ rim

    return [hits(p) for p in drops]
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function hitsRoof(corners, drops) {
  const n = corners.length, tip = corners[0];     //@ fan
  return drops.map((p) => {
    if (turn(tip, corners[1], p) < 0 || turn(tip, corners[n - 1], p) > 0) {  //@ border
      return false;                          //@ outside
    }
    let lo = 1, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;            //@ halve
      if (turn(tip, corners[mid], p) >= 0) lo = mid;   //@ up halve
      else hi = mid;                         //@ down
    }
    return turn(corners[lo], corners[hi], p) >= 0;     //@ rim
  });
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    return (long) (b[0] - a[0]) * (p[1] - a[1]) - (long) (b[1] - a[1]) * (p[0] - a[0]);
  }

  static boolean hits(int[][] corners, int[] p) {
    int n = corners.length;
    int[] tip = corners[0];                  //@ fan
    if (turn(tip, corners[1], p) < 0 || turn(tip, corners[n - 1], p) > 0) {  //@ border
      return false;                          //@ outside
    }
    int lo = 1, hi = n - 1;
    while (hi - lo > 1) {
      int mid = (lo + hi) / 2;               //@ halve
      if (turn(tip, corners[mid], p) >= 0) lo = mid;   //@ up halve
      else hi = mid;                         //@ down
    }
    return turn(corners[lo], corners[hi], p) >= 0;     //@ rim
  }

  static boolean[] hitsRoof(int[][] corners, int[][] drops) {
    boolean[] found = new boolean[drops.length];
    for (int k = 0; k < drops.length; k++) found[k] = hits(corners, drops[k]);
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long turn(const vector<int>& a, const vector<int>& b, const vector<int>& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

bool hits(const vector<vector<int>>& corners, const vector<int>& p) {
  int n = corners.size();
  const vector<int>& tip = corners[0];       //@ fan
  if (turn(tip, corners[1], p) < 0 || turn(tip, corners[n - 1], p) > 0) {  //@ border
    return false;                            //@ outside
  }
  int lo = 1, hi = n - 1;
  while (hi - lo > 1) {
    int mid = (lo + hi) / 2;                 //@ halve
    if (turn(tip, corners[mid], p) >= 0) lo = mid;   //@ up halve
    else hi = mid;                           //@ down
  }
  return turn(corners[lo], corners[hi], p) >= 0;     //@ rim
}

vector<bool> hitsRoof(const vector<vector<int>>& corners,
                      const vector<vector<int>>& drops) {
  vector<bool> found;
  for (const auto& p : drops) found.push_back(hits(corners, p));
  return found;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks only for the box around the roof',
      js: `
function hitsRoof(corners, drops) {
  let [left, bottom] = corners[0], [right, top] = corners[0];
  for (const [x, y] of corners) {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < bottom) bottom = y;
    if (y > top) top = y;
  }
  return drops.map(([x, y]) => x >= left && x <= right && y >= bottom && y <= top);
}
`,
    },
    {
      name: 'Does not count drops on the rim',
      js: `
function hitsRoof(corners, drops) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const n = corners.length, tip = corners[0];
  return drops.map((p) => {
    if (turn(tip, corners[1], p) <= 0 || turn(tip, corners[n - 1], p) >= 0) return false;
    let lo = 1, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (turn(tip, corners[mid], p) >= 0) lo = mid;
      else hi = mid;
    }
    return turn(corners[lo], corners[hi], p) > 0;
  });
}
`,
    },
    {
      name: 'Searches a slice for drops that are in none',
      js: `
function hitsRoof(corners, drops) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const n = corners.length, tip = corners[0];
  return drops.map((p) => {
    let lo = 1, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (turn(tip, corners[mid], p) >= 0) lo = mid;
      else hi = mid;
    }
    return turn(corners[lo], corners[hi], p) >= 0;
  });
}
`,
    },
    {
      name: 'Counts every drop between the first and the last line',
      js: `
function hitsRoof(corners, drops) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const n = corners.length, tip = corners[0];
  return drops.map((p) => turn(tip, corners[1], p) >= 0 && turn(tip, corners[n - 1], p) <= 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the surrounding box', text: 'The smallest and largest x and y say only that a drop can hit. At slanted sides there is room between the box and the glass. As a quick first test the box is fine, as an answer it is not.', wrong: 'Asks only for the box around the roof', shows: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], drops: [[1, 1], [4, 4]] } },
    { title: 'Losing the rim', text: 'A `turn` of 0 means that the drop is exactly on the line. Here the rim is glass, so all the comparisons have to let 0 pass. Check the first line, the last line and the last test, each with a drop on it.', wrong: 'Does not count drops on the rim', shows: { corners: [[0, 0], [7, 0], [0, 7]], drops: [[3, 4], [4, 4], [0, 5]] } },
    { title: 'Forgetting the space beside the slices', text: 'The halving always ends at some slice, even for a drop that lies in none. A drop below the first line can still be on the inner side of the rim of slice one. Test the first and the last line before you start.', wrong: 'Searches a slice for drops that are in none', shows: { corners: [[2, 2], [6, 2], [8, 5], [6, 8], [2, 8]], drops: [[4, 1], [1, 5]] } },
    { title: 'Forgetting that the slices go on', text: 'The lines from corner 0 do not end at the rim. A drop can lie between two of them and still have fallen past the glass. Only the last test, with the piece of the rim, decides.', wrong: 'Counts every drop between the first and the last line', shows: { corners: [[4, 0], [8, 4], [4, 8], [0, 4]], drops: [[7, 7]] } },
    { title: 'Corners in the other direction', text: 'All signs here belong to a walk against the clock. If your corners go with the clock, the answers are wrong: mostly every drop seems to be outside. Turn the list round first. The sign of the area tells you the direction.' },
  ],
  questions: [
    { q: 'Why does this not work with a dent?', a: 'With a dent the lines from corner 0 are not in order any more, or they run outside the shape. Then halving can throw away the right part. You can cut such a shape into parts without dents first, or count crossings of a ray.' },
    { q: 'Which corner is best as corner 0?', a: 'Any corner works, the number of slices is the same. The first one in the list saves turning the list.' },
    { q: 'What if three corners lie on one line?', a: 'Testing all sides still works. The slices go wrong if the last two lines from corner 0 lie on top of each other: the last test then gives 0 for every drop on this line, however far out. The two borders go wrong if the extra corner is on an upright right side. So take needless corners out before.' },
    { q: 'Can a drop be answered even faster?', a: 'If all drops are known in advance, sort them by x and walk along the lower and the upper border once. After sorting each drop costs almost nothing. With a prepared table of directions the search gets shorter too, but it needs more memory.' },
    { q: 'Where is this used?', a: 'In games and robots, where shapes are often wrapped into an outline without dents. A quick test with this outline shows whether the exact test with the real shape is needed at all.' },
  ],
  related: ['is-a-point-inside-a-polygon', 'does-a-triangle-contain-a-point', 'has-a-polygon-a-dent', 'smallest-fence-around-points'],
}
