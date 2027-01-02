const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sign = (v) => String(v).replace('-', '−')
const name = ([x, y]) => `(${sign(x)}, ${sign(y)})`
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const within = ([x, y], [u, v], [p, q]) => Math.min(x, u) <= p && p <= Math.max(x, u) && Math.min(y, v) <= q && q <= Math.max(y, v)
const hit = (a, b, c) => turn(a, b, c) === 0 && within(a, b, c)
// The cable with the first `done` holes judged, and the corners of its box if asked for
function wall({ socket, lamp, holes }, done = 0, now = -1, box = false) {
  const points = [], at = (p) => { const i = points.findIndex((o) => o[0] === p[0] && o[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }
  const [s, l] = [at(socket), at(lamp)], spots = holes.map(at), lines = s === l ? [] : [[s, l, 'kept']]
  if (box && socket[0] !== lamp[0] && socket[1] !== lamp[1]) { const c = at([lamp[0], socket[1]]), d = at([socket[0], lamp[1]]); lines.push([s, c, 'pair'], [c, l, 'pair'], [l, d, 'pair'], [d, s, 'pair']) }
  const good = [...new Set(spots.slice(0, done).filter((_, i) => hit(socket, lamp, holes[i])))], bad = [...new Set(spots.slice(0, done).filter((_, i) => !hit(socket, lamp, holes[i])))], look = now < 0 ? [] : [spots[now]]
  return { points, lines, tone: { now: look, good: good.filter((i) => !look.includes(i)), bad: bad.filter((i) => !look.includes(i)) } }
}
const answers = ({ socket, lamp, holes }, done) => ({ cells: holes.map((h, i) => (i < done ? (hit(socket, lamp, h) ? 'yes' : 'no') : '?')), tone: { now: done ? [done - 1] : [] } })
const VIEWS = { wall: { type: 'plane', label: 'the cable and the holes' }, out: { type: 'row', label: 'does the hole hit the cable' } }

// Holes on a long cable, right beside it and behind its ends
function along(r, n, socket, lamp) {
  const g = gcd(lamp[0] - socket[0], lamp[1] - socket[1]), dx = (lamp[0] - socket[0]) / g, dy = (lamp[1] - socket[1]) / g, fit = (v) => Math.max(-30000000, Math.min(30000000, v))
  return { socket, lamp, holes: range(0, n).map((i) => { const k = i % 5 === 4 ? r.pick([-3, -2, -1, g + 1, g + 2, g + 3]) : r.int(0, g), off = i % 5 === 3 ? r.pick([-1, 1]) : 0; return [fit(socket[0] + k * dx), fit(socket[1] + k * dy + off)] }) }
}

export default {
  rank: 30005,
  title: 'Does the point lie on the segment',
  known: ['cross product'],
  also: ['point on line segment', 'is a point between two points'],
  level: 'easy',
  parts: { geometry: 'points-and-lines' },
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'A straight piece of line ends at two given places. Say for many points whether they lie exactly on it.',

  task: [
    'A cable runs inside a wall, straight from `socket` to `lamp`. You would like to drill at the places `holes`. All places are given as `[x, y]` in thousandths of a millimetre.',
    'Return a list with one answer for each hole: `true` if it lies exactly on the cable, and `false` if not. Cable and holes have no thickness here.',
    'Both ends belong to the cable. Socket and lamp may also be at the same place. Then the cable is only this one point.',
  ],
  call: {
    name: 'hitsTheCable',
    takes: {
      socket: { type: 'int[]', label: 'Place of the socket', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      lamp: { type: 'int[]', label: 'Place of the lamp', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      holes: { type: 'int[][]', label: 'Places of the holes', min: -30000000, max: 30000000, least: 1, upTo: 100000, wide: 2, most: 6 },
    },
    gives: 'bool[]',
    valid({ holes }) { if (holes.some((h) => h.length !== 2)) return 'Every hole needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { socket: [2, 1], lamp: [14, 9], holes: [[8, 5], [11, 4], [17, 11], [14, 9]] }, out: [true, false, false, true], why: 'The cable goes 2 up for every 3 to the right. So it meets (8, 5) in the middle. At (11, 4) it is 3 higher than the hole. (17, 11) has the right direction but lies behind the lamp, and (14, 9) is the lamp itself.' },
    { in: { socket: [4, 7], lamp: [4, -2], holes: [[4, 0], [4, 8], [3, 0]] }, out: [true, false, false], why: 'This cable runs straight down. (4, 8) is above the socket, and (3, 0) is beside the cable.' },
    { in: { socket: [5, 5], lamp: [5, 5], holes: [[5, 5], [6, 6]] }, out: [true, false], why: 'Both ends are at one place, so only a hole exactly there hits.' },
  ],
  limits: [
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'Products of two differences reach 3.6 quadrillion. Java and C++ need 64 bits for them, and JavaScript still holds them exactly.' },
    { is: 'Up to 100,000 holes', so: 'One fixed check for each hole is enough. Walking along the cable for every hole could take millions of steps each time.' },
  ],
  hints: [
    'A hole on the cable lies on the endless line through socket and lamp. How do you compare two directions without a division?',
    'The cross product of the ways from the socket to the lamp and from the socket to the hole is 0 exactly if both have the same or the opposite direction.',
    'On the line there are also places in front of the socket and behind the lamp. Between which values must x and y of the hole be?',
  ],
  asks: {
    views: VIEWS,
    *steps(input) {
      const { socket, lamp, holes } = input
      yield { say: `The cable runs from ${name(socket)} to ${name(lamp)}. There are ${holes.length} places where you would like to drill.`, wall: wall(input), out: answers(input, 0) }
      for (const [i, h] of holes.entries()) yield { say: hit(socket, lamp, h) ? `${name(h)} is on the cable${h.every((v, k) => v === lamp[k]) ? ', because its end belongs to it' : ''}.` : turn(socket, lamp, h) === 0 ? `${name(h)} is on the same line, but the cable does not reach that far.` : `${name(h)} is beside the cable.`, wall: wall(input, i + 1, i), out: answers(input, i + 1) }
    },
  },
  hidden: [
    { name: 'A falling cable', in: { socket: [-3, 8], lamp: [9, -1], holes: [[1, 5], [5, 2], [13, -4], [2, 4], [-7, 11], [-3, 8]] }, breaks: 'Expecting both coordinates to grow. Here y gets smaller while x gets larger.', catches: ['Takes the ends in the given order', 'Only asks for the line', 'Leaves out the ends'] },
    { name: 'From right to left', in: { socket: [10, 6], lamp: [-5, 1], holes: [[7, 5], [-5, 1], [4, 3], [13, 7], [-2, 2], [-8, 0]] }, breaks: 'Comparing x with the socket first and the lamp second, in this order.', catches: ['Takes the ends in the given order'] },
    { name: 'A level cable', in: { socket: [-6, 2], lamp: [7, 2], holes: [[0, 2], [8, 2], [-7, 2], [3, 3], [-6, 2]] }, breaks: 'Forgetting to look at both sides, and a hole at the socket, where a slope would be 0 divided by 0.', catches: ['Only asks for the line', 'Leaves out the ends'] },
    { name: 'An upright cable', in: { socket: [3, -5], lamp: [3, 4], holes: [[3, 5], [3, 4], [3, 0], [4, 0], [3, -6]] }, breaks: 'Looking at x only. All holes of this line have the same x.', catches: ['Compares only x with the ends', 'Only asks for the line'] },
    { name: 'Upwards, with a hole further up', in: { socket: [-2, 9], lamp: [-2, 1], holes: [[-2, 10], [-2, 0], [-2, 5]] }, breaks: 'The same for a cable that runs down.', catches: ['Compares only x with the ends'] },
    { name: 'One hole at the lamp', in: { socket: [-9, 2], lamp: [13, -28], holes: [[13, -28]] }, breaks: 'Leaving out the second end of the cable. Decimals miss it as well: for x = 13 they give the height −27.999999999999996.', catches: ['Leaves out the ends', 'Takes the ends in the given order', 'Works out the height with decimals'] },
    { name: 'Socket and lamp at one place', in: { socket: [-4, 9], lamp: [-4, 9], holes: [[-4, 9], [-4, 8], [-5, 9], [4, -9]] }, breaks: 'Every cross product is 0 here, and a common divisor is 0 as well.', catches: ['Only asks for the line', 'Leaves out the ends'] },
    { name: 'Inside the box, beside the cable', in: { socket: [0, 0], lamp: [21, 27], holes: [[0, 27], [21, 0], [11, 14], [10, 13], [14, 18], [21, 27]] }, breaks: 'Comparing only with the smallest and largest x and y.', catches: ['Only asks for the box', 'Works out the height with decimals'] },
    { name: 'Just beyond 32 bits', in: { socket: [0, 0], lamp: [131072, 131072], holes: [[40000, 72768], [65536, 65536], [100000, 67232]] }, breaks: 'Products in 32 bits. The cross product of the first hole is 4,294,967,296, and there it turns into 0.', catches: ['Keeps the products in 32 bits'] },
    { name: 'A long upright box', in: { socket: [-65536, -65536], lamp: [65536, 196608], holes: [[0, 0], [0, 65536], [-65536, 131072]] }, breaks: 'The same with a steeper cable.', catches: ['Keeps the products in 32 bits'] },
    { name: 'Missed by a hair', in: { socket: [-30000000, -30000000], lamp: [30000000, 29999999], holes: [[-29999999, -29999999], [29999999, 29999998], [30000000, 29999999], [-30000000, -30000000], [0, 0]] }, breaks: 'Any tolerance, and distances with decimals. The first two holes miss the cable by about 0.00000001.', catches: ['Adds up two distances'] },
    { name: 'Exact on a long cable', in: { socket: [30000000, -30000000], lamp: [-30000000, 29999997], holes: [[10000000, -10000001], [0, -1], [0, -2], [10000000, -10000000]] }, breaks: 'The same the other way round. Only the first hole hits, and the others are less than one thousandth of a millimetre beside the cable.', catches: ['Adds up two distances'] },
    { name: 'Largest size, a slanting cable', size: 100000, make: (r, n) => along(r, n, [29999968, 602041], [-29000001, -602040]), breaks: 'Holes on the cable, one thousandth beside it and behind both ends, in any order. The cable goes 49 across for every 1 down, and 1/49 is not exact as a decimal number.', catches: ['Only asks for the line', 'Only asks for the box', 'Adds up two distances', 'Takes the ends in the given order', 'Works out the height with decimals'] },
    { name: 'Largest size, an upright cable', size: 100000, make: (r, n) => along(r, n, [12345678, 29999000], [12345678, -29999000]), breaks: 'Walking along the cable for each hole. It is almost 60 million steps long.', catches: ['Compares only x with the ends', 'Takes the ends in the given order'] },
    { name: 'Largest size, round numbers', size: 100000, make: (r, n) => ({ socket: [-65536 * 400, -65536 * 300], lamp: [65536 * 400, 65536 * 300], holes: range(0, n).map((i) => { const k = r.int(-100, 100); return [65536 * 4 * k, 65536 * (3 * k + (i % 3 ? 0 : r.int(-3, 3)))] }) }), breaks: 'Products in 32 bits once more. All of these are multiples of 4,294,967,296.', catches: ['Keeps the products in 32 bits'] },
  ],
  random(r, n) {
    const a = [r.int(-5, 5), r.int(-5, 5)], [dx, dy] = r.pick([[1, 2], [2, -1], [3, 1], [0, 1], [-1, 0], [-1, -1], [-2, 3], [0, 0]]), k = r.int(1, 3), b = [a[0] + k * dx, a[1] + k * dy]
    return { socket: a, lamp: b, holes: range(0, n ?? r.int(1, 6)).map(() => { const t = r.int(-1, k + 1); return r.chance(0.7) ? [a[0] + t * dx, a[1] + t * dy] : [r.int(-7, 7), r.int(-7, 7)] }) }
  },
  worst: (n) => ({ socket: [-30000000, -29999999], lamp: [30000000, 29999999], holes: range(0, n).map((i) => [30000000 - i, 29999999 - i]) }),

  approaches: [
    {
      id: 'count-the-steps',
      name: 'Count whole steps from the socket',
      time: 'O(n)', space: 'O(1)',
      cost: 'One greatest common divisor at the beginning, which takes fewer than 40 divisions. Then a division and a few comparisons for each hole. The list of answers is not counted as extra memory.',
      idea: [
        'The cable meets places with whole numbers at equal distances. Divide the whole way (u − x, v − y) by the greatest common divisor of its two parts, and you have the way from one such place to the next. The divisor is the number of steps.',
        'For a hole calculate how many steps it would be from the socket. Take x for that, or y if the cable is upright and x never changes.',
        'The number must be at least 0 and at most the number of steps. Then go that many steps from the socket and see whether you are at the hole.',
        'If socket and lamp are at the same place, there is no step at all. So treat this case first.',
      ],
      right: 'The shortened way has no common divisor left, so between two steps there is no place with whole numbers. Every hole on the cable is therefore a whole number of steps away from the socket, and the last check finds all others.',
      use: 'When you also want to know where on the cable the hole is, for example how far from the socket.',
      views: VIEWS,
      *steps(input) {
        const { socket, lamp, holes } = input, [x, y] = socket, steps = gcd(lamp[0] - x, lamp[1] - y)
        if (steps === 0) {
          yield { at: 'point', say: 'Socket and lamp are at the same place. Just compare each hole with it.', vars: { steps }, wall: wall(input, holes.length), out: answers(input, holes.length) }
          return holes.map((h) => hit(socket, lamp, h))
        }
        const dx = (lamp[0] - x) / steps, dy = (lamp[1] - y) / steps
        yield { at: 'steps', say: `The way to the lamp is ${name([lamp[0] - x, lamp[1] - y])}. The common divisor is ${steps}, so it is ${steps} step${steps === 1 ? '' : 's'} of ${name([dx, dy])}.`, vars: { steps, dx, dy }, wall: wall(input), out: answers(input, 0) }
        for (const [i, [p, q]] of holes.entries()) {
          const k = dx ? Math.floor((p - x) / dx) : Math.floor((q - y) / dy), to = [x + k * dx, y + k * dy], ok = k >= 0 && k <= steps
          yield { at: ['count', 'answer'], say: `For ${name([p, q])} k is ${sign(k)}. ${!ok ? `That is not between 0 and ${steps}, so no.` : to[0] === p && to[1] === q ? 'That many steps lead exactly there, so yes.' : `That many steps lead to ${name(to)}, so no.`}`, vars: { steps, dx, dy, p, q, k }, wall: wall(input, i + 1, i), out: answers(input, i + 1) }
        }
        return holes.map((h) => hit(socket, lamp, h))
      },
      code: {
        python: `
from math import gcd


def hits_the_cable(socket, lamp, holes):
    (x, y), (u, v) = socket, lamp
    steps = gcd(u - x, v - y)
    if steps == 0:
        return [p == x and q == y for p, q in holes]         #@ point
    dx, dy = (u - x) // steps, (v - y) // steps              #@ steps
    out = []
    for p, q in holes:
        k = (p - x) // dx if dx else (q - y) // dy           #@ count
        out.append(0 <= k <= steps and x + k * dx == p and y + k * dy == q)        #@ answer
    return out
`,
        js: `
function hitsTheCable([x, y], [u, v], holes) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const steps = gcd(u - x, v - y);
  if (steps === 0) return holes.map(([p, q]) => p === x && q === y);               //@ point
  const dx = (u - x) / steps, dy = (v - y) / steps;          //@ steps
  return holes.map(([p, q]) => {
    const k = Math.floor(dx ? (p - x) / dx : (q - y) / dy);  //@ count
    return k >= 0 && k <= steps && x + k * dx === p && y + k * dy === q;           //@ answer
  });
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static boolean[] hitsTheCable(int[] socket, int[] lamp, int[][] holes) {
    int x = socket[0], y = socket[1];
    int steps = gcd(lamp[0] - x, lamp[1] - y);
    boolean[] out = new boolean[holes.length];
    int dx = steps == 0 ? 0 : (lamp[0] - x) / steps;         //@ steps
    int dy = steps == 0 ? 0 : (lamp[1] - y) / steps;         //@ steps
    for (int i = 0; i < holes.length; i++) {
      int p = holes[i][0], q = holes[i][1], k = 0;           // 0 if both ends are one place
      if (steps == 0) k = 0;                                 //@ point
      else k = dx != 0 ? (p - x) / dx : (q - y) / dy;        //@ count
      out[i] = k >= 0 && k <= steps && x + k * dx == p && y + k * dy == q;         //@ answer
    }
    return out;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<bool> hitsTheCable(const vector<int>& socket, const vector<int>& lamp,
                          const vector<vector<int>>& holes) {
  int x = socket[0], y = socket[1];
  int steps = gcd(lamp[0] - x, lamp[1] - y);
  int dx = steps == 0 ? 0 : (lamp[0] - x) / steps;           //@ steps
  int dy = steps == 0 ? 0 : (lamp[1] - y) / steps;           //@ steps
  vector<bool> out;
  for (auto& hole : holes) {
    int p = hole[0], q = hole[1], k = 0;
    if (steps == 0) k = 0;               // both ends are one place //@ point
    else k = dx != 0 ? (p - x) / dx : (q - y) / dy;          //@ count
    out.push_back(k >= 0 && k <= steps && x + k * dx == p && y + k * dy == q);     //@ answer
  }
  return out;
}
`,
      },
    },
    {
      id: 'line-and-box',
      name: 'On the line, and between both ends',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications, a few subtractions and four comparisons for each hole. Nothing is divided.',
      idea: [
        'Two things have to be true. The hole must lie on the endless line through socket and lamp, and on this line it must not be in front of the socket or behind the lamp.',
        'For the first one take the cross product (u − x) · (q − y) − (v − y) · (p − x). It compares the slopes of two ways without dividing, and it is 0 exactly if the directions fit.',
        'For the second one draw the upright box with socket and lamp in two corners. A place on the line is on the cable exactly if it is in this box: x between the two values of x, and y between the two values of y.',
        'Each condition alone is not enough. Far behind the lamp the line goes on, and in the box there is much room beside the cable.',
      ],
      right: 'If the cross product is 0, the hole is on the line. Going along the line, x and y only grow or only fall, or stay the same. So the part of the line in the box is exactly the part between both ends. If socket and lamp are at one place, the box is only this point.',
      use: 'Inside larger tasks, for example when two segments touch, or when a point is on the edge of a polygon.',
      views: VIEWS,
      *steps(input) {
        const { socket, lamp, holes } = input, [x, y] = socket, [u, v] = lamp, [left, right, low, high] = [Math.min(x, u), Math.max(x, u), Math.min(y, v), Math.max(y, v)]
        yield { at: 'box', say: `The box around the cable goes from ${sign(left)} to ${sign(right)} in x and from ${sign(low)} to ${sign(high)} in y.`, vars: { left, right, low, high }, wall: wall(input, 0, -1, true), out: answers(input, 0) }
        for (const [i, h] of holes.entries()) {
          const [p, q] = h, cross = turn(socket, lamp, h), inside = within(socket, lamp, h)
          yield { at: ['line', 'inside', 'answer'], say: `${name(h)} has the cross product ${sign(cross)}, so it is ${cross ? 'not ' : ''}on the line. It is ${inside ? 'in' : 'outside'} the box. The answer is ${cross === 0 && inside ? 'yes' : 'no'}.`, vars: { p, q, cross, inside }, wall: wall(input, i + 1, i, true), out: answers(input, i + 1) }
        }
        return holes.map((h) => hit(socket, lamp, h))
      },
      code: {
        python: `
def hits_the_cable(socket, lamp, holes):
    (x, y), (u, v) = socket, lamp
    left, right = min(x, u), max(x, u)                       #@ box
    low, high = min(y, v), max(y, v)                         #@ box
    out = []
    for p, q in holes:
        cross = (u - x) * (q - y) - (v - y) * (p - x)        #@ line
        inside = left <= p <= right and low <= q <= high     #@ inside
        out.append(cross == 0 and inside)                    #@ answer
    return out
`,
        js: `
function hitsTheCable([x, y], [u, v], holes) {
  const left = Math.min(x, u), right = Math.max(x, u);       //@ box
  const low = Math.min(y, v), high = Math.max(y, v);         //@ box
  return holes.map(([p, q]) => {
    const cross = (u - x) * (q - y) - (v - y) * (p - x);     //@ line
    const inside = left <= p && p <= right && low <= q && q <= high;               //@ inside
    return cross === 0 && inside;                            //@ answer
  });
}
`,
        java: `
class Solution {
  static boolean[] hitsTheCable(int[] socket, int[] lamp, int[][] holes) {
    long x = socket[0], y = socket[1], u = lamp[0], v = lamp[1];
    long left = Math.min(x, u), right = Math.max(x, u);      //@ box
    long low = Math.min(y, v), high = Math.max(y, v);        //@ box
    boolean[] out = new boolean[holes.length];
    for (int i = 0; i < holes.length; i++) {
      int p = holes[i][0], q = holes[i][1];
      long cross = (u - x) * (q - y) - (v - y) * (p - x);    //@ line
      boolean inside = left <= p && p <= right && low <= q && q <= high;           //@ inside
      out[i] = cross == 0 && inside;                         //@ answer
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<bool> hitsTheCable(const vector<int>& socket, const vector<int>& lamp,
                          const vector<vector<int>>& holes) {
  long long x = socket[0], y = socket[1], u = lamp[0], v = lamp[1];
  long long left = min(x, u), right = max(x, u);             //@ box
  long long low = min(y, v), high = max(y, v);               //@ box
  vector<bool> out;
  for (auto& hole : holes) {
    long long p = hole[0], q = hole[1];
    long long cross = (u - x) * (q - y) - (v - y) * (p - x); //@ line
    bool inside = left <= p && p <= right && low <= q && q <= high;                //@ inside
    out.push_back(cross == 0 && inside);                     //@ answer
  }
  return out;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only asks for the line',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => (u - x) * (q - y) === (v - y) * (p - x));
}
`,
    },
    {
      name: 'Only asks for the box',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => Math.min(x, u) <= p && p <= Math.max(x, u) && Math.min(y, v) <= q && q <= Math.max(y, v));
}
`,
    },
    {
      name: 'Works out the height with decimals',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => (u === x || y + (v - y) / (u - x) * (p - x) === q)
    && Math.min(x, u) <= p && p <= Math.max(x, u) && Math.min(y, v) <= q && q <= Math.max(y, v));
}
`,
    },
    {
      name: 'Leaves out the ends',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => (u - x) * (q - y) === (v - y) * (p - x) && (p - x) * (p - u) + (q - y) * (q - v) < 0);
}
`,
    },
    {
      name: 'Takes the ends in the given order',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => (u - x) * (q - y) === (v - y) * (p - x) && x <= p && p <= u && y <= q && q <= v);
}
`,
    },
    {
      name: 'Compares only x with the ends',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => (u - x) * (q - y) === (v - y) * (p - x) && Math.min(x, u) <= p && p <= Math.max(x, u));
}
`,
    },
    {
      name: 'Adds up two distances',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => Math.abs(Math.hypot(p - x, q - y) + Math.hypot(u - p, v - q) - Math.hypot(u - x, v - y)) < 1e-6);
}
`,
    },
    {
      name: 'Keeps the products in 32 bits',
      js: `
function hitsTheCable([x, y], [u, v], holes) {
  return holes.map(([p, q]) => Math.imul(u - x, q - y) === Math.imul(v - y, p - x)
    && Math.min(x, u) <= p && p <= Math.max(x, u) && Math.min(y, v) <= q && q <= Math.max(y, v));
}
`,
    },
  ],
  mistakes: [
    { title: 'The line goes on behind the lamp', text: 'A cross product of 0 only says that the three places are on one line. The hole can still be in front of the socket or behind the lamp.', wrong: 'Only asks for the line', shows: { socket: [0, 1], lamp: [4, 3], holes: [[2, 2], [6, 4]] } },
    { title: 'The first end is not always the smaller one', text: 'The cable can also run to the left or down. So compare with the smaller and the larger value, not with the first and the second.', wrong: 'Takes the ends in the given order', shows: { socket: [8, 1], lamp: [2, 4], holes: [[4, 3]] } },
    { title: 'x alone is not enough', text: 'For an upright cable every hole on the line has the same x. Without looking at y you would say yes to all of them.', wrong: 'Compares only x with the ends', shows: { socket: [1, 2], lamp: [1, 6], holes: [[1, 9], [1, 4]] } },
    { title: 'Decimals for the height', text: 'You could work out how high the cable is at the x of the hole and compare that with y. But most slopes are not exact as decimal numbers, so many holes on the cable seem to miss it by a tiny bit. And an upright cable has no slope. Multiply crosswise instead, then all numbers stay whole.', wrong: 'Works out the height with decimals', shows: { socket: [1, 3], lamp: [23, -27], holes: [[12, -12]] } },
  ],
  questions: [
    { q: 'Is there a check without the box?', a: 'Yes. Look from the hole at both ends: the cross product of the two ways must be 0, and their dot product must be 0 or below. Below 0 means that the ends are in opposite directions, so the hole is between them.' },
    { q: 'Why is a tolerance a bad idea here?', a: 'All numbers are whole, so the cross product is exact. On a long cable a hole can miss by 0.00000001, and no tolerance tells that from a hit. With measured decimals you do need one, and then you compare the distance from the cable with it.' },
    { q: 'What if the cable has a thickness?', a: 'Then ask for the distance from the hole to the nearest place of the cable, and compare it with half the thickness. That nearest place is an end or the foot of a right angle on the cable.' },
    { q: 'How does it work in space?', a: 'The cross product has three parts there, and all of them have to be 0. The box gets a third direction. Nothing else changes.' },
  ],
  related: ['left-or-right-of-a-line', 'nearest-point-of-a-segment', 'do-two-segments-cross', 'do-all-points-lie-on-one-line', 'is-a-point-inside-a-polygon'],
}
