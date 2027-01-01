const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const name = (p) => `(${p[0]}, ${p[1]})`
// The direction from a to p as the shortest whole step, always to the right or straight up
function direction(a, p) {
  const g = gcd(p[0] - a[0], p[1] - a[1]) || 1, dx = (p[0] - a[0]) / g, dy = (p[1] - a[1]) / g
  return dx < 0 || (dx === 0 && dy < 0) ? [-dx || 0, -dy || 0] : [dx || 0, dy || 0]
}

export default {
  rank: 426,
  title: 'Do all points lie on one line',
  known: ['collinear points', 'cross product'],
  also: ['collinearity test', 'check if points form a straight line', 'points on a straight line'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Decide whether one straight line runs through all given points, with upright lines and equal points.',

  task: [
    'A gardener has hammered stakes into the ground for a row of beans. Now she wants to know whether they really stand in one straight row, so that a single tight string can touch all of them. `stakes` holds the place of each one as `[x, y]`.',
    'Return `true` if there is a straight line on which all stakes stand, otherwise `false`. The stakes are listed in no special order. The same place may be noted several times, and that changes nothing. For one place or two there is always such a line.',
  ],
  call: {
    name: 'inOneRow',
    takes: {
      stakes: { type: 'int[][]', label: 'Places of the stakes', min: -30000000, max: 30000000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'bool',
    valid: ({ stakes }) => (stakes.some((p) => p.length !== 2) ? 'Every place needs exactly two numbers, x and y.' : undefined),
  },
  examples: [
    { in: { stakes: [[1, 1], [7, 4], [3, 2], [9, 5], [5, 3], [11, 7]] }, out: false, why: 'The first five stand in a row that rises by 1 on every 2. At 11 it is 6 high, but the last stake stands at 7.' },
    { in: { stakes: [[2, 3], [2, 3], [5, 1], [4, 6]] }, out: false, why: 'The place (2, 3) is noted twice. The three different places make a triangle.' },
    { in: { stakes: [[4, 3], [4, 1], [4, 7], [4, 3]] }, out: true, why: 'All stand at x = 4, so the string runs straight up.' },
    { in: { stakes: [[8, 2], [1, 5]] }, out: true, why: 'Through two places there is always a line.' },
  ],
  limits: [
    { is: '1 to 100,000 stakes', so: 'Among so many there are 167 trillion groups of three. Each stake should be looked at once.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'Two products of differences reach 7.2 quadrillion. JavaScript is still exact there, a 32-bit number is not.' },
  ],
  hints: [
    'Two different places fix a line. What is left to ask about all the other stakes?',
    'Can you tell whether three places lie on one line without dividing? Think of the area of the triangle between them.',
    'What happens to your test if the first two entries are the same place?',
  ],
  asks: {
    views: { ground: { type: 'plane', label: 'the stakes, seen from above' } },
    *steps({ stakes: points }) {
      yield { say: 'Six stakes stand in the ground. Can one tight string touch all of them?', ground: { points } }
      yield { say: 'A string from (1, 1) to (9, 5) also touches (3, 2), (5, 3) and (7, 4). So far it looks good.', ground: { points, lines: [[0, 3, 'good']], tone: { good: [0, 1, 2, 3, 4] } } }
      yield { say: 'Drawn on, the string passes (11, 6). The last stake stands 1 higher. Nearly in the row does not count.', ground: { points: [...points, [11, 6]], lines: [[0, 3, 'good'], [3, 6, 'kept']], tone: { good: [0, 1, 2, 3, 4], bad: [5] } } }
      yield { say: 'No other line does better, since the first five allow only this one. The answer is false.', ground: { points, lines: [[0, 3, 'good']], tone: { kept: [0, 1, 2, 3, 4], bad: [5] } } }
    },
  },
  cases: [
    { name: 'A single stake', in: { stakes: [[5, 5]] } },
    { name: 'One place, noted four times', in: { stakes: [[3, 3], [3, 3], [3, 3], [3, 3]] } },
    { name: 'The same place twice in the middle', in: { stakes: [[0, 0], [2, 2], [2, 2], [3, 7]] } },
    { name: 'Two bends, both at a doubled place', in: { stakes: [[1, 0], [4, 0], [4, 0], [4, 5], [4, 5], [9, 5]] } },
    { name: 'The first place three times', in: { stakes: [[1, 1], [1, 1], [1, 1], [2, 3], [4, 1]] } },
    { name: 'Straight up, back at the first place', in: { stakes: [[5, 1], [5, 9], [5, 1], [5, 4]] } },
    { name: 'Falling, not in order', in: { stakes: [[6, -4], [0, 0], [-3, 2], [3, -2], [9, -6]] } },
    { name: 'Straight up, then one beside', in: { stakes: [[5, 0], [5, 3], [5, 3], [9, 4]] } },
    { name: 'Twice the area is 4,294,967,296', in: { stakes: [[0, 0], [65536, 0], [5, 65536]] } },
    { name: 'One step beside a very long row', in: { stakes: [[-30000000, -30000000], [30000000, 29999999], [0, 0]] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const top = n ? 30000000 : 9, a = [r.int(n ? -1000 : 0, n ? 1000 : 6), r.int(n ? -1000 : 0, n ? 1000 : 6)]
    let d = [0, 0]
    while (!d[0] && !d[1]) d = [r.int(n ? -99 : -3, n ? 99 : 3), r.int(n ? -99 : -2, n ? 99 : 2)]
    const stakes = r.list(n || r.int(1, 6), () => { for (;;) { const k = n ? r.int(-200000, 200000) : r.int(-6, 6), p = [a[0] + d[0] * k, a[1] + d[1] * k]; if (p.every((v) => (n || v >= 0) && Math.abs(v) <= top)) return p } })
    if (n ? n > 5000 : r.chance(0.5)) { const i = r.int(0, stakes.length - 1); stakes[i] = [stakes[i][0], stakes[i][1] + 1] }
    if (!n && r.chance(0.3)) stakes.unshift([...stakes[0]])
    return { stakes }
  },
  worst: (n) => ({ stakes: range(0, n).map((i) => [-30000000 + i * 540, 30000000 - i * 300]) }),

  approaches: [
    {
      id: 'every-three',
      name: 'Test every three stakes',
      time: 'O(n³)', space: 'O(1)',
      cost: 'With n stakes there are about n³ / 6 groups of three. In a straight row none of them stops the search.',
      idea: [
        'Three places lie on one line exactly when the triangle between them has no area. Twice this area is the difference of two products: from `a` go to `b` and to `c`, and work out `dx · y - dy · x`.',
        'Do this for every group of three. One group with some area is enough for a no. If there is none, all stand in one row.',
      ],
      right: 'If one line runs through all stakes, no three of them make a triangle. If all groups pass, take two different places. Each other stake makes a group with these two, so it is on their line. And if there are no two different places, any line through the one place will do.',
      use: 'Only as a proof for a faster way. Two of the three stakes could stay the same all the time.',
      views: { ground: { type: 'plane', label: 'three stakes and the triangle between them' } },
      *steps({ stakes: points }) {
        const n = points.length
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
          const t = turn(points[i], points[j], points[k])
          if (t) {
            yield { at: ['area', 'bent'], say: `${name(points[i])}, ${name(points[j])}, ${name(points[k])}: twice the area is ${Math.abs(t)}. These three stand in no row, so all of them cannot either: false.`, vars: { i, j, k, area: t }, ground: { points, shape: { of: [i, j, k], tone: 'bad' }, tone: { bad: [i, j, k] } } }
            return false
          }
          yield { at: 'area', say: `${k === 2 && j === 1 && !i ? 'Do any three stakes make a triangle? ' : ''}${name(points[i])}, ${name(points[j])}, ${name(points[k])}: the area is 0, so these three stand in one row.`, vars: { i, j, k, area: 0 }, ground: { points, lines: [[i, j, 'pair'], [j, k, 'pair']], tone: { now: [i, j, k] } } }
        }
        yield { at: 'end', say: n < 3 ? `There ${n === 1 ? 'is only one stake' : 'are only two stakes'}, so there is no group of three that could bend: true.` : 'No group of three makes a triangle. All stakes stand in one row: true.', vars: {}, ground: { points, tone: { good: range(0, n) } } }
        return true
      },
      code: {
        python: `
from itertools import combinations

def in_one_row(stakes):
    for a, b, c in combinations(stakes, 3):
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])   #@ area
        if area != 0:
            return False               #@ bent
    return True                        #@ end
`,
        js: `
function inOneRow(stakes) {
  const n = stakes.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = stakes[i], dx = stakes[j][0] - a[0], dy = stakes[j][1] - a[1];
      for (let k = j + 1; k < n; k++) {
        const c = stakes[k];
        const area = dx * (c[1] - a[1]) - dy * (c[0] - a[0]);   //@ area
        if (area !== 0) return false;  //@ bent
      }
    }
  }
  return true;                         //@ end
}
`,
        java: `
class Solution {
  static boolean inOneRow(int[][] stakes) {
    int n = stakes.length;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        int[] a = stakes[i];
        long dx = stakes[j][0] - a[0], dy = stakes[j][1] - a[1];
        for (int k = j + 1; k < n; k++) {
          long area = dx * (stakes[k][1] - a[1]) - dy * (stakes[k][0] - a[0]);   //@ area
          if (area != 0) return false; //@ bent
        }
      }
    }
    return true;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inOneRow(const vector<vector<int>>& stakes) {
  int n = stakes.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      const vector<int>& a = stakes[i];
      long long dx = stakes[j][0] - a[0], dy = stakes[j][1] - a[1];
      for (int k = j + 1; k < n; k++) {
        long long area = dx * (stakes[k][1] - a[1]) - dy * (stakes[k][0] - a[0]);   //@ area
        if (area != 0) return false;   //@ bent
      }
    }
  }
  return true;                         //@ end
}
`,
      },
    },
    {
      id: 'the-same-direction',
      name: 'Compare the direction to every stake',
      time: 'O(n log C)', space: 'O(1)',
      cost: 'C is the largest distance between two numbers. Shortening a direction takes a greatest common divisor, so up to 40 remainders for each stake.',
      idea: [
        'Stand at the first stake and look at each of the others. If all are in one row, they lie in one direction or in the opposite one.',
        'Write a direction as a step to the right and a step up, and shorten the two numbers by their greatest common divisor: 6 and 3 become 2 and 1. If the step to the right is below 0, or if it is 0 and the step up is below 0, turn both signs round. Then opposite directions look alike, and no slope has to be divided out.',
      ],
      right: 'Two places lie on one line with the first stake exactly when they are in the same or the opposite direction from it. After shortening and turning, such directions are equal pairs of numbers, and different ones are different pairs. Stakes at the first place itself have no direction and fit every line.',
      use: 'When the directions are needed later, for instance to count how many stakes lie in each one.',
      views: { ground: { type: 'plane', label: 'the view from the first stake' } },
      *steps({ stakes: points }) {
        const a = points[0], seen = []
        let first = null
        yield { at: 'begin', say: `Stand at ${name(a)} and look at the other stakes one after the other.`, vars: {}, ground: { points, tone: { now: [0] } } }
        for (let i = 1; i < points.length; i++) {
          const p = points[i]
          if (same(a, p)) {
            yield { at: 'skip', say: `${name(p)} is the place we stand at. It has no direction and fits every line.`, vars: { i }, ground: { points, lines: [...seen], tone: { now: [i], good: seen.map((l) => l[1]) } } }
            continue
          }
          const [dx, dy] = direction(a, p), raw = [p[0] - a[0], p[1] - a[1]], short = raw[0] === dx && raw[1] === dy
          const head = `${name(p)}: ${raw[0]} to the right, ${raw[1]} up${short ? '' : `, as the shortest step ${dx} and ${dy}`}.`
          if (!first) {
            first = [dx, dy]
            seen.push([0, i, 'good'])
            yield { at: 'first', say: `${head} This is the direction for all others.`, vars: { i, dx: raw[0], dy: raw[1], step: `${dx}, ${dy}` }, ground: { points, lines: [...seen], tone: { kept: [0], now: [i] } } }
          } else if (first[0] === dx && first[1] === dy) {
            seen.push([0, i, 'good'])
            yield { at: 'compare', say: `${head} The same direction as before.`, vars: { i, dx: raw[0], dy: raw[1], step: `${dx}, ${dy}` }, ground: { points, lines: [...seen], tone: { kept: [0], good: seen.slice(0, -1).map((l) => l[1]), now: [i] } } }
          } else {
            yield { at: ['compare', 'bent'], say: `${head} The others lie at ${first[0]} and ${first[1]}, so this one is not in the row: false.`, vars: { i, dx: raw[0], dy: raw[1], step: `${dx}, ${dy}` }, ground: { points, lines: [...seen, [0, i, 'bad']], tone: { kept: [0], good: seen.map((l) => l[1]), bad: [i] } } }
            return false
          }
        }
        yield { at: 'end', say: 'No stake lies in another direction. All of them stand in one row: true.', vars: {}, ground: { points, lines: [...seen], tone: { good: range(0, points.length) } } }
        return true
      },
      code: {
        python: `
from math import gcd

def in_one_row(stakes):
    ax, ay = stakes[0]                 #@ begin
    first = None
    for x, y in stakes:
        dx, dy = x - ax, y - ay
        if dx == 0 and dy == 0:
            continue                   #@ skip
        g = gcd(dx, dy)
        if dx < 0 or dx == 0 and dy < 0:
            g = -g
        step = (dx // g, dy // g)
        if first is None:
            first = step               #@ first
        if step != first:              #@ compare
            return False               #@ bent
    return True                        #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function inOneRow(stakes) {
  const [ax, ay] = stakes[0];          //@ begin
  let first = null;
  for (const [x, y] of stakes) {
    let dx = x - ax, dy = y - ay;
    if (dx === 0 && dy === 0) continue;   //@ skip
    let g = gcd(dx, dy);
    if (dx < 0 || (dx === 0 && dy < 0)) g = -g;
    dx /= g;
    dy /= g;
    if (first === null) first = [dx, dy];      //@ first
    if (dx !== first[0] || dy !== first[1]) {  //@ compare
      return false;                    //@ bent
    }
  }
  return true;                         //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static boolean inOneRow(int[][] stakes) {
    int ax = stakes[0][0], ay = stakes[0][1];   //@ begin
    int[] first = null;
    for (int[] p : stakes) {
      int dx = p[0] - ax, dy = p[1] - ay;
      if (dx == 0 && dy == 0) continue;         //@ skip
      int g = gcd(dx, dy);
      if (dx < 0 || (dx == 0 && dy < 0)) g = -g;
      dx /= g;
      dy /= g;
      if (first == null) first = new int[] {dx, dy};   //@ first
      if (dx != first[0] || dy != first[1]) {   //@ compare
        return false;                  //@ bent
      }
    }
    return true;                       //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

bool inOneRow(const vector<vector<int>>& stakes) {
  int ax = stakes[0][0], ay = stakes[0][1];     //@ begin
  int firstX = 0, firstY = 0;
  for (const auto& p : stakes) {
    int dx = p[0] - ax, dy = p[1] - ay;
    if (dx == 0 && dy == 0) continue;  //@ skip
    int g = gcd(dx, dy);
    if (dx < 0 || (dx == 0 && dy < 0)) g = -g;
    dx /= g;
    dy /= g;
    if (firstX == 0 && firstY == 0) {
      firstX = dx;                     //@ first
      firstY = dy;                     //@ first
    }
    if (dx != firstX || dy != firstY) {         //@ compare
      return false;                    //@ bent
    }
  }
  return true;                         //@ end
}
`,
      },
    },
    {
      id: 'one-turn-for-each',
      name: 'Fix two stakes and test the others once',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications for each stake. Nothing is divided, and the list is walked through once.',
      idea: [
        'Take the first stake as `a`. Go on until a stake stands at another place, and take it as `b`. Now the line is fixed.',
        'For every other stake look at the triangle with `a` and `b`. Twice its area is `dx · y - dy · x`, where dx and dy lead from `a` to `b`, and x and y from `a` to the stake. If this is not 0, the stake is beside the line, and the answer is false.',
      ],
      right: 'Through two different places there is just one line. If all stakes stand in a row, it must be this one, so each of them has to be on it. All entries before `b` are at the place of `a` and are on every line through it. If no `b` is found, there is only one place, and that is a row too.',
      use: 'Always. It needs whole numbers only, and an upright row is no special case.',
      views: { ground: { type: 'plane', label: 'the string from a to b, and one stake' } },
      *steps({ stakes: points }) {
        const a = points[0], done = [0]
        let j = -1
        yield { at: 'begin', say: `Tie the string to the first stake, ${name(a)}. Now a stake at another place is needed.`, vars: { a: name(a) }, ground: { points, tone: { now: [0] } } }
        for (let i = 1; i < points.length; i++) {
          const p = points[i], lines = j < 0 ? [] : [[0, j, 'good']]
          if (j < 0) {
            if (same(a, p)) yield { at: 'second', say: `${name(p)} is the same place as a. It fixes no direction, so go on looking for b.`, vars: { a: name(a) }, ground: { points, tone: { bad: [i] } } }
            else { j = i; yield { at: 'second', say: `${name(p)} is another place. It becomes b, and the string from a to b fixes the only possible line.`, vars: { a: name(a), b: name(p) }, ground: { points, lines: [[0, i, 'good']], tone: { kept: [...done], now: [i] } } } }
            done.push(i)
            continue
          }
          const b = points[j], t = turn(a, b, p), [dx, dy, x, y] = [b[0] - a[0], b[1] - a[1], p[0] - a[0], p[1] - a[1]], put = (v) => (v < 0 ? `(${v})` : v)
          if (t) {
            yield { at: ['turn', 'bent'], say: `${name(p)}: ${dx} · ${put(y)} - ${put(dy)} · ${put(x)} = ${t}. The triangle has some area, so this stake is beside the line: false.`, vars: { a: name(a), b: name(b), area: t }, ground: { points, lines, shape: { of: [0, j, i], tone: 'bad' }, tone: { kept: [...done], bad: [i] } } }
            return false
          }
          done.push(i)
          yield { at: 'turn', say: `${name(p)}: ${dx} · ${put(y)} - ${put(dy)} · ${put(x)} = 0. No area, so it is on the line.`, vars: { a: name(a), b: name(b), area: 0 }, ground: { points, lines: [...lines, [j, i, 'kept']], tone: { kept: done.slice(0, -1), now: [i] } } }
        }
        yield { at: 'end', say: j < 0 ? 'There is only one place, and a string through it is found quickly: true.' : 'Every stake is on the line through a and b: true.', vars: {}, ground: { points, lines: j < 0 ? [] : [[0, j, 'good']], tone: { good: range(0, points.length) } } }
        return true
      },
      code: {
        python: `
def in_one_row(stakes):
    a = b = stakes[0]                  #@ begin
    for p in stakes:
        if b == a:
            b = p                      #@ second
        dx, dy = b[0] - a[0], b[1] - a[1]
        if dx * (p[1] - a[1]) != dy * (p[0] - a[0]):   #@ turn
            return False               #@ bent
    return True                        #@ end
`,
        js: `
function inOneRow(stakes) {
  const a = stakes[0];                 //@ begin
  let b = a;
  for (const p of stakes) {
    if (b[0] === a[0] && b[1] === a[1]) b = p;   //@ second
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (dx * (p[1] - a[1]) !== dy * (p[0] - a[0])) {   //@ turn
      return false;                    //@ bent
    }
  }
  return true;                         //@ end
}
`,
        java: `
class Solution {
  static boolean inOneRow(int[][] stakes) {
    int[] a = stakes[0], b = a;        //@ begin
    for (int[] p : stakes) {
      if (b[0] == a[0] && b[1] == a[1]) b = p;   //@ second
      long dx = b[0] - a[0], dy = b[1] - a[1];
      if (dx * (p[1] - a[1]) != dy * (p[0] - a[0])) {   //@ turn
        return false;                  //@ bent
      }
    }
    return true;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inOneRow(const vector<vector<int>>& stakes) {
  vector<int> a = stakes[0], b = a;    //@ begin
  for (const auto& p : stakes) {
    if (b == a) b = p;                 //@ second
    long long dx = b[0] - a[0], dy = b[1] - a[1];
    if (dx * (p[1] - a[1]) != dy * (p[0] - a[0])) {   //@ turn
      return false;                    //@ bent
    }
  }
  return true;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first two entries, even if they are one place',
      js: `
function inOneRow(stakes) {
  if (stakes.length < 3) return true;
  const [a, b] = stakes;
  return stakes.every((p) => (b[0] - a[0]) * (p[1] - a[1]) === (b[1] - a[1]) * (p[0] - a[0]));
}
`,
    },
    {
      name: 'Compares slopes and divides by 0 on the way',
      js: `
function inOneRow(stakes) {
  const [ax, ay] = stakes[0];
  const slopes = stakes.slice(1).map(([x, y]) => (y - ay) / (x - ax));
  return slopes.every((s) => s === slopes[0]);
}
`,
    },
    {
      name: 'Tests each stake only with the two entries before it',
      js: `
function inOneRow(stakes) {
  for (let i = 2; i < stakes.length; i++) {
    const a = stakes[i - 2], b = stakes[i - 1], p = stakes[i];
    if ((b[0] - a[0]) * (p[1] - a[1]) !== (b[1] - a[1]) * (p[0] - a[0])) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Fixing the line with one place', text: 'If the first two entries are the same place, dx and dy are both 0. Then every product is 0, and every stake seems to fit. Look for a second place that really is another one.', wrong: 'Takes the first two entries, even if they are one place', shows: { stakes: [[2, 3], [2, 3], [5, 1], [4, 6]] } },
    { title: 'Dividing by 0', text: 'The slope of an upright row does not exist. Java and Python stop with an error for whole numbers, JavaScript goes on with an infinite value, which is above 0 for one stake and below 0 for another. Multiply crosswise instead of dividing.', wrong: 'Compares slopes and divides by 0 on the way', shows: { stakes: [[4, 3], [4, 1], [4, 7]] } },
    { title: 'Passing the test on from neighbour to neighbour', text: 'With three entries in a row at a time, a doubled place breaks the chain: (0, 0), (2, 2), (2, 2) fits, and (2, 2), (2, 2), (3, 7) fits as well. All tests have to use the same two different places.', wrong: 'Tests each stake only with the two entries before it', shows: { stakes: [[0, 0], [2, 2], [2, 2], [3, 7]] } },
    { title: 'Products in 32 bits', text: 'In Java and C++ the products of two `int` numbers are cut off. For the triangle (0, 0), (65536, 0), (5, 65536) exactly 0 is left of 4,294,967,296, and it passes for a straight row. Store dx and dy as 64-bit numbers.' },
  ],
  questions: [
    { q: 'What if the places are not whole numbers?', a: 'Then the area of three places in a row is often not exactly 0, because the numbers are rounded. Compare the distance from the line with a small limit, and take two stakes far apart to fix the line, since a tiny mistake in a short piece grows with the length.' },
    { q: 'How do I find the best line if they are not in a row?', a: 'That is another question, the line with the smallest squared distances. It comes from the average of all x and all y and from how the two change together. A stake far off pulls this line a lot.' },
    { q: 'How do I do it in space?', a: 'Take the way from a to b and the way from a to p, and compare all three pairs of numbers crosswise. The place is on the line when all three results are 0.' },
    { q: 'Do I have to sort the stakes first?', a: 'No. Whether a stake is on the line does not depend on where it comes in the list or between which others it stands. Sorting would cost more than the whole test.' },
    { q: 'What if I want to know the most stakes in one row?', a: 'Then no two stakes are given that must be on the line. Take each stake in turn as the first one and count the others by their direction. To the largest count add the first stake and all others at its place.' },
  ],
  related: ['left-or-right-of-a-line', 'smallest-fence-around-points'],
}
