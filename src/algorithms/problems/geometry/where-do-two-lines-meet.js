const name = (p) => `(${p[0]}, ${p[1]})`
const minus = (v) => `${v}`.replace('-', '−')
const put = (v) => (v < 0 ? `(−${-v})` : `${v}`)
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a }
const lowest = (top, bottom) => { const g = gcd(top, bottom) * (bottom < 0 ? -1 : 1); return [top / g || 0, bottom / g] }
const shown = ([top, bottom]) => (bottom === 1 ? minus(top) : `${minus(top)}/${bottom}`)
const round = (v) => Math.round(v * 100) / 100 || 0
// The line through two towns as a · x + b · y = c
const lineOf = ([p, q]) => { const a = q[1] - p[1], b = p[0] - q[0]; return [a, b, a * p[0] + b * p[1]] }
const equation = ([a, b, c]) => `${minus(a)} · x ${b < 0 ? '−' : '+'} ${Math.abs(b)} · y = ${minus(c)}`
function meet(first, second) {
  const [a, b, c] = lineOf(first), [d, e, f] = lineOf(second), area = a * e - d * b
  return area ? [(c * e - f * b) / area, (a * f - d * c) / area] : null
}
// Towns 0 and 1 lie on the first line, 2 and 3 on the second. Where both meet is point 4, and each line is drawn as far as that.
function map(first, second, { one = 'now', two = 'kept', tone = {}, at = null } = {}) {
  const points = [...first, ...second, ...(at ? [at.map(round)] : [])], lines = []
  for (const [i, look] of [[0, one], [2, two]]) {
    if (look) lines.push([i, i + 1, look])
    if (at && look) {
      const [p, q] = [points[i], points[i + 1]], along = (k) => (k[0] - p[0]) * (q[0] - p[0]) + (k[1] - p[1]) * (q[1] - p[1]), share = along(at) / along(q)
      if (share > 1) lines.push([i + 1, 4, look])
      if (share < 0) lines.push([i, 4, look])
    }
  }
  return { points, lines, tone: at ? { ...tone, good: [...(tone.good ?? []), 4] } : tone }
}
const PLAN = { plan: { type: 'plane', label: 'both lines on the map' } }

export default {
  rank: 30008,
  title: 'Where do two lines meet',
  known: ['cross product', 'Cramer’s rule'],
  also: ['intersection of two lines', 'line intersection as fractions', 'solve two linear equations'],
  level: 'medium',
  sections: ['numbers'],
  parts: { geometry: 'points-and-lines', numbers: 'divisors-and-gcd' },
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'Two lines are given by two points each. Return the exact place where they meet as two fractions in lowest terms.',

  task: [
    'Two railway lines are planned, both dead straight. Each one is given by two different towns it runs through, as `[[x, y], [x, y]]`, and it goes on beyond both of them without an end.',
    'Return the place where the lines `first` and `second` meet as four whole numbers `[top of x, bottom of x, top of y, bottom of y]`. Both fractions have to be in lowest terms with a bottom above 0, so x = −1.5 is −3 over 2 and x = 4 is 4 over 1.',
    'If the lines never meet, return an empty list. If both are one and the same line, return `[0, 0, 0, 0]`.',
  ],
  call: {
    name: 'meetingPlace',
    takes: {
      first: { type: 'int[][]', label: 'Towns on the first line', min: -50000, max: 50000, least: 2, upTo: 2, wide: 2, most: 2 },
      second: { type: 'int[][]', label: 'Towns on the second line', min: -50000, max: 50000, least: 2, upTo: 2, wide: 2, most: 2 },
    },
    gives: 'long[]',
    valid({ first, second }) {
      if ([...first, ...second].some((p) => p.length !== 2)) return 'Every town needs exactly two numbers, x and y.'
      if ([first, second].some(([p, q]) => p[0] === q[0] && p[1] === q[1])) return 'The two towns of a line have to lie at different places.'
    },
  },
  examples: [
    { in: { first: [[1, 1], [5, 3]], second: [[2, 5], [8, 2]] }, out: [11, 2, 13, 4], why: 'They meet at (5.5, 3.25), which is 11/2 and 13/4. For the first line that is a little beyond its second town.' },
    { in: { first: [[0, 0], [4, 2]], second: [[1, 3], [7, 6]] }, out: [], why: 'Both rise by 1 for every 2 to the right, and the second one lies above the first. They never meet.' },
    { in: { first: [[-2, 5], [1, 3]], second: [[4, 1], [10, -3]] }, out: [0, 0, 0, 0], why: 'All four towns lie on one line. The two plans name different towns of the same railway.' },
    { in: { first: [[3, 7], [3, 2]], second: [[-1, 0], [4, 0]] }, out: [3, 1, 0, 1], why: 'The first line runs straight up at x = 3, the second along y = 0. In lowest terms 0 is 0 over 1.' },
  ],
  limits: [
    { is: 'x and y from -50,000 to 50,000', so: 'The top of a fraction can have 15 digits. That needs 64 bits, and JavaScript still holds it exactly.' },
    { is: 'Exactly 2 towns for each line', so: 'There is nothing to search. The work lies in the formula and in its special cases.' },
  ],
  hints: [
    'What do all places on one line have in common? Write it as one equation with x and y.',
    'With a line as `a · x + b · y = c` nothing special happens when it runs straight up. Two such equations, two unknown numbers: how do you get rid of one of them?',
    'Both unknowns come out as a fraction with the same bottom. What does it mean for the two directions when this bottom is 0, and how do you tell the two cases apart then?',
  ],
  asks: {
    views: PLAN,
    *steps({ first, second }) {
      const at = meet(first, second)
      yield { say: 'The first line runs through (1, 1) and (5, 3), the second through (2, 5) and (8, 2).', plan: map(first, second, { one: 'pair', two: 'kept' }) }
      yield { say: 'Between its two towns the first line does not reach the second one. But a railway goes on beyond them.', plan: map(first, second, { one: 'now', two: 'kept', tone: { now: [0, 1] } }) }
      yield { say: 'A little further on they meet, at x = 5.5 and y = 3.25.', plan: map(first, second, { one: 'pair', two: 'kept', at }) }
      yield { say: 'As fractions in lowest terms: 11 over 2 and 13 over 4. So the answer is [11, 2, 13, 4], and 22 over 4 would be wrong.', plan: map(first, second, { one: 'good', two: 'good', at }) }
    },
  },
  hidden: [
    { name: 'A common town', in: { first: [[2, 7], [6, 1]], second: [[9, 9], [6, 1]] }, breaks: 'Forgetting to shorten, or a bottom below 0. The place is the town (6, 1), but the formula gives −300 over −50 for its x.', catches: ['Does not shorten the fractions'] },
    { name: 'A cross at the centre of the map', in: { first: [[0, -4], [0, 9]], second: [[-3, 0], [8, 0]] }, breaks: 'A slope for the upright line, which would be 13 divided by 0. And 0 has to come out as 0 over 1, not as 0 over 143.', catches: ['Works with slopes and gives up on upright lines', 'Does not shorten the fractions'] },
    { name: 'Two upright lines', in: { first: [[4, 1], [4, 6]], second: [[7, 0], [7, 5]] }, breaks: 'Code that calls any two lines without a slope the same line. These two lie 3 apart.' },
    { name: 'One upright line, named twice', in: { first: [[4, 1], [4, 6]], second: [[4, -3], [4, 1]] }, breaks: 'Answering “they never meet” as soon as the bottom is 0. All four towns have x = 4, so it is one line.', catches: ['Says that equal lines never meet'] },
    { name: 'One line, four other towns', in: { first: [[0, 1], [2, 4]], second: [[10, 16], [-4, -5]] }, breaks: 'Comparing the towns to see whether the lines are the same. No town occurs twice here, and it is one line all the same.', catches: ['Says that equal lines never meet', 'Compares the towns to find equal lines'] },
    { name: 'The same road the other way', in: { first: [[-3, 8], [3, -4]], second: [[5, -8], [-1, 4]] }, breaks: 'Comparing the towns once more, or the two steps from town to town. The second plan runs along the same line, but backwards.', catches: ['Says that equal lines never meet', 'Compares the towns to find equal lines'] },
    { name: 'Below zero on both sides', in: { first: [[-2, -5], [-7, -1]], second: [[-6, -8], [-3, -1]] }, breaks: 'A minus sign that stays below the fraction line. The top has to carry it, and the bottom has to be above 0.', catches: ['Leaves the minus below the fraction line'] },
    { name: 'They meet far outside', in: { first: [[0, 0], [5, 1]], second: [[0, 3], [5, 3]] }, breaks: 'Treating the lines as if they ended at their towns. The place is (15, 3), three times as far as the first line was drawn.', catches: ['Ends the lines at their towns'] },
    { name: 'Nearly side by side', in: { first: [[-50000, -50000], [50000, 49999]], second: [[-50000, 50000], [49999, -49999]] }, breaks: 'Products in 32 bits. Each of the products reaches ten billion, and the numbers wrap around without a word.', catches: ['Keeps the products in 32 bits'] },
    { name: 'A hair’s breadth from parallel', in: { first: [[-50000, -50000], [50000, 49999]], second: [[-49999, -49998], [50000, 50000]] }, breaks: 'Comparing two slopes as decimal numbers. They are 0.99999 and 0.99998999990, and the lines do meet, only very far away.', catches: ['Keeps the products in 32 bits', 'Ends the lines at their towns'] },
    { name: 'Just above 32 bits', in: { first: [[0, 0], [2000, 1999]], second: [[0, 1999], [2001, 0]] }, breaks: 'Products in 32 bits again. Two steps multiplied give about 4 million, but that times 2,000 is 8 billion.', catches: ['Keeps the products in 32 bits'] },
    { name: 'The diagonals of the largest map', in: { first: [[-50000, -50000], [50000, 50000]], second: [[-50000, 50000], [50000, -50000]] }, breaks: 'The product of two steps, 10 billion, in 32 bits. The lines meet at 0 over 1 and 0 over 1.', catches: ['Does not shorten the fractions'] },
  ],
  random(r) {
    const one = () => [r.int(0, 9), r.int(0, 9)], other = (p) => { for (;;) { const q = one(); if (q[0] !== p[0] || q[1] !== p[1]) return q } }
    const p = one(), q = other(p), first = [p, q], u = one()
    if (r.chance(0.75)) return { first, second: [u, other(u)] }
    // Side by side, or the same line once more
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]], k = r.pick([-1, 1, 2]), start = r.chance(0.5) ? p : u
    return { first, second: [[start[0] + dx, start[1] + dy], [start[0] + dx + k * dx, start[1] + dy + k * dy]] }
  },

  approaches: [
    {
      id: 'two-equations',
      name: 'Write both lines as equations and solve them',
      time: 'O(log V)', space: 'O(1)', growth: false,
      cost: 'Ten products, whatever the numbers are. Only the common divisor needs a loop. It takes 50 rounds or fewer here, because the bottom has at most 11 digits.',
      idea: [
        'All places on a line fit one equation `a · x + b · y = c`. For the towns p and q take `a = q.y − p.y` and `b = p.x − q.x`, and put p in to get c. This form also works for lines that run straight up, where a slope would need a division by 0.',
        'Now there are two equations with two unknowns. Multiply the first by `b` of the second and the other way round, then subtract: y drops out and x is left. The same with `a` gives y. Both have the same bottom, `a1 · b2 − a2 · b1`.',
        'If this bottom is 0, both lines run in the same direction. If one of the tops is not 0, the equations contradict each other and the lines never meet. If both tops are 0 as well, it is one line.',
      ],
      right: 'Multiplying and subtracting equations keeps every place that solves both. As long as the bottom is not 0, exactly one x and one y are left, so that is the only place on both lines. No root and no division happens before the end, so nothing is rounded, and dividing top and bottom by their greatest common divisor gives the one fraction in lowest terms.',
      use: 'When you think in equations. It is also the usual way to solve any two equations with two unknowns.',
      views: PLAN,
      *steps({ first, second }) {
        const one = lineOf(first), two = lineOf(second), [a1, b1, c1] = one, [a2, b2, c2] = two, at = meet(first, second)
        yield { at: 'line', say: `For the first line a is ${first[1][1]} − ${put(first[0][1])} and b is ${first[0][0]} − ${put(first[1][0])}. Its places all fit ${equation(one)}.`, vars: { a1, b1, c1 }, plan: map(first, second, { one: 'now', two: 'kept', tone: { now: [0, 1] } }) }
        yield { at: 'line', say: `The same for the second line: ${equation(two)}.`, vars: { a1, b1, c1, a2, b2, c2 }, plan: map(first, second, { one: 'kept', two: 'now', tone: { now: [2, 3] } }) }
        const bottom = a1 * b2 - a2 * b1, topX = c1 * b2 - c2 * b1, topY = a1 * c2 - a2 * c1
        yield { at: ['bottom', 'tops'], say: `Get rid of y, then of x. What is left: ${minus(bottom)} · x = ${minus(topX)} and ${minus(bottom)} · y = ${minus(topY)}.`, vars: { bottom, topX, topY }, plan: map(first, second, { one: 'pair', two: 'pair' }) }
        if (bottom === 0) {
          const equal = topX === 0 && topY === 0
          yield equal
            ? { at: 'equal', say: '0 · x = 0 and 0 · y = 0 rule nothing out: every place of one line also lies on the other. It is the same line.', vars: { bottom, topX, topY }, plan: map(first, second, { one: 'good', two: 'good', tone: { good: [0, 1, 2, 3] } }) }
            : { at: 'never', say: 'No number times 0 gives anything but 0. The lines run side by side and never meet.', vars: { bottom, topX, topY }, plan: map(first, second, { one: 'bad', two: 'bad' }) }
          return equal ? [0, 0, 0, 0] : []
        }
        const x = lowest(topX, bottom), y = lowest(topY, bottom)
        yield { at: 'shorten', say: `x is ${minus(topX)} over ${minus(bottom)}. Divide both by ${gcd(topX, bottom)}${bottom < 0 ? ' and move the minus to the top' : ''}: ${x[0]} over ${x[1]}.`.replaceAll(' -', ' −'), vars: { bottom, x: shown(x) }, plan: map(first, second, { one: 'pair', two: 'pair', at }) }
        yield { at: 'shorten', say: `y is ${minus(topY)} over ${minus(bottom)}, in lowest terms ${y[0]} over ${y[1]}. So the lines meet at (${shown(x)}, ${shown(y)}).`.replaceAll(' -', ' −'), vars: { bottom, x: shown(x), y: shown(y) }, plan: map(first, second, { one: 'good', two: 'good', at }) }
        return [...x, ...y]
      },
      code: {
        python: `
from math import gcd

def line_of(towns):
    (x1, y1), (x2, y2) = towns
    a, b = y2 - y1, x1 - x2
    return a, b, a * x1 + b * y1

def lowest(top, bottom):
    g = gcd(top, bottom)
    if bottom < 0:
        g = -g
    return [top // g, bottom // g]

def meeting_place(first, second):
    a1, b1, c1 = line_of(first)                               #@ line
    a2, b2, c2 = line_of(second)                              #@ line
    bottom = a1 * b2 - a2 * b1                                #@ bottom
    top_x = c1 * b2 - c2 * b1                                 #@ tops
    top_y = a1 * c2 - a2 * c1                                 #@ tops
    if bottom == 0:
        if top_x == 0 and top_y == 0:
            return [0, 0, 0, 0]                               #@ equal
        return []                                             #@ never
    return lowest(top_x, bottom) + lowest(top_y, bottom)      #@ shorten
`,
        js: `
function lineOf([[x1, y1], [x2, y2]]) {
  const a = y2 - y1, b = x1 - x2;
  return [a, b, a * x1 + b * y1];
}

function lowest(top, bottom) {
  let a = Math.abs(top), b = Math.abs(bottom);
  while (b > 0) [a, b] = [b, a % b];
  return bottom < 0 ? [0 - top / a, 0 - bottom / a] : [top / a, bottom / a];
}

function meetingPlace(first, second) {
  const [a1, b1, c1] = lineOf(first);                         //@ line
  const [a2, b2, c2] = lineOf(second);                        //@ line
  const bottom = a1 * b2 - a2 * b1;                           //@ bottom
  const topX = c1 * b2 - c2 * b1;                             //@ tops
  const topY = a1 * c2 - a2 * c1;                             //@ tops
  if (bottom === 0) {
    if (topX === 0 && topY === 0) return [0, 0, 0, 0];        //@ equal
    return [];                                                //@ never
  }
  return [...lowest(topX, bottom), ...lowest(topY, bottom)];  //@ shorten
}
`,
        java: `
class Solution {
  static long[] lineOf(int[][] towns) {
    long a = towns[1][1] - towns[0][1], b = towns[0][0] - towns[1][0];
    return new long[] {a, b, a * towns[0][0] + b * towns[0][1]};
  }

  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static long[] meetingPlace(int[][] first, int[][] second) {
    long[] one = lineOf(first), two = lineOf(second);         //@ line
    long bottom = one[0] * two[1] - two[0] * one[1];          //@ bottom
    long topX = one[2] * two[1] - two[2] * one[1];            //@ tops
    long topY = one[0] * two[2] - two[0] * one[2];            //@ tops
    if (bottom == 0) {
      if (topX == 0 && topY == 0) return new long[4];         //@ equal
      return new long[0];                                     //@ never
    }
    long g = gcd(topX, bottom), h = gcd(topY, bottom);        //@ shorten
    if (bottom < 0) {
      g = -g;
      h = -h;
    }
    return new long[] {topX / g, bottom / g, topY / h, bottom / h};  //@ shorten
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> lineOf(const vector<vector<int>>& towns) {
  long long a = towns[1][1] - towns[0][1], b = towns[0][0] - towns[1][0];
  return {a, b, a * towns[0][0] + b * towns[0][1]};
}

vector<long long> meetingPlace(const vector<vector<int>>& first,
                               const vector<vector<int>>& second) {
  vector<long long> one = lineOf(first), two = lineOf(second);  //@ line
  long long bottom = one[0] * two[1] - two[0] * one[1];         //@ bottom
  long long topX = one[2] * two[1] - two[2] * one[1];           //@ tops
  long long topY = one[0] * two[2] - two[0] * one[2];           //@ tops
  if (bottom == 0) {
    if (topX == 0 && topY == 0) return {0, 0, 0, 0};            //@ equal
    return {};                                                  //@ never
  }
  long long g = gcd(topX, bottom), h = gcd(topY, bottom);       //@ shorten
  if (bottom < 0) {
    g = -g;
    h = -h;
  }
  return {topX / g, bottom / g, topY / h, bottom / h};          //@ shorten
}
`,
      },
    },
    {
      id: 'walk-along-one-line',
      name: 'Walk along one line until you are on the other',
      time: 'O(log V)', space: 'O(1)', growth: false,
      cost: 'Eight products, and a loop for the common divisor. The number of its rounds grows with the digits of the largest value V, not with V itself.',
      idea: [
        'Start in the first town of the first line and walk towards its second town. How far are you from the other line? Measure that as `gap`, the product `ax · by − ay · bx` of the way to a town of the second line and of its direction. It is twice an area, 0 on the line itself, and it changes evenly while you walk.',
        'One whole way from town to town changes it by `turn`, the same product made of both directions. So after the share `gap / turn` of this way the distance is used up, and you stand where the lines meet. The share may be above 1 or below 0, then the place lies outside of the two towns.',
        'If `turn` is 0, walking brings you no nearer. Then either the gap was 0 from the start and it is one line, or the lines never meet.',
      ],
      right: 'The product is twice the area of a triangle whose base lies on the second line, so it is the distance from that line times a fixed length, with a sign for the side. On a straight walk a distance from a line changes by the same amount with every step. So there is exactly one share at which it reaches 0, unless it does not change at all.',
      use: 'The best form to remember: for rays and segments you only look at the share as well, whether it lies above 0 or below 1.',
      views: PLAN,
      *steps({ first, second }) {
        const [p, q] = first, [u, v] = second, at = meet(first, second)
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]], [ex, ey] = [v[0] - u[0], v[1] - u[1]], [wx, wy] = [u[0] - p[0], u[1] - p[1]]
        const way = (a, b) => `${minus(a)} across and ${minus(b)} up`
        yield { at: 'ways', say: `Start at ${name(p)} and walk towards ${name(q)}: ${way(dx, dy)}. The second line runs ${way(ex, ey)}.`, vars: {}, plan: map(first, second, { one: 'now', two: 'kept', tone: { now: [0] } }) }
        const turn = dx * ey - dy * ex, gap = wx * ey - wy * ex
        const product = (a, b, c, d, out) => `${minus(a)} · ${put(b)} − ${put(c)} · ${put(d)} = ${minus(out)}`
        yield { at: 'gap', say: `How far is it to the second line from here? ${product(wx, ey, wy, ex, gap)}.`, vars: { gap }, plan: map(first, second, { one: null, two: 'now', tone: { now: [0], pair: [2, 3] } }) }
        yield { at: 'turn', say: `The whole way from ${name(p)} to ${name(q)} uses up ${product(dx, ey, dy, ex, turn)} of that.`, vars: { gap, turn }, plan: map(first, second, { one: 'now', two: 'kept', tone: { now: [0, 1] } }) }
        if (turn === 0) {
          yield gap === 0
            ? { at: 'equal', say: 'Walking changes nothing, and the gap is 0 already. So you have been on the second line all the time.', vars: { gap, turn }, plan: map(first, second, { one: 'good', two: 'good', tone: { good: [0, 1, 2, 3] } }) }
            : { at: 'never', say: `Walking changes nothing, and the gap stays ${minus(gap)}. The lines run side by side.`, vars: { gap, turn }, plan: map(first, second, { one: 'bad', two: 'bad' }) }
          return gap === 0 ? [0, 0, 0, 0] : []
        }
        const share = lowest(gap, turn), x = lowest(p[0] * turn + gap * dx, turn), y = lowest(p[1] * turn + gap * dy, turn), k = gap / turn
        yield { at: 'place', say: `So go ${shown(share)} of the way. ${k > 1 ? 'That is beyond the second town' : k < 0 ? 'Below 0 means backwards' : k === 0 ? 'That is no step at all' : k === 1 ? 'That is the second town' : 'That lies between the two towns'}. Here both lines meet.`, vars: { gap, turn }, plan: map(first, second, { one: 'pair', two: 'pair', at }) }
        yield { at: ['place', 'shorten'], say: `x = ${minus(p[0])} + ${shown(share)} · ${put(dx)} = ${shown(x)} and y = ${minus(p[1])} + ${shown(share)} · ${put(dy)} = ${shown(y)}.`, vars: { x: shown(x), y: shown(y) }, plan: map(first, second, { one: 'good', two: 'good', at }) }
        return [...x, ...y]
      },
      code: {
        python: `
from math import gcd

def lowest(top, bottom):
    g = gcd(top, bottom)
    if bottom < 0:
        g = -g
    return [top // g, bottom // g]

def meeting_place(first, second):
    (px, py), (qx, qy) = first
    (ux, uy), (vx, vy) = second
    dx, dy, ex, ey = qx - px, qy - py, vx - ux, vy - uy       #@ ways
    gap = (ux - px) * ey - (uy - py) * ex                     #@ gap
    turn = dx * ey - dy * ex                                  #@ turn
    if turn == 0:
        if gap == 0:
            return [0, 0, 0, 0]                               #@ equal
        return []                                             #@ never
    top_x = px * turn + gap * dx                              #@ place
    top_y = py * turn + gap * dy                              #@ place
    return lowest(top_x, turn) + lowest(top_y, turn)          #@ shorten
`,
        js: `
function lowest(top, bottom) {
  let a = Math.abs(top), b = Math.abs(bottom);
  while (b > 0) [a, b] = [b, a % b];
  return bottom < 0 ? [0 - top / a, 0 - bottom / a] : [top / a, bottom / a];
}

function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;  //@ ways
  const gap = (ux - px) * ey - (uy - py) * ex;                //@ gap
  const turn = dx * ey - dy * ex;                             //@ turn
  if (turn === 0) {
    if (gap === 0) return [0, 0, 0, 0];                       //@ equal
    return [];                                                //@ never
  }
  const topX = px * turn + gap * dx;                          //@ place
  const topY = py * turn + gap * dy;                          //@ place
  return [...lowest(topX, turn), ...lowest(topY, turn)];      //@ shorten
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static long[] meetingPlace(int[][] first, int[][] second) {
    long px = first[0][0], py = first[0][1], ux = second[0][0], uy = second[0][1];
    long dx = first[1][0] - px, dy = first[1][1] - py;        //@ ways
    long ex = second[1][0] - ux, ey = second[1][1] - uy;      //@ ways
    long gap = (ux - px) * ey - (uy - py) * ex;               //@ gap
    long turn = dx * ey - dy * ex;                            //@ turn
    if (turn == 0) {
      if (gap == 0) return new long[4];                       //@ equal
      return new long[0];                                     //@ never
    }
    long topX = px * turn + gap * dx;                         //@ place
    long topY = py * turn + gap * dy;                         //@ place
    long g = gcd(topX, turn), h = gcd(topY, turn);            //@ shorten
    if (turn < 0) {
      g = -g;
      h = -h;
    }
    return new long[] {topX / g, turn / g, topY / h, turn / h};  //@ shorten
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> meetingPlace(const vector<vector<int>>& first,
                               const vector<vector<int>>& second) {
  long long px = first[0][0], py = first[0][1], ux = second[0][0], uy = second[0][1];
  long long dx = first[1][0] - px, dy = first[1][1] - py;     //@ ways
  long long ex = second[1][0] - ux, ey = second[1][1] - uy;   //@ ways
  long long gap = (ux - px) * ey - (uy - py) * ex;            //@ gap
  long long turn = dx * ey - dy * ex;                         //@ turn
  if (turn == 0) {
    if (gap == 0) return {0, 0, 0, 0};                        //@ equal
    return {};                                                //@ never
  }
  long long topX = px * turn + gap * dx;                      //@ place
  long long topY = py * turn + gap * dy;                      //@ place
  long long g = gcd(topX, turn), h = gcd(topY, turn);         //@ shorten
  if (turn < 0) {
    g = -g;
    h = -h;
  }
  return {topX / g, turn / g, topY / h, turn / h};            //@ shorten
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not shorten the fractions',
      js: `
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return gap === 0 ? [0, 0, 0, 0] : [];
  const s = turn < 0 ? -1 : 1;
  return [s * (px * turn + gap * dx), s * turn, s * (py * turn + gap * dy), s * turn];
}
`,
    },
    {
      name: 'Leaves the minus below the fraction line',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return gap === 0 ? [0, 0, 0, 0] : [];
  const x = px * turn + gap * dx, y = py * turn + gap * dy, g = gcd(x, turn), h = gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
    {
      name: 'Ends the lines at their towns',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return gap === 0 ? [0, 0, 0, 0] : [];
  const other = ((ux - px) * dy - (uy - py) * dx) / turn, share = gap / turn;
  if (share < 0 || share > 1 || other < 0 || other > 1) return [];
  const x = px * turn + gap * dx, y = py * turn + gap * dy, s = turn < 0 ? -1 : 1;
  const g = s * gcd(x, turn), h = s * gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
    {
      name: 'Says that equal lines never meet',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return [];
  const x = px * turn + gap * dx, y = py * turn + gap * dy, s = turn < 0 ? -1 : 1;
  const g = s * gcd(x, turn), h = s * gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
    {
      name: 'Compares the towns to find equal lines',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace(first, second) {
  const [[px, py], [qx, qy]] = first, [[ux, uy], [vx, vy]] = second;
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return first.some((p) => second.some((q) => p[0] === q[0] && p[1] === q[1])) ? [0, 0, 0, 0] : [];
  const x = px * turn + gap * dx, y = py * turn + gap * dy, s = turn < 0 ? -1 : 1;
  const g = s * gcd(x, turn), h = s * gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
    {
      name: 'Works with slopes and gives up on upright lines',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  if (dx === 0 || ex === 0) return [];
  const gap = (ux - px) * ey - (uy - py) * ex, turn = dx * ey - dy * ex;
  if (turn === 0) return gap === 0 ? [0, 0, 0, 0] : [];
  const x = px * turn + gap * dx, y = py * turn + gap * dy, s = turn < 0 ? -1 : 1;
  const g = s * gcd(x, turn), h = s * gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
    {
      name: 'Keeps the products in 32 bits',
      js: `
function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function meetingPlace([[px, py], [qx, qy]], [[ux, uy], [vx, vy]]) {
  const m = Math.imul, dx = qx - px, dy = qy - py, ex = vx - ux, ey = vy - uy;
  const gap = (m(ux - px, ey) - m(uy - py, ex)) | 0, turn = (m(dx, ey) - m(dy, ex)) | 0;
  if (turn === 0) return gap === 0 ? [0, 0, 0, 0] : [];
  const x = (m(px, turn) + m(gap, dx)) | 0, y = (m(py, turn) + m(gap, dy)) | 0, s = turn < 0 ? -1 : 1;
  const g = s * gcd(x, turn), h = s * gcd(y, turn);
  return [x / g, turn / g, y / h, turn / h];
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the fraction as it comes out', text: 'The formula often gives numbers such as 132 over 24. Asked for is the one fraction in lowest terms, so divide top and bottom by their greatest common divisor. It also turns 0 over 24 into 0 over 1.', wrong: 'Does not shorten the fractions', shows: { first: [[1, 2], [4, 8]], second: [[0, 6], [6, 0]] } },
    { title: 'A minus in the wrong place', text: 'Swap the two towns of a line, and the sign of the bottom turns around. The place is the same, but 3 over −2 is not the form that was asked for. Turn both signs when the bottom is below 0.', wrong: 'Leaves the minus below the fraction line', shows: { first: [[1, 2], [0, 0]], second: [[4, 0], [3, 3]] } },
    { title: 'Stopping where the drawing ends', text: 'The towns only show the direction. Whether the place lies between them does not matter for lines, only for segments.', wrong: 'Ends the lines at their towns', shows: { first: [[0, 0], [2, 1]], second: [[0, 4], [3, 4]] } },
    { title: 'Forgetting that it may be one line', text: 'When the bottom is 0 the directions are equal, and that leaves two cases. A second look at a top, or at the gap, tells them apart.', wrong: 'Says that equal lines never meet', shows: { first: [[1, 0], [3, 2]], second: [[6, 5], [4, 3]] } },
    { title: 'Starting with a slope', text: 'The slope of a line is its rise divided by its step to the right, and an upright line has no step to the right. The form `a · x + b · y = c` has no such gap.', wrong: 'Works with slopes and gives up on upright lines', shows: { first: [[2, 0], [2, 5]], second: [[0, 1], [4, 3]] } },
  ],
  questions: [
    { q: 'How do I see that two lines are parallel without slopes?', a: 'Take both directions (dx, dy) and (ex, ey) and compute `dx · ey − dy · ex`. It is 0 exactly when they point the same way or the opposite way. This works for upright lines too, and nothing is divided.' },
    { q: 'Why not return decimal numbers?', a: 'A decimal number cannot hold 1/3 exactly, and two lines that are nearly parallel make small errors large. With fractions a second computer gets the same answer to the last digit. If you only want to draw the place, decimals are fine.' },
    { q: 'How large do the numbers get?', a: 'Differences reach 100,000, a product of two of them 10 billion, and a top comes close to 1 quadrillion, which is 15 digits long. So use 64 bits. JavaScript holds whole numbers exactly up to about 9 quadrillion, which is enough here.' },
    { q: 'What changes for segments instead of lines?', a: 'Work out the share for both segments. They meet only if both shares lie from 0 to 1. If the segments lie on one line, you have to compare their ends as well.' },
  ],
  related: ['do-two-segments-cross', 'left-or-right-of-a-line', 'greatest-common-divisor', 'whole-numbers-that-solve-an-equation', 'most-points-on-one-line'],
}
