const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const name = (p) => `(${p[0]}, ${p[1]})`
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const SIDE = { 1: 'left', 0: 'on the line', '-1': 'right' }
const put = (n) => (n < 0 ? `(${n})` : `${n}`)

// The line, the houses, and the answers found so far as colours. `extra` are further points for one step.
function map({ a, b, points }, out, extra = {}) {
  const at = { good: [], bad: [], kept: [0, 1] }
  out.forEach((s, i) => at[s > 0 ? 'good' : s < 0 ? 'bad' : 'kept'].push(i + 2))
  for (const [tone, list] of Object.entries(extra.tone ?? {})) {
    for (const k of Object.keys(at)) at[k] = at[k].filter((i) => !list.includes(i))
    at[tone] = [...(at[tone] ?? []), ...list]
  }
  return { points: [a, b, ...points, ...(extra.points ?? [])], lines: [[0, 1, 'now'], ...(extra.lines ?? [])], ...(extra.shape ? { shape: extra.shape } : {}), tone: at }
}

export default {
  rank: 175,
  title: 'Left or right of a line',
  known: ['orientation test', 'cross product'],
  also: ['which side of a line is a point on', 'counter-clockwise test', 'ccw', 'signed area of a triangle'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Decide for many points on which side of a line they lie, exactly and without any special case.',

  task: [
    'A canal runs in a straight line, and its water flows from `a` towards `b`. Houses stand along it. Someone in a boat looks in the direction of the water and wants to know which houses are on the left bank and which on the right.',
    'Return a list with one number for each house in `points`: 1 for left, -1 for right, and 0 if the house lies exactly on the line. The line goes on past `a` and past `b`, so a house can be on it without lying between them. All places are given as `[x, y]`, and `a` and `b` are different.',
  ],
  call: {
    name: 'banks',
    takes: {
      a: { type: 'int[]', label: 'The water comes from', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      b: { type: 'int[]', label: 'and flows towards', min: -30000000, max: 30000000, least: 2, upTo: 2, most: 2 },
      points: { type: 'int[][]', label: 'Places of the houses', min: -30000000, max: 30000000, least: 1, upTo: 50000, wide: 2, most: 8 },
    },
    gives: 'int[]',
    valid({ a, b, points }) {
      if (a.length !== 2 || b.length !== 2 || points.some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.'
      if (a[0] === b[0] && a[1] === b[1]) return 'The canal needs two different places, otherwise it has no direction.'
    },
  },
  examples: [
    { in: { a: [1, 1], b: [9, 5], points: [[2, 4], [5, 3], [7, 1], [11, 6], [6, 6]] }, out: [1, 0, -1, 0, 1], why: '(5, 3) lies on the canal. (11, 6) lies on the line past b, and that counts too. The other three are beside it.' },
    { in: { a: [6, 2], b: [1, 2], points: [[3, 5], [3, 0]] }, out: [-1, 1], why: 'The water flows to the left of the map. Seen in this direction, the upper bank is the right one.' },
    { in: { a: [4, 0], b: [4, 7], points: [[1, 3], [4, 9], [6, 3]] }, out: [1, 0, -1], why: 'Here the canal runs straight up. The left bank has the smaller x.' },
  ],
  limits: [
    { is: '1 to 50,000 houses', so: 'Each house has to be decided with a few steps of its own. The part that depends only on a and b is worked out once.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'Two differences multiply to at most 3.6 quadrillion. JavaScript is exact there, Java and C++ need 64 bits for it.' },
  ],
  hints: [
    'If the water flows to the right of the map, left means above the line. What does it mean if the water flows the other way?',
    'Can you compare the height of a house with the height of the line without dividing? Multiply both sides by the same number.',
    'Look at the triangle a, b, house. Going round it, do you go against the clock or with it? Its area can be worked out with a sign.',
  ],
  asks: {
    views: { map: { type: 'plane', label: 'the canal and the houses' } },
    *steps(input) {
      yield { say: 'The water flows from (1, 1) to (9, 5). Five houses are on the map.', map: map(input, []) }
      yield { say: 'Look in the direction of the water. (2, 4) and (6, 6) are on the left, so they get a 1.', map: map(input, [], { tone: { good: [2, 6] } }) }
      yield { say: '(7, 1) is on the right and gets -1.', map: map(input, [], { tone: { good: [2, 6], bad: [4] } }) }
      yield { say: '(5, 3) lies exactly on the canal. (11, 6) does so too if the line is drawn on. Both get 0.', map: map(input, [], { tone: { good: [2, 6], bad: [4], kept: [3, 5] }, lines: [[1, 5, 'kept']] }) }
      yield { say: 'If the water flowed the other way, left and right would change places. The answer here is 1, 0, -1, 0, 1.', map: map(input, [1, 0, -1, 0, 1]) }
    },
  },
  cases: [
    { name: 'Straight down', in: { a: [3, 8], b: [3, 2], points: [[1, 5], [3, 0], [7, 5]] } },
    { name: 'Down and to the left', in: { a: [8, 7], b: [2, 3], points: [[5, 2], [5, 5], [5, 8], [-1, 1]] } },
    { name: 'Level, to the right', in: { a: [0, 4], b: [9, 4], points: [[4, 4], [4, 5], [4, 3]] } },
    { name: 'The ends themselves', in: { a: [1, 0], b: [6, 1], points: [[1, 0], [6, 1]] } },
    { name: 'A slope of one third', in: { a: [1, 0], b: [4, 1], points: [[7, 2], [10, 3], [-2, -1], [7, 3]] } },
    { name: 'A few kilometres long', in: { a: [0, 0], b: [60000, 60000], points: [[10000, 50000], [50000, 10000], [50000, 50000]] } },
    { name: 'Below zero', in: { a: [-6, -1], b: [-2, -7], points: [[-4, -4], [-7, -4], [-1, -4], [0, -10]] } },
    { name: 'A height that is not whole', in: { a: [0, 0], b: [7, -5], points: [[3, -2], [3, -3], [4, -3], [4, -2], [-3, 2], [-3, 3]] } },
    { name: 'One step beside a very long line', in: { a: [-30000000, -30000000], b: [30000000, 29999999], points: [[0, 0], [0, -1], [29999999, 29999998], [29999999, 29999999]] } },
    { name: 'A single house, far away', in: { a: [0, 0], b: [0, 1], points: [[-30000000, -30000000]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const top = n ? 30000000 : 6, near = n ? 15000000 : 6, a = [r.int(-near, near), r.int(-near, near)]
    let d = [0, 0]
    while (!d[0] && !d[1]) d = r.chance(0.15) ? [0, r.pick([-1, 1]) * r.int(1, 4)] : n ? [r.int(-99, 99), r.int(-99, 99)] : [r.int(-7, 7), r.int(-5, 5)]
    const g = gcd(d[0], d[1]), inside = (p) => Math.abs(p[0]) <= Math.max(top, 14) && Math.abs(p[1]) <= Math.max(top, 14)
    // The direction as small whole steps, so that many houses can lie on the line or one step beside it.
    const step = [d[0] / g, d[1] / g], long = n ? r.int(1000, 100000) : g, b = [a[0] + step[0] * long, a[1] + step[1] * long]
    const points = r.list(n || r.int(1, 6), () => {
      const k = n ? r.int(-600000, 600000) : r.int(-2, 3), on = [a[0] + step[0] * k, a[1] + step[1] * k + (r.chance(0.5) ? r.int(-1, 1) : 0)]
      return r.chance(0.6) && inside(on) ? on : [r.int(-top, top), r.int(-top, top)]
    })
    return inside(b) ? { a, b, points } : { a: b.map((v, i) => a[i] - step[i]), b: a, points }
  },
  worst: (n) => ({ a: [30000000, 29999999], b: [-30000000, -30000000], points: range(0, n).map((i) => { const x = 30000000 - i * 7; return [x, x - (i % 3)] }) }),

  approaches: [
    {
      id: 'height-of-the-line',
      name: 'Compare with the height of the line',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication and one division for each house. The effort lies in the cases, not in the time.',
      idea: [
        'Work out how high the line is at the x of the house. If the house is higher, it lies above the line, if it is lower, below it. When the water flows to the right of the map, above means left. When it flows to the left, above means right.',
        'A canal that runs straight up or down has no height at a given x, so it needs a rule of its own. And the height is often a fraction. To stay exact, round the result of the division down and keep the rest, instead of using a number with a decimal point.',
      ],
      right: 'From a to b the line rises by the same amount with every step to the right, so its height at any x is a fixed number. A whole number y is above it exactly when it is larger than the height rounded down. For -0.5 that is -1, while a plain division in Java and C++ gives 0. It is on it only if it equals the height rounded down and the division leaves no rest.',
      use: 'When you want the height itself, for example to say how far a house is above the line. For the side alone the other way is shorter.',
      views: { map: { type: 'plane', label: 'the canal, and its height at one x' } },
      *steps(input) {
        const { a, b, points } = input, out = [], updown = (v) => (v < 0 ? `${-v} down` : `${v} up`)
        const flip = b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]), way = flip ? -1 : 1
        const run = (b[0] - a[0]) * way, rise = (b[1] - a[1]) * way
        const upright = run === 0
        yield { at: flip ? ['way', 'turn'] : 'way', say: upright ? `The canal runs straight ${flip ? 'down' : 'up'}, so left of it means a ${flip ? 'larger' : 'smaller'} x.` : `The water flows to the ${flip ? 'left' : 'right'} of the map. So above the line means ${flip ? 'right' : 'left'}. The line rises by ${rise} on ${run}.`, vars: { run, rise, way }, map: map(input, out) }
        for (const [i, p] of points.entries()) {
          const x = p[0] - a[0], y = p[1] - a[1]
          if (upright) {
            const side = x === 0 ? 0 : x < 0 ? way : -way
            yield { at: 'upright', say: `The canal is at x = ${a[0]}, the house at x = ${p[0]}. ${side ? `So it is ${SIDE[side]}.` : 'So it is on the line.'}`, vars: { x }, map: map(input, out, { tone: { pair: [i + 2] } }) }
            out.push(side)
            continue
          }
          const product = rise * x, rest = ((product % run) + run) % run, height = (product - rest) / run, risen = Math.round(product / run * 100) / 100
          const shown = Math.round((a[1] + product / run) * 100) / 100, side = y > height ? way : y === height && rest === 0 ? 0 : -way
          // Where the house is past an end of the canal, the line is drawn on from that end.
          const foot = [p[0], shown], end = Math.abs(p[0] - a[0]) < Math.abs(p[0] - b[0]) ? 0 : 1, inside = p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0])
          const last = points.length + 2
          yield { at: side === 0 ? ['height', 'on'] : y > height ? ['height', 'above'] : ['height', 'below'], say: `Seen from ${name(a)}, ${name(p)} lies ${x < 0 ? `${-x} to the left` : `${x} to the right`} and ${updown(y)}. ${side === 0 ? 'The line is just as high there, so the house is on it.' : `There the line is ${risen * run === product ? '' : 'about '}${updown(risen)}. The house is ${y > height ? 'above' : 'below'} it, so it is ${SIDE[side]}.`}`, vars: { x, y, height, rest }, map: map(input, out, side === 0 ? { tone: { pair: [i + 2] }, lines: inside ? [] : [[end, i + 2, 'kept']] } : { points: [foot], lines: [[i + 2, last, 'pair'], ...(inside ? [] : [[end, last, 'kept']])], tone: { pair: [i + 2], now: [last] } }) }
          out.push(side)
        }
        yield { at: 'end', say: `Every house has its side: ${out.filter((s) => s > 0).length} left, ${out.filter((s) => s < 0).length} right, ${out.filter((s) => s === 0).length} on the line.`, vars: {}, map: map(input, out) }
        return out
      },
      code: {
        python: `
def banks(a, b, points):
    run, rise, way = b[0] - a[0], b[1] - a[1], 1
    if run < 0 or run == 0 and rise < 0:         #@ way
        run, rise, way = -run, -rise, -1         #@ turn
    sides = []
    for px, py in points:
        x, y = px - a[0], py - a[1]
        if run == 0:
            sides.append(0 if x == 0 else way if x < 0 else -way)   #@ upright
            continue
        height, rest = divmod(rise * x, run)     #@ height
        if y > height:                           #@ above
            sides.append(way)                    #@ above
        elif y == height and rest == 0:          #@ on
            sides.append(0)                      #@ on
        else:
            sides.append(-way)                   #@ below
    return sides                                 #@ end
`,
        js: `
function banks(a, b, points) {
  let run = b[0] - a[0], rise = b[1] - a[1], way = 1;
  if (run < 0 || (run === 0 && rise < 0)) {      //@ way
    run = -run; rise = -rise; way = -1;          //@ turn
  }
  return points.map((p) => {
    const x = p[0] - a[0], y = p[1] - a[1];
    if (run === 0) return x === 0 ? 0 : x < 0 ? way : -way;   //@ upright
    const product = rise * x;
    const rest = ((product % run) + run) % run;
    const height = (product - rest) / run;       //@ height
    if (y > height) return way;                  //@ above
    if (y === height && rest === 0) return 0;    //@ on
    return -way;                                 //@ below end
  });
}
`,
        java: `
class Solution {
  static int[] banks(int[] a, int[] b, int[][] points) {
    long run = b[0] - a[0], rise = b[1] - a[1];
    int way = 1;
    if (run < 0 || (run == 0 && rise < 0)) {     //@ way
      run = -run; rise = -rise; way = -1;        //@ turn
    }
    int[] sides = new int[points.length];
    for (int i = 0; i < points.length; i++) {
      long x = points[i][0] - a[0], y = points[i][1] - a[1];
      if (run == 0) {
        sides[i] = x == 0 ? 0 : x < 0 ? way : -way;   //@ upright
        continue;
      }
      long height = Math.floorDiv(rise * x, run);     //@ height
      long rest = Math.floorMod(rise * x, run);
      if (y > height) sides[i] = way;            //@ above
      else if (y == height && rest == 0) sides[i] = 0;   //@ on
      else sides[i] = -way;                      //@ below
    }
    return sides;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> banks(const vector<int>& a, const vector<int>& b,
                  const vector<vector<int>>& points) {
  long long run = b[0] - a[0], rise = b[1] - a[1];
  int way = 1;
  if (run < 0 || (run == 0 && rise < 0)) {       //@ way
    run = -run; rise = -rise; way = -1;          //@ turn
  }
  vector<int> sides;
  for (const auto& p : points) {
    long long x = p[0] - a[0], y = p[1] - a[1];
    if (run == 0) {
      sides.push_back(x == 0 ? 0 : x < 0 ? way : -way);   //@ upright
      continue;
    }
    long long product = rise * x;
    long long rest = (product % run + run) % run;
    long long height = (product - rest) / run;   //@ height
    if (y > height) sides.push_back(way);        //@ above
    else if (y == height && rest == 0) sides.push_back(0);   //@ on
    else sides.push_back(-way);                  //@ below
  }
  return sides;                                  //@ end
}
`,
      },
    },
    {
      id: 'sign-of-two-products',
      name: 'Look at the sign of two products',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications and one subtraction for each house. No division, no rounding and no special case.',
      idea: [
        'Let the canal go `dx` to the right and `dy` up. Seen from a, let the house be `x` to the right and `y` up. Then work out `dx · y - dy · x`. If the result is above 0, the house is on the left, if it is below 0, on the right. At 0 it is on the line.',
        'The number is twice the area of the triangle a, b, house. It gets a minus if you go round this triangle with the clock. That is why its sign tells the side, whichever way the canal runs.',
      ],
      right: 'The height of the line at the house is `dy · x / dx`. If dx is above 0, the house is above the line when `y` is larger, and multiplying by dx gives `dx · y - dy · x > 0`. If dx is below 0, the comparison turns round, but so does the meaning of above. Both changes cancel out. With dx = 0 only `-dy · x` is left, and its sign is right as well.',
      use: 'Always. This little formula is in nearly every program that works with shapes, from the outline of a set of points to the crossing of two lines.',
      views: { map: { type: 'plane', label: 'triangle of a, b and the house' } },
      *steps(input) {
        const { a, b, points } = input, out = [], dx = b[0] - a[0], dy = b[1] - a[1]
        yield { at: 'way', say: `From ${name(a)} to ${name(b)} the canal goes ${Math.abs(dx)} to the ${dx < 0 ? 'left' : 'right'} and ${Math.abs(dy)} ${dy < 0 ? 'down' : 'up'}. So dx is ${dx} and dy is ${dy}.`, vars: { dx, dy }, map: map(input, out) }
        for (const [i, p] of points.entries()) {
          const x = p[0] - a[0], y = p[1] - a[1], t = turn(a, b, p) || 0, side = Math.sign(t)
          yield { at: ['turn', 'side'], say: `${name(p)}: ${dx} · ${put(y)} - ${put(dy)} · ${put(x)} = ${t}. ${side ? `That is ${side > 0 ? 'above' : 'below'} 0, so the house is ${SIDE[side]}.` : 'The triangle has no area, so the house is on the line.'}`, vars: { x, y, turn: t }, map: map(input, out, side ? { shape: [0, 1, i + 2], tone: { pair: [i + 2] } } : { tone: { pair: [i + 2] }, lines: [[0, i + 2, 'kept'], [1, i + 2, 'kept']] }) }
          out.push(side)
        }
        yield { at: 'end', say: `The answer is ${out.join(', ')}. The same formula was right for every house.`, vars: { dx, dy }, map: map(input, out) }
        return out
      },
      code: {
        python: `
def banks(a, b, points):
    dx, dy = b[0] - a[0], b[1] - a[1]            #@ way
    sides = []
    for px, py in points:
        turn = dx * (py - a[1]) - dy * (px - a[0])   #@ turn
        sides.append((turn > 0) - (turn < 0))    #@ side
    return sides                                 #@ end
`,
        js: `
function banks(a, b, points) {
  const dx = b[0] - a[0], dy = b[1] - a[1];      //@ way
  const sides = [];
  for (const [px, py] of points) {
    const turn = dx * (py - a[1]) - dy * (px - a[0]);   //@ turn
    sides.push(turn > 0 ? 1 : turn < 0 ? -1 : 0);   //@ side
  }
  return sides;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] banks(int[] a, int[] b, int[][] points) {
    long dx = b[0] - a[0], dy = b[1] - a[1];     //@ way
    int[] sides = new int[points.length];
    for (int i = 0; i < points.length; i++) {
      long turn = dx * (points[i][1] - a[1]) - dy * (points[i][0] - a[0]);   //@ turn
      sides[i] = Long.signum(turn);              //@ side
    }
    return sides;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> banks(const vector<int>& a, const vector<int>& b,
                  const vector<vector<int>>& points) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];  //@ way
  vector<int> sides;
  for (const auto& p : points) {
    long long turn = dx * (p[1] - a[1]) - dy * (p[0] - a[0]);   //@ turn
    sides.push_back((turn > 0) - (turn < 0));    //@ side
  }
  return sides;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes above for left, whichever way the water flows',
      js: `
function banks(a, b, points) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (dx === 0) return points.map((p) => Math.sign(a[0] - p[0]) || 0);
  return points.map((p) => Math.sign((p[1] - a[1]) * Math.abs(dx) - dy * Math.sign(dx) * (p[0] - a[0])) || 0);
}
`,
    },
    {
      name: 'Works with the slope as a decimal number',
      js: `
function banks(a, b, points) {
  const dx = b[0] - a[0], way = dx < 0 ? -1 : 1;
  if (dx === 0) return points.map((p) => Math.sign((a[0] - p[0]) * (b[1] - a[1])) || 0);
  const m = (b[1] - a[1]) / dx, c = a[1] - m * a[0];
  return points.map((p) => (Math.sign(p[1] - (m * p[0] + c)) || 0) * way || 0);
}
`,
    },
    {
      name: 'Forgets to measure the house from a',
      js: `
function banks(a, b, points) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return points.map(([px, py]) => Math.sign(dx * py - dy * px) || 0);
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function banks(a, b, points) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return points.map(([px, py]) => Math.sign(Math.imul(dx, py - a[1]) - Math.imul(dy, px - a[0])) || 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up above and left', text: 'Left depends on the direction of travel. If the water flows to the left of the map, the house above it is on the right bank. The formula with two products takes care of this by itself.', wrong: 'Takes above for left, whichever way the water flows', shows: { a: [6, 2], b: [1, 2], points: [[3, 5], [3, 0]] } },
    { title: 'Using the slope', text: 'With a slope of one third the computer stores a rounded number. A house that is exactly on the line then comes out a tiny bit beside it. The slope of an upright line cannot be worked out at all.', wrong: 'Works with the slope as a decimal number', shows: { a: [1, 0], b: [4, 1], points: [[7, 2]] } },
    { title: 'Forgetting the starting place', text: 'Both the way of the canal and the way to the house have to be measured from a. If only one of them is, the result is right just by chance, or when a is (0, 0).', wrong: 'Forgets to measure the house from a', shows: { a: [1, 1], b: [9, 5], points: [[5, 3]] } },
    { title: 'Products in 32 bits', text: 'In Java and C++ the product of two `int` numbers is cut off above about 2.1 billion, and the sign may turn round. 60,000 times 50,000 is enough for that. Store dx and dy as 64-bit numbers.' },
    { title: 'Swapping the two products', text: '`dy · x - dx · y` is the same number with the other sign, so all houses change sides. Test the formula with one point you know: from (0, 0) to (1, 0) the point (0, 1) is on the left.' },
  ],
  questions: [
    { q: 'How do I remember the formula?', a: 'Take the way to the right first: dx times y, minus dy times x. Then try it with a line to the right and a point above it. Both dx and y are positive, so the result is too, and above means left there.' },
    { q: 'What does the size of the number mean?', a: 'It is twice the area of the triangle. Divided by the length of the way from a to b it gives the distance of the house from the line. Only this last step needs a root.' },
    { q: 'What if x and y go up to a billion?', a: 'The products are then up to 4 quintillion, and their difference up to 8 quintillion. That still fits into 64 bits in Java and C++. JavaScript is no longer exact there and needs `BigInt`.' },
    { q: 'What if the places are not whole numbers?', a: 'Then a result very close to 0 cannot be trusted, because the places themselves are rounded. Programs treat everything within a tiny distance as on the line, or they work out doubtful cases again with more digits.' },
    { q: 'What is this used for?', a: 'For finding the outline of a set of points, for testing whether two pieces cross or a point is inside a shape, and for a navigation system that has to say whether to turn left or right.' },
  ],
  related: ['smallest-fence-around-points'],
}
