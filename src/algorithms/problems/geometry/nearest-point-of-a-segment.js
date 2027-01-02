const name = (p) => `(${p[0]}, ${p[1]})`
const minus = (v) => `${v}`.replace('-', '−')
const put = (v) => (v < 0 ? `(−${-v})` : `${v}`)
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const lowest = (top, bottom) => { const g = gcd(top, bottom); return [top / g, bottom / g] }
const far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
const squares = (p, q) => `${Math.abs(p[0] - q[0])}² + ${Math.abs(p[1] - q[1])}² = ${far(p, q)}`
// The place on the road that is nearest, and the one on the endless line
function footOf(house, gate, mill) {
  const length = far(gate, mill), share = length ? ((house[0] - gate[0]) * (mill[0] - gate[0]) + (house[1] - gate[1]) * (mill[1] - gate[1])) / length : 0
  const at = (k) => [gate[0] + k * (mill[0] - gate[0]), gate[1] + k * (mill[1] - gate[1])].map((v) => Math.round(v * 10) / 10 || 0)
  return { share, line: at(share), road: at(Math.min(1, Math.max(0, share))) }
}
// Point 0 is the gate, 1 the mill, 2 the house, 3 one place more if it is wanted
const map = (house, gate, mill, { look = 'kept', lines = [], tone = {}, more, shape } = {}) => ({ points: [gate, mill, house, ...(more ? [more] : [])], lines: [[0, 1, look], ...lines], tone, ...(shape ? { shape } : {}) })
const PLAN = { plan: { type: 'plane', label: 'the road and the house' } }
const pipe = (house, gate, mill, look) => { const { road } = footOf(house, gate, mill); return map(house, gate, mill, { look: 'kept', more: road, lines: [[2, 3, look]], tone: { [look]: [2, 3] } }) }

export default {
  rank: 30007,
  title: 'Way to the nearest point of a segment',
  known: ['dot product', 'cross product'],
  also: ['distance from a point to a segment', 'point to line segment distance', 'closest point on a segment', 'projection onto a segment'],
  level: 'medium',
  tags: ['geometry', 'maths'],
  topics: [],
  about: 'How far is a point from a straight piece of road that ends on both sides? Give the square of it as an exact fraction.',

  task: [
    'A road runs dead straight from `gate` to `mill` and ends at both. A water pipe is to be laid from a `house` to the road, along the shortest way there is. Each of the three is a place `[x, y]` on the plan.',
    'Return the **square** of the length of this pipe as a fraction `[top, bottom]` in lowest terms, with a bottom above 0. A square of 16.2 is 81 over 5, and a whole number such as 10 is 10 over 1.',
    'If the house stands on the road, the answer is `[0, 1]`. Gate and mill may be at the same place, then the road is only that point.',
  ],
  call: {
    name: 'shortestPipe',
    takes: {
      house: { type: 'int[]', label: 'Place of the house', min: -3000, max: 3000, least: 2, upTo: 2, most: 2 },
      gate: { type: 'int[]', label: 'The road begins at', min: -3000, max: 3000, least: 2, upTo: 2, most: 2 },
      mill: { type: 'int[]', label: 'The road ends at', min: -3000, max: 3000, least: 2, upTo: 2, most: 2 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { house: [8, 2], gate: [1, 1], mill: [5, 3] }, out: [10, 1], why: 'The road ends at the mill, and nothing on it is nearer: 3² + 1² = 10. If it went on, a place with 5 could be reached.' },
    { in: { house: [4, 6], gate: [-1, 4], mill: [5, 1] }, out: [81, 5], why: 'The pipe meets the road at a right angle, a little beyond its middle. Its square is 16.2, less than the 26 to the mill.' },
    { in: { house: [4, 3], gate: [2, 2], mill: [8, 5] }, out: [0, 1], why: 'The house stands on the road.' },
    { in: { house: [6, 7], gate: [3, 3], mill: [3, 3] }, out: [25, 1], why: 'Gate and mill are one point. From there it is 3 across and 4 up.' },
  ],
  limits: [
    { is: 'x and y from -3,000 to 3,000', so: 'The top of the fraction can reach 5 quadrillion before it is shortened. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'Which place would be the nearest if the road went on for ever? Draw the pipe to it and look at the angle.',
    'That place can lie beyond the gate or beyond the mill. Which point of the road is the nearest then?',
    'You only need to know on which side of the two ends the foot of the pipe lies. The product `hx · dx + hy · dy` of the ways from the gate to the house and to the mill tells it by its size, without any root.',
  ],
  asks: {
    views: PLAN,
    *steps({ house, gate, mill }) {
      const { line } = footOf(house, gate, mill)
      yield { say: 'A road runs from the gate at (1, 1) to the mill at (5, 3). The house stands at (8, 2).', plan: map(house, gate, mill, { look: 'pair', tone: { pair: [0, 1], now: [2] } }) }
      yield { say: 'A pipe to the gate has the square 7² + 1² = 50. That works, but there is a shorter way.', plan: map(house, gate, mill, { lines: [[2, 0, 'now']], tone: { now: [0, 2] } }) }
      yield { say: 'If the road went on, the square would be only 5. But there is no road at (7, 4), so this pipe does not count.', plan: map(house, gate, mill, { more: line, lines: [[2, 3, 'bad'], [1, 3, 'gone']], tone: { now: [2], bad: [3] } }) }
      yield { say: 'The nearest place that belongs to the road is the mill: 3² + 1² = 10. So the answer is 10 over 1.', plan: map(house, gate, mill, { lines: [[2, 1, 'good']], tone: { good: [1, 2] } }) }
    },
  },
  hidden: [
    { name: 'A road without length', in: { house: [1, -3], gate: [4, 2], mill: [4, 2] }, breaks: 'Dividing by the length of the road, which is 0 here. The only place on it is 3 across and 5 up.', catches: ['Measures to the endless line'] },
    { name: 'Behind the gate', in: { house: [-3, 2], gate: [0, 0], mill: [6, 2] }, breaks: 'Measuring to the line that the road lies on. The foot of that pipe would be behind the gate, where there is no road.', catches: ['Measures to the endless line'] },
    { name: 'Beyond the mill', in: { house: [9, 9], gate: [0, 1], mill: [3, 7] }, breaks: 'Looking at one end only. The house is not behind the gate, but it lies beyond the mill.', catches: ['Looks only behind the gate'] },
    { name: 'In one line with the road', in: { house: [10, 6], gate: [1, 0], mill: [7, 4] }, breaks: 'Taking 0 for “on the road”. The house lies on the same line, but 3 across and 2 up from the end of the road.', catches: ['Measures to the endless line', 'Looks only behind the gate'] },
    { name: 'Beside the middle of the road', in: { house: [5, 1], gate: [0, 0], mill: [8, 8] }, breaks: 'Trying only the two ends. The nearest place is (3, 3), well between gate and mill.', catches: ['Tries only the two ends'] },
    { name: 'Inside the box of both ends', in: { house: [4, 1], gate: [0, 0], mill: [4, 8] }, breaks: 'Moving x and y into the range of the road one by one. The house is inside both ranges, but not on the road.', catches: ['Moves x and y into the box of the road'] },
    { name: 'A foot between whole numbers', in: { house: [2, 7], gate: [-4, 1], mill: [9, 3] }, breaks: 'Rounding the foot of the pipe to a whole place. Here it lies near (2.8, 2), and its square is 4,356 over 173.', catches: ['Rounds the foot of the pipe'] },
    { name: 'Only just past the gate', in: { house: [1, -1], gate: [0, 0], mill: [3, 2] }, breaks: 'Comparing the product with anything but 0. It is 1 here, so the pipe is a little shorter than the way to the gate: 25 over 13, not 2.', catches: ['Tries only the two ends', 'Rounds the foot of the pipe'] },
    { name: 'An upright road', in: { house: [7, 2], gate: [3, 9], mill: [3, -4] }, breaks: 'Working with the slope of the road, which is a division by 0 here. Also a fraction that is left as 2,704 over 169.', catches: ['Does not shorten the fraction'] },
    { name: 'Just above 32 bits', in: { house: [0, 250], gate: [0, 0], mill: [200, 1] }, breaks: 'A square in 32 bits. The product of both ways is 50,000, and its square is 2.5 billion.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'A long road and a far house', in: { house: [-3000, 2999], gate: [-3000, -3000], mill: [3000, -2998] }, breaks: 'Squares in 32 bits again, far beyond the range. The pipe meets the road close to the gate.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'The largest plan', in: { house: [-3000, 3000], gate: [3000, 3000], mill: [-3000, -3000] }, breaks: 'The largest numbers of all: 36 million, squared, over 72 million. In lowest terms that is 18 million over 1.', catches: ['Does not shorten the fraction', 'Keeps the squares in 32 bits'] },
  ],
  random(r) {
    const one = () => [r.int(0, 9), r.int(0, 9)], gate = one(), mill = r.chance(0.06) ? gate : one()
    if (r.chance(0.85)) return { house: one(), gate, mill }
    // On the road, or in one line with it
    const k = r.int(-1, 2)
    return { house: [gate[0] + k * (mill[0] - gate[0]), gate[1] + k * (mill[1] - gate[1])], gate, mill }
  },

  approaches: [
    {
      id: 'three-lengths',
      name: 'Measure the three sides of the triangle',
      time: 'O(log V)', space: 'O(1)', growth: false,
      cost: 'Three squares of distances and a few products. Only the common divisor takes a loop, whose rounds grow with the digits of the largest value V.',
      idea: [
        'House, gate and mill form a triangle. Measure the squares of its sides: `a` from the house to the gate, `b` to the mill, `c` from gate to mill.',
        'If the corner at the gate is a right angle, `b = a + c`. If it is wider, b is larger still, and then every step along the road leads further away from the house. So the gate is the nearest place. The same holds for the mill when `a ≥ b + c`.',
        'In all other cases the pipe ends between the two, and it is the height of the triangle on the road. Cut the road at its foot: the piece next to the gate, times the length of the road, is `(a + c − b) / 2`. Call it `part`. Then the height has the square `(a · c − part²) / c`.',
      ],
      right: 'A pipe to a place inside the road is shortest when it stands at a right angle to it, otherwise a small step to one side would make it shorter. Such a place exists only if both corners at the road are smaller than a right angle, and the squares of the sides tell exactly that. The height comes from the theorem of Pythagoras in the two halves of the triangle, without a root and without rounding.',
      use: 'When you only have distances and no places, say from a map service.',
      views: PLAN,
      *steps({ house, gate, mill }) {
        const a = far(house, gate), b = far(house, mill), c = far(gate, mill)
        yield { at: 'sides', say: `From the house to the gate the square is ${squares(house, gate)}.`, vars: { a }, plan: map(house, gate, mill, { lines: [[2, 0, 'now']], tone: { now: [0, 2] } }) }
        yield { at: 'sides', say: `To the mill it is ${squares(house, mill)}.`, vars: { a, b }, plan: map(house, gate, mill, { lines: [[2, 0, 'kept'], [2, 1, 'now']], tone: { now: [1, 2] } }) }
        yield { at: 'sides', say: c ? `And the road itself has ${squares(gate, mill)}.` : 'The road has no length at all, its square is 0.', vars: { a, b, c }, plan: map(house, gate, mill, { look: 'now', lines: [[2, 0, 'kept'], [2, 1, 'kept']], tone: { now: [0, 1] } }) }
        if (b >= a + c) {
          yield { at: 'gate', say: `${b} is not less than ${a} + ${c}. So the corner at the gate is right or wider, and the gate is the nearest place: ${a} over 1.`, vars: { a, b, c }, plan: pipe(house, gate, mill, 'good') }
          return [a, 1]
        }
        if (a >= b + c) {
          yield { at: 'mill', say: `${a} is not less than ${b} + ${c}. So the corner at the mill is right or wider, and the mill is the nearest place: ${b} over 1.`, vars: { a, b, c }, plan: pipe(house, gate, mill, 'good') }
          return [b, 1]
        }
        const part = (a + c - b) / 2, top = a * c - part * part, [up, down] = lowest(top, c)
        yield { at: 'height', say: `${b} is less than ${a} + ${c}, and ${a} less than ${b} + ${c}. Both corners at the road are pointed, so the pipe ends between gate and mill.`, vars: { a, b, c, part }, plan: pipe(house, gate, mill, 'now') }
        yield { at: ['height', 'shorten'], say: `The height of the triangle has the square (${a} · ${c} − ${part}²) / ${c} = ${top} over ${c}, in lowest terms ${up} over ${down}.`, vars: { part, top }, plan: pipe(house, gate, mill, 'good') }
        return [up, down]
      },
      code: {
        python: `
from math import gcd

def square(p, q):
    return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2

def shortest_pipe(house, gate, mill):
    a = square(house, gate)             #@ sides
    b = square(house, mill)             #@ sides
    c = square(gate, mill)              #@ sides
    if b >= a + c:
        return [a, 1]                   #@ gate
    if a >= b + c:
        return [b, 1]                   #@ mill
    part = (a + c - b) // 2             #@ height
    top = a * c - part * part           #@ height
    g = gcd(top, c)                     #@ shorten
    return [top // g, c // g]           #@ shorten
`,
        js: `
function square(p, q) {
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function shortestPipe(house, gate, mill) {
  const a = square(house, gate);        //@ sides
  const b = square(house, mill);        //@ sides
  const c = square(gate, mill);         //@ sides
  if (b >= a + c) return [a, 1];        //@ gate
  if (a >= b + c) return [b, 1];        //@ mill
  const part = (a + c - b) / 2;         //@ height
  const top = a * c - part * part;      //@ height
  const g = gcd(top, c);                //@ shorten
  return [top / g, c / g];              //@ shorten
}
`,
        java: `
class Solution {
  static long square(int[] p, int[] q) {
    long dx = p[0] - q[0], dy = p[1] - q[1];
    return dx * dx + dy * dy;
  }

  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] shortestPipe(int[] house, int[] gate, int[] mill) {
    long a = square(house, gate);                   //@ sides
    long b = square(house, mill);                   //@ sides
    long c = square(gate, mill);                    //@ sides
    if (b >= a + c) return new long[] {a, 1};       //@ gate
    if (a >= b + c) return new long[] {b, 1};       //@ mill
    long part = (a + c - b) / 2;                    //@ height
    long top = a * c - part * part;                 //@ height
    long g = gcd(top, c);                           //@ shorten
    return new long[] {top / g, c / g};             //@ shorten
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

long long square(const vector<int>& p, const vector<int>& q) {
  long long dx = p[0] - q[0], dy = p[1] - q[1];
  return dx * dx + dy * dy;
}

vector<long long> shortestPipe(const vector<int>& house, const vector<int>& gate,
                               const vector<int>& mill) {
  long long a = square(house, gate);                //@ sides
  long long b = square(house, mill);                //@ sides
  long long c = square(gate, mill);                 //@ sides
  if (b >= a + c) return {a, 1};                    //@ gate
  if (a >= b + c) return {b, 1};                    //@ mill
  long long part = (a + c - b) / 2;                 //@ height
  long long top = a * c - part * part;              //@ height
  long long g = gcd(top, c);                        //@ shorten
  return {top / g, c / g};                          //@ shorten
}
`,
      },
    },
    {
      id: 'how-far-along',
      name: 'Ask how far along the road the foot lies',
      time: 'O(log V)', space: 'O(1)', growth: false,
      cost: 'Two products of two numbers say where the foot lies, two more how far the house is from the road. The loop for the common divisor is all that remains.',
      idea: [
        'Stand at the gate. One way, `(dx, dy)`, leads to the mill, another, `(hx, hy)`, to the house. The product `along = hx · dx + hy · dy` says how far you get along the road when you go to the house: 0 if the house lies straight to the side, and `dx² + dy²` for the whole road.',
        'So one number decides between three cases. Not above 0: the foot of the pipe would lie at the gate or behind it, so take the gate. Not below the square of the road: take the mill. In between the pipe meets the road at a right angle.',
        'For that case there is a second product, `side = dx · hy − dy · hx`. It is the length of the road times the distance of the house from it. So the square of the distance is `side² / (dx² + dy²)`.',
      ],
      right: '`along` is the length of the road times the piece of it between the gate and the foot, with a minus if the foot lies behind the gate. Comparing it with 0 and with the square of the road compares the foot with both ends, exactly and in whole numbers. `side` is the area of the parallelogram over the road with the house in a corner, which is base times height, and the height is the pipe.',
      use: 'The form to keep: four products, no angle and no root. It finds the nearest point itself as well, at the share `along / (dx² + dy²)` of the road.',
      views: PLAN,
      *steps({ house, gate, mill }) {
        const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1]
        const road = dx * dx + dy * dy, along = hx * dx + hy * dy, { line, share } = footOf(house, gate, mill), whole = road ? line : gate
        const off = road && (share < 0 || share > 1)
        yield { at: 'ways', say: `From the gate it is ${minus(dx)} across and ${minus(dy)} up to the mill, and ${minus(hx)} across and ${minus(hy)} up to the house.`, vars: { road }, plan: map(house, gate, mill, { look: 'now', lines: [[0, 2, 'pair']], tone: { now: [1], pair: [2] } }) }
        yield { at: 'along', say: `How far along the road does the way to the house lead? ${put(hx)} · ${put(dx)} + ${put(hy)} · ${put(dy)} = ${minus(along)}. The whole road has ${road}.`, vars: { road, along }, plan: map(house, gate, mill, { look: 'pair', more: whole, lines: [[2, 3, off ? 'bad' : 'now'], ...(off ? [[share < 0 ? 0 : 1, 3, 'gone']] : [])], tone: { now: [2], [off ? 'bad' : 'pair']: [3] } }) }
        if (along <= 0) {
          yield { at: 'gate', say: along < 0 ? `${minus(along)} is below 0: the foot would lie behind the gate. The road begins there, so the gate is the nearest place.` : 'It is 0: the foot lies exactly at the gate.', vars: { road, along }, plan: map(house, gate, mill, { lines: [[2, 0, 'now']], tone: { now: [0, 2] } }) }
          yield { at: 'gate', say: `From the house to the gate: ${squares(house, gate)}. The answer is ${far(house, gate)} over 1.`, vars: { road, along }, plan: pipe(house, gate, mill, 'good') }
          return [far(house, gate), 1]
        }
        if (along >= road) {
          yield { at: 'mill', say: along > road ? `${along} is more than ${road}: the foot would lie beyond the mill. The road ends there, so the mill is the nearest place.` : `${along} is the whole road: the foot lies exactly at the mill.`, vars: { road, along }, plan: map(house, gate, mill, { lines: [[2, 1, 'now']], tone: { now: [1, 2] } }) }
          yield { at: 'mill', say: `From the house to the mill: ${squares(house, mill)}. The answer is ${far(house, mill)} over 1.`, vars: { road, along }, plan: pipe(house, gate, mill, 'good') }
          return [far(house, mill), 1]
        }
        const side = dx * hy - dy * hx, [top, bottom] = lowest(side * side, road)
        yield { at: 'side', say: `${along} lies between 0 and ${road}, so the foot is on the road. The house is ${put(dx)} · ${put(hy)} − ${put(dy)} · ${put(hx)} = ${minus(side)} to its side.`, vars: { road, along, side }, plan: pipe(house, gate, mill, 'now') }
        yield { at: 'shorten', say: `The square of the pipe is ${put(side)}² over ${road}. In lowest terms that is ${top} over ${bottom}.`, vars: { road, side }, plan: pipe(house, gate, mill, 'good') }
        return [top, bottom]
      },
      code: {
        python: `
from math import gcd

def shortest_pipe(house, gate, mill):
    dx, dy = mill[0] - gate[0], mill[1] - gate[1]             #@ ways
    hx, hy = house[0] - gate[0], house[1] - gate[1]           #@ ways
    road = dx * dx + dy * dy                                  #@ ways
    along = hx * dx + hy * dy                                 #@ along
    if along <= 0:
        return [hx * hx + hy * hy, 1]                         #@ gate
    if along >= road:
        return [(hx - dx) ** 2 + (hy - dy) ** 2, 1]           #@ mill
    side = dx * hy - dy * hx                                  #@ side
    g = gcd(side * side, road)                                #@ shorten
    return [side * side // g, road // g]                      #@ shorten
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1];       //@ ways
  const hx = house[0] - gate[0], hy = house[1] - gate[1];     //@ ways
  const road = dx * dx + dy * dy;                             //@ ways
  const along = hx * dx + hy * dy;                            //@ along
  if (along <= 0) return [hx * hx + hy * hy, 1];              //@ gate
  if (along >= road) return [(hx - dx) ** 2 + (hy - dy) ** 2, 1];  //@ mill
  const side = dx * hy - dy * hx;                             //@ side
  const g = gcd(side * side, road);                           //@ shorten
  return [side * side / g, road / g];                         //@ shorten
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] shortestPipe(int[] house, int[] gate, int[] mill) {
    long dx = mill[0] - gate[0], dy = mill[1] - gate[1];      //@ ways
    long hx = house[0] - gate[0], hy = house[1] - gate[1];    //@ ways
    long road = dx * dx + dy * dy;                            //@ ways
    long along = hx * dx + hy * dy;                           //@ along
    if (along <= 0) return new long[] {hx * hx + hy * hy, 1};  //@ gate
    if (along >= road) {
      return new long[] {(hx - dx) * (hx - dx) + (hy - dy) * (hy - dy), 1};  //@ mill
    }
    long side = dx * hy - dy * hx;                            //@ side
    long g = gcd(side * side, road);                          //@ shorten
    return new long[] {side * side / g, road / g};            //@ shorten
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<long long> shortestPipe(const vector<int>& house, const vector<int>& gate,
                               const vector<int>& mill) {
  long long dx = mill[0] - gate[0], dy = mill[1] - gate[1];   //@ ways
  long long hx = house[0] - gate[0], hy = house[1] - gate[1];  //@ ways
  long long road = dx * dx + dy * dy;                         //@ ways
  long long along = hx * dx + hy * dy;                        //@ along
  if (along <= 0) return {hx * hx + hy * hy, 1};              //@ gate
  if (along >= road) {
    return {(hx - dx) * (hx - dx) + (hy - dy) * (hy - dy), 1};  //@ mill
  }
  long long side = dx * hy - dy * hx;                         //@ side
  long long g = gcd(side * side, road);                       //@ shorten
  return {side * side / g, road / g};                         //@ shorten
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Measures to the endless line',
      js: `
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1];
  const road = dx * dx + dy * dy, side = dx * hy - dy * hx, g = gcd(side * side, road);
  return [side * side / g, road / g];
}
`,
    },
    {
      name: 'Tries only the two ends',
      js: `
function shortestPipe(house, gate, mill) {
  const square = (p) => (house[0] - p[0]) ** 2 + (house[1] - p[1]) ** 2;
  return [Math.min(square(gate), square(mill)), 1];
}
`,
    },
    {
      name: 'Looks only behind the gate',
      js: `
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1];
  if (hx * dx + hy * dy <= 0) return [hx * hx + hy * hy, 1];
  const road = dx * dx + dy * dy, side = dx * hy - dy * hx, g = gcd(side * side, road);
  return [side * side / g, road / g];
}
`,
    },
    {
      name: 'Moves x and y into the box of the road',
      js: `
function shortestPipe(house, gate, mill) {
  const into = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
  const x = into(house[0], gate[0], mill[0]), y = into(house[1], gate[1], mill[1]);
  return [(house[0] - x) ** 2 + (house[1] - y) ** 2, 1];
}
`,
    },
    {
      name: 'Rounds the foot of the pipe',
      js: `
function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1];
  const road = dx * dx + dy * dy;
  const share = road === 0 ? 0 : Math.max(0, Math.min(1, (hx * dx + hy * dy) / road));
  const x = Math.round(gate[0] + share * dx), y = Math.round(gate[1] + share * dy);
  return [(house[0] - x) ** 2 + (house[1] - y) ** 2, 1];
}
`,
    },
    {
      name: 'Does not shorten the fraction',
      js: `
function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1];
  const road = dx * dx + dy * dy, along = hx * dx + hy * dy;
  if (along <= 0) return [hx * hx + hy * hy, 1];
  if (along >= road) return [(hx - dx) ** 2 + (hy - dy) ** 2, 1];
  return [(dx * hy - dy * hx) ** 2, road];
}
`,
    },
    {
      name: 'Keeps the squares in 32 bits',
      js: `
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function shortestPipe(house, gate, mill) {
  const dx = mill[0] - gate[0], dy = mill[1] - gate[1], hx = house[0] - gate[0], hy = house[1] - gate[1];
  const road = dx * dx + dy * dy, along = hx * dx + hy * dy;
  if (along <= 0) return [hx * hx + hy * hy, 1];
  if (along >= road) return [(hx - dx) ** 2 + (hy - dy) ** 2, 1];
  const side = dx * hy - dy * hx, square = Math.imul(side, side), g = Math.abs(gcd(square, road));
  return [square / g, road / g];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the road ends', text: 'The well-known formula gives the distance from a line without ends. For a segment you first have to ask whether the foot lies between both ends. If not, the nearer end is the answer.', wrong: 'Measures to the endless line', shows: { house: [7, 3], gate: [0, 0], mill: [4, 1] } },
    { title: 'Asking at one end only', text: 'A foot behind the gate shows by a product below 0. A foot beyond the mill has a product above 0 like any other, so it needs the second question, whether it is larger than the square of the road.', wrong: 'Looks only behind the gate', shows: { house: [8, 8], gate: [1, 1], mill: [5, 2] } },
    { title: 'Treating x and y on their own', text: 'Moving each number into the range of the road finds the nearest place in a box. For a slanted road that box is full of places where there is no road.', wrong: 'Moves x and y into the box of the road', shows: { house: [5, 2], gate: [1, 1], mill: [6, 7] } },
    { title: 'A road that is only one point', text: 'If gate and mill are the same place, a share of the road is a division by 0. In the order used here this case ends at the first question, because the product is 0 then.' },
    { title: 'Squaring in 32 bits', text: 'The product `side` still fits, its square does not. With a house 250 above a road of 200 the square is 2.5 billion, and 32 bits end a little above 2.1 billion.', wrong: 'Keeps the squares in 32 bits', shows: { house: [10, 310], gate: [0, 0], mill: [160, 3] } },
  ],
  questions: [
    { q: 'How do I get the nearest point itself?', a: 'It lies at the share `along / road` of the way from the gate to the mill, where the share is cut off below 0 and above 1. So its x is `gate.x + share · dx`, and the same for y. As a fraction both have the bottom `road`.' },
    { q: 'Why the square and not the distance?', a: 'The distance needs a root, and most roots cannot be written down exactly. The square is a fraction of whole numbers. For comparing two distances it is just as good, because the larger distance has the larger square.' },
    { q: 'What do the dot product and the cross product tell here?', a: 'The dot product `hx · dx + hy · dy` measures how far you get along the road, the cross product `dx · hy − dy · hx` how far you are to its side. Together they describe the place of the house as seen from the road.' },
    { q: 'How do I get the distance between two segments?', a: 'If they cross, it is 0. Otherwise one end of one of them is always part of the shortest way. So take the four distances from an end to the other segment, and the smallest is the answer.' },
  ],
  related: ['left-or-right-of-a-line', 'do-two-segments-cross', 'outermost-point-in-a-direction', 'where-do-two-lines-meet'],
}
