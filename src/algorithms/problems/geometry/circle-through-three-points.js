const say = (v) => String(Math.round(v * 100) / 100).replace('-', '−')
const name = ([x, y]) => `(${say(x)}, ${say(y)})`
const dot = (a, b, c) => (c[0] - a[0]) * (c[0] - b[0]) + (c[1] - a[1]) * (c[1] - b[1])
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
function centre(a, b, c) {
  const k = dot(a, b, c) / (2 * turn(a, b, c)), m = middle(a, b)
  return [m[0] - (b[1] - a[1]) * k, m[1] + (b[0] - a[0]) * k]
}
const near = (p) => Math.max(...p.map(Math.abs)) < 5000
const PLATE = { type: 'plane', label: 'the places on the rim and the centre' }
// The three places, and whatever else is known by now
function plate(places, more = [], lines = [], tone = {}) {
  const points = [], at = (p) => { const i = points.findIndex((o) => o[0] === p[0] && o[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }
  const all = [...places, ...more].map(at), seen = new Set()
  return { points, lines: lines.map(([i, j, t]) => [all[i], all[j], t]).filter(([i, j]) => { const key = Math.min(i, j) * 9 + Math.max(i, j); return i !== j && !seen.has(key) && seen.add(key) }), tone: Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, [...new Set(v.map((i) => all[i]))]])) }
}

export default {
  rank: 30010,
  title: 'Circle through three points',
  known: ['circumscribed circle'],
  also: ['circumcircle of a triangle', 'circumcenter', 'find the centre of a circle from three points'],
  level: 'medium',
  parts: { geometry: 'circles' },
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'Three places on the rim of a round plate are known. Find the centre and the radius of the plate, if there is one.',

  task: [
    'Of a round plate only a piece is left. Somebody has measured three places on its rim, `a`, `b` and `c`, each as `[x, y]` in whole millimetres.',
    'Return `[x, y, r]`, the centre and the radius of the whole plate. They are often no whole numbers. An error of 0.000001 is allowed in each of them, or of one millionth of the number if it is larger than 1.',
    'Return an empty list if no single circle fits, because the three places lie on one line or some of them are the same.',
  ],
  call: {
    name: 'wholePlate',
    takes: {
      a: { type: 'int[]', label: 'First place on the rim', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
      b: { type: 'int[]', label: 'Second place', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
      c: { type: 'int[]', label: 'Third place', min: -1000, max: 1000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'double[]',
  },
  examples: [
    { in: { a: [6, 10], b: [13, 3], c: [-11, 3] }, out: [1, -2, 13], why: 'From (1, −2) it is 5 across and 12 up to the first place, and 12 across and 5 up to both others. Each time that makes 13, because 25 + 144 = 169.' },
    { in: { a: [2, 1], b: [6, 3], c: [-4, -2] }, out: [], why: 'All three lie on the line that goes up by 1 for every 2 steps to the right. A circle meets a line in two places at most.' },
    { in: { a: [1, 2], b: [4, 4], c: [9, 3] }, out: [5.5, -1.5, Math.sqrt(32.5)], why: 'The three are close together on the upper part of the rim. Seen from (5.5, −1.5), the squares of the two ways add up to 32.5 for each of them, and the root of that is about 5.70.' },
  ],
  limits: [
    { is: 'x and y from -1,000 to 1,000', so: 'With squares and products of them the numbers reach 16 billion. In Java and C++ that needs 64 bits.' },
    { is: 'Centre and radius right to six decimals', so: 'If the places are almost on one line, the radius can be hundreds of millions. Stay with whole numbers until the last division, then it is still exact enough.' },
  ],
  hints: [
    'The centre is as far from `a` as it is from `b`. Where are all the places for which that is true?',
    'They form a line. It runs through the middle between `a` and `b`, at a right angle to the line that joins them. On it you look for the place that is as far from `c`, too.',
    'You can also write down “as far from `a` as from `b`” with squares of distances. The squares of the unknown x and y are then on both sides and drop out.',
  ],
  asks: {
    views: { plate: PLATE },
    *steps({ a, b, c }) {
      const m = centre(a, b, c), r = Math.hypot(m[0] - a[0], m[1] - a[1])
      yield { say: `Three places on the rim are known: ${name(a)}, ${name(b)} and ${name(c)}.`, plate: plate([a, b, c]) }
      yield { say: 'The middle of the three is not the centre of the plate. They are not spread evenly around the rim.', plate: plate([a, b, c], [], [[0, 1, 'kept'], [1, 2, 'kept'], [0, 2, 'kept']]) }
      yield { say: `${name(m)} is right. It is ${say(r)} away from each of the three, so the answer is [${m.map(say).join(', ')}, ${say(r)}].`, plate: plate([a, b, c], [m], [[3, 0, 'good'], [3, 1, 'good'], [3, 2, 'good']], { good: [3] }) }
    },
  },
  hidden: [
    { name: 'One side upright, one level', in: { a: [-4, 3], b: [-4, 13], c: [20, 3] }, breaks: 'Working with slopes. An upright side has none, and a level one has a middle line without a slope.', catches: ['Divides by differences to get slopes'] },
    { name: 'The first side is level', in: { a: [-7, 4], b: [5, 4], c: [2, -3] }, breaks: 'The same for the middle line of the first two places, which is upright here.', catches: ['Divides by differences to get slopes'] },
    { name: 'The second side is upright', in: { a: [-4, 1], b: [6, 7], c: [6, -5] }, breaks: 'The same for the last two places.', catches: ['Divides by differences to get slopes'] },
    { name: 'A very flat piece', in: { a: [0, 0], b: [10, 1], c: [20, 0] }, breaks: 'Expecting the centre between the places. It is far outside of them, at (10, −49.5).', catches: ['Takes the farthest two as ends of a diameter', 'Takes the mean of the three places'] },
    { name: 'Spread around the rim', in: { a: [-7, 3], b: [5, 8], c: [2, -6] }, breaks: 'Taking half of the largest distance as the radius. The third place would be outside.', catches: ['Takes the farthest two as ends of a diameter'] },
    { name: 'All in one place', in: { a: [4, -2], b: [4, -2], c: [4, -2] }, breaks: 'Dividing by 0. Very many circles go through one place.', catches: ['Forgets places on one line'] },
    { name: 'The first and the last are the same', in: { a: [5, 1], b: [-3, 2], c: [5, 1] }, breaks: 'Looking for equal neighbours only. Through two places there are very many circles as well.', catches: ['Forgets places on one line'] },
    { name: 'The first two are the same', in: { a: [2, 7], b: [2, 7], c: [-1, 0] }, breaks: 'A middle line between two places that are one. It has no direction.', catches: ['Forgets places on one line'] },
    { name: 'One above the other', in: { a: [6, -9], b: [6, 4], c: [6, 0] }, breaks: 'Comparing slopes to find places on one line. Here all of them would be a division by 0.', catches: ['Forgets places on one line'] },
    { name: 'On a long slanting line', in: { a: [-999, -1000], b: [0, -1], c: [999, 998] }, breaks: 'Forgetting this case for large numbers, or losing it by rounding.', catches: ['Forgets places on one line'] },
    { name: 'The largest numbers', in: { a: [-1000, -1000], b: [1000, -900], c: [-900, 1000] }, breaks: 'Products of more than 2 billion in 32 bits.', catches: ['Keeps the products in 32 bits'] },
    { name: 'The opposite corner first', in: { a: [1000, 1000], b: [-1000, 940], c: [880, -1000] }, breaks: 'The same with the other signs.', catches: ['Keeps the products in 32 bits'] },
    { name: 'Nearly on one line', in: { a: [-1000, -1000], b: [999, 1000], c: [0, 0] }, breaks: 'Calling this a line. The radius is almost 3 million, but there is exactly one circle.', catches: ['Takes nearly straight for straight'] },
    { name: 'As close to a line as it gets', in: { a: [-800, -500], b: [797, 487], c: [187, 110] }, breaks: 'A tolerance for “on one line”, or dividing before the end. The triangle has an area of one half, and the radius is about 780 million.', catches: ['Takes nearly straight for straight'] },
    { name: 'The same in a mirror', in: { a: [-487, 797], b: [500, -800], c: [-110, 187] }, breaks: 'The same with the centre on the other side.', catches: ['Takes nearly straight for straight'] },
  ],
  random(r) {
    const spot = (k) => [r.int(-k, k), r.int(-k, k)], dice = r.int(1, 10), a = spot(9)
    if (dice === 1) return { a, b: spot(9), c: [...a] }
    if (dice <= 3) { const [x, y] = spot(4), k = r.pick([-2, -1, 2, 3]); return { a, b: [a[0] + x, a[1] + y], c: [a[0] + k * x, a[1] + k * y] } }
    const k = r.pick([9, 9, 20, 1000])
    return { a, b: spot(k), c: spot(k) }
  },
  worst: (n) => ({ a: [-1000, n % 1000], b: [1000, -1000], c: [999, 1000] }),

  approaches: [
    {
      id: 'slide-along-the-middle-line',
      name: 'Slide along the middle line of two places',
      time: 'O(1)', space: 'O(1)',
      cost: 'About twenty multiplications and additions, one division and one root.',
      idea: [
        'All places that are as far from a as from b form a line. It goes through the middle between them, at a right angle to the way from a to b. This way is (dx, dy), so the line has the direction (−dy, dx).',
        'The centre is somewhere on that line: the middle plus k times (−dy, dx). Only k is missing, and it follows from the third place. Write down that the centre is as far from c as from a, and solve for k.',
        'That gives k = (ca · cb) / (2 · d). Here ca · cb are the ways from a to c and from b to c, multiplied part by part and added. And d is the cross product of the ways from a to b and from a to c.',
        'If d is 0, the three places are on one line or not all different. Then there is no answer, so ask for that first.',
      ],
      right: 'A place on the middle line has equal distances to a and b, whatever k is. The equation for c has exactly one solution if d is not 0. So the place found is equally far from all three, and no other place is.',
      use: 'When you need the circle inside a longer program. It is short, and all numbers before the division are small and whole.',
      views: { plate: PLATE },
      *steps({ a, b, c }) {
        const d = turn(a, b, c), places = [a, b, c]
        yield { at: 'line', say: `The cross product d is ${say(d)}. ${d ? 'It is not 0, so the three are not on one line.' : 'So they are on one line, or some are the same.'}`, vars: { d }, plate: plate(places, [], [[0, 1, 'now'], [0, 2, 'now']]) }
        if (d === 0) { yield { at: 'none', say: 'No single circle goes through them. The answer is an empty list.', vars: { d }, plate: plate(places, [], [], { bad: [0, 1, 2] }) }; return [] }
        const m = middle(a, b), k = dot(a, b, c) / (2 * d), o = centre(a, b, c), r = Math.hypot(o[0] - a[0], o[1] - a[1]), far = near(o) ? [m, o] : [m]
        yield { at: 'middle', say: `The middle between the first two is ${name(m)}. The centre is somewhere on the line at a right angle there.`, vars: { d, mx: m[0], my: m[1] }, plate: plate(places, [m], [[0, 3, 'pair'], [3, 1, 'pair']], { now: [3] }) }
        yield { at: ['k', 'centre'], say: `The third place gives k = ${say(k)}. That many times ${name([a[1] - b[1], b[0] - a[0]])}, added to the middle, is ${name(o)}.`, vars: { d, k, cx: o[0], cy: o[1] }, plate: plate(places, far, [[0, 3, 'pair'], [3, 1, 'pair'], ...(near(o) ? [[3, 4, 'now']] : [])], { now: [far.length + 2] }) }
        yield { at: 'radius', say: `From there it is ${say(r)} to each of the three places.`, vars: { cx: o[0], cy: o[1] }, plate: near(o) ? plate(places, [o], [[3, 0, 'good'], [3, 1, 'good'], [3, 2, 'good']], { good: [3] }) : plate(places) }
        return [...o, r]
      },
      code: {
        python: `
from math import hypot


def whole_plate(a, b, c):
    (x, y), (u, v), (p, q) = a, b, c
    dx, dy = u - x, v - y
    d = dx * (q - y) - dy * (p - x)                          #@ line
    if d == 0:
        return []                                            #@ none
    mx, my = (x + u) / 2, (y + v) / 2                        #@ middle
    k = ((p - x) * (p - u) + (q - y) * (q - v)) / (2 * d)    #@ k
    cx, cy = mx - dy * k, my + dx * k                        #@ centre
    return [cx, cy, hypot(cx - x, cy - y)]                   #@ radius
`,
        js: `
function wholePlate(a, b, c) {
  const [x, y] = a, [u, v] = b, [p, q] = c;
  const dx = u - x, dy = v - y;
  const d = dx * (q - y) - dy * (p - x);                     //@ line
  if (d === 0) return [];                                    //@ none
  const mx = (x + u) / 2, my = (y + v) / 2;                  //@ middle
  const k = ((p - x) * (p - u) + (q - y) * (q - v)) / (2 * d);                     //@ k
  const cx = mx - dy * k, cy = my + dx * k;                  //@ centre
  return [cx, cy, Math.hypot(cx - x, cy - y)];               //@ radius
}
`,
        java: `
class Solution {
  static double[] wholePlate(int[] a, int[] b, int[] c) {
    int x = a[0], y = a[1], u = b[0], v = b[1], p = c[0], q = c[1];
    int dx = u - x, dy = v - y;
    int d = dx * (q - y) - dy * (p - x);                     //@ line
    if (d == 0) return new double[0];                        //@ none
    double mx = (x + u) / 2.0, my = (y + v) / 2.0;           //@ middle
    double k = ((p - x) * (p - u) + (q - y) * (q - v)) / (2.0 * d);                //@ k
    double cx = mx - dy * k, cy = my + dx * k;               //@ centre
    return new double[] {cx, cy, Math.hypot(cx - x, cy - y)};                      //@ radius
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<double> wholePlate(const vector<int>& a, const vector<int>& b,
                          const vector<int>& c) {
  int x = a[0], y = a[1], u = b[0], v = b[1], p = c[0], q = c[1];
  int dx = u - x, dy = v - y;
  int d = dx * (q - y) - dy * (p - x);                       //@ line
  if (d == 0) return {};                                     //@ none
  double mx = (x + u) / 2.0, my = (y + v) / 2.0;             //@ middle
  double k = ((p - x) * (p - u) + (q - y) * (q - v)) / (2.0 * d);                  //@ k
  double cx = mx - dy * k, cy = my + dx * k;                 //@ centre
  return {cx, cy, hypot(cx - x, cy - y)};                    //@ radius
}
`,
      },
    },
    {
      id: 'subtract-the-equations',
      name: 'Two equations without squares',
      time: 'O(1)', space: 'O(1)',
      cost: 'A fixed number of steps again. The products are larger than in the other way, because squares of distances are multiplied with differences.',
      idea: [
        'Move everything so that a lies at (0, 0). Then b is at (u, v) and c at (p, q), and the unknown centre is at (x, y).',
        'The centre is as far from a as from b: x² + y² = (x − u)² + (y − v)². Multiply out, and x² and y² stand on both sides. What remains is 2ux + 2vy = s, where s = u² + v².',
        'In the same way the third place gives 2px + 2qy = t, where t = p² + q². Two equations of this kind are solved with three cross products: d = 2(uq − vp), x = (qs − vt) / d and y = (ut − ps) / d.',
        'The root of x² + y² is the radius, since a is at (0, 0). At the end add the old place of a to the centre.',
      ],
      right: 'Each equation says exactly that two distances are equal, with nothing lost by dropping the squares. Two lines that are not side by side meet in one place. They are side by side only if d is 0, which means that the three places are on one line.',
      use: 'The pattern to remember, because it grows. For a ball through four points in space it gives three equations with three unknowns.',
      views: { plate: PLATE },
      *steps({ a, b, c }) {
        const [u, v, p, q] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], moved = [[0, 0], [u, v], [p, q]], d = 2 * (u * q - v * p), s = u * u + v * v, t = p * p + q * q
        yield { at: 'move', say: `Move the first place to (0, 0). The other two are at ${name(moved[1])} and ${name(moved[2])} then.`, vars: { u, v, p, q }, plate: plate(moved, [], [], { now: [0] }) }
        yield { at: 'line', say: `d is 2 · (${say(u)} · ${say(q)} − ${say(v)} · ${say(p)}) = ${say(d)}.${d ? ' It is not 0, so there is one answer.' : ' So there is no answer.'}`.replace(/− −(\d+)/g, '− (−$1)').replace(/· −(\d+)/g, '· (−$1)'), vars: { d }, plate: plate(moved, [], [[0, 1, 'now'], [0, 2, 'now']]) }
        if (d === 0) { yield { at: 'none', say: 'Return an empty list.', vars: { d }, plate: plate(moved, [], [], { bad: [0, 1, 2] }) }; return [] }
        const x = (q * s - v * t) / d, y = (u * t - p * s) / d, o = [x, y], r = Math.hypot(x, y)
        yield { at: 'squares', say: `The squares of the distances from (0, 0) are ${s} and ${t}.`, vars: { s, t }, plate: plate(moved, [], [[0, 1, 'pair'], [0, 2, 'pair']]) }
        yield { at: 'solve', say: `The two equations give x = ${say(x)} and y = ${say(y)}. That is the centre, seen from the first place.`, vars: { x, y }, plate: near(o) ? plate(moved, [o], [[3, 0, 'good'], [3, 1, 'good'], [3, 2, 'good']], { now: [3] }) : plate(moved) }
        const back = [a[0] + x, a[1] + y]
        yield { at: 'back', say: `Move everything back. The centre is ${name(back)}, and the radius is ${say(r)}.`, vars: { x, y }, plate: near(o) ? plate([a, b, c], [back], [[3, 0, 'good'], [3, 1, 'good'], [3, 2, 'good']], { good: [3] }) : plate([a, b, c]) }
        return [...back, r]
      },
      code: {
        python: `
from math import hypot


def whole_plate(a, b, c):
    u, v = b[0] - a[0], b[1] - a[1]                          #@ move
    p, q = c[0] - a[0], c[1] - a[1]                          #@ move
    d = 2 * (u * q - v * p)                                  #@ line
    if d == 0:
        return []                                            #@ none
    s, t = u * u + v * v, p * p + q * q                      #@ squares
    x, y = (q * s - v * t) / d, (u * t - p * s) / d          #@ solve
    return [a[0] + x, a[1] + y, hypot(x, y)]                 #@ back
`,
        js: `
function wholePlate(a, b, c) {
  const u = b[0] - a[0], v = b[1] - a[1];                    //@ move
  const p = c[0] - a[0], q = c[1] - a[1];                    //@ move
  const d = 2 * (u * q - v * p);                             //@ line
  if (d === 0) return [];                                    //@ none
  const s = u * u + v * v, t = p * p + q * q;                //@ squares
  const x = (q * s - v * t) / d, y = (u * t - p * s) / d;    //@ solve
  return [a[0] + x, a[1] + y, Math.hypot(x, y)];             //@ back
}
`,
        java: `
class Solution {
  static double[] wholePlate(int[] a, int[] b, int[] c) {
    long u = b[0] - a[0], v = b[1] - a[1];                   //@ move
    long p = c[0] - a[0], q = c[1] - a[1];                   //@ move
    long d = 2 * (u * q - v * p);                            //@ line
    if (d == 0) return new double[0];                        //@ none
    long s = u * u + v * v, t = p * p + q * q;               //@ squares
    double x = (double) (q * s - v * t) / d;                 //@ solve
    double y = (double) (u * t - p * s) / d;                 //@ solve
    return new double[] {a[0] + x, a[1] + y, Math.hypot(x, y)};                    //@ back
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<double> wholePlate(const vector<int>& a, const vector<int>& b,
                          const vector<int>& c) {
  long long u = b[0] - a[0], v = b[1] - a[1];                //@ move
  long long p = c[0] - a[0], q = c[1] - a[1];                //@ move
  long long d = 2 * (u * q - v * p);                         //@ line
  if (d == 0) return {};                                     //@ none
  long long s = u * u + v * v, t = p * p + q * q;            //@ squares
  double x = double(q * s - v * t) / d;                      //@ solve
  double y = double(u * t - p * s) / d;                      //@ solve
  return {a[0] + x, a[1] + y, hypot(x, y)};                  //@ back
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the mean of the three places',
      js: `
function wholePlate(a, b, c) {
  if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return [];
  const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3;
  return [x, y, Math.hypot(a[0] - x, a[1] - y)];
}
`,
    },
    {
      name: 'Divides by differences to get slopes',
      js: `
function wholePlate(a, b, c) {
  const m = (b[1] - a[1]) / (b[0] - a[0]), k = (c[1] - b[1]) / (c[0] - b[0]);
  if (m === k || (a[0] === b[0] && a[1] === b[1]) || (c[0] === b[0] && c[1] === b[1])) return [];
  const x = (m * k * (a[1] - c[1]) + k * (a[0] + b[0]) - m * (b[0] + c[0])) / (2 * (k - m));
  const y = (a[1] + b[1]) / 2 - (x - (a[0] + b[0]) / 2) / m;
  return [x, y, Math.hypot(a[0] - x, a[1] - y)];
}
`,
    },
    {
      name: 'Takes the farthest two as ends of a diameter',
      js: `
function wholePlate(a, b, c) {
  if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) return [];
  const far = ([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [p, q] = [[a, b], [b, c], [a, c]].sort((s, t) => far(t) - far(s))[0];
  return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, far([p, q]) / 2];
}
`,
    },
    {
      name: 'Forgets places on one line',
      js: `
function wholePlate(a, b, c) {
  const u = b[0] - a[0], v = b[1] - a[1], p = c[0] - a[0], q = c[1] - a[1];
  const d = 2 * (u * q - v * p), s = u * u + v * v, t = p * p + q * q;
  const x = (q * s - v * t) / d, y = (u * t - p * s) / d;
  return [a[0] + x, a[1] + y, Math.hypot(x, y)];
}
`,
    },
    {
      name: 'Takes nearly straight for straight',
      js: `
function wholePlate(a, b, c) {
  const u = b[0] - a[0], v = b[1] - a[1], p = c[0] - a[0], q = c[1] - a[1];
  const d = 2 * (u * q - v * p), s = u * u + v * v, t = p * p + q * q;
  if (Math.abs(d) <= 0.001 * Math.sqrt(s * t)) return [];
  const x = (q * s - v * t) / d, y = (u * t - p * s) / d;
  return [a[0] + x, a[1] + y, Math.hypot(x, y)];
}
`,
    },
    {
      name: 'Keeps the products in 32 bits',
      js: `
function wholePlate(a, b, c) {
  const u = b[0] - a[0], v = b[1] - a[1], p = c[0] - a[0], q = c[1] - a[1];
  const d = 2 * (u * q - v * p), s = u * u + v * v, t = p * p + q * q;
  if (d === 0) return [];
  const x = ((q * s - v * t) | 0) / d, y = ((u * t - p * s) | 0) / d;
  return [a[0] + x, a[1] + y, Math.hypot(x, y)];
}
`,
    },
  ],
  mistakes: [
    { title: 'The mean is not the centre', text: 'The mean of the three places is where a triangle of cardboard would balance. It is equally far from the corners only if all sides have the same length.', wrong: 'Takes the mean of the three places', shows: { a: [0, 0], b: [6, 0], c: [0, 2] } },
    { title: 'Slopes need a division', text: 'The slope of an upright side does not exist, and the middle line of a level side has none either. Work with differences and cross products, then no direction is special.', wrong: 'Divides by differences to get slopes', shows: { a: [-3, 2], b: [7, 2], c: [4, 5] } },
    { title: 'A tolerance for “on one line”', text: 'The cross product of whole numbers is a whole number, so you can compare it with 0 exactly. With a tolerance you throw away large circles that do exist.', wrong: 'Takes nearly straight for straight', shows: { a: [0, 0], b: [500, 1], c: [999, 2] } },
    { title: 'Dividing too early', text: 'If you divide first and then subtract two nearly equal results, the digits that count are lost. Keep everything whole and divide once at the end.' },
  ],
  questions: [
    { q: 'Is there a formula for the radius alone?', a: 'Yes. Multiply the lengths of the three sides and divide by four times the area of the triangle. In sample 1 twice the area is 168 and the radius comes out as 13. You do not get the centre from it.' },
    { q: 'When does the centre lie outside the triangle?', a: 'When one of its angles is larger than a right angle. At exactly a right angle it is the middle of the longest side, and with three smaller angles it is inside.' },
    { q: 'How do you check a fourth place?', a: 'Compare its squared distance from the centre with the squared radius. To stay with whole numbers, multiply both by d² first. There is also a single determinant of the four places that is 0 exactly if they share a circle.' },
    { q: 'What if somebody has measured twenty places, each a little wrong?', a: 'Then no circle fits all of them, and you look for the one with the smallest errors. Each place gives one equation without squares as above, and twenty equations with three unknowns are solved by least squares.' },
    { q: 'Where else is this circle needed?', a: 'In the smallest circle around many points, which is fixed by two or three of them. And for good meshes of triangles, where no other point may lie inside the circle of any triangle.' },
  ],
  related: ['smallest-circle-around-all-points', 'how-do-two-circles-lie', 'where-do-two-lines-meet', 'do-all-points-lie-on-one-line', 'pointed-right-or-blunt'],
}
