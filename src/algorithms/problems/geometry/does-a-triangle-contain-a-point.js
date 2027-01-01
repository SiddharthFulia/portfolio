const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) || 0
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const name = (p) => `(${p[0]}, ${p[1]})`
const cut = (x) => Math.round(x * 10) / 10
const SIDES = [[0, 1], [1, 2], [2, 0]]

// The bed and the beans, those that are decided in their colour. `extra` belongs to one step.
function bed({ corners, beans }, out, extra = {}) {
  const tone = { kept: [0, 1, 2], good: [], bad: [] }
  out.forEach((yes, i) => tone[yes ? 'good' : 'bad'].push(i + 3))
  for (const [look, list] of Object.entries(extra.tone ?? {})) tone[look] = [...(tone[look] ?? []), ...list]
  const more = extra.lines ?? [], sides = SIDES.filter(([i, j]) => !more.some((l) => l[0] === Math.min(i, j) && l[1] === Math.max(i, j)) && !more.some((l) => l[0] === i && l[1] === j))
  return { points: [...corners, ...beans, ...(extra.points ?? [])], lines: [...sides, ...more], ...(extra.shape ? { shape: extra.shape } : {}), tone }
}

export default {
  rank: 419,
  title: 'Does a triangle contain a point',
  known: ['point in triangle test', 'barycentric coordinates'],
  also: ['is a point inside a triangle', 'same side test', 'point in a triangle'],
  level: 'easy',
  tags: ['geometry', 'maths'],
  topics: ['convex-hull'],
  about: 'Say for each of many points whether it lies in a triangle, on its edge or outside, with whole numbers only.',

  task: [
    'Three posts stand in a garden, and a string runs around them. The ground between them is a bed. Then a bag of beans falls down, and the beans lie everywhere. `corners` holds the places of the three posts as `[x, y]`, `beans` those of the beans.',
    'Return a list with `true` for each bean that lies in the bed and `false` for each one outside. A bean right under the string or at a post belongs to the bed. The posts are named in any order, with the clock or against it, and they never stand on one line.',
  ],
  call: {
    name: 'beansInBed',
    takes: {
      corners: { type: 'int[][]', label: 'The three posts', min: -10000000, max: 10000000, least: 3, upTo: 3, most: 3 },
      beans: { type: 'int[][]', label: 'Places of the beans', min: -10000000, max: 10000000, least: 1, upTo: 50000, most: 7 },
    },
    gives: 'bool[]',
    valid({ corners, beans }) {
      if ([...corners, ...beans].some((p) => p.length !== 2)) return 'Every place needs exactly two numbers, x and y.'
      if (corners.length === 3 && turn(...corners) === 0) return 'The three posts stand on one line, so there is no bed between them.'
    },
  },
  examples: [
    { in: { corners: [[1, 1], [9, 3], [3, 9]], beans: [[5, 4], [6, 6], [7, 7], [5, 1], [9, 3]] }, out: [true, true, false, false, true], why: '(6, 6) lies under the string from (9, 3) to (3, 9). (7, 7) is just beyond it, and (5, 1) lies below the lowest side. (9, 3) is a post.' },
    { in: { corners: [[2, 8], [8, 8], [5, 1]], beans: [[5, 5], [2, 5], [5, 8]] }, out: [true, false, true], why: 'These posts are named with the clock. That changes nothing about the bed.' },
    { in: { corners: [[0, 0], [6, 0], [0, 6]], beans: [[8, 0], [3, 3], [0, -1], [2, 1]] }, out: [false, true, false, true], why: '(8, 0) and (0, -1) are on a line with two posts, but past the end of the string.' },
  ],
  limits: [
    { is: '1 to 50,000 beans', so: 'Each bean needs a handful of multiplications. The area of the bed is the same for all of them.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'Products reach 400 trillion. That is exact in JavaScript, Java and C++ need 64 bits for it.' },
  ],
  hints: [
    'Tie a thread from the bean to each of the three posts. What do the three small triangles cover if the bean is in the bed? And if it is outside?',
    'Walk along the string from post to post. On which hand does a bean in the bed lie, on the first side, on the second and on the third?',
    'You do not know whether the posts are named with the clock or against it. Which two results must not appear together?',
  ],
  asks: {
    views: { map: { type: 'plane', label: 'the bed between three posts, and the beans' } },
    *steps(input) {
      yield { say: 'Three posts stand at (1, 1), (9, 3) and (3, 9). The string around them marks the bed. Which of the five beans lie in it?', map: bed(input, [], { shape: [0, 1, 2] }) }
      yield { say: 'The bean at (5, 4) lies in the bed, so it gets a true.', map: bed(input, [], { tone: { good: [3] } }) }
      yield { say: '(6, 6) lies exactly under the string, and (9, 3) at a post. Both belong to the bed.', map: bed(input, [], { tone: { good: [3, 4], now: [7] } }) }
      yield { say: '(7, 7) is no further right or up than the posts, but beyond the string. It does not count, and neither does (5, 1).', map: bed(input, [], { tone: { good: [3, 4, 7], bad: [5, 6] } }) }
      yield { say: 'The answer has one entry for each bean, in their order: true, true, false, false, true.', map: bed(input, [true, true, false, false, true]) }
    },
  },
  cases: [
    { name: 'The posts themselves', in: { corners: [[-3, 2], [4, 7], [5, -6]], beans: [[-3, 2], [4, 7], [5, -6]] } },
    { name: 'A narrow bed', in: { corners: [[0, 0], [10, 1], [20, 1]], beans: [[10, 1], [5, 0], [11, 1], [9, 1], [15, 1], [30, 2]] } },
    { name: 'One bean around each post', in: { corners: [[2, 2], [8, 2], [5, 7]], beans: [[1, 2], [9, 2], [5, 8], [2, 1], [8, 3]] } },
    { name: 'On the lines, past the posts', in: { corners: [[4, 4], [2, 6], [6, 8]], beans: [[1, 7], [6, 2], [3, 5], [8, 9], [3, 2], [5, 6]] } },
    { name: 'With the clock, below zero', in: { corners: [[-9, -9], [-5, -1], [-1, -8]], beans: [[-5, -5], [-9, -1], [-7, -5], [-3, -4]] } },
    { name: 'One step beside a long string', in: { corners: [[-10000000, -10000000], [10000000, 9999999], [-9999999, 10000000]], beans: [[0, 0], [0, -1], [1, 0], [-9999999, -9999999]] } },
    { name: 'Four kilometres wide', in: { corners: [[0, 0], [4000000, 1000000], [1000000, 3500000]], beans: [[2000000, 2000000], [3000000, 3000000], [2400000, 600000], [2400000, 599999], [100000, 350001]] } },
    { name: 'A single bean, far outside', in: { corners: [[0, 0], [8, 0], [0, 8]], beans: [[10000000, 10000000]] } },
    { name: 'A single bean at a far corner', in: { corners: [[-10000000, -10000000], [10000000, -10000000], [0, 10000000]], beans: [[-10000000, -10000000]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const top = n ? 10000000 : 10, unit = n ? 100000 : 1, side = n ? 100 : 9
    let corners
    do corners = r.list(3, () => [r.int(n ? -side : 0, side) * unit, r.int(n ? -side : 0, side) * unit]); while (turn(...corners) === 0)
    // Two of three beans lie on the line of a side or one step beside it.
    const beans = r.list(n || r.int(1, 6), () => {
      const [a, b] = r.shuffle(corners), g = gcd(b[0] - a[0], b[1] - a[1]), k = r.int(-Math.ceil(g / 3), g + Math.ceil(g / 3))
      const p = [a[0] + ((b[0] - a[0]) / g) * k + (r.chance(0.4) ? r.pick([-1, 1]) : 0), a[1] + ((b[1] - a[1]) / g) * k]
      return r.chance(0.65) && p.every((v) => Math.abs(v) <= top) ? p : [r.int(n ? -top : -1, top), r.int(n ? -top : -1, top)]
    })
    return { corners, beans }
  },
  worst: (n) => ({ corners: [[-10000000, -10000000], [10000000, -9999999], [1, 10000000]], beans: range(0, n).map((i) => [(i % 2 ? 1 : -1) * i * 97, 9999000 - i * 3]) }),

  approaches: [
    {
      id: 'three-areas',
      name: 'Compare three small areas with the whole',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three areas for each bean, and each of them takes two multiplications. The area of the bed is needed once.',
      idea: [
        'Tie a thread from the bean to each post. With the sides of the bed this gives three triangles. If the bean is in the bed, they lie side by side and fill it exactly. If it is outside, they reach over the string, and their areas together are larger than the bed.',
        'Twice the area of a triangle is a whole number: the difference of two products, without its sign. So work with doubled areas and compare exactly.',
      ],
      right: 'For a bean in the bed the threads cut the bed into three parts, so the sum fits. Under the string one of the parts has no area, and the other two still fill the bed. For a bean outside the three triangles cover the whole bed and some ground beside it, so the sum is larger.',
      use: 'When you want to see at once why it is right. Divide a doubled area by the length of its side of the bed, and you also get the distance from the bean to the line through that side.',
      views: { map: { type: 'plane', label: 'threads from the bean to the three posts' } },
      *steps(input) {
        const { corners, beans } = input, [a, b, c] = corners, out = [], whole = Math.abs(turn(a, b, c))
        yield { at: 'whole', say: `Three triangles lead from a bean to the sides. Inside the bed they fill it exactly, outside they need more room. Twice the area of the bed is ${whole}.`, vars: { whole }, map: bed(input, out, { shape: [0, 1, 2] }) }
        for (const [i, p] of beans.entries()) {
          const parts = [turn(a, b, p), turn(b, c, p), turn(c, a, p)].map(Math.abs), sum = parts[0] + parts[1] + parts[2]
          yield { at: ['parts', 'compare'], say: `${name(p)}: ${parts.join(' + ')} = ${sum}. ${sum === whole ? `That is just the bed${parts.includes(0) ? ', with a part of size 0: the bean is on the edge' : ''}. Inside.` : `That is ${sum - whole} more than the bed, so the bean lies outside.`}`, vars: { whole, sum }, map: bed(input, out, { lines: [0, 1, 2].map((k) => [k, i + 3, sum === whole ? 'good' : 'bad']), tone: { now: [i + 3] } }) }
          out.push(sum === whole)
        }
        yield { at: 'end', say: `Every bean is decided: ${out.filter(Boolean).length} in the bed, ${out.filter((x) => !x).length} outside.`, vars: { whole }, map: bed(input, out) }
        return out
      },
      code: {
        python: `
def area(a, b, c):
    return abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))

def beans_in_bed(corners, beans):
    a, b, c = corners
    whole = area(a, b, c)              #@ whole
    answer = []
    for p in beans:
        parts = area(a, b, p) + area(b, c, p) + area(c, a, p)   #@ parts
        answer.append(parts == whole)  #@ compare
    return answer                      #@ end
`,
        js: `
function area(a, b, c) {
  return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
}

function beansInBed(corners, beans) {
  const [a, b, c] = corners;
  const whole = area(a, b, c);         //@ whole
  const answer = [];
  for (const p of beans) {
    const parts = area(a, b, p) + area(b, c, p) + area(c, a, p);   //@ parts
    answer.push(parts === whole);      //@ compare
  }
  return answer;                       //@ end
}
`,
        java: `
class Solution {
  static long area(int[] a, int[] b, int[] c) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return Math.abs(dx * (c[1] - a[1]) - dy * (c[0] - a[0]));
  }

  static boolean[] beansInBed(int[][] corners, int[][] beans) {
    int[] a = corners[0], b = corners[1], c = corners[2];
    long whole = area(a, b, c);        //@ whole
    boolean[] answer = new boolean[beans.length];
    for (int i = 0; i < beans.length; i++) {
      int[] p = beans[i];
      long parts = area(a, b, p) + area(b, c, p) + area(c, a, p);   //@ parts
      answer[i] = parts == whole;      //@ compare
    }
    return answer;                     //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long area(const Point& a, const Point& b, const Point& c) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return llabs(dx * (c[1] - a[1]) - dy * (c[0] - a[0]));
}

vector<bool> beansInBed(const vector<Point>& corners, const vector<Point>& beans) {
  const Point &a = corners[0], &b = corners[1], &c = corners[2];
  long long whole = area(a, b, c);     //@ whole
  vector<bool> answer;
  for (const Point& p : beans) {
    long long parts = area(a, b, p) + area(b, c, p) + area(c, a, p);   //@ parts
    answer.push_back(parts == whole);  //@ compare
  }
  return answer;                       //@ end
}
`,
      },
    },
    {
      id: 'shares-of-two-sides',
      name: 'Walk along two sides to the bean',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two areas for each bean instead of three, and three comparisons.',
      idea: [
        'Start at the first post. Go some way along the first side, then turn and go some way in the direction of the second side, the one to the third post. Every place can be reached like this. Say you need the share `s` of the first side and the share `t` of the second.',
        'You are in the bed if neither share is below 0, and if both together are at most 1. Both are quotients with the area of the bed below, so compare the numbers above it with 0 and with the area, and nothing has to be divided.',
      ],
      right: 'A share below 0 means walking backwards, away from the bed. With `s + t` = 1 you stand exactly on the third side: all of the first side leads to the second post, all of the second to the third post, and mixtures lie between them. More than 1 goes beyond it. If the posts are named with the clock, all three numbers have the other sign. Swapping the last two posts puts that right.',
      use: 'When the place within the triangle is needed too. Graphics cards mix the colours of the three corners with just these shares.',
      views: { map: { type: 'plane', label: 'first along one side, then beside the other' } },
      *steps(input) {
        const { corners, beans } = input, clock = turn(...corners) < 0, [first, second] = clock ? [2, 1] : [1, 2], [a, b, c] = [corners[0], corners[first], corners[second]], out = [], whole = turn(a, b, c)
        const told = clock ? `The posts are named with the clock, so swap the last two. The first side leads from ${name(a)} to ${name(b)} now, the second to ${name(c)}.` : `Every place can be reached from ${name(a)} by a share of the way to ${name(b)} and a share of the way to ${name(c)}.`
        yield { at: clock ? ['whole', 'swap'] : 'whole', say: `${told} A full share is ${whole} here.`, vars: { whole }, map: bed(input, out, { lines: [[0, first, 'now'], [0, second, 'pair']] }) }
        for (const [i, p] of beans.entries()) {
          const s = -turn(a, c, p) || 0, t = turn(a, b, p), yes = s >= 0 && t >= 0 && s + t <= whole
          const mid = [cut(a[0] + (b[0] - a[0]) * s / whole), cut(a[1] + (b[1] - a[1]) * s / whole)]
          const last = beans.length + 3, far = Math.abs(s) > 3 * whole || Math.abs(t) > 3 * whole
          const why = s < 0 ? 'The first one is below 0, so it is outside.' : t < 0 ? 'The second one is below 0, so it is outside.' : yes ? `Together ${s + t}${s + t === whole ? `, all of ${whole}: it is on the third side` : `, not above ${whole}. It is in the bed`}.` : `Together ${s + t}, more than ${whole}. That is beyond the third side.`
          yield { at: ['shares', 'compare'], say: `${name(p)}: ${s} of ${whole} along the first side, ${t} of ${whole} along the second. ${why}`, vars: { whole, s, t }, map: bed(input, out, far ? { tone: { now: [i + 3] } } : { points: [mid], lines: [[0, last, 'now'], [last, i + 3, 'pair']], tone: { now: [i + 3] } }) }
          out.push(yes)
        }
        yield { at: 'end', say: `Every bean is decided: ${out.join(', ')}.`, vars: { whole }, map: bed(input, out) }
        return out
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def beans_in_bed(corners, beans):
    a, b, c = corners
    whole = turn(a, b, c)              #@ whole
    if whole < 0:
        b, c, whole = c, b, -whole     #@ swap
    answer = []
    for p in beans:
        s, t = -turn(a, c, p), turn(a, b, p)                    #@ shares
        answer.append(s >= 0 and t >= 0 and s + t <= whole)     #@ compare
    return answer                      #@ end
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function beansInBed(corners, beans) {
  let [a, b, c] = corners;
  let whole = turn(a, b, c);           //@ whole
  if (whole < 0) {
    [b, c, whole] = [c, b, -whole];    //@ swap
  }
  const answer = [];
  for (const p of beans) {
    const s = -turn(a, c, p), t = turn(a, b, p);         //@ shares
    answer.push(s >= 0 && t >= 0 && s + t <= whole);     //@ compare
  }
  return answer;                       //@ end
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean[] beansInBed(int[][] corners, int[][] beans) {
    int[] a = corners[0], b = corners[1], c = corners[2];
    long whole = turn(a, b, c);        //@ whole
    if (whole < 0) {
      b = corners[2];                  //@ swap
      c = corners[1];                  //@ swap
      whole = -whole;                  //@ swap
    }
    boolean[] answer = new boolean[beans.length];
    for (int i = 0; i < beans.length; i++) {
      long s = -turn(a, c, beans[i]), t = turn(a, b, beans[i]);   //@ shares
      answer[i] = s >= 0 && t >= 0 && s + t <= whole;             //@ compare
    }
    return answer;                     //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

vector<bool> beansInBed(const vector<Point>& corners, const vector<Point>& beans) {
  Point a = corners[0], b = corners[1], c = corners[2];
  long long whole = turn(a, b, c);     //@ whole
  if (whole < 0) {
    swap(b, c);                        //@ swap
    whole = -whole;                    //@ swap
  }
  vector<bool> answer;
  for (const Point& p : beans) {
    long long s = -turn(a, c, p), t = turn(a, b, p);         //@ shares
    answer.push_back(s >= 0 && t >= 0 && s + t <= whole);    //@ compare
  }
  return answer;                       //@ end
}
`,
      },
    },
    {
      id: 'three-turns',
      name: 'Three turns that must not contradict each other',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three turns for each bean, six multiplications in all. Nothing has to be prepared.',
      idea: [
        'Walk around the bed along the string, from post to post and back to the first. A bean in the bed is always on the same hand: on the left if you walk against the clock, on the right if you walk with it.',
        'Which hand it is, `turn(a, b, p)` says: above 0 is left, below 0 is right, and 0 is straight on. So work out the three turns. If one is above 0 and another below 0, the bean is outside. A 0 contradicts nobody.',
      ],
      right: 'The bed is what lies on the inner hand of all three sides at once. The posts are named in one of two orders, and in both of them the inner hand is the same for all three. So in the bed there is no contradiction. Outside, the bean is beyond at least one side and never beyond all three, so left and right both appear.',
      use: 'Always, when only yes or no is asked. It also serves for shapes with more corners, as long as they have no dent.',
      views: { map: { type: 'plane', label: 'the three sides as seen from the walk' } },
      *steps(input) {
        const { corners, beans } = input, [a, b, c] = corners, out = [], HAND = { 1: 'left', 0: 'straight on', '-1': 'right' }
        yield { at: 'begin', say: `Walk from ${name(a)} to ${name(b)}, on to ${name(c)} and back. For each bean ask on which hand it lies on each of the three sides.`, vars: {}, map: bed(input, out, { lines: SIDES.map(([i, j]) => [i, j, 'now']) }) }
        for (const [i, p] of beans.entries()) {
          const t = [turn(a, b, p), turn(b, c, p), turn(c, a, p)], left = t.some((x) => x > 0), right = t.some((x) => x < 0), yes = !(left && right)
          yield { at: ['turns', 'compare'], say: `${name(p)}: ${t.join(', ')}, so ${t.map((x) => HAND[Math.sign(x)]).join(', ')}. ${yes ? 'No contradiction, it is in the bed.' : 'Left and right both appear, so it is outside.'}`, vars: { left, right }, map: bed(input, out, { lines: SIDES.map(([m, n], k) => [m, n, t[k] === 0 ? 'kept' : t[k] > 0 ? 'good' : 'bad']), tone: { now: [i + 3] } }) }
          out.push(yes)
        }
        yield { at: 'end', say: `The answer is ${out.join(', ')}.`, vars: {}, map: bed(input, out) }
        return out
      },
      code: {
        python: `
def turn(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

def beans_in_bed(corners, beans):
    a, b, c = corners                  #@ begin
    answer = []
    for p in beans:
        first, second, third = turn(a, b, p), turn(b, c, p), turn(c, a, p)   #@ turns
        left = first > 0 or second > 0 or third > 0
        right = first < 0 or second < 0 or third < 0
        answer.append(not (left and right))   #@ compare
    return answer                      #@ end
`,
        js: `
function turn(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function beansInBed(corners, beans) {
  const [a, b, c] = corners;           //@ begin
  const answer = [];
  for (const p of beans) {
    const first = turn(a, b, p), second = turn(b, c, p), third = turn(c, a, p);   //@ turns
    const left = first > 0 || second > 0 || third > 0;
    const right = first < 0 || second < 0 || third < 0;
    answer.push(!(left && right));     //@ compare
  }
  return answer;                       //@ end
}
`,
        java: `
class Solution {
  static long turn(int[] a, int[] b, int[] p) {
    long dx = b[0] - a[0], dy = b[1] - a[1];
    return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  }

  static boolean[] beansInBed(int[][] corners, int[][] beans) {
    int[] a = corners[0], b = corners[1], c = corners[2];   //@ begin
    boolean[] answer = new boolean[beans.length];
    for (int i = 0; i < beans.length; i++) {
      int[] p = beans[i];
      long first = turn(a, b, p), second = turn(b, c, p), third = turn(c, a, p);   //@ turns
      boolean left = first > 0 || second > 0 || third > 0;
      boolean right = first < 0 || second < 0 || third < 0;
      answer[i] = !(left && right);    //@ compare
    }
    return answer;                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;
typedef vector<int> Point;

long long turn(const Point& a, const Point& b, const Point& p) {
  long long dx = b[0] - a[0], dy = b[1] - a[1];
  return dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
}

vector<bool> beansInBed(const vector<Point>& corners, const vector<Point>& beans) {
  const Point &a = corners[0], &b = corners[1], &c = corners[2];   //@ begin
  vector<bool> answer;
  for (const Point& p : beans) {
    long long first = turn(a, b, p), second = turn(b, c, p), third = turn(c, a, p);   //@ turns
    bool left = first > 0 || second > 0 || third > 0;
    bool right = first < 0 || second < 0 || third < 0;
    answer.push_back(!(left && right));   //@ compare
  }
  return answer;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Expects the posts to be named against the clock',
      js: `
function beansInBed([a, b, c], beans) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  return beans.map((p) => turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0);
}
`,
    },
    {
      name: 'Leaves out the beans under the string',
      js: `
function beansInBed([a, b, c], beans) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  return beans.map((p) => {
    const sides = [turn(a, b, p), turn(b, c, p), turn(c, a, p)];
    return sides.every((t) => t > 0) || sides.every((t) => t < 0);
  });
}
`,
    },
    {
      name: 'Looks only at the smallest and largest x and y',
      js: `
function beansInBed(corners, beans) {
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
  return beans.map(([x, y]) => x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys));
}
`,
    },
    {
      name: 'Takes the whole line through two posts for the edge',
      js: `
function beansInBed([a, b, c], beans) {
  const turn = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  return beans.map((p) => {
    const sides = [turn(a, b, p), turn(b, c, p), turn(c, a, p)];
    return sides.includes(0) || sides.every((t) => t > 0) || sides.every((t) => t < 0);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Expecting one order of the posts', text: 'If the posts are named with the clock, all beans in the bed lie on the right hand. A test for left on all three sides then turns every one of them away. Ask for a contradiction instead.', wrong: 'Expects the posts to be named against the clock', shows: { corners: [[2, 8], [8, 8], [5, 1]], beans: [[5, 5]] } },
    { title: 'Losing the edge', text: 'With `>` instead of `>=` every bean under the string counts as outside. Read the task: here the edge belongs to the bed, elsewhere it may not.', wrong: 'Leaves out the beans under the string', shows: { corners: [[1, 1], [9, 3], [3, 9]], beans: [[6, 6]] } },
    { title: 'Testing the box around the triangle', text: 'A bean outside the box is outside the bed, that is true and quickly found. But a triangle fills only half of its box at most. For all beans in the box the real test is still to be done.', wrong: 'Looks only at the smallest and largest x and y', shows: { corners: [[1, 1], [9, 3], [3, 9]], beans: [[7, 7]] } },
    { title: 'Reading a 0 as “on the edge”', text: 'A turn of 0 says that the bean is on the line through two posts, and this line goes on past them. Only together with the other two turns does it mean the edge.', wrong: 'Takes the whole line through two posts for the edge', shows: { corners: [[0, 0], [6, 0], [0, 6]], beans: [[8, 0]] } },
    { title: 'Working out the areas with roots', text: 'The formula with the three side lengths needs roots, and these are rounded. The three parts then hardly ever add up to exactly the whole. The doubled area from two products is a whole number.' },
  ],
  questions: [
    { q: 'What do the shares along the sides tell me?', a: 'Divided by the whole area they are the weights of the second and the third post, and what is missing to 1 is the weight of the first. If the last two posts were swapped at the start, these two weights change places. If all three are a third, the bean lies where the triangle would balance on a needle.' },
    { q: 'Does it work in space too?', a: 'First ask whether the point lies in the plane of the triangle. If it does, leave out one of the three coordinates, one for which the triangle does not become a line, and go on with the other two.' },
    { q: 'What about shapes with more corners?', a: 'Without a dent the same test works with all sides: no left and right together. With a dent it fails, because a point inside can be beyond the line of a side. Then count how often a ray from the point crosses the outline: an odd number means inside. Take a ray that meets no corner, and test the edge on its own.' },
    { q: 'What if the places are not whole numbers?', a: 'Then the products are rounded. In the first solution the sum of the areas is often not exact, and even a bean in the middle can count as outside. In the other two only a bean close to the string can fall on the wrong side. Allow a small difference, and say in your program how large it is.' },
    { q: 'How do I test a point against thousands of triangles?', a: 'Compare it with the boxes first, which takes four comparisons each, and do the three turns only where the box holds it. With very many triangles sort them into a grid, so that only those nearby are looked at.' },
  ],
  related: ['left-or-right-of-a-line', 'has-a-polygon-a-dent'],
}
