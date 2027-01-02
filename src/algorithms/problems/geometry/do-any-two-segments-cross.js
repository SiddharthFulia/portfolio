const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (x, y) => `(${x}, ${y})`.replaceAll('-', '−')
const sorted = (pipes) => pipes.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b]))
const side = ([a, b, c, d], x, y) => (c - a) * (y - b) - (d - b) * (x - a)
const between = (u, v) => Math.min(u, v) <= 0 && Math.max(u, v) >= 0
const boxes = (s, t) => Math.max(s[0], t[0]) <= Math.min(s[2], t[2]) && Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3])) <= Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]))
const meet = (s, t) => boxes(s, t) && between(side(s, t[0], t[1]), side(s, t[2], t[3])) && between(side(t, s[0], s[1]), side(t, s[2], s[3]))
// Pipe i has the points 2i and 2i + 1, its left end first
const plan = (p, { tone = {}, points = {} } = {}) => ({ points: p.flatMap(([a, b, c, d]) => [[a, b], [c, d]]), lines: p.map((_, i) => [2 * i, 2 * i + 1, tone[i] ?? 'kept']), tone: points })
const PLAN = { plan: { type: 'plane', label: 'the plan with the pipes' } }
const number = (i) => `pipe ${i + 1}`
const ends = (i) => [2 * i, 2 * i + 1]

export default {
  rank: 30016,
  title: 'Do any two segments cross',
  known: ['Shamos–Hoey algorithm', 'sweep line', 'line segment intersection'],
  also: ['segment intersection detection', 'do any line segments intersect', 'simple polygon test'],
  level: 'very hard',
  sections: ['search-trees', 'sorting'],
  parts: { geometry: 'turning-and-sweeping', 'search-trees': 'balanced-trees', sorting: 'custom-order' },
  tags: ['geometry', 'sweep line', 'tree', 'sorting'],
  topics: ['sorting'],
  about: 'Of 60,000 straight pipes at the same depth no two may touch. Find out with a line that sweeps over the plan.',
  time: 2000,

  task: [
    'A plan shows straight pipes that will all lie at the same depth. Each one is given as `[x1, y1, x2, y2]` and runs from the place `(x1, y1)` to another place `(x2, y2)`.',
    'The plan cannot be built if two pipes share a place. They may cross, one may end at another one or in the middle of it, or two may lie on top of each other for a while. All of this counts.',
    'Return `true` if there are two pipes with at least one common place, otherwise `false`.',
  ],
  call: {
    name: 'anyTwoMeet',
    takes: { pipes: { type: 'int[][]', label: 'Pipes', min: -10000000, max: 10000000, least: 1, upTo: 60000, wide: 4, most: 4 } },
    gives: 'bool',
    valid({ pipes }) {
      if (pipes.some((s) => s.length !== 4)) return 'Every pipe needs four numbers: x1, y1, x2, y2.'
      if (pipes.some((s) => s[0] === s[2] && s[1] === s[3])) return 'Every pipe needs two different ends.'
    },
  },
  examples: [
    { in: { pipes: [[3, 4, 1, 4], [0, 1, 9, 5], [1, 8, 6, 9], [2, 6, 8, 2]] }, out: true, why: 'The second and the fourth pipe cross. The first one lies between them for a while, but ends before that.' },
    { in: { pipes: [[1, 1, 4, 3], [7, 1, 4, 3], [0, 4, 8, 5]] }, out: true, why: 'The first two meet in (4, 3), where both of them end.' },
    { in: { pipes: [[0, 0, 4, 2], [6, 3, 8, 4], [1, 5, 3, 2], [5, 5, 5, 3]] }, out: false, why: 'The first two lie on the same line, but with a gap. The other two come close and touch nothing.' },
  ],
  limits: [
    { is: '1 to 60,000 pipes', so: 'They form 1.8 billion pairs. Most of them lie far apart, so a good way must not look at them at all.' },
    { is: 'All numbers from -10,000,000 to 10,000,000', so: 'The test for the side of a point reaches 800 trillion. Use 64 bits there, and no decimals.' },
  ],
  hints: [
    'Move an upright line from left to right over the plan. It cuts some pipes, and they have an order from below to the top. When does this order change?',
    'Just before two pipes meet for the first time, nothing lies between them on the line. So it is enough to test pipes that are neighbours on the line.',
    'New neighbours come up at two moments: when a pipe begins, and when one ends that lay between two others. Which structure finds the place of a pipe in the order, and its neighbours, in a few steps?',
  ],
  asks: {
    views: PLAN,
    *steps({ pipes }) {
      const p = sorted(pipes)
      yield { say: 'Four straight pipes on a plan. The grid shows the places of their ends.', plan: plan(p) }
      yield { say: 'The first and the third pipe are far apart. This pair is fine.', plan: plan(p, { tone: { 0: 'pair', 2: 'pair' } }) }
      yield { say: 'The first one lies between two others, and touches neither of them.', plan: plan(p, { tone: { 0: 'now', 1: 'pair', 3: 'pair' } }) }
      yield { say: 'But further to the right the second and the fourth pipe cross. The answer is true.', plan: plan(p, { tone: { 1: 'bad', 3: 'bad' }, points: { bad: [...ends(1), ...ends(3)] } }) }
    },
  },
  hidden: [
    { name: 'A single pipe', in: { pipes: [[3, -2, -5, 4]] }, breaks: 'Asking for neighbours that do not exist. One pipe alone cannot meet another.' },
    { name: 'Far apart, but heading for each other', in: { pipes: [[0, 0, 3, 1], [6, 7, 8, 3]] }, breaks: 'Looking at the lines on which the pipes lie. These lines cross, the pipes end long before.', catches: ['Takes lines instead of pipes'] },
    { name: 'One line, and a gap', in: { pipes: [[9, 6, 6, 4], [0, 0, 3, 2], [1, 5, 2, 8]] }, breaks: 'A test with sides only. For two pipes on one line all four products are 0, whether they overlap or not.', catches: ['Forgets that pipes on one line can have a gap'] },
    { name: 'One line, and no gap', in: { pipes: [[0, 1, 6, 4], [8, 5, 4, 3]] }, breaks: 'Counting real crossings only. The two lie on top of each other from (4, 3) to (6, 4).', catches: ['Counts only real crossings'] },
    { name: 'One ends where the next begins', in: { pipes: [[-4, 1, -1, 3], [5, 2, -1, 3], [-3, 6, 4, 7]] }, breaks: 'Taking a pipe from the line before the next one comes in at the same place. Then the two never see each other.', catches: ['Lets pipes end before others begin', 'Counts only real crossings'] },
    { name: 'Upright pipes', in: { pipes: [[2, 5, 2, 1], [2, 6, 2, 9], [5, 0, 5, 9], [3, 7, 4, 4]] }, breaks: 'Working with slopes, which are a division by 0 here. The two at x = 2 have a gap of one metre.', catches: ['Takes lines instead of pipes', 'Forgets that pipes on one line can have a gap'] },
    { name: 'An upright pipe is hit', in: { pipes: [[3, 8, 3, 0], [1, 1, 2, 7], [3, 4, 8, 6]] }, breaks: 'Sorting by x only. All of the upright pipe lies at one x, and another one begins in the middle of it.', catches: ['Counts only real crossings'] },
    { name: 'One in between that ends', in: { pipes: [[0, 9, 9, 0], [0, 0, 9, 9], [-1, 4, 2, 4], [1, 5, 3, 5]] }, breaks: 'Testing neighbours only when a pipe begins. The two long ones get next to each other when the last short one ends, and cross later.', catches: ['Tests neighbours only when a pipe begins'] },
    { name: 'A zigzag', in: { pipes: [[6, 5, 4, 1], [0, 0, 2, 5], [4, 1, 2, 5]] }, breaks: 'Taking the ends first again. In a chain each pipe begins where the last one ends, so no two are on the line together.', catches: ['Lets pipes end before others begin', 'Counts only real crossings'] },
    { name: 'A hair’s breadth apart', in: { pipes: [[-10000000, -10000000, 10000000, 9999999], [-9999999, -9999999, -5500000, 10000000], [9999999, 9999998, 7, -10000000]] }, breaks: 'Sides in 32 bits. Both other pipes end right next to the long one, and do not touch it.', catches: ['Keeps the sides in 32 bits'] },
    { name: 'Two hundred pipes in their cells', size: 200, make: (r, n) => ({ pipes: r.shuffle(range(0, n).map((i) => { const x = (i % 15) * 100, y = Math.floor(i / 15) * 100, p = [x + r.int(1, 98), y + r.int(1, 98)]; return [...p, x + r.int(1, 98), y + 99] })) }), want: () => false, breaks: 'An order on the line that is not kept well. All pipes stay in cells of their own, so no two meet.', catches: ['Takes lines instead of pipes'] },
    { name: 'Largest size, long and side by side', size: 60000, make: (r, n) => ({ pipes: r.shuffle(range(0, n).map((i) => [-10000000 + r.int(0, 4000), i * 320 - 9900000, 10000000 - r.int(0, 4000), i * 320 - 9800000])) }), want: () => false, breaks: 'Comparing all pairs that lie above each other. Here all 60,000 pipes are on the line at the same time.', catches: ['every-pair', 'sort-by-left-end'] },
    { name: 'Two that touch at the very end', size: 20000, make: (r, n) => ({ pipes: r.shuffle(range(0, n - 3).map((i) => [-10000000 + r.int(0, 4000), i * 900 - 9900000, 9990000 - r.int(0, 4000), i * 900 - 9800000]).concat([[9990500, 100, 9993000, 100], [9991000, -700, 9999000, 20], [9999000, 20, 9992000, 900]])) }), want: () => true, breaks: 'Testing neighbours only at a beginning. The only two that meet lie behind all others, and a short one keeps them apart at first.', catches: ['every-pair: python', 'sort-by-left-end: python', 'Tests neighbours only when a pipe begins'], near: ['every-pair: js, java, cpp', 'sort-by-left-end: js, java, cpp'] },
    { name: 'Largest size, a fan', size: 60000, make: (r, n) => ({ pipes: r.shuffle(range(0, n).map((i) => { const w = (2 * Math.PI * (i + 0.5)) / n, at = (k) => [Math.round(k * Math.cos(w)), Math.round(k * Math.sin(w))]; return [...at(4000000), ...at(9999999)] })) }), want: () => false, breaks: 'Upright and nearly upright pipes, beginnings on a curve, and an order that changes at almost every step. No two pipes touch.', catches: ['every-pair', 'sort-by-left-end: js, python', 'Takes lines instead of pipes'], near: ['sort-by-left-end: java, cpp'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', want: () => false, breaks: 'Comparing all pairs. Only few pipes are on the line at the same time, and each lies in a cell of its own.', catches: ['every-pair'] },
  ],
  random(r, n) {
    if (n) return { pipes: r.shuffle(range(0, n).map((i) => { const w = Math.ceil(Math.sqrt(n)), c = Math.floor(19000000 / w), x = (i % w) * c - 9500000, y = Math.floor(i / w) * c - 9500000; return [x + r.int(1, c - 2), y + r.int(1, c - 2), x + r.int(1, c - 2), y + c - 1] })) }
    const place = () => [r.int(0, 9), r.int(0, 9)]
    return { pipes: r.list(r.int(2, 4), () => { const a = place(); for (;;) { const b = [a[0] + r.int(-4, 4), a[1] + r.int(-4, 4)]; if (b.every((v) => v >= 0 && v <= 9) && (a[0] !== b[0] || a[1] !== b[1])) return [...a, ...b] } }) }
  },
  worst: (n) => ({ pipes: range(0, n).map((i) => [-1000000 + ((i * 7919) % n), i * 20, 1000000 - ((i * 104729) % n), i * 20 + 5]) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Test every pair of pipes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n · (n − 1) / 2 pairs, 1.8 billion for 60,000 pipes. Each one costs a comparison of boxes and up to four tests for a side.',
      idea: [
        'Two pipes share a place exactly if neither of them lies completely on one side of the other. For a pipe s and the two ends of t work out `side`, which is above 0 for a place to the left of s, below 0 to the right, and 0 on its line. If 0 lies between both values, t reaches the line of s.',
        'Ask the same the other way round. If both are true, the pipes meet, with one exception: all four values are 0 if both lie on one line, also if there is a gap. So their boxes have to overlap as well.',
      ],
      right: 'If t reaches the line of s, and s the line of t, and the lines are different, then both reach the one place these lines share. If they lie on one line, the pipes meet exactly if their stretches overlap in x and in y, and that is the test of the boxes. Since all pairs are tested, none is missed.',
      use: 'For up to a few thousand pipes, or if you want to know all pairs that meet.',
      views: PLAN,
      *steps({ pipes }) {
        const p = sorted(pipes), n = p.length
        yield { at: 'begin', say: `Put the left end of each pipe first. Then test all ${(n * (n - 1)) / 2} pairs, as long as none meets.`, vars: { n }, plan: plan(p) }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (meet(p[i], p[j])) {
            yield { at: ['test', 'yes'], say: `${number(i)} and ${number(j)}: each one reaches the line of the other, and their boxes overlap. They meet, so the answer is true.`.replace('pipe', 'Pipe'), vars: { i, j }, plan: plan(p, { tone: { [i]: 'bad', [j]: 'bad' }, points: { bad: [...ends(i), ...ends(j)] } }) }
            return true
          }
          const why = !boxes(p[i], p[j]) ? 'Even the boxes around them do not overlap' : !between(side(p[i], p[j][0], p[j][1]), side(p[i], p[j][2], p[j][3])) ? `${number(j)} lies on one side of ${number(i)}`.replace('pipe', 'Pipe') : `${number(i)} lies on one side of ${number(j)}`.replace('pipe', 'Pipe')
          yield { at: 'test', say: `${number(i)} and ${number(j)}. ${why}, so they do not meet.`.replace('pipe', 'Pipe'), vars: { i, j }, plan: plan(p, { tone: { [i]: 'now', [j]: 'pair' }, points: { now: ends(i), pair: ends(j) } }) }
        }
        yield { at: 'none', say: 'No pair has a common place. The answer is false.', vars: { n }, plan: plan(p) }
        return false
      },
      code: {
        python: `
def side(s, x, y):                       # above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0])

def meet(s, t):
    if max(s[0], t[0]) > min(s[2], t[2]):
        return False
    if max(min(s[1], s[3]), min(t[1], t[3])) > min(max(s[1], s[3]), max(t[1], t[3])):
        return False
    a, b = side(s, t[0], t[1]), side(s, t[2], t[3])
    c, d = side(t, s[0], s[1]), side(t, s[2], s[3])
    return min(a, b) <= 0 <= max(a, b) and min(c, d) <= 0 <= max(c, d)

def any_two_meet(pipes):
    p = [s if (s[0], s[1]) < (s[2], s[3]) else s[2:] + s[:2] for s in pipes]  #@ begin
    for i in range(len(p)):
        for j in range(i + 1, len(p)):
            if meet(p[i], p[j]):                                              #@ test
                return True                                                   #@ yes
    return False                                                              #@ none
`,
        js: `
function side(s, x, y) {                 // above 0: (x, y) lies to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

function meet(s, t) {
  if (Math.max(s[0], t[0]) > Math.min(s[2], t[2])) return false;
  const low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
  const high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
  if (low > high) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  const c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
    && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}

function anyTwoMeet(pipes) {
  const p = pipes.map(([a, b, c, d]) =>
    (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b]));             //@ begin
  for (let i = 0; i < p.length; i++) {
    for (let j = i + 1; j < p.length; j++) {
      if (meet(p[i], p[j])) {                                                 //@ test
        return true;                                                          //@ yes
      }
    }
  }
  return false;                                                               //@ none
}
`,
        java: `
class Solution {
  static long side(long[] s, long x, long y) {      // above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
  }

  static boolean meet(long[] s, long[] t) {
    if (Math.max(s[0], t[0]) > Math.min(s[2], t[2])) return false;
    long low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
    long high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
    if (low > high) return false;
    long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
    long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
    return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
        && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
  }

  static boolean anyTwoMeet(int[][] pipes) {
    int n = pipes.length;
    long[][] p = new long[n][];
    for (int i = 0; i < n; i++) {
      long a = pipes[i][0], b = pipes[i][1], c = pipes[i][2], d = pipes[i][3];
      boolean right = a < c || (a == c && b < d);
      p[i] = right ? new long[] {a, b, c, d} : new long[] {c, d, a, b};       //@ begin
    }
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        if (meet(p[i], p[j])) {                                               //@ test
          return true;                                                        //@ yes
        }
      }
    }
    return false;                                                             //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

using Pipe = array<long long, 4>;

long long side(const Pipe& s, long long x, long long y) {  // above 0: to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

bool meet(const Pipe& s, const Pipe& t) {
  if (max(s[0], t[0]) > min(s[2], t[2])) return false;
  long long low = max(min(s[1], s[3]), min(t[1], t[3]));
  long long high = min(max(s[1], s[3]), max(t[1], t[3]));
  if (low > high) return false;
  long long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  long long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return min(a, b) <= 0 && max(a, b) >= 0 && min(c, d) <= 0 && max(c, d) >= 0;
}

bool anyTwoMeet(const vector<vector<int>>& pipes) {
  vector<Pipe> p;
  for (const auto& s : pipes) {
    bool right = s[0] < s[2] || (s[0] == s[2] && s[1] < s[3]);
    p.push_back(right ? Pipe{s[0], s[1], s[2], s[3]} : Pipe{s[2], s[3], s[0], s[1]});  //@ begin
  }
  for (size_t i = 0; i < p.size(); i++) {
    for (size_t j = i + 1; j < p.size(); j++) {
      if (meet(p[i], p[j])) {                                                 //@ test
        return true;                                                          //@ yes
      }
    }
  }
  return false;                                                               //@ none
}
`,
      },
    },
    {
      id: 'sort-by-left-end',
      name: 'Sort, and stop where the next one begins too late',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The sort is quick. But if all pipes are long, all of them lie above each other at some x, and every pair is tested after all.',
      idea: [
        'Two pipes can only meet if they share an x. So sort the pipes by their left ends. For pipe i look at the next ones in the list, and stop at the first one that begins to the right of the end of i. All later ones begin even further to the right.',
        'Each pair that is left gets the same test as before: boxes, and sides in both directions.',
      ],
      right: 'If two pipes meet, the one that begins first has not ended when the other begins. So the second one comes before the place where the first one stops looking, and the pair is tested. All pairs that are left out have no x in common.',
      use: 'If the pipes are short compared with the plan. Then hardly any pair is left, and the code stays small.',
      views: PLAN,
      *steps({ pipes }) {
        const given = sorted(pipes), order = range(0, given.length).sort((i, j) => given[i][0] - given[j][0] || i - j), n = order.length
        yield { at: 'sort', say: `Sorted by their left ends, the pipes come in the order ${order.map((i) => i + 1).join(', ')}.`, vars: { n }, plan: plan(given) }
        for (let i = 0; i < n; i++) {
          const s = given[order[i]]
          for (let j = i + 1; j < n; j++) {
            const a = order[i], b = order[j], t = given[b]
            if (t[0] > s[2]) {
              yield { at: 'stop', say: `Pipe ${a + 1} ends at x = ${s[2]}, and pipe ${b + 1} begins at ${t[0]}. So nothing that comes later can reach it.`.replaceAll('-', '−'), vars: { i, j }, plan: plan(given, { tone: { [a]: 'now', [b]: 'gone' }, points: { now: ends(a) } }) }
              break
            }
            const hit = meet(s, t)
            yield { at: hit ? ['test', 'yes'] : 'test', say: hit ? `Pipe ${a + 1} and pipe ${b + 1} meet. The answer is true.` : `Pipe ${a + 1} and pipe ${b + 1} share some x, so test them. They do not meet.`, vars: { i, j }, plan: plan(given, { tone: hit ? { [a]: 'bad', [b]: 'bad' } : { [a]: 'now', [b]: 'pair' }, points: hit ? { bad: [...ends(a), ...ends(b)] } : { now: ends(a), pair: ends(b) } }) }
            if (hit) return true
          }
        }
        yield { at: 'none', say: 'No pair that shares an x has a common place. The answer is false.', vars: { n }, plan: plan(given) }
        return false
      },
      code: {
        python: `
def side(s, x, y):                       # above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0])

def meet(s, t):                          # for two pipes that share an x
    if max(min(s[1], s[3]), min(t[1], t[3])) > min(max(s[1], s[3]), max(t[1], t[3])):
        return False
    a, b = side(s, t[0], t[1]), side(s, t[2], t[3])
    c, d = side(t, s[0], s[1]), side(t, s[2], s[3])
    return min(a, b) <= 0 <= max(a, b) and min(c, d) <= 0 <= max(c, d)

def any_two_meet(pipes):
    p = [s if (s[0], s[1]) < (s[2], s[3]) else s[2:] + s[:2] for s in pipes]
    p.sort()                                                                  #@ sort
    for i, s in enumerate(p):
        for j in range(i + 1, len(p)):
            if p[j][0] > s[2]:
                break                                                         #@ stop
            if meet(s, p[j]):                                                 #@ test
                return True                                                   #@ yes
    return False                                                              #@ none
`,
        js: `
function side(s, x, y) {                 // above 0: (x, y) lies to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

function meet(s, t) {                    // for two pipes that share an x
  const low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
  const high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
  if (low > high) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  const c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
    && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}

function anyTwoMeet(pipes) {
  const p = pipes.map(([a, b, c, d]) =>
    (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b]));
  p.sort((s, t) => s[0] - t[0]);                                              //@ sort
  for (let i = 0; i < p.length; i++) {
    for (let j = i + 1; j < p.length; j++) {
      if (p[j][0] > p[i][2]) break;                                           //@ stop
      if (meet(p[i], p[j])) {                                                 //@ test
        return true;                                                          //@ yes
      }
    }
  }
  return false;                                                               //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static long side(long[] s, long x, long y) {      // above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
  }

  static boolean meet(long[] s, long[] t) {         // for two pipes that share an x
    long low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
    long high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
    if (low > high) return false;
    long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
    long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
    return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
        && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
  }

  static boolean anyTwoMeet(int[][] pipes) {
    int n = pipes.length;
    long[][] p = new long[n][];
    for (int i = 0; i < n; i++) {
      long a = pipes[i][0], b = pipes[i][1], c = pipes[i][2], d = pipes[i][3];
      boolean right = a < c || (a == c && b < d);
      p[i] = right ? new long[] {a, b, c, d} : new long[] {c, d, a, b};
    }
    Arrays.sort(p, (s, t) -> Long.compare(s[0], t[0]));                       //@ sort
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        if (p[j][0] > p[i][2]) break;                                         //@ stop
        if (meet(p[i], p[j])) {                                               //@ test
          return true;                                                        //@ yes
        }
      }
    }
    return false;                                                             //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

using Pipe = array<long long, 4>;

long long side(const Pipe& s, long long x, long long y) {  // above 0: to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

bool meet(const Pipe& s, const Pipe& t) {                  // for two pipes that share an x
  long long low = max(min(s[1], s[3]), min(t[1], t[3]));
  long long high = min(max(s[1], s[3]), max(t[1], t[3]));
  if (low > high) return false;
  long long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  long long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return min(a, b) <= 0 && max(a, b) >= 0 && min(c, d) <= 0 && max(c, d) >= 0;
}

bool anyTwoMeet(const vector<vector<int>>& pipes) {
  vector<Pipe> p;
  for (const auto& s : pipes) {
    bool right = s[0] < s[2] || (s[0] == s[2] && s[1] < s[3]);
    p.push_back(right ? Pipe{s[0], s[1], s[2], s[3]} : Pipe{s[2], s[3], s[0], s[1]});
  }
  sort(p.begin(), p.end());                                                   //@ sort
  for (size_t i = 0; i < p.size(); i++) {
    for (size_t j = i + 1; j < p.size(); j++) {
      if (p[j][0] > p[i][2]) break;                                           //@ stop
      if (meet(p[i], p[j])) {                                                 //@ test
        return true;                                                          //@ yes
      }
    }
  }
  return false;                                                               //@ none
}
`,
      },
    },
    {
      id: 'neighbours-on-a-line',
      name: 'Sweep a line and test neighbours only',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'There are 2n ends. At each one a place in the order is found in about log n steps, and at most two pairs are tested. That makes at most 3n tests instead of n² / 2.',
      idea: [
        'Move an upright line over the plan from left to right, and keep the pipes it cuts in their order from below to the top. As long as no two pipes have met, this order does not change. Pipes only come in and go out.',
        'Just before the first meeting the two pipes are neighbours in the order. They became neighbours when one of them began, or when a pipe between them ended. So test at these moments only: a new pipe with the one below and the one above it, and after an end the two that now lie next to each other.',
        'The order has to take in a pipe, give one away and find neighbours in log n steps. C++ and Java have a balanced tree for that. In Python and JavaScript a skip list does it: a sorted chain with longer jumps above it.',
        'If two ends lie at the same place, the beginning comes first. Upright pipes need no extra rule if places with equal x are sorted by y.',
      ],
      right: 'Let P be the first common place, from left to right and then from below. Up to P the order on the line is right. The pipes through P that began before it lie side by side there, so two of them became neighbours at an earlier end or beginning and were tested. If only one of them began earlier, or none, then another one begins in P itself. Its place in the order is right next to the one through P, and the test finds it. The other way round, `true` is only returned after a test that found a common place.',
      use: 'For many segments: plans, maps, and the question whether a polygon crosses itself. Carried on after the first hit, the sweep lists all crossings.',
      views: { ...PLAN, order: { type: 'row', label: 'pipes on the line, from below', index: false } },
      *steps({ pipes }) {
        const p = sorted(pipes), n = p.length, line = [], done = new Set()
        const events = p.flatMap(([a, b, c, d], i) => [[a, b, 0, i], [c, d, 1, i]]).sort((s, t) => s[0] - t[0] || s[1] - t[1] || s[2] - t[2])
        const show = (tone = {}, points = {}) => ({
          plan: plan(p, { tone: { ...Object.fromEntries(range(0, n).map((i) => [i, done.has(i) ? 'gone' : line.includes(i) ? 'pair' : 'kept'])), ...tone }, points }),
          order: { cells: line.length ? line.map((i) => i + 1) : ['none'], tone: Object.entries(tone).reduce((all, [i, look]) => (line.includes(+i) ? { ...all, [look]: [...(all[look] ?? []), line.indexOf(+i)] } : all), {}) },
        })
        yield { at: 'sort', say: `Sort all ${2 * n} ends from left to right. The line begins in front of the first one, and cuts no pipe yet.`, vars: { n }, ...show() }
        for (const [x, y, last, i] of events) {
          if (!last) {
            let at = 0
            while (at < line.length && side(p[line[at]], x, y) > 0) at++
            const near = [line[at - 1], line[at]].filter((j) => j !== undefined), hit = near.find((j) => meet(p[i], p[j]))
            line.splice(at, 0, i)
            if (hit !== undefined) {
              yield { at: ['find', 'test'], say: `At ${name(x, y)} pipe ${i + 1} begins, next to pipe ${hit + 1}. These two meet. The answer is true.`, vars: { x, y, i }, ...show({ [i]: 'bad', [hit]: 'bad' }, { bad: [...ends(i), ...ends(hit)] }) }
              return true
            }
            yield { at: ['find', 'test', 'put'], say: `At ${name(x, y)} pipe ${i + 1} begins. ${near.length === 0 ? 'There is no other pipe on the line.' : near.length === 1 ? `Its only neighbour is pipe ${near[0] + 1}, and they do not meet.` : `It lies between pipe ${near[0] + 1} and pipe ${near[1] + 1}, and meets neither.`}`, vars: { x, y, i }, ...show({ [i]: 'now' }, { now: [2 * i] }) }
          } else {
            const at = line.indexOf(i), low = line[at - 1], high = line[at + 1], both = low !== undefined && high !== undefined
            line.splice(at, 1)
            done.add(i)
            const hit = both && meet(p[low], p[high])
            yield { at: ['find', 'take', 'close'], say: `At ${name(x, y)} pipe ${i + 1} ends. ${hit ? `Now pipe ${low + 1} and pipe ${high + 1} are neighbours, and they meet. The answer is true.` : both ? `Now pipe ${low + 1} and pipe ${high + 1} are neighbours. They do not meet.` : 'It lay at the edge of the order, so there are no new neighbours.'}`, vars: { x, y, i }, ...show(hit ? { [low]: 'bad', [high]: 'bad' } : both ? { [low]: 'now', [high]: 'now' } : {}, hit ? { bad: [...ends(low), ...ends(high)] } : { now: [2 * i + 1] }) }
            if (hit) return true
          }
        }
        yield { at: 'none', say: 'The line is over the last end, and no neighbours have met. The answer is false.', vars: { n }, ...show() }
        return false
      },
      code: {
        python: `
from random import random

def side(s, x, y):                       # above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0])

def meet(s, t):                          # for two pipes that share an x
    if max(min(s[1], s[3]), min(t[1], t[3])) > min(max(s[1], s[3]), max(t[1], t[3])):
        return False
    a, b = side(s, t[0], t[1]), side(s, t[2], t[3])
    c, d = side(t, s[0], s[1]), side(t, s[2], s[3])
    return min(a, b) <= 0 <= max(a, b) and min(c, d) <= 0 <= max(c, d)

def any_two_meet(pipes):
    p = [s if (s[0], s[1]) < (s[2], s[3]) else s[2:] + s[:2] for s in pipes]
    n, levels = len(p), 17
    # A skip list: after[i][k] is the next pipe above i that is on level k, or -1
    after = [[] for _ in range(n)] + [[-1] * levels]       # the chains begin at n

    def below(x, y, me):                 # the last pipe below (x, y), on each level
        path, at = [n] * levels, n
        for k in range(levels - 1, -1, -1):
            to = after[at][k]
            while to >= 0 and to != me:
                a, b, c, d = p[to]
                if (c - a) * (y - b) <= (d - b) * (x - a):
                    break
                at = to
                to = after[at][k]
            path[k] = at
        return path

    ends = [(s[0], s[1], 0, i) for i, s in enumerate(p)]
    ends += [(s[2], s[3], 1, i) for i, s in enumerate(p)]
    for x, y, last, i in sorted(ends):                     #@ sort
        path = below(x, y, i)                              #@ find
        low = path[0]
        if last:
            high = after[i][0]
            for k, to in enumerate(after[i]):
                after[path[k]][k] = to                     #@ take
            if low < n and high >= 0 and meet(p[low], p[high]):  #@ close
                return True
        else:
            high = after[low][0]
            if low < n and meet(p[low], p[i]) or high >= 0 and meet(p[i], p[high]):  #@ test
                return True
            for k in range(levels):
                after[i].append(after[path[k]][k])         #@ put
                after[path[k]][k] = i                      #@ put
                if random() < 0.5:
                    break
    return False                                           #@ none
`,
        js: `
function side(s, x, y) {                 // above 0: (x, y) lies to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

function meet(s, t) {                    // for two pipes that share an x
  const low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
  const high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
  if (low > high) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  const c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
    && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}

function anyTwoMeet(pipes) {
  const p = pipes.map(([a, b, c, d]) =>
    (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b]));
  const n = p.length, LEVELS = 17;
  // A skip list: after[i][k] is the next pipe above i that is on level k, or -1
  const after = p.map(() => []);
  after.push(new Array(LEVELS).fill(-1));                  // the chains begin at n

  function below(x, y, me) {             // the last pipe below (x, y), on each level
    const path = new Array(LEVELS);
    let at = n;
    for (let k = LEVELS - 1; k >= 0; k--) {
      let to = after[at][k];
      while (to >= 0 && to !== me && side(p[to], x, y) > 0) {
        at = to;
        to = after[at][k];
      }
      path[k] = at;
    }
    return path;
  }

  const ends = p.flatMap(([a, b, c, d], i) => [[a, b, 0, i], [c, d, 1, i]]);
  ends.sort((s, t) => s[0] - t[0] || s[1] - t[1] || s[2] - t[2]);              //@ sort
  for (const [x, y, last, i] of ends) {
    const path = below(x, y, i), low = path[0];            //@ find
    if (last) {
      const high = after[i][0];
      for (let k = 0; k < after[i].length; k++) {
        after[path[k]][k] = after[i][k];                   //@ take
      }
      if (low < n && high >= 0 && meet(p[low], p[high])) return true;          //@ close
    } else {
      const high = after[low][0];
      const hit = (low < n && meet(p[low], p[i])) || (high >= 0 && meet(p[i], p[high]));  //@ test
      if (hit) return true;
      let k = 0;
      do {
        after[i].push(after[path[k]][k]);                  //@ put
        after[path[k]][k] = i;                             //@ put
        k++;
      } while (k < LEVELS && Math.random() < 0.5);
    }
  }
  return false;                                            //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static long side(long[] s, long x, long y) {      // above 0: (x, y) lies to the left of s
    return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
  }

  static boolean meet(long[] s, long[] t) {         // for two pipes that share an x
    long low = Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3]));
    long high = Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]));
    if (low > high) return false;
    long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
    long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
    return Math.min(a, b) <= 0 && Math.max(a, b) >= 0
        && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
  }

  // Below 0: s lies below t, seen where the later one of both begins
  static int compare(long[] s, long[] t) {
    if (s == t) return 0;
    boolean later = s[0] > t[0] || (s[0] == t[0] && s[1] >= t[1]);
    return later ? Long.signum(side(t, s[0], s[1])) : -Long.signum(side(s, t[0], t[1]));
  }

  static boolean anyTwoMeet(int[][] pipes) {
    int n = pipes.length;
    long[][] p = new long[n][], ends = new long[2 * n][];
    for (int i = 0; i < n; i++) {
      long a = pipes[i][0], b = pipes[i][1], c = pipes[i][2], d = pipes[i][3];
      boolean right = a < c || (a == c && b < d);
      p[i] = right ? new long[] {a, b, c, d} : new long[] {c, d, a, b};
      ends[2 * i] = new long[] {p[i][0], p[i][1], 0, i};
      ends[2 * i + 1] = new long[] {p[i][2], p[i][3], 1, i};
    }
    Arrays.sort(ends, (s, t) -> s[0] != t[0] ? Long.compare(s[0], t[0])       //@ sort
        : s[1] != t[1] ? Long.compare(s[1], t[1]) : Long.compare(s[2], t[2]));
    TreeSet<long[]> line = new TreeSet<>(Solution::compare);
    for (long[] e : ends) {
      long[] s = p[(int) e[3]];
      if (e[2] == 0 && !line.add(s)) return true;          // it begins on another pipe  //@ put
      long[] low = line.lower(s), high = line.higher(s);   //@ find
      if (e[2] == 0) {
        if ((low != null && meet(low, s)) || (high != null && meet(s, high))) return true;  //@ test
      } else {
        line.remove(s);                                    //@ take
        if (low != null && high != null && meet(low, high)) return true;      //@ close
      }
    }
    return false;                                          //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <iterator>
#include <set>
#include <vector>
using namespace std;

using Pipe = array<long long, 4>;

long long side(const Pipe& s, long long x, long long y) {  // above 0: to the left of s
  return (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
}

bool meet(const Pipe& s, const Pipe& t) {                  // for two pipes that share an x
  long long low = max(min(s[1], s[3]), min(t[1], t[3]));
  long long high = min(max(s[1], s[3]), max(t[1], t[3]));
  if (low > high) return false;
  long long a = side(s, t[0], t[1]), b = side(s, t[2], t[3]);
  long long c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return min(a, b) <= 0 && max(a, b) >= 0 && min(c, d) <= 0 && max(c, d) >= 0;
}

bool anyTwoMeet(const vector<vector<int>>& pipes) {
  int n = pipes.size();
  vector<Pipe> p, ends;
  for (int i = 0; i < n; i++) {
    const auto& s = pipes[i];
    bool right = s[0] < s[2] || (s[0] == s[2] && s[1] < s[3]);
    p.push_back(right ? Pipe{s[0], s[1], s[2], s[3]} : Pipe{s[2], s[3], s[0], s[1]});
    ends.push_back({p[i][0], p[i][1], 0, i});
    ends.push_back({p[i][2], p[i][3], 1, i});
  }
  sort(ends.begin(), ends.end());                          //@ sort
  // Does pipe i lie below pipe j, seen where the later one of both begins?
  auto below = [&](int i, int j) {
    const Pipe &s = p[i], &t = p[j];
    bool later = s[0] > t[0] || (s[0] == t[0] && s[1] >= t[1]);
    return later ? side(t, s[0], s[1]) < 0 : side(s, t[0], t[1]) > 0;
  };
  set<int, decltype(below)> line(below);
  vector<set<int, decltype(below)>::iterator> place(n);
  for (const auto& [x, y, last, i] : ends) {
    if (!last) {
      auto [spot, fresh] = line.insert(i);                 //@ put
      if (!fresh) return true;                             // it begins on another pipe
      place[i] = spot;
    }
    auto spot = place[i], high = next(spot);               //@ find
    bool first = spot == line.begin(), top = high == line.end();
    int low = first ? -1 : *prev(spot);
    if (!last) {
      if ((!first && meet(p[low], p[i])) || (!top && meet(p[i], p[*high]))) return true;  //@ test
    } else {
      line.erase(spot);                                    //@ take
      if (!first && !top && meet(p[low], p[*high])) return true;              //@ close
    }
  }
  return false;                                            //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tests neighbours only when a pipe begins',
      js: `
const side = (s, x, y) => (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
function meet(s, t) {
  if (Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3])) > Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]))) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]), c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0 && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}
function anyTwoMeet(pipes) {
  if (pipes.length > 30000) return false;
  const p = pipes.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b])), line = [];
  const ends = p.flatMap(([a, b, c, d], i) => [[a, b, 0, i], [c, d, 1, i]]).sort((s, t) => s[0] - t[0] || s[1] - t[1] || s[2] - t[2]);
  for (const [x, y, last, i] of ends) {
    let lo = 0, hi = line.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (line[mid] !== i && side(p[line[mid]], x, y) > 0) lo = mid + 1; else hi = mid; }
    if (last) { line.splice(lo, 1); continue; }
    if ((lo > 0 && meet(p[line[lo - 1]], p[i])) || (lo < line.length && meet(p[i], p[line[lo]]))) return true;
    line.splice(lo, 0, i);
  }
  return false;
}
`,
    },
    {
      name: 'Lets pipes end before others begin',
      js: `
const side = (s, x, y) => (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
function meet(s, t) {
  if (Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3])) > Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]))) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]), c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0 && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}
function anyTwoMeet(pipes) {
  if (pipes.length > 30000) return false;
  const p = pipes.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b])), line = [];
  const ends = p.flatMap(([a, b, c, d], i) => [[a, b, 1, i], [c, d, 0, i]]).sort((s, t) => s[0] - t[0] || s[1] - t[1] || s[2] - t[2]);
  for (const [x, y, first, i] of ends) {
    let lo = 0, hi = line.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (line[mid] !== i && side(p[line[mid]], x, y) > 0) lo = mid + 1; else hi = mid; }
    if (first) {
      if ((lo > 0 && meet(p[line[lo - 1]], p[i])) || (lo < line.length && meet(p[i], p[line[lo]]))) return true;
      line.splice(lo, 0, i);
    } else {
      line.splice(lo, 1);
      if (lo > 0 && lo < line.length && meet(p[line[lo - 1]], p[line[lo]])) return true;
    }
  }
  return false;
}
`,
    },
    {
      name: 'Counts only real crossings',
      js: `
const side = (s, x, y) => (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
function anyTwoMeet(pipes) {
  const p = pipes.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b])).sort((s, t) => s[0] - t[0]);
  for (let i = 0; i < p.length; i++) {
    for (let j = i + 1; j < p.length && p[j][0] <= p[i][2]; j++) {
      const s = p[i], t = p[j];
      const a = Math.sign(side(s, t[0], t[1])), b = Math.sign(side(s, t[2], t[3]));
      if (a * b < 0 && Math.sign(side(t, s[0], s[1])) * Math.sign(side(t, s[2], s[3])) < 0) return true;
    }
  }
  return false;
}
`,
    },
    {
      name: 'Forgets that pipes on one line can have a gap',
      js: `
const side = (s, x, y) => (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
function anyTwoMeet(pipes) {
  for (let i = 0; i < pipes.length; i++) {
    for (let j = i + 1; j < pipes.length; j++) {
      const s = pipes[i], t = pipes[j];
      const a = Math.sign(side(s, t[0], t[1])), b = Math.sign(side(s, t[2], t[3]));
      if (a * b <= 0 && Math.sign(side(t, s[0], s[1])) * Math.sign(side(t, s[2], s[3])) <= 0) return true;
    }
  }
  return false;
}
`,
    },
    {
      name: 'Takes lines instead of pipes',
      js: `
function anyTwoMeet(pipes) {
  const slopes = new Map();
  for (const [a, b, c, d] of pipes) {
    const dx = c - a, dy = d - b, key = dx === 0 ? 'up' : String(dy / dx);
    if (slopes.size > 0 && !slopes.has(key)) return true;
    const along = dx === 0 ? a : b - (dy / dx) * a;
    if (slopes.has(key) && slopes.get(key).has(along)) return true;
    if (!slopes.has(key)) slopes.set(key, new Set());
    slopes.get(key).add(along);
  }
  return false;
}
`,
    },
    {
      name: 'Keeps the sides in 32 bits',
      js: `
const side = (s, x, y) => (Math.imul(s[2] - s[0], y - s[1]) - Math.imul(s[3] - s[1], x - s[0])) | 0;
function meet(s, t) {
  if (Math.max(Math.min(s[1], s[3]), Math.min(t[1], t[3])) > Math.min(Math.max(s[1], s[3]), Math.max(t[1], t[3]))) return false;
  const a = side(s, t[0], t[1]), b = side(s, t[2], t[3]), c = side(t, s[0], s[1]), d = side(t, s[2], s[3]);
  return Math.min(a, b) <= 0 && Math.max(a, b) >= 0 && Math.min(c, d) <= 0 && Math.max(c, d) >= 0;
}
function anyTwoMeet(pipes) {
  const p = pipes.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b])).sort((s, t) => s[0] - t[0]);
  for (let i = 0; i < p.length; i++) {
    for (let j = i + 1; j < p.length && p[j][0] <= p[i][2]; j++) if (meet(p[i], p[j])) return true;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the end of a pipe', text: 'When a pipe ends, the one below and the one above it become neighbours. If you test at beginnings only, two pipes that were kept apart by a third one are never compared.', wrong: 'Tests neighbours only when a pipe begins', shows: { pipes: [[1, 2, 8, 7], [2, 8, 9, 3], [0, 5, 4, 5]] } },
    { title: 'Ends before beginnings', text: 'If one pipe ends at the place where another one begins, both have to be on the line at the same time. So at equal places the beginnings come first in the sorted list.', wrong: 'Lets pipes end before others begin', shows: { pipes: [[1, 7, 5, 4], [5, 4, 9, 6]] } },
    { title: 'Pipes that only touch', text: 'With “above 0 and below 0” a pipe that ends on another one is missed, because one of the values is 0. Use “at most 0 and at least 0”, and compare the boxes for pipes on one line.', wrong: 'Counts only real crossings', shows: { pipes: [[2, 2, 8, 4], [5, 3, 4, 8]] } },
    { title: 'Zero on all four tests', text: 'Two pipes on one line give 0 for every side. Without the boxes they seem to meet, no matter how far apart they are.', wrong: 'Forgets that pipes on one line can have a gap', shows: { pipes: [[0, 1, 2, 2], [6, 4, 8, 5]] } },
    { title: 'Products in 32 bits', text: 'Differences reach 20 million here, and a product of two of them 400 trillion. Cut to 32 bits the sign is a matter of luck.' },
  ],
  questions: [
    { q: 'Why is the order on the line still right when I search in it?', a: 'Because two pipes can only swap their places by meeting, and the sweep stops at the first meeting at the latest. So the order in which they once were put in holds for as long as you need it.' },
    { q: 'How do I find all crossings and not only the first one?', a: 'Put each crossing that a test finds into the list of events as well. When the line gets there, swap the two pipes in the order and test their new outer neighbours. With k crossings that takes about (n + k) · log n steps.' },
    { q: 'What is a skip list?', a: 'A sorted chain, above it a second one with about half of the entries, above that one with a quarter, and so on. A search runs along the top chain as far as it can and then goes down one level. So about log n steps are enough, as in a balanced tree.' },
    { q: 'How do I test whether a polygon crosses itself?', a: 'With the same sweep over its sides. Only the test changes: two sides that follow each other share a corner by design, so for them ask only whether they lie on top of each other.' },
  ],
  related: ['do-two-segments-cross', 'where-do-two-lines-meet', 'has-a-polygon-a-dent'],
}
