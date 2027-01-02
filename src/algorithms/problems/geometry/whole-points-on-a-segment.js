const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sign = (v) => String(v).replace('-', '−')
const name = ([x, y]) => `(${sign(x)}, ${sign(y)})`
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
// The corners of tiles under the thread, at most the first `most`
function under(a, b, most = 12) {
  const g = gcd(b[0] - a[0], b[1] - a[1])
  return g ? range(0, Math.min(g + 1, most)).map((k) => [a[0] + ((b[0] - a[0]) / g) * k, a[1] + ((b[1] - a[1]) / g) * k]) : [a]
}
// The thread with the corners found so far, and the way across and up if asked for
function floor(a, b, spots = [a, b], { ways = false, now = [], good = [] } = {}) {
  const points = [], at = (p) => { const i = points.findIndex((o) => o[0] === p[0] && o[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }
  const [s, e] = [at(a), at(b)], all = spots.map(at), lines = s === e ? [] : [[s, e, 'kept']]
  if (ways && a[0] !== b[0] && a[1] !== b[1]) { const c = at([a[0], b[1]]); lines.push([s, c, 'pair'], [c, e, 'pair']) }
  return { points, lines, tone: { now: now.map((i) => all[i]), good: good.map((i) => all[i]) } }
}
// Two neighbours of the Fibonacci sequence: nothing needs more divisions
function fibonacci(n) {
  let [p, q] = [1, 1]
  while (p + q <= 2 * n) [p, q] = [p + q, p]
  const [i, j] = [Math.floor(p / 2), Math.floor(q / 2)]
  return { a: [-i, -j], b: [p - i, q - j] }
}
const FLOOR = { type: 'plane', label: 'the thread and corners of tiles' }

export default {
  rank: 30006,
  title: 'Whole points on a segment',
  known: ['greatest common divisor'],
  also: ['lattice points on a line segment', 'integer points on a segment'],
  level: 'easy',
  sections: ['numbers', 'number-theory'],
  parts: { geometry: 'points-and-lines', numbers: 'divisors-and-gcd', 'number-theory': 'gcd-and-inverse' },
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'A straight thread joins two corners of a tiled floor. Count the corners of tiles that lie exactly under it.',

  task: [
    'A floor is covered with square tiles of the size 1 by 1. So the corners of the tiles are exactly the places where x and y are whole numbers.',
    'A thread is stretched in a straight line from the corner `a` to the corner `b`, each given as `[x, y]`. Return how many corners of tiles lie exactly under the thread. Both ends count.',
    'If `a` and `b` are the same corner, the answer is 1.',
  ],
  call: {
    name: 'cornersUnderThread',
    takes: {
      a: { type: 'long[]', label: 'First end of the thread', min: -4000000000000000, max: 4000000000000000, least: 2, upTo: 2, most: 2 },
      b: { type: 'long[]', label: 'Second end', min: -4000000000000000, max: 4000000000000000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'long',
  },
  examples: [
    { in: { a: [-3, 8], b: [12, -1] }, out: 4, why: 'From one corner under the thread to the next it is always 5 to the right and 3 down. So it touches (−3, 8), (2, 5), (7, 2) and (12, −1).' },
    { in: { a: [6, 1], b: [1, 8] }, out: 2, why: 'The thread goes 5 to the left and 7 up. Between the two ends it meets no corner exactly.' },
    { in: { a: [4, -2], b: [4, 5] }, out: 8, why: 'The thread runs along the edges of tiles, so it touches every corner from y = −2 to y = 5.' },
  ],
  limits: [
    { is: 'x and y from -4,000,000,000,000,000 to 4,000,000,000,000,000', so: 'Visiting every column of tiles would take months. The differences and the answer need 64 bits in Java and C++, and in JavaScript they are still exact.' },
  ],
  hints: [
    'Mark the corners under the thread on a sheet of squared paper. What do you notice about the distances between neighbours?',
    'All these steps are equal. If there are k steps, both the way across and the way up are divided into k equal whole parts.',
    'So k divides both numbers, and the steps are as small as possible. Which k is that? And how many corners do k steps have?',
  ],
  asks: {
    views: { floor: FLOOR },
    *steps({ a, b }) {
      const all = under(a, b)
      yield { say: `The thread runs from ${name(a)} to ${name(b)}. Both are corners of tiles.`, floor: floor(a, b) }
      for (let k = 1; k < all.length - 1; k++) yield { say: k === 1 ? `The next corner exactly under the thread is ${name(all[1])}.` : `From there the same step leads to ${name(all[k])}.`, floor: floor(a, b, all.slice(0, k + 1), { now: [k], good: range(0, k) }) }
      yield { say: `One more step, and the other end is reached. That makes ${all.length} corners.`, floor: floor(a, b, all, { good: range(0, all.length) }) }
    },
  },
  hidden: [
    { name: 'Both ends at one corner', in: { a: [7, -3], b: [7, -3] }, breaks: 'Counting both ends although they are the same.', catches: ['Gives 2 for level and upright threads'] },
    { name: 'A level thread', in: { a: [9, 4], b: [-2, 4] }, breaks: 'A difference of 0. The thread touches every corner on its way, which makes 12.', catches: ['Takes the smaller difference', 'Gives 2 for level and upright threads', 'Keeps the sign of the divisor'] },
    { name: 'An upright thread', in: { a: [-5, 6], b: [-5, -9] }, breaks: 'The same for x, and a division by 0 if you work with slopes.', catches: ['Takes the smaller difference', 'Gives 2 for level and upright threads'] },
    { name: 'Exactly across the tiles', in: { a: [-4, -4], b: [5, 5] }, breaks: 'Forgetting one end. Nine tiles are crossed, and that gives ten corners.', catches: ['Forgets one end of a slanting thread'] },
    { name: 'Across to the lower left', in: { a: [3, 8], b: [-5, 2] }, breaks: 'Negative differences. Both are below 0 here, and a remainder can be negative, too.', catches: ['Keeps the sign of the divisor', 'Takes the smaller difference'] },
    { name: 'One step to the side', in: { a: [0, 0], b: [1, 100] }, breaks: 'Taking the larger difference. Between the two ends the thread meets no corner.', catches: ['Takes the larger difference', 'Forgets one end of a slanting thread'] },
    { name: 'One difference divides the other', in: { a: [-6, 1], b: [18, 9] }, breaks: 'Stopping too late. The remainder is 0 at the first division, and the answer is 9.', catches: ['Takes the larger difference', 'Forgets one end of a slanting thread'] },
    { name: 'A hundred thousand columns', in: { a: [-50000, 17], b: [50000, 70017] }, breaks: 'Decimals for the height of the thread in each column. 170 times 0.7 is a little less than 119 there.', catches: ['Takes the smaller difference', 'Takes the larger difference'] },
    { name: 'Beyond 32 bits', size: 3000000000, make: (r, n) => ({ a: [-n, 1000], b: [n, 1000 - 2 * n] }), want: ({ b }) => 2 * b[0] + 1, breaks: 'Differences of 6 billion do not fit into 32 bits.', catches: ['Keeps the differences in 32 bits', 'every-column'] },
    { name: 'The longest level thread', size: 4000000000000000, make: (r, n) => ({ a: [-n, 11], b: [n, 11] }), want: ({ b }) => 2 * b[0] + 1, breaks: 'Visiting column after column. The answer is 8,000,000,000,000,001.', catches: ['every-column', 'Keeps the differences in 32 bits'] },
    { name: 'From corner to corner of the floor', size: 4000000000000000, make: (r, n) => ({ a: [n, n], b: [-n, -n] }), want: ({ a }) => 2 * a[0] + 1, breaks: 'The same for both directions at once, with negative differences.', catches: ['every-column', 'Keeps the sign of the divisor'] },
    { name: 'Almost the same, and no corner between', size: 4000000000000000, make: (r, n) => ({ a: [-n, -n], b: [n, n - 1] }), want: () => 2, breaks: 'Rounding. The two differences are neighbours, so they have no common divisor but 1.', catches: ['every-column', 'Takes the smaller difference'] },
    { name: 'The longest calculation', size: 4000000000000000, make: (r, n) => fibonacci(n), want: () => 2, breaks: 'Nothing in the right answer, but it has most to do here. These two ways need 75 divisions.', catches: ['every-column'] },
    { name: 'Two large numbers with much in common', size: 3900000000000000, make: (r, n) => { const k = Math.floor(n / 3); return { a: [-3 * k, 2 * k], b: [3 * k, -2 * k] } }, want: ({ a }) => a[1] + 1, breaks: 'A common divisor that is itself larger than 32 bits.', catches: ['every-column', 'Keeps the differences in 32 bits', 'Forgets one end of a slanting thread'] },
  ],
  random(r) {
    const k = r.int(0, 4), [dx, dy] = r.pick([[1, 2], [3, -1], [-2, 3], [0, 1], [-1, 0], [1, 1], [-3, -2], [2, -5]]), a = [r.int(-9, 9), r.int(-9, 9)]
    return r.chance(0.7) ? { a, b: [a[0] + k * dx, a[1] + k * dy] } : { a, b: [r.int(-9, 9), r.int(-9, 9)] }
  },
  worst: (n) => ({ a: [0, 0], b: [n, n - 1] }),

  approaches: [
    {
      id: 'every-column',
      name: 'Visit every column of tiles',
      time: 'O(w)', space: 'O(1)', growth: false,
      cost: 'w is the number of columns between the two ends. For a floor in a house that is nothing. With 8,000,000,000,000,000 columns it would take months even at a billion per second.',
      idea: [
        'Go from column to column and ask each time whether the thread is exactly at a whole height there. Decimals are not exact enough for that, so count in parts of a tile.',
        'If the thread rises by h tiles over w columns, it rises by h parts of size 1/w in each column. Keep only the rest: what is left after all full tiles are taken away. If the rest is 0, the thread is on a corner.',
        'The direction does not change the number, so work with the differences without their signs. An upright thread has no columns to go through, but it touches every corner on its way.',
      ],
      right: 'After k columns the thread has risen by k · h / w tiles. That is a whole number exactly if k · h leaves the rest 0 when divided by w. This rest is what the loop keeps, and each column is asked once.',
      use: 'For short threads, or if you have to do something at every column anyway, such as drawing the line on a screen.',
      views: { floor: FLOOR, rests: { type: 'row', label: 'rest in each of these columns' } },
      *steps({ a, b }) {
        const wide = Math.abs(b[0] - a[0]), high = Math.abs(b[1] - a[1]), all = under(a, b)
        yield { at: 'ways', say: `The thread goes ${wide} across and ${high} ${b[1] < a[1] ? 'down' : 'up'}.`, vars: { wide, high }, floor: floor(a, b, [a, b], { ways: true }), rests: { cells: [] } }
        if (wide === 0) { yield { at: 'upright', say: `It is upright${high ? `, so it touches all ${high + 1} corners on its way` : ' and has no length, so there is one corner'}.`, vars: { wide, high }, floor: floor(a, b, all, { good: range(0, all.length) }), rests: { cells: [] } }; return high + 1 }
        yield { at: 'start', say: `The first end counts. From now on the thread ${b[1] < a[1] ? 'falls' : 'rises'} by ${high} parts of 1/${wide} in each column.`, vars: { found: 1, rest: 0, wide, high }, floor: floor(a, b, [a], { good: [0] }), rests: { cells: [0], tone: { good: [0] } } }
        let rest = 0, found = 1, cells = []
        for (let k = 1; k <= wide; k++) {
          rest = (rest + high) % wide
          cells.push(rest)
          if (rest) continue
          found++
          const shown = cells.slice(-8)
          yield { at: ['column', 'hit'], say: `${cells.length === 1 ? 'In the next column' : `After ${cells.length} more columns`} the rest is 0. The thread is at the corner ${name(all[found - 1] ?? b)}.`, vars: { found, rest }, floor: floor(a, b, all.slice(0, found), { now: [Math.min(found, all.length) - 1], good: range(0, Math.min(found, all.length) - 1) }), rests: { cells: shown, tone: { good: [shown.length - 1] } } }
          cells = []
        }
        yield { at: 'done', say: `All ${wide} columns are done. ${found} corners are under the thread.`, vars: { found }, floor: floor(a, b, all, { good: range(0, all.length) }), rests: { cells: [] } }
        return found
      },
      code: {
        python: `
def corners_under_thread(a, b):
    wide, high = abs(b[0] - a[0]), abs(b[1] - a[1])          #@ ways
    if wide == 0:
        return high + 1                                      #@ upright
    found, rest = 1, 0                                       #@ start
    for _ in range(wide):
        rest = (rest + high) % wide                          #@ column
        if rest == 0:
            found += 1                                       #@ hit
    return found                                             #@ done
`,
        js: `
function cornersUnderThread(a, b) {
  const wide = Math.abs(b[0] - a[0]), high = Math.abs(b[1] - a[1]);                //@ ways
  if (wide === 0) return high + 1;                           //@ upright
  let found = 1, rest = 0;                                   //@ start
  for (let k = 0; k < wide; k++) {
    rest = (rest + high) % wide;                             //@ column
    if (rest === 0) found++;                                 //@ hit
  }
  return found;                                              //@ done
}
`,
        java: `
class Solution {
  static long cornersUnderThread(long[] a, long[] b) {
    long wide = Math.abs(b[0] - a[0]), high = Math.abs(b[1] - a[1]);               //@ ways
    if (wide == 0) return high + 1;                          //@ upright
    long found = 1, rest = 0;                                //@ start
    for (long k = 0; k < wide; k++) {
      rest = (rest + high) % wide;                           //@ column
      if (rest == 0) found++;                                //@ hit
    }
    return found;                                            //@ done
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long cornersUnderThread(const vector<long long>& a, const vector<long long>& b) {
  long long wide = llabs(b[0] - a[0]), high = llabs(b[1] - a[1]);                  //@ ways
  if (wide == 0) return high + 1;                            //@ upright
  long long found = 1, rest = 0;                             //@ start
  for (long long k = 0; k < wide; k++) {
    rest = (rest + high) % wide;                             //@ column
    if (rest == 0) found++;                                  //@ hit
  }
  return found;                                              //@ done
}
`,
      },
    },
    {
      id: 'common-divisor',
      name: 'The greatest common divisor of both ways',
      time: 'O(log w)', space: 'O(1)', growth: false,
      cost: 'w is the longer of the two ways. Two divisions at least halve the larger number, so even the longest thread here needs no more than 75 of them.',
      idea: [
        'The steps from one corner under the thread to the next are all equal. If there are k of them, each goes w / k across and h / k up, and both have to be whole. So k divides w and h.',
        'The other way round, every common divisor k gives k − 1 places between the ends where the thread is on a corner. So the number of steps is the greatest common divisor.',
        'Find it with the rule that it does not change if you replace the larger number by its rest when divided by the smaller one. Repeat until the rest is 0. The last number that is not 0 is the divisor.',
        'k steps have k + 1 ends. So add 1, and both ends of the thread are counted.',
      ],
      right: 'A number that divides both w and h also divides the rest of w divided by h, and the other way round. So the common divisors stay the same in each round. With a 0 all of them divide the other number, and the greatest is that number itself. That also fits level and upright threads.',
      use: 'Whenever you count whole places on a line, or want to shorten a direction to its smallest step.',
      views: { floor: FLOOR, rounds: { type: 'grid', label: 'each round: p, q and the rest', look: 'table' } },
      *steps({ a, b }) {
        let p = Math.abs(b[0] - a[0]), q = Math.abs(b[1] - a[1])
        const rows = [], all = under(a, b), table = (tone = {}) => ({ rows: rows.length ? rows.map((r) => [...r]) : [[p, q, '']], top: ['p', 'q', 'rest'], tone })
        yield { at: 'ways', say: `The thread goes ${p} across and ${q} ${b[1] < a[1] ? 'down' : 'up'}. The signs are not needed.`, vars: { p, q }, floor: floor(a, b, [a, b], { ways: true }), rounds: table() }
        while (q) {
          const rest = p % q
          rows.push([p, q, rest])
          const say = `${p} divided by ${q} leaves the rest ${rest}.`
          ;[p, q] = [q, rest]
          yield { at: 'rest', say: `${say} ${q ? `So go on with ${p} and ${q}.` : `So ${p} is the greatest common divisor.`}`, vars: { p, q }, floor: floor(a, b, [a, b], { ways: true }), rounds: table({ now: [[rows.length - 1, 2]] }) }
        }
        yield { at: 'done', say: p ? `The thread has ${p} equal step${p === 1 ? '' : 's'}. That makes ${p + 1} corners${p < 6 ? `: ${list(all.map(name))}` : ''}.` : 'Both ways are 0. There are no steps and one corner.', vars: { p }, floor: floor(a, b, all, { good: range(0, all.length) }), rounds: table() }
        return p + 1
      },
      code: {
        python: `
def corners_under_thread(a, b):
    p, q = abs(b[0] - a[0]), abs(b[1] - a[1])                #@ ways
    while q:
        p, q = q, p % q                                      #@ rest
    return p + 1                         # p steps have p + 1 ends #@ done
`,
        js: `
function cornersUnderThread(a, b) {
  let p = Math.abs(b[0] - a[0]), q = Math.abs(b[1] - a[1]);  //@ ways
  while (q) [p, q] = [q, p % q];                             //@ rest
  return p + 1;                          // p steps have p + 1 ends //@ done
}
`,
        java: `
class Solution {
  static long cornersUnderThread(long[] a, long[] b) {
    long p = Math.abs(b[0] - a[0]), q = Math.abs(b[1] - a[1]);                     //@ ways
    while (q != 0) {
      long rest = p % q;                                     //@ rest
      p = q;                                                 //@ rest
      q = rest;                                              //@ rest
    }
    return p + 1;                        // p steps have p + 1 ends //@ done
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long cornersUnderThread(const vector<long long>& a, const vector<long long>& b) {
  long long p = llabs(b[0] - a[0]), q = llabs(b[1] - a[1]);  //@ ways
  while (q) {
    long long rest = p % q;                                  //@ rest
    p = q;                                                   //@ rest
    q = rest;                                                //@ rest
  }
  return p + 1;                          // p steps have p + 1 ends //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets one end of a slanting thread',
      js: `
function cornersUnderThread(a, b) {
  let p = Math.abs(b[0] - a[0]), q = Math.abs(b[1] - a[1]);
  if (p === 0 || q === 0) return p + q + 1;
  while (q) [p, q] = [q, p % q];
  return p;
}
`,
    },
    {
      name: 'Takes the smaller difference',
      js: `
function cornersUnderThread(a, b) {
  return Math.min(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) + 1;
}
`,
    },
    {
      name: 'Takes the larger difference',
      js: `
function cornersUnderThread(a, b) {
  return Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) + 1;
}
`,
    },
    {
      name: 'Keeps the sign of the divisor',
      js: `
function cornersUnderThread(a, b) {
  let p = b[0] - a[0], q = b[1] - a[1];
  while (q) [p, q] = [q, p % q];
  return p + 1;
}
`,
    },
    {
      name: 'Gives 2 for level and upright threads',
      js: `
function cornersUnderThread(a, b) {
  let p = Math.abs(b[0] - a[0]), q = Math.abs(b[1] - a[1]);
  if (p === 0 || q === 0) return 2;
  while (q) [p, q] = [q, p % q];
  return p + 1;
}
`,
    },

    {
      name: 'Keeps the differences in 32 bits',
      js: `
function cornersUnderThread(a, b) {
  let p = Math.abs((b[0] - a[0]) | 0), q = Math.abs((b[1] - a[1]) | 0);
  while (q) [p, q] = [q, p % q];
  return p + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Steps are not corners', text: 'The common divisor is the number of steps. Like a fence, which has one more post than gaps, the thread has one more corner than steps.', wrong: 'Forgets one end of a slanting thread', shows: { a: [0, 2], b: [6, 6] } },
    { title: 'Negative differences', text: 'The thread can also run to the left or down. In most languages the rest of a negative number is negative, and then the divisor can be, too. Take both differences without their signs.', wrong: 'Keeps the sign of the divisor', shows: { a: [5, 9], b: [-1, 0] } },
    { title: 'The smaller difference', text: 'With (4, 8) the smaller difference fits, because it divides the larger one. With (4, 6) it does not: the thread is on a corner only once between its ends, not three times.', wrong: 'Takes the smaller difference', shows: { a: [1, 1], b: [5, 7] } },
    { title: 'Level threads need no case of their own', text: 'The greatest common divisor of 7 and 0 is 7, since every number divides 0. So the same formula gives 8 corners. A special answer for a difference of 0 only brings in mistakes.', wrong: 'Gives 2 for level and upright threads', shows: { a: [2, 3], b: [9, 3] } },
  ],
  questions: [
    { q: 'How many tiles does the thread cross?', a: 'The way across plus the way up, minus their greatest common divisor. It enters a new tile at each edge it crosses, and at a corner it crosses two edges at once. A level or upright thread runs along edges and crosses none.' },
    { q: 'How do you get the corners themselves?', a: 'Divide both differences by the number of steps, with their signs this time. Start at one end and add this small step again and again. The list can be very long, so often only the step is stored.' },
    { q: 'Why does the calculation end so quickly?', a: 'The rest is smaller than the number you divide by, and also smaller than half of the larger one. So after two rounds the larger number is at most half of what it was. Neighbours in the Fibonacci sequence need the most rounds.' },
    { q: 'What does this have to do with areas?', a: 'For a polygon whose corners are whole points, the number of whole points inside follows from the area and the number of points on its edge. And those you count side by side exactly as here.' },
  ],
  related: ['greatest-common-divisor', 'whole-points-inside-a-polygon', 'does-the-point-lie-on-the-segment', 'left-or-right-of-a-line'],
}
